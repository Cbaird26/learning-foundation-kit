# Status

Last updated: 2026-12-27

## Live

Nineteen schools and the hub are live (see the table in HANDOFF.md). Their sources in `schools/` match the live pages, with
one exception: the live law page also holds a tutor that is not in this kit (next section).
The newest is the Chemistry and Biochemistry Learning Foundation, live at
https://cbaird26.github.io/learning-foundation/chemistry/
(a folder of the hub repository `learning-foundation`, like Mathematics, Economics, Electrical and computer
engineering, Nursing, Accounting, Psychology, Public health, Actuarial science, Architecture and Pharmacy) and listed on
the hub. The hub's no-script intro and school list name all nineteen schools, and since Dec 25 so does the description
that search engines show, which had stopped at twelve.

**In progress: the Earth and Climate Science Learning Foundation (`schools/earth/`).** The owner chose it on December 27 and
settled its shape the same day: geology, oceans, weather and climate, kindergarten through first-year graduate courses, with
review for the two geologist licensing exams; four extras (real measured records to analyze in Python, questions answered by
clicking a map, a section or a chart, Earth and climate tools, and fresh problems with new numbers); written by Claude with
several helper agents at a time, each course checked by a different one. Publishing it still needs the owner's yes.

| Step | State |
| --- | --- |
| 0 Research | done: `schools/earth/work/facts.md`, with dated sources and the terms of every real record |
| 1 Design | done: `schools/earth/work/curriculum.py`; 89 courses, 43 of them new (H15, C1–C7, S1–S12, A1–A14, R1–R2, G1–G7), 45 taken from Chemistry and one from AI |
| 2 Brief, example lesson and app with the four extras | done, but for the last generators. The writers' brief (`toolkit/BRIEF.md`), the review guide, the example lesson (`content/S7/L04.txt`), one prompt for each course (`work/prompts/`), the in-page `earth` module, 23 real records, maps and drawings, the validator, the rebranded app, 21 tools and two licensing practice exams are ready. The fresh-problem generators have a guide (`work/gen_brief.md`), a model (`src/gen/part_s7.js`) and tasks (`work/gen_prompts/`), and most are written; the browser tests are adapted |
| 3 Write | 35 of 43 courses complete and passing the validator: H15, C1, C2, C3, C4, C5, C6, C7, S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, A1, A2, A3, A4, A5, A6, A7, A8, A9, A10, A11, A12, A13, A14, G1. Begun: R1 (4 of 13), R2 (5 of 13), G2 (12 of 13), G3 (11 of 13), G4 (11 of 13), G5 (10 of 13), G6 (7 of 13), G7 (9 of 13). Fresh problems still to write: none. `python3 scripts/progress.py` prints this table for each course |
| 4 Review, by a different helper than the writer | 32 of 43 done: H15, C1, C2, C3, C4, C5, C6, C7, S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, A1, A2, A3, A4, A5, A6, A7, A8, A9, A10, A11, A13. Tasks are in `work/review_prompts/`, reports in `work/reviews/` |
| 5 Build, 6 test, then ask the owner before publishing | to do |
| 7 Publish, 8 hub | only with the owner's yes |

Two things are waiting for the owner. A second fact check of Chemistry's nine graduate courses by a different AI (see the
Chemistry log line of Dec 25 for why). And a small fault on the live Chemistry site: on a phone the first two columns of the
Path page's table are so narrow that words break letter by letter (`.panel { overflow-wrap: anywhere }` lets a table column
shrink to one letter; the cure is `overflow-wrap: break-word` on table cells, as in `schools/earth/src/app.css`). The other
eighteen do not have it.

## Done: fixes to the live schools (found December 25–26, published December 27)

Building Chemistry showed faults that every school had inherited from the first app; looking closer on December 26 showed
more. They are fixed in all nineteen schools; the owner said yes on December 27 and all nineteen pages were republished that
day, byte for byte the pages that had been tested.

| What a learner met on the live pages until December 27 | Where | The fix |
| --- | --- | --- |
| All 23,365 worked examples with more than one step show every step at once, though the page offers "Show next step"; the "Math keys" button does nothing; the tutor panel shows buttons that do not apply (Stop, Remove, Attach) | every school but theoretical physics | `[hidden] { display: none !important; }` in `app.css`. The first app was written for a host page that had this rule. On a page of its own, any rule that sets a `display` beats the browser's |
| A strip of 8 pixels around the page | every school but theoretical physics | `body { margin: 0; }`, for the same reason |
| Some questions never shuffle their choices: 638 of 40,409, with the right one always first in 236 | every school but Chemistry | `settleOrder` in `app_ex.js`: choices always shuffle, and go back to the written order, with a line that says so, when a solution or hint on the screen names a choice by its place. The results page and the error log list them in written order |
| Answers refused for how they are typed: `1.8x10^-5`, `T_1T_2` or `T_{1}`, and in the four oldest schools `1,250` and `25%` | every school but Chemistry | `sciNorm`, `cleanNum` and the tokenizer in `checker.js` |
| Tiny answers accepted when wrong (zero, the wrong sign, a power of ten off) for keys below about 1e-11 | every school but Chemistry | `closeTo` in `checker.js`: its fixed allowances shrink with the key |
| Tables inside worked examples print as rows of pipes and dashes (138 passages) | every school but Chemistry | `mdx` in `app_core.js` |
| Worksheets with negative answers cannot be filled in on an iPhone, whose number pad has no minus key (157 worksheets); a leading plus sign is refused | accounting, actuarial, architecture, pharmacy, psychology, public health | a "+/−" button under the worksheet; `money()` in `checker.js` |
| Calculator fields that need a minus sign or a comma ask for the same number pad | actuarial, architecture, chemistry | `numType` in `app_tools.js`: only a field that cannot be negative asks for it |
| On a 360-pixel screen 15,660 of 120,208 questions and 57 pages slide sideways: week labels that do not wrap, long formulas, long titles, long strings; nursing's grid questions | every school but pharmacy; nearly all of it in the eleven oldest | the formula routine and phone rules of the newest schools; nursing's grid questions become cards on a phone |
| The right end of the Python editor and of the tutor's text box is cut off | every school | `textarea { box-sizing: border-box; }` |
| Table headings forced into capitals (mL became ML, pH became PH) | every school but Chemistry | the rule is gone |
| Ten worksheets and dosing questions that accept a wrong answer | actuarial A5-04, C6-12; architecture C11-05; nursing N5-08, N7-04; pharmacy T2-03, T9-05; psychology C8-08; public health E8 exam, E10-05 | the tolerance of each is now the rounding its prompt asks for |
| One question whose choices named each other by place; one project table that printed raw | finance C20-03; actuarial P5 | reworded; its header row is on its own line |

**How it was tested** (`tools/test_page.py`, every school, on the files that would go live): every one of the 42,933 choice
questions was drawn 24 times; all shuffle (two of chemistry's keep their order on purpose), the right choice comes first
about as often as chance says, and the 214 that name a choice by its place go back to the written order beside their
explanation. At a width of 360 pixels, 18,148 course, lesson, project and tool pages and 120,208 questions with their hints
and solutions open were drawn, and nothing sticks out; the pages were drawn at 1,280 pixels too. All 211 worksheets with
negative answers were filled in with the keys under them. Each school's own checker tests pass. The finals of all 82
pharmacy, 65 architecture and 85 chemistry courses score 100% when answered with their keys, and the calculators of pharmacy
and chemistry match their Python modules (226 and 385 values). Not finished on these builds: chemistry's long interface
suite (`tests/ui_test.py`), stopped after half an hour, before it reports anything; what it adds to the checks above is
the fresh problems answered through the page. Each rebuilt page was compared with the live one block by block: only the
style sheet, the grader, the app code and the courses named above differ.

**Law is a special case.** Its live page has a course-funded tutor that was added in its own repository on November 5 and
is not in this kit, so **a page built from the kit would remove the tutor: never copy it over the live law page.** On
December 27 the owner asked for the fixes and for the tutor to stay. The four files that changed (`app.css`, `checker.js`,
`app_core.js`, `app_ex.js`) stood in the live page word for word as they were in this kit, so they were swapped in place;
do the same next time, and run the repository's own tests (`test_*.cjs`, `test_local_server.py`) before publishing. The
live page's `mathtext.js` differs too: it lets the tutor write dollar amounts, so a `$` that ends a formula must not follow
a space or stand before a digit. Two lines of C9 (weeks 1 and 4) broke that rule and were reworded, here and there.

## Done: AI Learning Foundation (`schools/ai`)

A school of artificial intelligence and machine learning: 66 courses from kindergarten to machine-learning research.
46 courses are reused from the Coding school (its K–12 courses, and its CS core renumbered C1–C10); 20 are new
(C11–C24 and P1–P6). Storage prefix `alf`; site file `ai-learning-foundation.html`; repo `ai-learning-foundation`.

| Step | State |
| --- | --- |
| 1. Design (curriculum.py, catalog, BRIEF, REVIEW, example lesson) | done |
| 2. Rebrand the app (storage prefix `alf`, texts, tutor, method and path pages) | done |
| 3. Write the 20 new courses | done (see table) |
| 4. Independent review of each course | done (see table) |
| 5. Integrate and build | done Nov 10: all 64 courses validate with the browser check and build into one 16.2 MB page with 315 runnable code blocks |
| 6. Test the page | done Nov 10: 852 routes with no KaTeX or page errors, every Try-it block matches standard Python (one `random` block differs by design), practice code, final exam, error log and scratchpad work, no page overflows at phone width (896 pages checked; five wide inline formulas rewritten), privacy scan clean |
| 7. Publish as `ai-learning-foundation` (owner's yes first) | done (approved; live on GitHub Pages) |
| 8. Add to the hub | done Nov 10: listed between Law and Medicine (color `--c-math` #3e5573, dark #a9bad4, a Σ glyph named `sigma`, key `mathlf`), with a README row |

The AI school's writer prompt, per-course notes and log are in `schools/ai/work/WRITERS.md`.

Decisions so far:
- Python runs in the page (Brython), as in Coding, Finance and Metaphysics. Brython has no NumPy, so graded exercises
  build each method from scratch in plain Python on tiny data; lessons may show NumPy or PyTorch code for reference.
- Laws and policy are taught only from the verified "current facts" in the BRIEF (EU AI Act with the 2026 Digital
  Omnibus dates, US executive orders, California SB 53, NIST AI RMF), with a reminder to check the current text.

| Course | Title | Files | Validates | Reviewed |
| --- | --- | --- | --- | --- |
| C11 | Numerical computing in Python for machine learning | 13/13 | yes | yes |
| C12 | Optimization for machine learning | 13/13 | yes | yes |
| C13 | Probability, statistics and information theory for machine learning | 13/13 | yes | yes |
| C14 | Data science: wrangling, exploration and visualization | 13/13 | yes | yes |
| C15 | Supervised learning in depth | 13/13 | yes | yes |
| C16 | Unsupervised learning and probabilistic models | 13/13 | yes | yes |
| C17 | Deep learning foundations | 13/13 | yes | yes |
| C18 | Deep learning architectures: convolution, recurrence and attention | 13/13 | yes | yes |
| C19 | Natural language processing | 13/13 | yes | yes |
| C20 | Computer vision | 13/13 | yes | yes |
| C21 | Reinforcement learning | 13/13 | yes | yes |
| C22 | Causal inference and experimentation | 13/13 | yes | yes |
| C23 | AI ethics, safety and governance | 13/13 | yes | yes |
| C24 | Machine learning engineering and MLOps | 13/13 | yes | yes |
| P1 | Statistical learning theory | 13/13 | yes | yes |
| P2 | Probabilistic machine learning and generative models | 13/13 | yes | yes |
| P3 | Large language models | 13/13 | yes | yes |
| P4 | Interpretability and AI alignment | 13/13 | yes | yes |
| P5 | Research methods in machine learning | 13/13 | yes | yes |
| P6 | Research apprenticeship and qualifying exams | 13/13 | yes | yes |

## Done: Neuroscience Learning Foundation (`schools/neuro`)

Neuroscience and cognitive science, from kindergarten to graduate research and qualifying exams, with Python in the
page for data analysis and modeling (owner's choices, Nov 7: "Neuro + cog sci to PhD prep" and "Yes, for data and
modeling"). 70 courses in five stages: K–12 from the AI school (with its programming track; J10 and H15 left out),
college sciences from the Med school (C1–C7 and the clinical electives C28–C29), mathematics and machine learning
from the AI school (C8–C10, C22, C23), philosophy of mind from the Metaphysics school (C21), and 21 new courses
(C11–C20, C24–C27, C30, P1–P6). Storage prefix `nlf`; site file `neuroscience-learning-foundation.html`; repo to be
`neuroscience-learning-foundation`.

| Step | State |
| --- | --- |
| 1. Curriculum (`schools/neuro/work/curriculum.py`) and course files | done |
| 2. Brief, review template, validated example lesson (`example_neuro_lesson.txt`), rebranded app | done |
| 3. Write the 21 new courses | done (Nov 8) |
| 4. Independent review of each course | done (21 of 21 in `work/review_log.txt`, follow-ups in `work/WRITERS.md`) |
| 5. Integrate and build | done (70 courses validate with 0 errors; 16.7 MB page, 289 runnable blocks) |
| 6. Test the page | done (292 routes, 0 math errors, 0 page errors; Python, grading, exam and error log checked) |
| 7. Publish as `neuroscience-learning-foundation` (owner's yes first) | done (owner said yes on Nov 8; live at https://cbaird26.github.io/neuroscience-learning-foundation/) |
| 8. Add to the hub | done (olive `--c-neuro`, `neuron` glyph, key `nlf`, 70 courses) |

How to continue step 3: for each course without 13 files, write it exactly as `schools/neuro/toolkit/BRIEF.md` says,
using `schools/neuro/toolkit/courses/<CODE>.json` and the example `schools/neuro/toolkit/example_neuro_lesson.txt`,
then run `python3 schools/neuro/toolkit/validate.py <CODE>` until it reports 0 errors, then
`python3 schools/neuro/toolkit/retype_check.py <CODE>`. `schools/neuro/work/WRITERS.md` has the writer prompt,
per-course notes and the log. Step 4 uses `schools/neuro/toolkit/REVIEW.md`; record each review in
`schools/neuro/work/review_log.txt`.

Rules specific to this school (in the BRIEF): neuroscience units and notation; laws on neural data, research ethics and
classifications taught only from the verified "current facts" (UNESCO 2025 recommendation, Chile 2021 and 2023, the four
US state laws and the federal MIND Act bill, the Declaration of Helsinki 2024, the Common Rule, DSM-5-TR and ICD-11);
contested questions (consciousness, free will, nature and nurture, animal research, enhancement) presented fairly;
no group-difference claims; drugs and stimulation only at the textbook level; projects with people use only low-risk
tasks with volunteers who agree, and no project involves animals.

| Course | Title | Files | Validates | Reviewed |
| --- | --- | --- | --- | --- |
| C11 | Introduction to neuroscience: brain and behavior | 13/13 | yes | yes |
| C12 | Cellular and molecular neuroscience | 13/13 | yes | yes |
| C13 | Neuroanatomy and functional systems | 13/13 | yes | yes |
| C14 | Cognitive psychology | 13/13 | yes | yes |
| C15 | Statistics and experimental design for brain and behavioral science | 13/13 | yes | yes |
| C16 | Sensation, perception and psychophysics | 13/13 | yes | yes |
| C17 | Learning, memory and plasticity | 13/13 | yes | yes |
| C18 | Behavioral neuroscience: motivation, emotion, sleep and stress | 13/13 | yes | yes |
| C19 | Cognitive neuroscience | 13/13 | yes | yes |
| C20 | Language and cognitive development | 13/13 | yes | yes |
| C24 | Neural data analysis | 13/13 | yes | yes |
| C25 | Computational neuroscience | 13/13 | yes | yes |
| C26 | Computational cognitive modeling | 13/13 | yes | yes |
| C27 | Neuroimaging methods: fMRI, EEG and MEG | 13/13 | yes | yes |
| C30 | Neuroethics and neurotechnology | 13/13 | yes | yes |
| P1 | Theoretical neuroscience | 13/13 | yes | yes |
| P2 | Circuits and systems neuroscience: methods and causal evidence | 13/13 | yes | yes |
| P3 | Consciousness and the science of the mind | 13/13 | yes | yes |
| P4 | Brains and machines: neural networks as models of the brain | 13/13 | yes | yes |
| P5 | Research methods and reproducibility in the brain and behavioral sciences | 13/13 | yes | yes |
| P6 | Research apprenticeship and qualifying exams | 13/13 | yes | yes |

## Published: Mathematics Learning Foundation (`schools/math`)

Mathematics from kindergarten to PhD qualifying exams, with Python in the page for computation (owner's choices, Nov 9:
"Math to PhD quals" and "Yes, for computation"). 64 courses in five stages: K–12 from the AI school (with its
programming track; J10 and H15 left out), calculus II, multivariable calculus, linear algebra, proof, ODE, probability,
real analysis I and Fourier/PDE from the ToE school (C1–C4, C6–C8, C20), discrete mathematics from the AI school (C5),
logic from the Metaphysics school (C21), theory of computation from the Coding school (C22), and 19 new courses
(C9–C19, C23, P1–P7). Storage prefix `mathlf`; site file `mathematics-learning-foundation.html`; repo to be
`mathematics-learning-foundation`.

| Step | State |
| --- | --- |
| 1. Curriculum (`schools/math/work/curriculum.py`) and course files | done |
| 2. Brief, review template, validated example lesson (`example_math_lesson.txt`), rebranded app | done |
| 3. Write the 19 new courses (owner's choice, Nov 10: Claude writes all 19; Codex and Grok give second-opinion reviews; see TEAM.md) | done (Nov 10) |
| 4. Independent review of each course | internal reviews done for all 19 (Nov 10); second-opinion reviews by Codex and Grok (see TEAM.md) can follow publication |
| 5. Integrate and build | trial run Nov 10: the 52 existing courses pass validation with the browser check and build into one page; the 12 unwritten courses show as coming |
| 6. Test the page | trial run Nov 10 on the 52: 696 routes with no KaTeX errors or page errors, all 198 Try-it blocks match standard Python (one `random` block differs by design), practice code, final exam, error log and scratchpad work; an American-spelling pass fixed 149 words, mostly in the reused K–12 courses |
| 7. Publish (owner's yes first) | done Nov 10: live at https://cbaird26.github.io/learning-foundation/mathematics/ as a folder of the hub repository, because this session could not create a new repository (no signed-in browser); it can move to its own `mathematics-learning-foundation` repository later, leaving a redirect page in the folder |
| 8. Add to the hub | entry ready, not applied: color `--c-math` #3e5573 (dark #a9bad4), a Σ glyph named `sigma`, key `mathlf`, placed between Law and Medicine; README row "Kindergarten to PhD qualifying exams in mathematics", 64 courses |

How to continue step 3: for each course without 13 files, write it exactly as `schools/math/toolkit/BRIEF.md` says,
using `schools/math/toolkit/courses/<CODE>.json` and the example `schools/math/toolkit/example_math_lesson.txt`,
then run `python3 schools/math/toolkit/validate.py <CODE>` until it reports 0 errors, then
`python3 schools/math/toolkit/retype_check.py <CODE>`. `schools/math/work/WRITERS.md` has the writer prompt,
per-course notes and the log. Step 4 uses `schools/math/toolkit/REVIEW.md`; record each review in
`schools/math/work/review_log.txt`. Paths in the toolkit point at `/home/claude/math`; change them if your
checkout lives elsewhere.

<!-- course-table -->
| Course | Title | Files | Validates | Reviewed |
| --- | --- | --- | --- | --- |
| C9 | Linear algebra II: vector spaces, inner products and spectral theory | 13/13 | yes | yes |
| C10 | Abstract algebra I: groups | 13/13 | yes | yes |
| C11 | Abstract algebra II: rings, fields and Galois theory | 13/13 | yes | yes |
| C12 | Real analysis II: metric spaces, uniform convergence and several variables | 13/13 | yes | yes |
| C13 | Complex analysis | 13/13 | yes | yes |
| C14 | Topology | 13/13 | yes | yes |
| C15 | Number theory | 13/13 | yes | yes |
| C16 | Combinatorics and graph theory | 13/13 | yes | yes |
| C17 | Numerical analysis | 13/13 | yes | yes |
| C18 | Differential geometry of curves and surfaces | 13/13 | yes | yes |
| C19 | Dynamical systems and chaos | 13/13 | yes | yes |
| C23 | Problem solving and mathematical writing | 13/13 | yes | yes |
| P1 | Measure theory and integration | 13/13 | yes | yes |
| P2 | Graduate algebra: groups, rings, modules and fields | 13/13 | yes | yes |
| P3 | Algebraic topology | 13/13 | yes | yes |
| P4 | Smooth manifolds | 13/13 | yes | yes |
| P5 | Functional analysis | 13/13 | yes | yes |
| P6 | Probability theory | 13/13 | yes | yes |
| P7 | Research apprenticeship and qualifying exams | 13/13 | yes | yes |
<!-- /course-table -->

## Done: Economics Learning Foundation (`schools/econ`)

Economics from kindergarten to PhD qualifying exams, with Python in the page for data and models (owner's choices,
Dec 2: "Yes, for data and models" and "Claude writes all"; Codex and Grok give second-opinion reviews by pull request).
66 courses in five stages: K–12 from the Finance school (K1–K10, J1–J10, H1–H16: money math, financial literacy,
personal finance and introductory economics); calculus II, multivariable calculus, linear algebra, proof, probability
and inference, real analysis I and II from the Mathematics school (C1–C5, C13, C23); intermediate microeconomics and
intermediate macroeconomics, money and banking from the Finance school (C6, C7); causal inference from the AI school
(C11); and 20 new courses (C8–C10, C12, C14–C22, P1–P7). Storage prefix `econlf`; site file
`economics-learning-foundation.html`.

| Step | State |
| --- | --- |
| 1. Curriculum (`schools/econ/work/curriculum.py`) and course files | done (Dec 2) |
| 2. Brief, review template, validated example lesson (`example_econ_lesson.txt`), rebranded app | done (Dec 2) |
| 3. Write the 20 new courses (Claude writes all; see TEAM.md) | done Dec 2 |
| 4. Independent review of each course | internal review done for all 20 (Dec 2); second-opinion reviews by Codex and Grok welcome (see TEAM.md) |
| 5. Integrate and build | done Dec 2: all 66 courses validate and build into one page (17.2 MB, 283 runnable code blocks) |
| 6. Test the page | done Dec 2: every page of all 66 courses on desktop and phone (no errors), interaction test, all 66 finals at 100 percent with the answer key, privacy scan clean |
| 7. Publish (owner's yes first) | done Dec 2 (owner's choice: a folder of the hub repo, like Mathematics): https://cbaird26.github.io/learning-foundation/economics/ |
| 8. Add to the hub | done Dec 2 (key `econlf`, color `econ`, glyph `supply`, 66 courses) |

How to continue step 3: for each course without 13 files, write it exactly as `schools/econ/toolkit/BRIEF.md` says,
using `schools/econ/toolkit/courses/<CODE>.json` and the example `schools/econ/toolkit/example_econ_lesson.txt`,
then run `python3 schools/econ/toolkit/validate.py <CODE>` until it reports 0 errors, then
`python3 schools/econ/toolkit/retype_check.py <CODE>`. `schools/econ/work/WRITERS.md` has the writer prompt,
per-course notes and the log. Step 4 uses `schools/econ/toolkit/REVIEW.md`; record each review in
`schools/econ/work/review_log.txt`. Paths in the toolkit point at `/home/claude/econ`; run `python3 tools/relocate.py`
if your checkout lives elsewhere.

<!-- econ-course-table -->
| Course | Title | Files | Validates | Reviewed |
| --- | --- | --- | --- | --- |
| C8 | Mathematical methods for economists | 13/13 | yes | yes |
| C9 | Game theory | 13/13 | yes | yes |
| C10 | Econometrics I: regression analysis | 13/13 | yes | yes |
| C12 | Econometrics II: panel data, time series and forecasting | 13/13 | yes | yes |
| C14 | Industrial organization | 13/13 | yes | yes |
| C15 | Labor economics | 13/13 | yes | yes |
| C16 | Public economics | 13/13 | yes | yes |
| C17 | International trade | 13/13 | yes | yes |
| C18 | Development economics | 13/13 | yes | yes |
| C19 | Economic history | 13/13 | yes | yes |
| C20 | Behavioral and experimental economics | 13/13 | yes | yes |
| C21 | Environmental and natural resource economics | 13/13 | yes | yes |
| C22 | Health economics | 13/13 | yes | yes |
| P1 | Microeconomic theory I: choice, consumers, producers and general equilibrium | 13/13 | yes | yes |
| P2 | Microeconomic theory II: uncertainty, games, information and mechanism design | 13/13 | yes | yes |
| P3 | Macroeconomic theory I: dynamic programming, growth and business cycles | 13/13 | yes | yes |
| P4 | Macroeconomic theory II: money, frictions and heterogeneity | 13/13 | yes | yes |
| P5 | Econometric theory I: estimation, asymptotics and least squares | 13/13 | yes | yes |
| P6 | Econometric theory II: instruments, GMM, likelihood, panel data and time series | 13/13 | yes | yes |
| P7 | Research apprenticeship and qualifying exams | 13/13 | yes | yes |
<!-- /econ-course-table -->

## Done: Electrical and Computer Engineering Learning Foundation (`schools/ece`)

Electrical and computer engineering from kindergarten to the NCEES FE exam and the three PE Electrical and Computer
exams, with Python in the page for circuits and signals (owner's choices, Dec 3: "Yes, for circuits and signals",
"FE plus all three PE exams" and "Claude writes all"; Codex and Grok give second-opinion reviews by pull request).
73 courses in five stages: K–12 from the Coding school (K1–K11, J1–J10, H1–H15) plus a new high-school course in
electricity and electronics (H16); calculus II, multivariable calculus, linear algebra, differential equations and
probability from the Mathematics school (C1–C5); calculus-based physics I and II from the physics pathway (C6, C7);
programming, discrete mathematics, data structures, computer organization, C, networks, operating systems and
security from the Coding school (C8–C13, C30, C31); and 22 new courses (H16, C14–C29, P1–P5). Storage prefix `ecelf`;
site file `electrical-engineering-learning-foundation.html`. Every hands-on activity is low voltage (batteries or a
listed adapter at 12 volts or less) or simulated; codes and standards are described, never reproduced.

| Step | State |
| --- | --- |
| 1. Curriculum (`schools/ece/work/curriculum.py`) and course files | done (Dec 3); the 51 reused courses revalidated with this school's validator |
| 2. Brief, review template, validated example lesson (`example_ece_lesson.txt`), rebranded app | done (Dec 3) |
| 3. Write the 22 new courses (Claude writes all; see TEAM.md) | done (Dec 5): all 22 written, each validates with 0 errors |
| 4. Independent review of each course | done (Dec 5): all 22 reviewed internally, with follow-up fixes; Codex and Grok second opinions welcome by pull request |
| 5. Integrate and build | done (Dec 5): all 73 courses validate with the browser check; the page builds (17.5 MB, 460 runnable code blocks) |
| 6. Test the page | done (Dec 5): 3,518 route visits on desktop and phone with 0 problems; every course's final scores 100 percent with the answer key; UI flow (Python scratchpad, grading, error log, saved progress) passes; privacy scan clean |
| 7. Publish (owner's yes first) | done (Dec 5, owner's yes): https://cbaird26.github.io/learning-foundation/electrical-and-computer-engineering/, checked live in a browser (lessons render, in-page Python runs) |
| 8. Add to the hub | done (Dec 5): card, color, resistor glyph, README row and meta description; no-script intro and list regenerated for all eleven schools |

How to continue step 3: for each course without 13 files, write it exactly as `schools/ece/toolkit/BRIEF.md` says,
using `schools/ece/toolkit/courses/<CODE>.json` and the example `schools/ece/toolkit/example_ece_lesson.txt`, then
run `python3 schools/ece/toolkit/validate.py <CODE>` until it reports 0 errors, then
`python3 schools/ece/toolkit/retype_check.py <CODE>`. `schools/ece/work/WRITERS.md` has the writer prompt,
per-course notes and the log. Step 4 uses `schools/ece/toolkit/REVIEW.md`; record each review in
`schools/ece/work/review_log.txt`. Paths in the toolkit point at `/home/claude/ece`; run `python3 tools/relocate.py`
if your checkout lives elsewhere. The validator's browser check needs `build/pyworker.js`: build it first with
`python3 schools/ece/scripts/pyworker.py`.

<!-- ece-course-table -->
| Course | Title | Files | Validates | Reviewed |
| --- | --- | --- | --- | --- |
| H16 | Electricity and electronics: circuits, sensors and microcontrollers | 13/13 | yes | yes |
| C14 | Circuit analysis I: DC circuits and transients | 13/13 | yes | yes |
| C15 | Circuit analysis II: AC circuits, power and frequency response | 13/13 | yes | yes |
| C16 | Digital logic design | 13/13 | yes | yes |
| C17 | Signals and systems | 13/13 | yes | yes |
| C18 | Electronics I: semiconductor devices and amplifiers | 13/13 | yes | yes |
| C19 | Electronics II: analog integrated circuits and feedback | 13/13 | yes | yes |
| C20 | Engineering electromagnetics and transmission lines | 13/13 | yes | yes |
| C21 | Embedded systems and microcontrollers | 13/13 | yes | yes |
| C22 | Electrical measurements and instrumentation laboratory | 13/13 | yes | yes |
| C23 | Control systems | 13/13 | yes | yes |
| C24 | Communication systems | 13/13 | yes | yes |
| C25 | Electric machines and power electronics | 13/13 | yes | yes |
| C26 | Engineering economics, ethics and professional practice | 13/13 | yes | yes |
| C27 | Senior design project (capstone) | 13/13 | yes | yes |
| C28 | Digital signal processing | 13/13 | yes | yes |
| C29 | Power systems analysis | 13/13 | yes | yes |
| P1 | FE Electrical and Computer exam review | 13/13 | yes | yes |
| P2 | PE Electrical Power exam review | 13/13 | yes | yes |
| P3 | PE Electronics, Controls and Communications exam review | 13/13 | yes | yes |
| P4 | PE Computer Engineering exam review | 13/13 | yes | yes |
| P5 | Electrical codes, standards and safety | 13/13 | yes | yes |
<!-- /ece-course-table -->

## Done: Nursing Learning Foundation (`schools/nursing`)

Nursing from kindergarten through the college prerequisites and a BSN-level curriculum to the NCLEX-RN, with
NCLEX-style case studies and unlimited dosage-calculation practice (owner's choices, Dec 5: "NCLEX-RN", "NCLEX-style
case studies" and "Unlimited dosage practice", and "Claude writes all"; Codex and Grok give second-opinion reviews by
pull request). 60 courses in six stages: K–12 from the Medicine school (K1–K9, J1–J8, H1–H10); general biology,
general chemistry and psychology and sociology for health care from Medicine (C1–C3); and 30 new courses: eight more
college prerequisites (anatomy and physiology I and II, microbiology, nutrition, lifespan development, statistics,
writing for health care, medical terminology: C4–C11), nineteen BSN-level nursing courses (N1–N19) and three NCLEX-RN
reviews (P1–P3). The lesson format gains the Next Generation NCLEX item types (matrix, cloze drop-down, bow-tie,
highlight, order) and unfolding case studies: a `@case` client record whose tabs update as the case unfolds, with each
item tagged with its clinical judgment step. N7's practice sessions mix fixed items with freshly generated dosage
problems (`src/generators.js`). The site runs no code. Storage prefix `nurslf`; site file
`nursing-learning-foundation.html`. All skills practice at home is noninvasive; doses are invented practice values;
the brief lists exactly which NCLEX facts lessons may state.

| Step | State |
| --- | --- |
| 1. Curriculum (`schools/nursing/work/curriculum.py`) and course files | done (Dec 5); the 30 reused courses revalidated with this school's validator (11 percent items given `unit: %`) |
| 2. Brief, review template, validated example lesson (`example_nursing_lesson.txt`, also N8 L03), rebranded app with the new item types, case studies and dosage generators | done (Dec 5) |
| 3. Write the 30 new courses (Claude writes all; see TEAM.md) | done (Dec 6) |
| 4. Independent review of each course | done (Dec 6): all 30 reviewed internally, with follow-up fixes; Codex and Grok second opinions welcome (see TEAM.md) |
| 5. Integrate and build | done (Dec 6): 10.0 MB, all 60 courses |
| 6. Test the page | done (Dec 6): 3,612 route visits at desktop and phone widths with 0 problems (after one fix), all 60 finals at 100% with the key, UI flow, Next Generation item and generator tests pass, privacy scan clean |
| 7. Publish (owner's yes first) | done (Dec 6, owner's yes: "Yes, publish and add to hub"): https://cbaird26.github.io/learning-foundation/nursing/; the Pages deployment succeeded |
| 8. Add to the hub | done (Dec 6): hub entry (teal, heart-and-plus glyph), README row and no-script fallback (twelve schools) |

How to continue step 3: for each course without 13 files, write it exactly as `schools/nursing/toolkit/BRIEF.md`
says, using `schools/nursing/toolkit/courses/<CODE>.json` and the example
`schools/nursing/toolkit/example_nursing_lesson.txt`, then run `python3 schools/nursing/toolkit/validate.py <CODE>`
until it reports 0 errors. N8 L03 is the example lesson and is already in place: keep it. `schools/nursing/work/WRITERS.md`
has the writer prompt, per-course notes and the log. Step 4 uses `schools/nursing/toolkit/REVIEW.md`; record each
review in `schools/nursing/work/review_log.txt`. Paths in the toolkit point at `/home/claude/nursing`; run
`python3 tools/relocate.py` if your checkout lives elsewhere.

<!-- nursing-course-table -->
| Course | Title | Files | Validates | Reviewed |
| --- | --- | --- | --- | --- |
| C4 | Anatomy and physiology I | 13/13 | yes | yes |
| C5 | Anatomy and physiology II | 13/13 | yes | yes |
| C6 | Microbiology for health professions | 13/13 | yes | yes |
| C7 | Human nutrition for health care | 13/13 | yes | yes |
| C8 | Human growth and development across the lifespan | 13/13 | yes | yes |
| C9 | Statistics for the health sciences | 13/13 | yes | yes |
| C10 | Writing and communication in health care | 13/13 | yes | yes |
| C11 | Medical terminology | 13/13 | yes | yes |
| N1 | Professional nursing: roles, ethics and law | 13/13 | yes | yes |
| N2 | Fundamentals of nursing practice | 13/13 | yes | yes |
| N3 | Health assessment across the lifespan | 13/13 | yes | yes |
| N4 | Pathophysiology | 13/13 | yes | yes |
| N5 | Pharmacology I: principles and cardiovascular, respiratory and autonomic drugs | 13/13 | yes | yes |
| N6 | Pharmacology II: anti-infective, endocrine, neurological, psychiatric and high-alert drugs | 13/13 | yes | yes |
| N7 | Dosage calculation and medication safety | 13/13 | yes | yes |
| N8 | Adult health I: perioperative, fluid, respiratory, cardiovascular and hematologic nursing | 13/13 | yes | yes |
| N9 | Adult health II: renal, gastrointestinal, endocrine, neurological, musculoskeletal and immune nursing | 13/13 | yes | yes |
| N10 | Adult health III: complex and critical care | 13/13 | yes | yes |
| N11 | Maternal-newborn nursing | 13/13 | yes | yes |
| N12 | Nursing care of children | 13/13 | yes | yes |
| N13 | Psychiatric-mental health nursing | 13/13 | yes | yes |
| N14 | Care of older adults and palliative care | 13/13 | yes | yes |
| N15 | Community and public health nursing | 13/13 | yes | yes |
| N16 | Evidence-based practice and nursing research | 13/13 | yes | yes |
| N17 | Leadership, management, quality and safety | 13/13 | yes | yes |
| N18 | Clinical judgment and prioritization | 13/13 | yes | yes |
| N19 | Transition to professional practice | 13/13 | yes | yes |
| P1 | NCLEX-RN review I: safe and effective care, health promotion and psychosocial integrity | 13/13 | yes | yes |
| P2 | NCLEX-RN review II: physiological integrity | 13/13 | yes | yes |
| P3 | NCLEX-RN review III: Next Generation NCLEX case studies and full practice exams | 13/13 | yes | yes |
<!-- /nursing-course-table -->

## Done: Accounting Learning Foundation (`schools/accounting`)

Accounting from kindergarten through the college business core and a complete accounting degree to the CPA Exam, with
CPA-style task-based simulations, unlimited journal-entry practice and Python in the page (owner's choices, Dec 6:
"CPA: Core plus all three Disciplines", "CPA-style simulations", "Unlimited journal-entry practice" and "Python in the
page", and "Claude writes all"; Codex and Grok give second-opinion reviews by pull request). 66 courses in six stages:
K–12 and the business core from the Finance school (K1–K10, J1–J10, H1–H16, C1–C5, plus Finance C7 as C6, corporate
finance I, and Finance C11 as C7, financial statement analysis), all 43 revalidated with 0 errors; and 23 new courses:
seventeen for the accounting degree (A1–A17: the accounting cycle lab, intermediate accounting I–III, advanced,
governmental and not-for-profit, cost management, information systems and controls, IT security and SOC engagements,
data analytics with Python, auditing I–II, three tax courses, business law and professional ethics) and six CPA Exam
reviews (P1–P6: FAR, AUD and REG, and the BAR, ISC and TCP Disciplines). The lesson format gains two item types,
`journal` (the learner chooses an account and types a debit or a credit on each line; order-insensitive grading with
partial feedback) and `table` (worksheet blanks with tolerances), alongside matrix, drop-down, highlight and order
items and `@case` simulations with exhibits in tabs that update as the task unfolds (the Nursing bow-tie and clinical
judgment steps are removed). Python runs in the page (Brython, as in ECE). A1's practice sessions mix fixed items with
freshly generated journal entries and worksheets for all twelve lessons (`src/generators.good.js`). The brief carries
verified 2026 federal tax amounts and One Big Beautiful Bill Act provisions, the CPA Exam facts (structure, scoring,
testing policy) and the licensure paths lessons may state. Storage prefix `acctlf`; site file
`accounting-learning-foundation.html`; home: hub folder `accounting/`, live at https://cbaird26.github.io/learning-foundation/accounting/.

| Step | State |
| --- | --- |
| 1. Curriculum (`schools/accounting/work/curriculum.py`) and course files | done (Dec 6); the 43 reused courses revalidated with this school's validator (0 errors) |
| 2. Brief, review template, validated example lesson (`example_accounting_lesson.txt`, also A2 L03), rebranded app with the journal and worksheet types, simulations, Python and journal-entry generators | done (Dec 6): generator tests (18,000 draws) and UI tests (38 checks, desktop and phone) pass |
| 3. Write the 23 new courses (Claude writes all; see TEAM.md) | done (Dec 7): all 23 written, each validates with 0 errors |
| 4. Independent review of each course | done (Dec 7): all 23 reviewed internally (322 fixes, plus 40 lead fixes of points the reviewers were unsure of); Codex and Grok second opinions welcome by pull request (see TEAM.md) |
| 5. Integrate and build | done (Dec 7): all 66 courses embedded (17.1 MB); matrix items become cards on phones |
| 6. Test the page | done (Dec 7): every new course's final, midterm and challenge and every reused final at 100% with the key; UI, generator and checker tests pass; 3,972 route visits at desktop and phone widths with 0 problems (after fixes to matrices on phones and four wide formulas) |
| 7. Publish (owner's yes first) | done (Dec 8, owner's yes: "Yes, publish and add to hub"): https://cbaird26.github.io/learning-foundation/accounting/; the Pages deployment succeeded |
| 8. Add to the hub | done (Dec 8): hub entry (taupe, ledger glyph), README row and no-script fallback (thirteen schools; the hub's counting words now run to twenty) |

How to continue step 3: for each course without 13 files, write it exactly as `schools/accounting/toolkit/BRIEF.md`
says, using `schools/accounting/toolkit/courses/<CODE>.json` and the example
`schools/accounting/toolkit/example_accounting_lesson.txt`, then run `python3 schools/accounting/toolkit/validate.py
<CODE>` until it reports 0 errors (courses with code items need Playwright's Chromium and run `scripts/pyworker.py`
once first to build `build/pyworker.js`). A2 L03 is the example lesson and is already in place: keep it.
`schools/accounting/work/WRITERS.md` has the writer prompt, per-course notes and the log. Step 4 uses
`schools/accounting/toolkit/REVIEW.md`; record each review in `schools/accounting/work/review_log.txt`. Paths in the
toolkit point at `/home/claude/accounting`; run `python3 tools/relocate.py` if your checkout lives elsewhere.

<!-- accounting-course-table -->
| Course | Title | Files | Validates | Reviewed |
| --- | --- | --- | --- | --- |
| A1 | The accounting cycle lab: from journal entries to financial statements | 13/13 | yes | yes |
| A2 | Intermediate accounting I | 13/13 | yes | yes |
| A3 | Intermediate accounting II | 13/13 | yes | yes |
| A4 | Intermediate accounting III | 13/13 | yes | yes |
| A5 | Advanced accounting | 13/13 | yes | yes |
| A6 | Governmental and not-for-profit accounting | 13/13 | yes | yes |
| A7 | Cost management and performance analysis | 13/13 | yes | yes |
| A8 | Accounting information systems and internal control | 13/13 | yes | yes |
| A9 | Information systems, security and SOC engagements | 13/13 | yes | yes |
| A10 | Data analytics for accounting with Python | 13/13 | yes | yes |
| A11 | Auditing and assurance I | 13/13 | yes | yes |
| A12 | Auditing and assurance II | 13/13 | yes | yes |
| A13 | Federal taxation of individuals | 13/13 | yes | yes |
| A14 | Federal taxation of entities and property transactions | 13/13 | yes | yes |
| A15 | Tax research, procedure and planning | 13/13 | yes | yes |
| A16 | Business law for accountants | 13/13 | yes | yes |
| A17 | Professional ethics and responsibilities | 13/13 | yes | yes |
| P1 | CPA Exam review: Financial Accounting and Reporting (FAR) | 13/13 | yes | yes |
| P2 | CPA Exam review: Auditing and Attestation (AUD) | 13/13 | yes | yes |
| P3 | CPA Exam review: Taxation and Regulation (REG) | 13/13 | yes | yes |
| P4 | CPA Exam review: Business Analysis and Reporting (BAR) | 13/13 | yes | yes |
| P5 | CPA Exam review: Information Systems and Controls (ISC) | 13/13 | yes | yes |
| P6 | CPA Exam review: Tax Compliance and Planning (TCP) | 13/13 | yes | yes |
<!-- /accounting-course-table -->

## Done: Psychology Learning Foundation (`schools/psychology`)

Psychology from kindergarten through a college degree in psychology and the doctoral foundations of health service
psychology to the EPPP, the licensing examination for psychologists, with research methods and statistics strong enough
for a research PhD (owner's choices, Dec 8: "EPPP plus research methods"; "Clinical case vignettes", "Statistics in
Python" and "Experiment simulators"; "Claude writes all"; Codex and Grok give second-opinion reviews by pull request).
70 courses in six stages: K–12 from the Neuroscience school (K1–K11, J1–J9, H1–H14); a psychology degree (C1–C16) that
reuses seven Neuroscience courses (introductory neuroscience as C4, cognitive psychology as C5, statistics and
experimental design as C6, sensation and perception as C11, learning and memory as C12, behavioral neuroscience as C13,
language and cognitive development as C14); doctoral foundations (G1–G17) that reuse Neuroscience P5 (research methods
and reproducibility, as G3) and C26 (computational cognitive modeling, as G16, an elective); and three EPPP reviews
(P1–P3). All 43 reused courses revalidated with this school's validator (0 errors); 27 new courses. Planned features:
clinical case vignettes as `@case` simulations, statistics in Python in the page with generated statistics practice,
and experiments the learner runs in the page (reaction time, Stroop, visual search, memory) and then analyzes. Storage
prefix `psychlf`; site file `psychology-learning-foundation.html`; planned home: hub folder `psychology/` (publishing
needs the owner's yes).

| Step | State |
| --- | --- |
| 1. Curriculum (`schools/psychology/work/curriculum.py`) and course files | done (Dec 8): 70 courses; the 43 reused courses revalidated with this school's validator (0 errors) |
| 2. Brief, review template, validated example lesson, rebranded app with case vignettes, statistics generators and experiment simulators | done (Dec 10): brief (`toolkit/BRIEF.md`, with the EPPP facts checked with ASPPB), review template, writer notes (`work/WRITERS.md`), the validated example lesson (`toolkit/example_psychology_lesson.txt`, also C10 L05), `psystats` in the in-page Python (checked against SciPy), the app rebrand (a psychology example in the Python page) the generated statistics practice for all twelve C2 lessons (`src/generators.good.js`; every answer rechecked against SciPy) and the Lab (`src/app_lab.js`: simple and choice reaction time, Stroop, visual search, digit span and free recall, with results, charts, Python export and the Python page's undo; an automated participant runs all six, in desktop and phone layouts) done |
| 3. Write the 27 new courses (Claude writes all; see TEAM.md) | done (Dec 11): all 27 new courses written and validating with 0 errors. Twenty writers started Dec 8; the account's 5-hour usage limit stopped fourteen partway, and fresh agents finished them from where they stopped on Dec 10 |
| 4. Independent review of each course | internal reviews done (Dec 11) for all 27: a separate reviewer per course (Claude, from `toolkit/REVIEW.md`) fixed what it was sure of, then the lead checked every item on its unsure list and fixed the real problems (counts in `work/review_log.txt`). Codex and Grok second-opinion reviews by pull request follow (TEAM.md) |
| 5. Integrate and build | done (Dec 11): `python3 scripts/build_site.py` gives `site/psychology-learning-foundation.html` (19.2 MB, 70 courses, 199 runnable code blocks); every course validates with 0 errors (the validator's person-first check had flagged "the bipolar cell", a retinal neuron, in C11 L05, which dropped that lesson from the build; the check now allows it) |
| 6. Test the page | done (Dec 11): the route test of every course (4,228 visits at desktop and phone width) found two reused pages with formulas too wide for a phone (H2 L11, the section formula; C6 L12 practice, the standard error of d), now display math (H2 and C6 retested: 148 visits, 0 problems; the same formulas may still be wide on the live Neuroscience page); every new course's final, midterm and challenge and every reused course's final graded 100% with the key; UI flow (a C1 quiz with a wrong answer, the error log, saved progress, C2 generated problems), the Lab (all six experiments, the Python export in CPython and in the page, phone layout), checker unit tests and generator tests (3000 seeds each, cross-checked with SciPy) all pass |
| 7. Publish (owner's yes first) | done (Dec 15, owner's yes: "Yes, publish and add to hub"): https://cbaird26.github.io/learning-foundation/psychology/ (hub folder `psychology/` with `index.html`, `README.md` and `THIRD-PARTY-NOTICES.md`); the Pages deployment succeeded |
| 8. Add to the hub | done (Dec 15): hub entry after Nursing (burnt orange `--c-psychology` #b4520e, dark #f2a463, a ψ glyph, key `psychlf`), README row ("Kindergarten to the EPPP", 70 courses) and no-script fallback and intro (fourteen schools). Codex and Grok second-opinion reviews by pull request can follow (TEAM.md) |

<!-- psychology-course-table -->
| Course | Title | Files | Validates | Reviewed |
| --- | --- | --- | --- | --- |
| C1 | Introduction to psychology | 13/13 | yes | yes |
| C2 | Statistics for the behavioral sciences | 13/13 | yes | yes |
| C3 | Research methods in psychology | 13/13 | yes | yes |
| C7 | Developmental psychology: the lifespan | 13/13 | yes | yes |
| C8 | Social psychology | 13/13 | yes | yes |
| C9 | Personality psychology | 13/13 | yes | yes |
| C10 | Abnormal psychology | 13/13 | yes | yes |
| C15 | Psychological testing and measurement | 13/13 | yes | yes |
| C16 | History and systems of psychology | 13/13 | yes | yes |
| G1 | Advanced statistics I: the general linear model | 13/13 | yes | yes |
| G2 | Advanced statistics II: multilevel, latent-variable and meta-analytic methods | 13/13 | yes | yes |
| G4 | Psychometrics and test construction | 13/13 | yes | yes |
| G5 | Assessment I: cognitive, intellectual and neuropsychological assessment | 13/13 | yes | yes |
| G6 | Assessment II: personality assessment, clinical interviewing and diagnosis | 13/13 | yes | yes |
| G7 | Adult psychopathology | 13/13 | yes | yes |
| G8 | Child and adolescent psychopathology | 13/13 | yes | yes |
| G9 | Evidence-based interventions I: behavioral and cognitive-behavioral therapies | 13/13 | yes | yes |
| G10 | Evidence-based interventions II: psychodynamic, humanistic, family, group and prevention approaches | 13/13 | yes | yes |
| G11 | Biological bases of behavior and psychopharmacology | 13/13 | yes | yes |
| G12 | Social and cultural bases of behavior and multicultural practice | 13/13 | yes | yes |
| G13 | Ethics, law and professional practice in psychology | 13/13 | yes | yes |
| G14 | Supervision, consultation and interprofessional practice | 13/13 | yes | yes |
| G15 | Integrative case conference: formulation, risk and treatment planning | 13/13 | yes | yes |
| G17 | Research apprenticeship: from question to dissertation | 13/13 | yes | yes |
| P1 | EPPP review I: biological, cognitive-affective and social-cultural bases, and lifespan development | 13/13 | yes | yes |
| P2 | EPPP review II: assessment, diagnosis, intervention, prevention and supervision | 13/13 | yes | yes |
| P3 | EPPP review III: research, statistics, ethics and professional practice, with full practice exams | 13/13 | yes | yes |
<!-- /psychology-course-table -->

## Done: Public health and epidemiology Learning Foundation (`schools/publichealth`)

Public health from kindergarten through an undergraduate degree and the MPH core to the CPH exam (the Certified in
Public Health examination), with an epidemiology track strong enough for PhD study: advanced epidemiologic methods,
causal inference and infectious-disease modeling (owner's choices, Dec 15: "MPH plus epidemiology PhD prep"; features
"Outbreak simulator", "Biostatistics in Python", "Outbreak and policy case studies" and "Data dashboards to explore";
"Claude writes all", with Codex and Grok giving second-opinion reviews by pull request).

| Step | State |
| --- | --- |
| 0. Current CPH exam and MPH competency facts from primary sources | done (Dec 15): NBPHE (handbook, FAQ and the current content outline, whose tenth domain is now named Health Outcomes and Population Perspectives), CEPH (2024 criteria; a revision is under way), WHO (IHR amendments in force Sept 19, 2025; Pandemic Agreement adopted May 2025, its PABS annex still in negotiation), CDC (U.S. withdrawal from WHO completed Jan 22, 2026) and PAHO (U.S. measles elimination status lost, Nov 2026); recorded in `toolkit/BRIEF.md` |
| 1. Curriculum and course files | done (Dec 15): `work/curriculum.py`, 77 courses: K-12 from Psychology (34), C2-C7 and C14-C17 from Medicine, Nursing, AI and Mathematics, M11 (Health economics, from Economics), M12 (Causal inference and experimentation, from AI), E3 and E6 (Psychology G1 and G2); 29 new; all 48 reused courses revalidated (0 errors) after removing Nursing's NCLEX tags and turning one Nursing bowtie item (C6 L12) into a matrix item |
| 2. Brief, review template, validated example lesson, rebranded app with outbreak simulator, case studies and dashboards | done (Dec 17): brief, review template, writer notes and example lesson (Dec 15); `phstats` checked against SciPy; the outbreak simulator (`src/app_sim.js`: SIR and SEIR by Runge-Kutta, vaccination, distancing, stochastic Gillespie runs; five presets; keep-a-run comparison; Copy as Python, whose output matches the page's numbers in CPython) and three dashboards on invented data (`src/app_dash.js`, data from `work/dashdata/make_dash_data.py`: Riverbend County crude and age-adjusted rates with exact and normal intervals, rate ratios and trends; weekly surveillance against a mean + 2 SD baseline; a harvest-supper outbreak with epidemic curve, attack rates, risk ratios and Mantel-Haenszel stratification), all tested in light, dark and phone layouts and checked against Python and SciPy; fresh-problem generators for all 12 lessons of M1 (`src/generators.good.js`, replacing the Psychology C2 generators that would otherwise have attached to the reused C2), tested on 24,000 draws and checked against SciPy; `publish/README.md` written; the hub entry script prepared and tried on a copy |
| 3. Write the new courses (Claude writes all) | done (Dec 17): all 29 written, each 0 errors on the validator. On Dec 16 all twelve running writers stopped at a usage limit and resumed on Dec 17 with their files intact |
| 4. Independent review of each course | done (Dec 17): internal Claude reviews (toolkit/REVIEW.md) of all 29 new courses, 370 reviewer fixes (work/review_log.txt), plus about 25 lead fixes after checking the facts each writer flagged (work/review_notes.txt): the 2020 essential services grouping, CDC's 2024 evaluation framework (and the web page's new name for its equity action), the 2020 Census urban definition, P3 no longer promising a site-supplied full-length exam, and consistent intervals and case data. Codex and Grok second-opinion reviews by pull request can follow (TEAM.md) |
| 5. Integrate and build | done (Dec 17): all 77 courses validate with 0 errors; `site/public-health-learning-foundation.html` built (20.1 MB, 77 courses, 186 runnable code blocks) |
| 6. Test the page | done (Dec 17): route test of every course at desktop and phone width (4,654 visits, then 274 more on the final build after the last fixes) with 0 problems, after one app fix (long inline formulas now scroll inside their own box instead of widening the page on phones); every new course's final, midterm and challenge and every reused course's final graded 100% with the key; interface flow (quiz, error log, storage, pages, M1 generated problems) passes; the simulator and dashboard numbers match Python and SciPy; privacy scan of the page, README and notices clean |
| 7. Publish (owner's yes first) | done (Dec 17, owner's yes: "Yes, publish and add to hub"): https://cbaird26.github.io/learning-foundation/public-health/ (hub folder `public-health/` with `index.html`, `README.md` and `THIRD-PARTY-NOTICES.md`); the Pages deployment succeeded; checked live in a browser (lessons, generated practice, a midterm, the simulator, the three dashboards and the Python page render with no errors, and the Python example runs) |
| 8. Add to the hub | done (Dec 17): hub entry after Psychology (crimson `--c-publichealth` #b3264f, dark #f28aa5, a people glyph, key `phlf`), README row ("Kindergarten to the CPH exam", 77 courses) and no-script fallback and intro (fifteen schools), checked live. Codex and Grok second-opinion reviews by pull request can follow (TEAM.md) |

<!-- publichealth-course-table -->
| Course | Title | Files | Validates | Reviewed |
| --- | --- | --- | --- | --- |
| C1 | Introduction to public health | 13/13 | yes | yes |
| C8 | Introduction to epidemiology | 13/13 | yes | yes |
| C9 | Health, behavior and society | 13/13 | yes | yes |
| C10 | Environmental and occupational health | 13/13 | yes | yes |
| C11 | Global health | 13/13 | yes | yes |
| C12 | Health systems and health policy | 13/13 | yes | yes |
| C13 | Research methods in public health | 13/13 | yes | yes |
| M1 | Biostatistics for public health | 13/13 | yes | yes |
| M2 | Epidemiologic methods | 13/13 | yes | yes |
| M3 | Public health surveillance, data and informatics | 13/13 | yes | yes |
| M4 | Infectious disease epidemiology and outbreak investigation | 13/13 | yes | yes |
| M5 | Chronic disease, injury and mental health: epidemiology and prevention | 13/13 | yes | yes |
| M6 | Population health and health equity | 13/13 | yes | yes |
| M7 | Program planning and evaluation | 13/13 | yes | yes |
| M8 | Leadership, management and budgeting in public health | 13/13 | yes | yes |
| M9 | Health policy, law and ethics | 13/13 | yes | yes |
| M10 | Communication and community engagement | 13/13 | yes | yes |
| M13 | Applied practice and integrative learning experience | 13/13 | yes | yes |
| E1 | Advanced epidemiologic methods: design, bias and bias analysis | 13/13 | yes | yes |
| E2 | Causal inference in epidemiology | 13/13 | yes | yes |
| E4 | Generalized linear models for health data | 13/13 | yes | yes |
| E5 | Survival analysis | 13/13 | yes | yes |
| E7 | Infectious disease dynamics and modeling | 13/13 | yes | yes |
| E8 | Clinical epidemiology: trials, screening and diagnostic research | 13/13 | yes | yes |
| E9 | Social and life-course epidemiology | 13/13 | yes | yes |
| E10 | Research apprenticeship and qualifying exams in epidemiology | 13/13 | yes | yes |
| P1 | CPH review I: data and analytics, disease and injury prevention, and program planning and evaluation | 13/13 | yes | yes |
| P2 | CPH review II: population health, community engagement, communication, policy, and law and ethics | 13/13 | yes | yes |
| P3 | CPH review III: leadership and management, with full practice exams | 13/13 | yes | yes |
<!-- /publichealth-course-table -->

## Done: Actuarial science Learning Foundation (`schools/actuarial`)

Actuarial science from kindergarten through a college degree to every exam of the Society of Actuaries' ASA (Exams P,
FM, FAM, SRM and PA, one of ALTAM or ASTAM, and ATPA) and the VEE subjects (economics, accounting and finance,
mathematical statistics); Exams P and FM also count as the Casualty Actuarial Society's Exams 1 and 2 (owner's choices,
Dec 17: "All ASA exams"; features "Fresh exam-style problems", "Interest and annuity tools", "Python for actuarial
models" and "Life table and loss explorers"; "Claude writes all", with Codex and Grok giving second-opinion reviews by
pull request).

| Step | State |
| --- | --- |
| 0. Current ASA exam facts from primary sources | done (Dec 17): SOA pages and the current syllabi (Exam P January 2027, FM February 2027, FAM February 2027, SRM January 2027, PA April 2027, ALTAM and ASTAM fall 2026), the ASA requirements, VEE, the e-learning modules, FAP, ATPA, the allowed calculators, the Code of Professional Conduct and the CAS's Exams 1 and 2; the SOA board's June 2026 decision to study optimizing the ASA pathway (nothing decided); recorded in `toolkit/BRIEF.md` |
| 1. Curriculum and course files | done (Dec 17): `work/curriculum.py`, 66 courses: K-12 from Accounting (36, the finance line with money math, financial literacy, personal finance and economics), calculus II, multivariable calculus and linear algebra from Mathematics, microeconomics, macroeconomics, financial accounting and corporate finance from Accounting (the VEE subjects), investments, derivatives and risk management from Finance, data science from AI; 19 new (C1, C5, C6, C7, C16, A1-A8, P1-P6); all 47 reused courses revalidated with 0 errors |
| 2. Brief, review template, validated example lesson, rebranded app with interest and annuity tools, life table and loss explorers, fresh exam-style problems and actuarial Python | done (Dec 18): the in-page `actuarial` Python module (checked against SciPy, NumPy, scikit-learn and published SULT values; identical in the browser), the writer brief, review template, writer notes and example lesson; the rebranded app with interest and annuity tools and life table and loss explorers (all checked against the module, each with "copy as Python"); and fresh exam-style problems for every lesson of C5, C7, A1 and A2 (48 generators, 233 kinds, built from `src/gen/` by `scripts/build_generators.py`): each passes a 2,000-seed test (keys graded right, also when rounded as asked; near misses wrong; sensible tolerances; balanced math and escaped money; KaTeX renders; five distinct, well-separated choices) and an independent Python cross-check of 24,240 values from the items' inputs (0 mismatches); a wording review of every kind then fixed about 250 wording, notation and assumption slips (no key was wrong) and replaced two weak distractor sets, and both checks were rerun (0 failures, 0 mismatches) |
| 3. Write the new courses (Claude writes all) | done (Dec 18): all 19 written and validated with 0 errors (2,235 lesson items in all); the validator's leftover rule requiring a case in every exam-review lesson (from the CPH reviews) was removed, so later review lessons use standalone exam-style items |
| 4. Independent review of each course | done (Dec 18): Claude reviews (toolkit/REVIEW.md) of all 19 new courses (215 fixes; work/review_log.txt); lead fixes after checking the facts writers and reviewers flagged (work/review_notes.txt): the Code of Professional Conduct's precepts with their real numbers (checked against the SOA's copy of the Code), VEE timing (from the SOA's VEE FAQ), the ASOPs' term "deviation" (ASOP No. 1), tighter table tolerances, a consistent trend period in an A2 case, the chi-square degrees of freedom when parameters come from ungrouped data, leveraging under inflation, and the effect of recovery in a multiple state model. Codex and Grok second-opinion reviews follow (TEAM.md) |
| 5. Integrate and build | done (Dec 18): all 66 courses validate with 0 errors (6,197 items, code items checked in CPython and in the browser); the page builds to 17.2 MB with 66 courses, 116 runnable code blocks and the 48 generators |
| 6. Test the page | done (Dec 18): every final, midterm and course challenge of the 19 new courses taken with its answer key in the browser and graded right (two first-run misses were faults in the test script, now fixed); the interface test passes (a wrong quiz answer is graded and logged, progress and the error log persist across reloads, the generated problems of C5, C7, A1 and A2 appear in every lesson and are graded right with their keys); every tool and explorer matches the Python module and its copied Python runs and prints what the page shows; privacy scan clean; the route test visited every route of all 66 courses at desktop and phone width (3,992 visits: no page, view or formula errors and no sideways overflow) |
| 7. Publish (owner's yes first) | done (Dec 18): with the owner's yes ("Yes, publish and add to hub"), committed to the hub repository `learning-foundation` as folder `actuarial-science/` (index.html identical to the tested build, README.md, THIRD-PARTY-NOTICES.md); the Pages deployment succeeded; live at https://cbaird26.github.io/learning-foundation/actuarial-science/ (title and pages checked live: 24 routes with no page or formula errors and no overflow; the generators present; Python runs with the actuarial module and prints the expected values) |
| 8. Add to the hub | done (Dec 18): listed on the hub after Accounting (color `--c-actuarial` #7a5f00, dark #e3c04a; a survival-curve glyph named `survival`; key `aslf`), with a README row and the no-script list; the hub now says "Sixteen self-study schools" (checked live: 16 cards, the card links to the school) |

<!-- actuarial-course-table -->
| Course | Title | Files | Validates | Reviewed |
| --- | --- | --- | --- | --- |
| C1 | Introduction to actuarial science | 13/13 | yes | yes |
| C5 | Probability for risk and insurance | 13/13 | yes | yes |
| C6 | Mathematical statistics | 13/13 | yes | yes |
| C7 | Theory of interest | 13/13 | yes | yes |
| C16 | Actuarial modeling in Python | 13/13 | yes | yes |
| A1 | Long-term actuarial mathematics: survival models, insurance, annuities, premiums and policy values | 13/13 | yes | yes |
| A2 | Short-term actuarial mathematics: loss models, credibility, pricing and reserving | 13/13 | yes | yes |
| A3 | Statistics for risk modeling | 13/13 | yes | yes |
| A4 | Predictive analytics | 13/13 | yes | yes |
| A5 | Advanced long-term actuarial mathematics | 13/13 | yes | yes |
| A6 | Advanced short-term actuarial mathematics | 13/13 | yes | yes |
| A7 | Advanced topics in predictive analytics | 13/13 | yes | yes |
| A8 | Actuarial practice and professionalism | 13/13 | yes | yes |
| P1 | Exam P review | 13/13 | yes | yes |
| P2 | Exam FM review | 13/13 | yes | yes |
| P3 | Exam FAM review | 13/13 | yes | yes |
| P4 | Exam SRM review | 13/13 | yes | yes |
| P5 | ALTAM and ASTAM review: the written-answer exams | 13/13 | yes | yes |
| P6 | Exam PA review | 13/13 | yes | yes |
<!-- /actuarial-course-table -->

## Done: Architecture Learning Foundation (`schools/architecture`)

A school of architecture from kindergarten through a professional degree of the kind the National Architectural
Accrediting Board (NAAB) accredits (design studios, history and theory, structures, building systems and science,
materials and assemblies, codes and accessibility, site and urban design, construction documents and specifications,
digital design and professional practice) to review courses for all six divisions of NCARB's Architect Registration
Examination (ARE 5.0: Practice Management, Project Management, Programming & Analysis, Project Planning & Design,
Project Development & Documentation, Construction & Evaluation). Owner's choices, Dec 18: "Degree plus all six ARE
divisions"; features "Fresh ARE-style problems", "Structures and building science tools", "Drawing-based hotspot
questions" and "Python for building performance"; "Claude writes all", with Codex and Grok giving second-opinion reviews
by pull request.

| Step | State |
| --- | --- |
| 0. Current ARE, AXP and licensure facts from primary sources | done (Dec 18): NCARB's ARE 5.0 Guidelines (June 2026) and ARE booklet (April 2026): six divisions (Practice Management 65 items, 2 h 40 min; Project Management, Programming & Analysis and Construction & Evaluation 75 items, 3 h each; Project Planning & Design and Project Development & Documentation 100 items, 4 h 5 min each; 19 h 50 min in all), section weights, case studies in every division, item types (multiple choice, check-all-that-apply, hotspot), on-screen calculator and reference formulas, pass/fail scoring, 60-day retakes and three attempts a year, the April 27, 2026 objective update; NCARB's Pathways to Practice (ARE 6.0 and AXP 2.0 late 2028 or early 2029 at the earliest; passed ARE 5.0 divisions stay valid); AXP (3,740 hours in six areas; settings A and O); licensure (55 jurisdictions; education, experience, examination); NAAB's 2020 Conditions (rev. 2024): degree types and the program and student criteria |
| 1. Curriculum and course files | done (Dec 18): `work/curriculum.py`, 65 courses: K-12 and physics I from Electrical and computer engineering (35: the math, science, reading and writing, history and Python line, with ECE's physics I as C2); 30 new: K12 Drawing and building, J10 Design and drawing 6-8, H15 Architectural drawing and design, H16 Art and architecture through history, the degree C1 and C3-C21 (introduction to architecture, drawing and representation, three design studios and a comprehensive studio, two history and theory courses, two structures courses, materials and construction, two environmental systems courses, site and urban design, codes and accessibility, construction documents, digital design in Python, sustainable design, professional practice, project management) and P1-P6 (one review for each ARE division); all 35 reused courses revalidated with 0 errors (2,944 items); catalog built (65 course files) |
| 2. Brief, review template, validated example lesson, rebranded app with structures and building science tools, drawing-based hotspot questions, fresh ARE-style problems and building Python | in progress (Dec 19): done: the drawing language (toolkit/drawfmt.py; ```drawing blocks become figures drawn by src/app_draw.js as SVG with architectural line weights and material hatches, in light and dark themes) and the hotspot item type (graded by the region a click falls in, the same hit test in checker.js and drawfmt.py; the validator checks that answers can be clicked, that wrong regions grade wrong and that no clickable shape sits inside an answer; a keyboard crosshair); the in-page `building` Python module (src/building.py), checked against closed forms, virtual work, hand-solved trusses and independent sun-vector math (0 failures) and identical in the browser (194 values); the writer brief, review template, writer prompts and a validated example lesson (C10 week 7); the app rebranded for architecture with six structures and building science tools (beam, column, wall assembly, heat loss, sun and shading, daylight and lighting), each matching its copied Python on 16 test cases; the framework for fresh ARE-style problems (src/gen/head.js: num, table, four-choice mc and hotspot builders, figures, drawing helpers, beam, dew point and sun ports) with its tools in `gen/` (gen_test.js checks 2,000 seeds of every generator: grading, tolerances, rounding, KaTeX, four-choice mc, hotspot rules; gen_dump.js, gen_drawcheck.py, figshot.py, a passing example generator and the writer spec gen_template.txt). the UI flow test passes (19 checks, including quizzes finished with hotspot misses that reach the error log by real clicks). Generators: C12 done (12 generators, 85 kinds; 2,000-seed test, 595 drawings with 0 problems, 5,257 values cross-checked in Python with 0 mismatches, rechecked by the lead) and in wording review; C14 done (12 generators, 62 kinds; 700 drawings with 0 problems, 6,538 values cross-checked with 0 mismatches, rechecked by the lead) and in wording review; C7 done (12 generators, 74 kinds; 2,664 drawings with 0 problems, 6,464 values cross-checked with 0 mismatches) and C10 done (12 generators, about 75 kinds; 1,381 drawings, 6,685 values, 0 mismatches), both rechecked by the lead and in wording review. C12's wording review is done (about 55 fixes, no key changed) C14's (about 40 fixes; one rule now rejects draws whose sprinkler reduction contradicted the table) C10's (about 45 fixes, no key changed) and C7's (about 45 fixes; a lead fix removed a claim that the column problems buckle elastically, and those kinds now keep their share); every check rerun by the lead. All four parts are final and built into src/generators.good.js. All 48 generators pass together (2,000 seeds each) and are built into src/generators.good.js. The publish README is written (publish/README.md) |
| 3. Write the new courses (Claude writes all) | done (Dec 20): all 30 new courses written with 0 validator errors (K12, J10, H15, H16, C1, C3-C21, P1-P6; C2 is reused) |
| 4. Independent review of each course | done (Dec 20): all 30 new courses reviewed by a second Claude agent, each followed by lead fact checks logged in work/review_notes.txt (K12 14 fixes, C7 30, C4 21, C1 20, C11 15, C16 31, C3 35, C5 10, C14 20, C6 21, C10 16, C12 19, C8 20, C15 38, C9 36, C17 38, C13 39, C18 51, C19 17, C20 21, J10 21, C21 21, H16 21, H15 24, P1 17, P2 16, P3 13, P4 22, P5 17, P6 17: 701 reviewer fixes). Lead checks corrected, among others, C9's door-swing rule to the 2010 ADA Standards (603.2.3; the brief now lists it), C21's order of precedence among contract documents, P3's order of programming steps, P4's turning circle drawn over a water closet, P5's invisible sealant hotspot and P6's initial decision maker. All 30 are listed in TEAM.md as ready for Codex and Grok second-opinion reviews |
| 5. Integrate and build | done (Dec 20): all 65 courses revalidated together (0 errors, 0 warnings) and built into one self-contained page (site/architecture-learning-foundation.html, 18.1 MB: 65 courses, 780 lessons, the 48 generators, the drawing renderer, the in-page `building` Python module and the tools; 139 code blocks run in the page); every course in the page compared with its source after the build: all 65 match |
| 6. Test the page | done (Dec 20): route test of all 65 courses at desktop and phone width: 3,984 visits, 1 problem (long inline code widening a phone page in C21 week 11; fixed for every page by letting inline code wrap), 0 after the fix; every new course's final, midterm and challenge taken with the key in the browser: all graded right (30 finals 15/15, 30 challenges 13/13, every midterm without a problem); the UI flow test passes 27 of 27 (branding, quizzes finished with hotspot misses that reach the error log, saved progress, the courses and path pages, every tool page, and generated problems in every lesson of C7, C10, C12 and C14 graded right with the key; no page errors); privacy scan of the built site: only third-party library authors' and invented example emails. A last comparison of the page with its sources found that C9's project review guide in the page predated a lead fix (the door-swing rule); the page was rebuilt, the only change in it is that sentence, all 65 courses now match their sources, and C9's route test passes again (88 visits, 0 problems) |
| 7. Publish (owner's yes first) | done (Dec 20): with the owner's yes ("Yes, publish and add to hub"), committed to the hub repository `learning-foundation` as folder `architecture/` (index.html identical to the tested build, README.md, THIRD-PARTY-NOTICES.md; commit 04e4b88); the Pages deployment succeeded on that commit; live at https://cbaird26.github.io/learning-foundation/architecture/ (checked by fetching it: the page loads with its heading and no-script description; no browser could be reached from this session, so the page was looked at instead by rendering the published file itself in headless Chromium, which is the same file GitHub Pages serves: the home page, a lesson with a drawing in dark mode, and the courses page at 390 px all render correctly, with no page errors and no horizontal overflow. Checked Dec 20. The one thing that render cannot show is the webfonts, which this environment cannot fetch; the page asks for Atkinson Hyperlegible, Source Serif 4 and JetBrains Mono and falls back sensibly without them) |
| 8. Add to the hub | done (Dec 20): listed on the hub after AI (color `--c-architecture` #826496, dark #e6b4ff; a house glyph named `house`; key `archlf`), with a README row and the no-script list; the hub now says "Seventeen self-study schools" (checked live by fetching the hub: the intro says seventeen and the no-script list names all seventeen schools, Architecture after AI) |

<!-- architecture-course-table -->
| Course | Title | Files | Validates | Reviewed |
| --- | --- | --- | --- | --- |
| K12 | Drawing and building: shapes, maps, models and the places we use | 13/13 | yes | yes |
| J10 | Design and drawing 6–8: sketching, perspective, scale models and the built environment | 13/13 | yes | yes |
| H15 | Architectural drawing and design: drafting, CAD concepts and a first studio | 13/13 | yes | yes |
| H16 | Art and architecture through history: a visual survey | 13/13 | yes | yes |
| C1 | Introduction to architecture: the profession, design thinking and the path to licensure | 13/13 | yes | yes |
| C3 | Architectural drawing and representation: orthographic, axonometric, perspective and diagrams | 13/13 | yes | yes |
| C4 | Design studio I: space, form and order | 13/13 | yes | yes |
| C5 | History of architecture I: from the ancient world to 1750 | 13/13 | yes | yes |
| C6 | History of architecture II: 1750 to the present, and architectural theory | 13/13 | yes | yes |
| C7 | Structures I: statics and strength of materials | 13/13 | yes | yes |
| C8 | Building materials and construction methods | 13/13 | yes | yes |
| C9 | Design studio II: site, program and the small building | 13/13 | yes | yes |
| C10 | Environmental systems I: climate, comfort and building science | 13/13 | yes | yes |
| C11 | Structures II: wood, steel and concrete systems, lateral loads and foundations | 13/13 | yes | yes |
| C12 | Environmental systems II: mechanical, plumbing, fire protection, electrical, lighting and acoustics | 13/13 | yes | yes |
| C13 | Site planning, landscape and urban design | 13/13 | yes | yes |
| C14 | Codes, life safety and accessibility | 13/13 | yes | yes |
| C15 | Design studio III: housing and the urban block | 13/13 | yes | yes |
| C16 | Construction documents, specifications and detailing | 13/13 | yes | yes |
| C17 | Digital design and building performance in Python | 13/13 | yes | yes |
| C18 | Sustainable design and climate action | 13/13 | yes | yes |
| C19 | Comprehensive design studio: integrating structure, envelope, systems and code | 13/13 | yes | yes |
| C20 | Professional practice: the firm, ethics, law and business | 13/13 | yes | yes |
| C21 | Project management and delivery: contracts, schedules, budgets and construction administration | 13/13 | yes | yes |
| P1 | ARE review: Practice Management | 13/13 | yes | yes |
| P2 | ARE review: Project Management | 13/13 | yes | yes |
| P3 | ARE review: Programming & Analysis | 13/13 | yes | yes |
| P4 | ARE review: Project Planning & Design | 13/13 | yes | yes |
| P5 | ARE review: Project Development & Documentation | 13/13 | yes | yes |
| P6 | ARE review: Construction & Evaluation | 13/13 | yes | yes |
<!-- /architecture-course-table -->

## Done: Pharmacy Learning Foundation (`schools/pharmacy`)

A school of pharmacy from kindergarten through a Doctor of Pharmacy (PharmD) degree of the kind the Accreditation
Council for Pharmacy Education (ACPE) accredits, to review courses for the North American Pharmacist Licensure
Examination (NAPLEX) and the Multistate Pharmacy Jurisprudence Examination (MPJE). Owner's choices, Dec 20: "Pharmacy"
(from pharmacy, physician assistant, dentistry and veterinary medicine); features "Fresh exam-style problems",
"Calculation tools", "Case studies" and "Python in the page"; "Claude writes all", with Codex and Grok giving
second-opinion reviews by pull request.

| Step | State |
| --- | --- |
| 0. Current NAPLEX, MPJE, licensure and PharmD accreditation facts from primary sources | done (Dec 20): NABP's NAPLEX Content Outline (effective May 1, 2025, replacing the 2021 competency statements): five domains (Foundational Knowledge for Pharmacy Practice 25%, Medication Use Process 25%, Person-Centered Assessment and Treatment Planning 40%, Professional Practice 5%, Pharmacy Management and Leadership 5%, of about 200 scored questions); the NAPLEX (Candidate Application Bulletin, March 2026): 225 questions (200 scored, 25 pretest) in 6 hours on a fixed computer form (6 h 45 min appointment, two optional 10-minute breaks), most questions scenario-based with a patient profile or record, item formats multiple choice, multiple response and fill in the blank, an on-screen calculator (scientific or five-function), answered in order with no going back; pass-or-fail results (a performance report by area after a fail); retakes after 45 days, at most 3 attempts in 12 months and 5 in all; the MPJE (Bulletin, June 2026): 120 questions (100 scored) in 2.5 hours, adaptive, selected response, state-specific, no calculator needed; current competency statements (Licensure/Personnel 22%, Pharmacist Practice 33%, Dispensing Requirements 24%, Pharmacy Operations 21%) and a new MPJE Content Outline for exams from March 1, 2027 (Pharmacy and Pharmacist Practice 30%, Medication Use Process 30%, Regulatory Authority and Legal Obligations 20%, Pharmacy Operations 20%); retakes after 30 days, 5 attempts per jurisdiction; the Uniform MPJE (UMPJE): launched April 1, 2026 in six early-adopter states (Arizona, Iowa, Kansas, North Carolina, Ohio, Rhode Island) and from June 1, 2026 in other participating states; 120 questions (100 scored) in 2.5 hours, three-option single-answer items, uniform principles of state law plus applicable federal law, the same four domains and weights as the new MPJE outline; a pass is accepted by participating jurisdictions; boards may keep their state MPJE; ACPE Standards 2025 (effective July 1, 2025): seven standards, Appendix 1's required didactic content in the biomedical, pharmaceutical, social/administrative/behavioral and clinical sciences, at least 300 hours of introductory practice experiences (IPPEs) and at least 36 weeks (1,440 hours) of advanced practice experiences (APPEs) including community, ambulatory care, hospital or health-system and inpatient adult care; ACPE stopped requiring the PCOA in 2022; the PCAT was retired on January 10, 2024 |
| 1. Curriculum and course files | done (Dec 20): `work/curriculum.py`, 82 courses: 50 reused (K-12 with the Python line from Architecture, 34; pre-pharmacy C1–C14 from Public health, Neuroscience, Medicine and Nursing: general biology I and II, general chemistry I and II, organic chemistry I and II, physics I for the life sciences, biochemistry, genetics, anatomy and physiology I and II, microbiology, statistics for the health sciences, and psychology and sociology for health care; Medicine's immunology and general pathology as D4 and D5) and 32 new: D1–D3 and D6–D16 (introduction to pharmacy, pharmaceutical calculations, physical pharmacy and dosage forms, principles of pharmacology, medicinal chemistry, self-care, the patient care process with immunization, biopharmaceutics and pharmacokinetics, compounding, drug information and biostatistics, clinical pharmacokinetics and pharmacogenomics, informatics in Python, law and ethics, and management, medication safety and pharmacoeconomics), T1–T12 pharmacotherapy by body system, E1–E2 advanced practice (community and ambulatory care; hospital and acute care) and P1–P4 licensure reviews (three for the NAPLEX's five domains, one for the MPJE and UMPJE); all 50 reused courses revalidated with 0 errors (4,306 items; one phrase in D5 changed to person-first language); catalog built (82 course files); a free primary reading verified online for every new course. The workspace started as a copy of Architecture's (its app already has case studies, Python, tools and the generator framework); step 2 replaces the architecture-specific parts |
| 2. Brief, review template, validated example lesson, rebranded app with calculation tools, case studies, fresh exam-style problems and pharmacy Python | done (Dec 20): the in-page `pharmacy` Python module (src/pharmacy.py, 131 functions), checked against closed forms, numerical integration, simulation and worked examples (tests/pharmacy_check.py: 209 checks, 0 failures) and identical in the browser (tests/pharmacy_browser.py: 159 calls, 0 differences); the app rebranded for pharmacy (title, masthead, lede, storage prefix rxlf, accent colors #6e2d51 light and #ffd4e3 dark chosen at least 10 OKLab units from every other school's in both themes, study method, path to licensure, starting points, tutor, Python page) with seven pharmacy calculation tools (doses and quantities; concentration, dilution and alligation; infusion and intravenous rates; electrolytes, osmolarity and isotonicity; kidney function and body size; pharmacokinetics; trial and test statistics), each checked against the Python module in a real browser (tests/tools_test.py: 44 runs, 226 values, 0 problems); the writer brief (toolkit/BRIEF.md) and reviewer prompt (toolkit/REVIEW.md) rewritten for pharmacy; the validator retuned (patient cases with Pharmacists' Patient Care Process steps, course-level case and calculation requirements by profile, checks for the error-prone abbreviations that spare laboratory units and chemistry, hotspots and drawings refused); a validated example lesson (toolkit/example_pharmacy_lesson.txt, in place as D13 week 4); the generator framework rewritten for pharmacy (src/gen/head.js with the body-size, kidney-function, concentration, electrolyte, infusion, pharmacokinetic, physical-pharmacy and statistics helpers, and invented patients and pharmacies) with its test harness; the first generator part written and final: D2 Pharmaceutical calculations, 12 generators and 36 kinds, passing 2,000 seeds each (24,000 items: every key graded right, near misses graded wrong, tolerances sound, TeX rendering, four distinct mc choices) and cross-checked in Python from the metadata alone (gen/gen_xcheck_d2.py: 4,800 items, 0 mismatches; one draw that landed exactly on a half drop a minute is now rejected, because JavaScript and Python round halves differently); writer prompts for all 32 new courses (work/make_prompts.py). Still to do in step 2: the generator parts for D10, D13 and P1 |
| 3. Write the new courses (Claude writes all) | done (Dec 21): all 32 new courses are written and validate with 0 errors and 0 warnings (D1 to D3, D6 to D16, T1 to T12, E1, E2, P1 to P4; D4, D5 and the K-12 and pre-pharmacy courses are reused), so the school is 82 courses. Each course is twelve lesson files and a project under `content/<CODE>/`, written by one agent from `work/prompts/<CODE>.txt`, which `work/make_prompts.py` builds from the brief, the course file and the list of faults reviews find most often. What the next lead should know about how it went: a usage limit stopped the writers twice and their saved state did not come back, so each was replaced by a new writer told what was on disk (nothing written was lost, because every lesson is its own file); rules settled during the writing reached writers late, because they were first written where only reviewers read them, and six courses arrived with a fault the brief could have prevented; and the last course written, the law review P4, found two places where the earlier law course D15 had gone out of date (the DEA Form 222 has twenty lines; the telemedicine special registration became a final rule on 2 December 2026), both corrected. The full account is in `work/review_notes.txt`, and the long version of this row is kept in `work/status_history.md` |
| 4. Independent review of each course | done (Dec 21): all 32 new courses reviewed by a different agent from the writer, each from a prompt that `work/make_review_prompts.py` builds from the review guide and the writer's own reported doubts; the reviewer recomputes every number from the prompt as a learner reads it, fixes what is plainly wrong inside that course only and reports to `work/reviews/<CODE>.md`, and the lead then follows up each report's "could not check" list and searches the other courses for any figure a review corrected (`work/review_notes.txt`). Reviewer fixes: D1 20, D2 18, D3 19, D6 14, D7 14, D8 25, D9 22, D10 26, D11 23, D12 13, D13 35, D14 22, D15 16, D16 16, T1 15, T2 31, T3 53, T4 42, T5 34, T6 67, T7 55, T8 47, T9 53, T10 40, T11 36, T12 59, E1 21, E2 47, P1 42, P2 43, P3 40, P4 14: 1,022 in all. The kinds of thing found: wrong numbers in patient records (five kidney function values in one course, a kidney disease stage that did not match its own creatinine); guidelines and rules that had changed since the writer's knowledge (GOLD 2027, ADA 2027, the 2026 dyslipidemia guideline, the February 2026 boxed warning and DPYD testing advice for fluoropyrimidines, the Joint Commission's renamed safety goals, andexanet's withdrawal, the DEA telemedicine rule, and a HIPAA Privacy Rule amendment of 19 November 2026 that cuts the time for access from 30 days to 15 from 19 July 2027); lessons that gave their own case away in the article, a worked example or a mistakes list; items that repeated the article instead of applying it; and one table tolerance copied from the example lesson into six courses. Tools built along the way and kept in `tests/`: `tolerance_audit.py` (a tolerance wider than the rounding asked for) and `case_reuse_audit.py` (a lesson that names its case patient outside the case); both pass on all 32 new courses, apart from one declared rounding allowance in D11. Two cautions for whoever continues: the last two reviewers could search but not open pages, so their checks rest on headlines and the lead re-checked their facts; and every review here is Claude reviewing Claude, so the second-opinion reviews by a different AI that AGENTS.md asks for are still to be arranged by the owner (TEAM.md). The long version of this row is kept in `work/status_history.md` |
| 5. Integrate and build | done (Dec 21): `scripts/integrate.py` reports all 82 courses ready and `scripts/build_site.py` builds one self-contained page (`site/pharmacy-learning-foundation.html`, 22.6 MB: 82 courses, 8,334 graded items, 48 generators over 144 kinds, the in-page `pharmacy` Python module, seven calculation tools and 137 runnable code blocks); `tests/site_vs_build.py` finds all 82 courses in the page identical to their builds. Building early surfaced the one missing feature: the review courses promised long timed sittings the page could not supply, so the page now has a Practice exams page (`src/app_ex.js`, the `MOCKS` table; described in `work/WRITERS.md`) with three exams: NAPLEX-style (225 questions in six hours, or 100, or 50, in the proportions of the content outline), Foundations (100 in 160 minutes, or 50, on the first two domains, to the blueprint of P1's project) and pharmacy law (120 in 150 minutes, or 60, or 30, reported in the areas of the Uniform MPJE outline with its last two together), plus a 25-question drill of any single area of any of them, for the re-test after a weak area has been repaired. Only the exams' own question formats are drawn, each patient's questions stay together and in order, the full sittings have breaks that stop the clock, answers are taken in order only, results come by area with each question marked by course and week, and misses go to the error log under the right course. The pools differ and the page says so: 225 of about 2,690 questions, 100 of about 790, and 120 of 130, so a full law sitting is nearly every such question the two law courses hold. P1 to P4 send learners to the page instead of telling them to assemble a sitting by hand, and P1 and P3 send them to the drills for their re-tests |
| 6. Test the page | done (Dec 22): the final build (`site/pharmacy-learning-foundation.html`, 23,684,448 bytes, sha256 beginning `ab585593e5389ce3`) matches its sources course for course (82 of 82). Route test of all 82 courses at desktop and phone width: 4,996 visits, 1 problem on the first full pass (one lesson scrolled sideways at 390 px, because "Pharmacoepidemiology" in a 34 px title is wider than the column; fixed in the stylesheet for every page by scaling the two largest headings down on narrow screens and letting any heading break a word as a last resort), 0 on a second full pass after the fix. Looking at the tools afterwards found two more faults that no test of numbers could see: where a tool shows two equations on one line they ran together, and the statistics tool labelled a number needed to harm "NNT". Both are fixed (one stylesheet rule, one label); they touch only the tool pages, so the tools test was run again (226 values, 0 problems), every tool's equation line was measured at desktop and phone width, and the static routes with three courses were visited again at both widths (256 visits, 0 problems). The Python module passes 209 checks and 159 calls agree between the browser and CPython; the seven tools agree with the module on 226 values; the page flows pass 28 of 28. Practice exams: every size composed and checked over repeated draws, no area asked for more questions than it holds, all fourteen one-area drills composed, and through the page with the answer key a 50-question sitting (50/50), a calculations drill (25/25), a law sitting with five skips (five entries in the error log under the right courses), and the 225, the 120 and the Foundations 100 in full (225/225, 120/120, 100/100). Every new course's final, midterm and challenge taken with the key in the browser: all graded right, no problems (these three suites ran on the build just before the heading and tool-page fixes, which change no question, key or script they use). Privacy scan of the built page: only third-party library authors' and invented example addresses, no account name and no local path. Looked at by rendering the built file in headless Chromium, since no browser can be reached from the session: the home page, a law lesson in dark mode, a project at 390 px in dark mode, the practice exams page with its drills, a drill's results and the statistics tool, with no page errors and no horizontal overflow at 320, 360, 390, 430, 768 and 1280 px on the pages sampled. The webfonts cannot be fetched here, so the page was seen in its fallback fonts |
| 7. Publish (owner's yes first) | done (Dec 22): published with the owner's yes ("Yes, publish and add to hub"), as the folder `pharmacy/` of the hub repository `learning-foundation` (commit `bc139f1`): `index.html` is the tested build byte for byte (sha256 beginning `ab585593e5389ce3`), with `README.md` and `THIRD-PARTY-NOTICES.md`. Live at https://cbaird26.github.io/learning-foundation/pharmacy/ ; the Pages deployment succeeded in under a minute. Checked live two ways: by fetching the page (title, the text for visitors without scripts, 82 syllabi, the not-affiliated line and the education-not-advice line) and by loading it in a real browser on the owner's computer, where the page boots with no script error, lists 82 courses, shows the practice exams with their eight sittings and fourteen drills, renders a lesson's 27 formulas without a KaTeX error, shows the new privacy rule in the law lesson and the unquoted titles in the law review, and runs the statistics tool |
| 8. Add to the hub | done (Dec 22): listed on the hub in the same commit, after Nursing (color `--c-pharmacy` #6e2d51, dark #ffd4e3; a mortar-and-pestle glyph named `mortar`; key `rxlf`; blurb naming the patient cases, the fresh calculations, the timed practice exams, the seven tools and Python), with a README row and the no-script list. The live hub says "Eighteen self-study schools" and links eighteen, Pharmacy among them, with no horizontal overflow |

## Done: Chemistry and Biochemistry Learning Foundation (`schools/chemistry`)

A school of chemistry and biochemistry from kindergarten through a bachelor's degree of the kind the American Chemical
Society (ACS) approves, with the biochemistry and molecular biology that the American Society for Biochemistry and
Molecular Biology (ASBMB) looks for, to the first year of a PhD: review for the placement exams, the first-year
courses, and the cumulative exams and research proposal that lead to candidacy. Owner's choices, Dec 22: "Chemistry and
biochemistry"; all four extras offered ("Fresh problems, new numbers", "Chemistry tools", "Click-the-structure
questions", "Python in the page"). On Dec 23 the owner chose the writers: "Claude with helper agents (Recommended)" (a few writer agents at a
time, then a separate reviewer agent for each course).

| Step | State |
| --- | --- |
| 0. Where the path ends: degree standards, placement exams and PhD milestones from primary sources | done (Dec 22). **The bachelor's degree.** The ACS Committee on Professional Training approves programs under the 2023 ACS Guidelines for Bachelor's Degree Programs (approved January 2023; each requirement is marked a critical requirement, a normal expectation or a marker of excellence). A certified graduate has introductory chemistry, foundation courses in five areas (analytical, biochemistry, inorganic, organic and physical), at least four in-depth courses (undergraduate research can stand for one), 350 laboratory hours beyond general chemistry (400 under the 2015 guidelines), coverage of the preparation, characterization and physical properties of at least two of four kinds of large system (synthetic polymers, biological macromolecules, supramolecular aggregates, and meso- or nanoscale materials), and, as a critical requirement, a working knowledge of the Twelve Principles of Green Chemistry, with systems thinking; skills in safety, the chemical literature, communication, teamwork and ethics run through the degree. **Biochemistry.** ASBMB accredits bachelor's programs in biochemistry and molecular biology by outcomes, not by a course list, against four core concepts (energy is required by and transformed in biological systems; macromolecular structure determines function and regulation; information storage and flow are dynamic and interactive; discovery requires objective measurement, quantitative analysis and clear communication), with evolution and homeostasis as underlying concepts and at least 400 contact hours of hands-on laboratory work; its certification exam for students is one hour of mostly free-response questions on the core concepts. **No national admission test in the subject remains.** ETS ended the GRE Chemistry test after the April 2023 administration, the GRE Biology test in May 2021 and the GRE Biochemistry, Cell and Molecular Biology test in December 2016. **What an entering PhD student sits instead** is the department's own placement (diagnostic) exams, very often papers from the ACS Exams Institute (the ACS Division of Chemical Education Examinations Institute, at the University of Wisconsin–Milwaukee) in the five areas, with a common rule such as passing three of five at the national median. The Institute's current list (read Dec 22): organic, full year, 70 items in 110 minutes (a 45-item, 55-minute form, OR24B, also exists); inorganic IN23, 60 in 110; physical PH21C (thermodynamics, quantum mechanics, and kinetics and dynamics), 55 in 110; analytical AN22, 50 in 110; instrumental analysis IA25, 50 in 110; biochemistry BC17, 60 in 120; the end-of-degree DUCK18, 60 in 120; a chemical health and safety exam CS19, 60 in 60. These exams are secure and sold only to instructors, so the school's practice sittings copy only their length and timing, use its own questions, and say so. **PhD milestones** in current handbooks: placement exams on arrival, first-year courses for breadth across subfields, cumulative exams in some programs (pass a set number), a literature seminar, a teaching requirement, and candidacy by an original research proposal defended orally, usually by the fourth or fifth semester. **What this school cannot give** is the laboratory: a learner here handles no chemicals, and the school says plainly that a real degree needs hundreds of supervised laboratory hours. **Tools on hand:** no cheminformatics library is installed and installs are off, so the structure engine (reading SMILES, valence and ring checks, formula and mass, stereocenters, functional groups, two-dimensional layout) will be written here |
| 1. Curriculum and course files | done (Dec 22): `work/curriculum.py`, 85 courses: 51 reused and 34 new. **Reused:** K-12 with the Python line from Architecture (34); the introductory college courses C1, C2, C4 to C10 and C12 to C17 from Public health, Neuroscience, Medicine and Electrical and computer engineering (general chemistry I and II, calculus II, multivariable calculus, linear algebra, differential equations, probability and statistical inference, calculus-based physics I and II, general biology I and II, organic chemistry I and II, biochemistry, and genetics and molecular biology); and two electives from Mathematics, E1 and E2 (Fourier methods and partial differential equations; numerical analysis). **New:** C3 and C11 (laboratory safety and the practice of chemistry; scientific computing for chemistry in Python); U1 to U14, the chemistry of an ACS-approved degree (analytical chemistry, inorganic chemistry, physical chemistry I to III, instrumental analysis, structure determination by spectroscopy, advanced organic chemistry, advanced inorganic chemistry, polymers with supramolecular chemistry and nanomaterials, green chemistry, computational chemistry, the integrated laboratory taught on supplied data, and chemical information, communication and ethics); B1 to B6, biochemistry on ASBMB's four core concepts (proteins and enzymes, metabolism, nucleic acids and molecular biology, molecular cell biology, biophysical chemistry, biochemical methods); R1 to R3, the placement exam reviews (organic with inorganic; physical with analytical; biochemistry); G1 to G9, the first graduate year (physical organic chemistry, organic synthesis, organometallic chemistry and catalysis, quantum chemistry and spectroscopy, statistical mechanics and dynamics, advanced analytical chemistry, chemical biology and enzyme mechanisms, structural biology, and a research apprenticeship that practices the literature seminar, cumulative exams and the original research proposal). Profiles of the new courses: T 20, M 4, L 3, R 3, P 2, W 1, E 1; M, structure and mechanism, is new and marks the courses that will lean on click-the-structure questions (U7, U8, G1, G2). Each new course has twelve weekly topics, a project and a free reading whose address was found by search on Dec 22 (LibreTexts texts by Harvey, Tokmakoff, Simons, Jakubowski and Flatt, and Bergtrom; MIT OpenCourseWare 5.60, 5.61, 5.62, 5.04, 5.43, 5.72, 5.07SC, 5.08J and 5.301; the Reich collection kept by the ACS Division of Organic Chemistry; Schaller's Structure & Reactivity; the Myers handouts; Prudent Practices in the Laboratory; On Being a Scientist; PDB-101; the ACS page on the twelve principles; the ACS Exams list; ASBMB's core concepts), with a note on each saying what the reading does and does not cover. `scripts/build_catalog.py` writes the catalog and the 85 course briefs. The 51 reused courses' lesson folders are copied unchanged into `content/` and all validate in this workspace with 0 errors and 0 warnings (4,299 items). Storage prefix chosen: `chemlf` (not yet in the app). **Decisions the next lead should know.** (1) The stages put the placement review (R) before the graduate courses (G), because placement exams are sat on arrival and test the bachelor's degree. (2) Pharmacy's pharmacology and medicinal chemistry were tried as electives and dropped: their lessons link to Pharmacy's tools and use its patient-case records, which this school's page will not have. They were the only two of 53 candidates with in-page links; the check is now a rule in HANDOFF.md. (3) Each R course's project names its practice sittings by length (organic 70 questions in 110 minutes, inorganic 60 in 110, physical 55 in 110, analytical 50 in 110, biochemistry 60 in 120), so the practice exams page must supply exactly those. (4) The three laboratory courses (C3, U13, B6) say plainly that the school has no laboratory and teach on supplied data. **What is in `schools/chemistry` now:** the curriculum, catalog, briefs and reused lessons are Chemistry's; the app (`src/`), the brief and review guide (`toolkit/BRIEF.md`, `toolkit/REVIEW.md`), the generators (`gen/`), the tests and `work/WRITERS.md` are still Pharmacy's copies with their paths repointed, to be rebuilt in step 2; `scripts/hub_add.py` and `scripts/make_publish_readme.py` stop with a message, so they cannot be run by mistake |
| 2. Brief, review template, validated example lesson, rebranded app with chemistry tools, click-the-structure questions, fresh problems and chemistry Python | done (Dec 22). **Done so far: click-the-structure questions.** `src/mol.js` is a structure engine written for this school (no library): it reads a SMILES, works out rings, aromatic rings, implicit hydrogens, hybridization, symmetry classes, chirality centers and E/Z double bonds, R/S and E/Z by the first sequence rule, functional groups, formula and molar mass (atomic weights from `work/elements.txt`, the CIAAW abridged table), lays the molecule out (regular rings, fused and spiro systems, zigzag chains; a long open chain such as a peptide backbone is drawn first and reads left to right in the order the SMILES is written; a steroid nucleus is always put in the textbook pose) and draws it as SVG with wedges and hashes. The page draws every structure from its SMILES when it is shown, so no pictures are stored. **Lesson format:** `{{mol SMILES | name}}` in any text field is a drawn structure (several on one line with + and an arrow between them make a reaction scheme); a new item type `mol` (fields `smiles`, `name`, `formula`, `pick: atom|bond|group`, `select: one|all`, `answer` as label numbers written in the SMILES like `[CH2:1]`, optional `check:` naming something the engine can work out for itself, such as `chirality-centers`, `carbonyl-carbons`, `sp2-carbons`, `ez-bonds`, `group:ester`). **The validator** (`toolkit/validate.py` with `toolkit/verify.js`) refuses a SMILES that does not parse, a formula that does not match, a structure the engine cannot draw without overlaps (cages and most bridged rings: camphor, pinene, adamantane, cubane, morphine, quinine), a stereo mark on an atom that is not a stereocenter, an answer that leaves out a part that is the same by symmetry, and an answer that disagrees with the engine's own `check:`; it prints how the engine read every structure item and writes `build/CODE.structures.txt` for reviewers. **The page** (`src/app_mol.js`, `src/app_ngn.js`, `src/checker.js`, styles in `src/app.css`): atoms, bonds or groups are clickable (24 px targets), one stop for the Tab key with arrow keys and Space, a live line that says what is chosen, right, wrong (with a cross, not color alone) and missed marks, light and dark. **Tests:** `node tests/mol_test.js` (508 checks: formulas and masses; R/S for 36 molecules of known configuration including cholesterol, glucose, penicillin G and menthol; E/Z; and, for 136 stereocenters, that the wedges the engine DRAWS show the same configuration the SMILES states, read back from the picture by separate code); `node tests/mol_clash.js tests/structures/gallery.txt` (125 structures, 7 known failures, all cages or bridged rings); `tests/mol_sheet.js` and `tests/mol_states.js` make pages to look at. Course rules in the validator now fit this school: M courses need a structure item in at least 8 lessons and a number in 4; L courses a record of data (`@case`) in 8; T and L numbers in 8; P and R in 6. All 51 reused courses still validate: 4,299 items, 0 errors, 0 warnings. **Also done: the `chem` Python module** (`src/chem.py`, 126 functions, pure Python, embedded in the page's Python by `scripts/embed_chem.py` and open to `check:` expressions in lessons as `chem.`; writers compute with `python3 toolkit/calc.py "molar_mass('C9H8O4')"`): formulas and molar masses, percent composition, empirical formulas, monoisotopic masses and isotope patterns; balancing equations (with charges) and yields; gas laws and colligative properties; Gibbs energy, equilibrium constants and a general one-reaction equilibrium solver; exact pH of any mixture from the charge balance, titration curves, net charge and isoelectric point; rate laws, Arrhenius and Eyring, a Runge-Kutta integrator, Michaelis-Menten fits and inhibition; Nernst, ionic strength and activity coefficients; photons, the hydrogen atom, the particle in a box, vibration and rotation, Hueckel orbitals with a Jacobi eigenvalue routine; statistics for measurements (t, F, Q and Grubbs critical values, confidence intervals, least squares with standard errors, calibration with its uncertainty); peptide formulas and masses. No measured data is built in except the atomic weights (`work/elements.txt`, CIAAW abridged 2021 table with the 2024 revisions), isotope masses and abundances (`work/isotopes.txt`, NIST), the CODATA 2022 constants and Rorabacher's Q table; `scripts/make_elements.py` writes the element data into both `src/mol.js` and `src/chem.py` so that a molar mass is the same number everywhere. **Checks:** `python3 tests/chem_check.py` (1,306 checks against SciPy, NumPy, conservation of atoms and charge, and textbook worked examples) and `python3 tests/chem_browser.py` (176 calls give the same values in the page's Python as on a desktop). **Found on the way:** in the page's Python the `%` operator prints very small and very large numbers wrongly (`'%.3g' % 1.2e-7` gives `0e+00`) while f-strings and `format()` are right, so the validator now refuses `%e` and `%g` formatting in lesson code. **Also done: the chemistry tools** (`src/app_tools.js`, with `src/chemlib.js`, a JavaScript twin of the Python module that `tests/chemlib_test.py` holds to the same values on 562 calls): seventeen pages under `#tools`, each showing its formula, numbers, a table, a chart where it helps and Python that reproduces it. Amounts and reactions: formulas and moles; balancing with charges, limiting reactant and yields; a structure explorer (SMILES to drawing, formula, masses, functional groups, chirality centers with R/S, E/Z). Equilibrium: a start-change-equilibrium solver for any one reaction; exact pH of acids, bases, salts and buffers with a species diagram; whole titration curves with an indicator check; Gibbs energy against temperature; the Nernst equation. Rates: order and rate constant from data, Arrhenius plots; Michaelis-Menten fits with the pattern of an inhibitor. Spectra and quantum models: light and energy; exact mass and isotope patterns; first-order NMR multiplets as stick spectra; the particle in a box, one-electron atom, harmonic oscillator and rigid rotor with level diagrams; Hueckel orbitals of a conjugated hydrocarbon from its SMILES. Measurements: replicate statistics with outlier, t and F tests; calibration lines with the unknown's confidence interval. The tools hold no measured constants (pKa values, potentials and enthalpies are the learner's to supply). `python3 tests/tools_test.py` drives every tool in a real browser (73 runs, 360 values and layouts against the Python module, phone and desktop width). Table headings are no longer forced to capitals in this school (the style sheet turned pH into PH and mL into ML). **Also done: the practice exams and the rebrand.** `src/app_ex.js` defines five timed placement sittings, each the length of the exam most departments use for that area (organic 70 questions in 110 minutes, inorganic 60 in 110, physical 55 in 110, analytical 50 in 110, biochemistry 60 in 120), each with a half-length form and 25-question drills of one area, and a one-hour written biochemistry set of twelve self-marked answers built on the four ASBMB core concepts. Each area names the lessons that feed it (`MOCKS` in that file), so the writers' brief must ask those lessons for enough multiple-choice, select-all, number and structure items, and B1 to B3, B6 and R3 for `self` items. The page now carries the school's own name, flask mark, home page, course list, starting points for all nine stages, study method, path to graduate study (milestones from the step 0 facts), tutor instructions (it refuses procedures for hazardous work and never names an atom by its number), Python scratchpad example with `chem`, footer, and storage keys with the prefix `chemlf`. Colors: indigo `#33157e` in the light theme and pale cyan `#a0fffd` in the dark one, 16.5 and 14.3 OKLab units from the nearest other school, chosen away from green so that a chosen part of a structure never looks like a right one. `python3 tests/route_test.py site/chemistry-learning-foundation.html CODES` now reads the tools and practice exams from the page itself and visits every one (292 visits with three courses, 0 problems). **Also done: the writers' brief, the example lesson and what they needed** (Dec 22). `toolkit/BRIEF.md` is the brief for this school: chemical notation, units, the rule that every constant, atomic mass and tabulated value is given in the prompt, how to report numbers (decimal places, or significant figures with a relative tolerance, or a count), structures and structures to click, records of data in place of patient cases, spectra given as numbers in the forms chemists publish, the tools, the `chem` module, safety rules for a school with no laboratory, and facts checked in December 2026. `toolkit/example_chemistry_lesson.txt` (also `content/U7/L08.txt`, carbon-13 NMR and DEPT) validates with 0 errors and 0 warnings and shows each feature. New tools for writers: `node toolkit/molinfo.js 'SMILES'` reports what the engine makes of a structure (formula, masses, whether it can be drawn, chirality centers with R/S, E/Z, groups, how many different carbons and hydrogens, and the DEPT classes) and `--label` writes the answer labels into a SMILES so no hydrogen is lost; `struct('SMILES')` gives the same facts to `check:` expressions and to `toolkit/calc.py`, so a count read off a structure is the engine's and not the writer's alone. The engine now draws radicals, carbenes and nitrenes with their dots, and the validator refuses one unless the structure's name says radical, carbene, nitrene or atom, because a forgotten hydrogen in a bracket atom produces the same notation. More answers the engine can check: CH3, CH2, CH and C carbons, alpha, allylic, benzylic and anomeric carbons, amide and disulfide bonds. Numbers: a typed answer may be `1.8x10^-5` or `1.8×10⁻⁵` as well as `1.8e-5`; worksheet cells may be keyed and typed in scientific notation, and have keys for the minus sign and the power of ten (a phone's number pad has neither). The validator also requires, in the courses that feed the practice exams, at least four multiple-choice, select-all, number or structure items per lesson, and a `self` item in the courses that feed the written biochemistry set; it refuses lettered captions on structure choices, `list` and `tuple` items and drawing blocks in new courses. `tests/tolerance_audit.py` has rules that fit chemistry answers (a relative cap by significant figures; no fixed floor), and `tests/record_reuse_audit.py` replaces the patient-name audit: it finds a lesson that uses its own record's compound, sample label or data in its teaching text. `node tests/mol_test.js` now makes 549 checks. **Also done: the review guide, the writer prompts and the notes.** `toolkit/REVIEW.md` (nine checks in order, with a standard for each profile); `work/make_prompts.py` writes one prompt per new course into `work/prompts/` (the course note, the practice-exam area each week feeds, the facts to look up); `work/make_review_prompts.py`; `work/facts.md`; `work/WRITERS.md` (procedure, decisions, the practice-exam plan, the generators, the waves). **Also done: fresh problems.** Thirty-one lessons have a generator (`src/gen/`, joined into `src/generators.good.js` by `scripts/build_generators.py`): twenty-eight that already exist (high-school chemistry H8 06 and 08 to 11; general chemistry C1 01 to 05 and C2 01, 02 and 04 to 11; organic chemistry C14 01, 02, 05 and C15 01; biochemistry C16 01, 03, 04; the example lesson U7 08) and three still to be written (U7 01 and 02, U8 03, whose writers are told what the generator asks). 173 kinds of problem: numbers computed with `src/chemlib.js`, and structures to click or count (hybridization, functional groups, chirality centers, R and S, E and Z, carbon-13 signals and DEPT classes) keyed by the structure engine itself over 241 structures. Checks: `node gen/gen_test.js 3000` (93,000 problems: each graded right with its key, wrong for a near miss and for the wrong sign, a tolerance no wider than the rounding asked for, math that renders, four separated choices, structure keys equal to the engine's with every symmetry twin); `python3 gen/gen_xcheck.py 1200` (every number of 37,200 problems against the Python `chem` module through an expression written separately from the code that made the key, and the data behind them: 55 reactions balanced as written, every salt, electrode couple and compound consistent); `node gen/gen_sample.js ID` prints problems to read. **Found on the way and fixed here:** (1) the grader's small fixed allowances (1e-12 for rounding, 1e-9 where an item states no tolerance) marked ANY answer right when the key was smaller than the allowance, zero and the wrong sign included. Three reused questions have keys that small (H9-11, key 3.2e-14 N; H9-12, 3.98e-19 J; C12-06, 2.92e-19 J): the old rule accepted zero, the wrong sign and anything up to 1e-12 for each. Three more (C2-05, C2-08 and H8-02, keys near 1e-11) were graded within 7%, 3% and 2% where they state 1%. All six are graded as stated in this school now; the live schools that share those lessons still have the old rule (the fix is `closeTo` in `src/checker.js` and `close` in `toolkit/verify.js`; a change to a live school needs the owner's yes). (2) A key on a rounding boundary (23.505 graded to 0.005) rejected the value rounded as asked, by the last binary digit. (3) The root finder of `chem.py` and `chemlib.js` stopped at an absolute tolerance, so `ksp_solubility` was 3% off for a solubility of 1e-12 M; it works to a relative tolerance now. (4) A group that is a ring could be chosen only on its atoms and bonds; the inside of the ring is now part of it. **Also done: the page tests,** rewritten for this school: `tests/ui_test.py` (the school's pages, a quiz with a deliberate miss, the error log across a reload, the seventeen tools, every generator's problems through the page with the key and with a wrong answer, and every question of the new courses' lessons with its key); `tests/practice_exam_test.py` (the plan of the six exams held against the validator's lists, the pages, composition, drills, a sitting with the key, skipped questions into the error log, the written set; an exam is ready only when all its courses are written, and the word `final` on the command line makes that a requirement); `tests/exam_test.py`; `tests/site_vs_build.py`. All pass on the current page (52 courses embedded, 13.3 MB; 252 fresh problems through the page, 553 engine checks, 51 reused courses and the example lesson validating with 0 errors and 0 warnings) |
| 3. Write the new courses (Claude writes all) | done (Dec 25): all 34 new courses written, each 0 errors and 0 warnings |
| 4. Independent review of each course | done (Dec 25): each course reviewed by a different Claude agent (`work/reviews/`, `work/review_log.txt`), then an independent check of the whole (`work/independent_check.md`) and its fixes (`work/lead_checks.txt`). No other AI has reviewed it yet. Most tabulated handbook values were not read off a source: the review tool gave titles without text |
| 5. Integrate and build | done (Dec 25): 85 courses, 1,020 lessons, 8,324 questions, 24.2 MB, 189 runnable blocks; the site matches the sources; the published build has sha256 beginning `f4028735f76cba12` |
| 6. Test the page | done (Dec 25). On the build before the last corrections (`8f5f87c3…`): the exams of all 34 new courses, the practice exams, and the new courses' pages at desktop and phone width (2,488 visits, 0 problems), after an independent check of the whole school that visited 6,404 routes. On the published build or on one that differs from it by a single word: the interface run (2,367 of 2,367 questions of the 408 new lessons right, 62 of 62 deliberate wrong answers graded wrong, 41 page checks), the practice exams, the exams and pages of the four corrected courses (352 visits, 0 problems), 93,000 fresh problems from the 31 generators, the structure engine (702 checks), the `chem` module (562 calls) and the tools (385 values) |
| 7. Publish (owner's yes first) | done (Dec 25): published with the owner's yes ("Sure", to the question whether to publish Chemistry and Biochemistry and add it to the hub), as the folder `chemistry/` of the hub repository `learning-foundation` (commit `cfa1d72`): `index.html` is the tested build byte for byte, with `README.md` (every figure computed by `scripts/make_publish_readme.py`) and `THIRD-PARTY-NOTICES.md`. Live at https://cbaird26.github.io/learning-foundation/chemistry/ ; the Pages deployment succeeded in under a minute. Checked live by fetching the page and in a real browser on the owner's computer: the served file has the tested sha256, 85 courses list, structures draw, a fresh problem and a structure question open, Python runs (`chem.molar_mass` of caffeine), the tools open, no script error, no sideways scroll |
| 8. Add to the hub | done (Dec 25): listed on the hub in the same commit, after Architecture (color `--c-chemistry` #33157e, dark #a0fffd, at least 14 OKLab units from every other school; a flask glyph named `flask`; key `chemlf`), with a README row, the no-script list and the page description |

### Faults found while building this school that the live schools share

Fixed in every school, with others found on the way, and published on December 27: see "Done: fixes to the live schools"
near the top.

## Queue of future schools (one at a time, in this order)

1. AI and machine learning (done, live)
2. Neuroscience and cognitive science (to neuroscience PhD prep) (done, live)
3. Mathematics (to math PhD qualifying exams) (done, live)
4. Economics (to economics PhD prep) (done, live)
5. Electrical and computer engineering (to the FE and PE exams) (done, live)
6. Nursing (to the NCLEX-RN) (done, live)
7. Accounting (to the CPA exam) (done, live)
8. Psychology (to the EPPP, with research methods for a PhD) (done, live)
9. Public health and epidemiology (to the MPH and the CPH exam, with epidemiology PhD prep) (done, live)
10. Actuarial science (to the ASA exams: P, FM, FAM, SRM, ALTAM or ASTAM, PA and ATPA) (done, live)
11. Architecture (to the ARE: all six ARE 5.0 divisions) (done, live)
12. Pharmacy, physician assistant, dentistry or veterinary medicine (each reuses much of Medicine): the owner chose Pharmacy (to the NAPLEX and MPJE) on Dec 20 (done, live)
13. Chemistry and biochemistry (to PhD prep): chosen by the owner on Dec 22, with all four extras offered: fresh problems with new numbers, chemistry tools (calculators and explorers for equilibrium, titration, kinetics and spectra), click-the-structure questions (drawn molecules where the learner picks an atom, bond or group) and Python in the page (next) (done, live)
14. Earth and climate science (to graduate study)
15. History (to PhD prep)
16. Latin and Ancient Greek (to reading Plato, Aristotle and Aquinas in the original)
17. Theology and religious studies (to seminary or graduate study)
18. Music theory and composition (to conservatory-level theory)

## Log

- 2026-11-07: Kit created with the sources of all six live schools and the hub. Started the AI school.
- 2026-11-07: AI school designed: 66 courses (46 reused, 20 new), brief, review template, validated example lesson, rebranded app. Next: write the 20 new courses.
- 2026-11-07: C14 written (0 errors) and in review; C11, C12, C13, C15 and C16 being written.
- 2026-11-07: C13 written (0 errors) and in review; C17 started.
- 2026-11-07: C11 written (0 errors) and in review; C14 reviewed (16 fixes plus one follow-up); C18 started.
- 2026-11-07: C12 written (0 errors) and in review; C13 reviewed (5 fixes plus follow-ups); C19 started.
- 2026-11-07: C11 and C12 reviewed; C15 written (0 errors) and in review; C20 started.
- 2026-11-07: C17 written (0 errors) and in review; C21 started.
- 2026-11-07: C15 reviewed; C16, C18 and C19 written (0 errors) and in review; C22 started.
- 2026-11-07: C18 reviewed (24 fixes); C23 started.
- 2026-11-07: C17 reviewed (34 fixes plus one follow-up).
- 2026-11-07: C20 written (0 errors) and in review; P1 started.
- 2026-11-07: C19 reviewed (27 fixes plus one follow-up).
- 2026-11-07: C20 reviewed (15 fixes plus two follow-ups).
- 2026-11-07: C16, C22 and C23 reviewed with follow-ups; C21 and C24 written and in review; P3 and P4 being written; re-typing audit found 16 code items to rework in C11, C13, C14 and C16 (fixes running); BRIEF updated with Digital Omnibus details
- 2026-11-07: C11, C13, C14 and C16 re-typing fixes done; C21 and C24 reviewed with follow-ups; P1, P2 and P3 written and in review; P4, P5 and P6 being written
- 2026-11-07: P2 and P3 reviewed with follow-ups; trial site build passes; P1 in review; P4, P5 and P6 being written
- 2026-11-07: P1 reviewed with follow-ups; 63 of 66 courses written and reviewed; P4, P5 and P6 being written
- 2026-11-07: P5 written and in review; P4 and P6 being written
- 2026-11-07: P5 reviewed with follow-up; 64 of 66 courses written and reviewed; P4 and P6 being written
- 2026-11-07: All 66 courses written; P4 and P6 in review (the last two); then final build, browser tests and the publish question
- 2026-11-07: P6 reviewed; 65 of 66 courses reviewed, P4 in review; owner approved publishing when the final build and tests pass
- 2026-11-07: All 66 courses written and reviewed; full validation, final build and browser tests next, then publish (approved)
- 2026-11-07: AI Learning Foundation published at https://cbaird26.github.io/ai-learning-foundation/ (66 courses, 0 errors, browser tests pass) and added to the hub; next school in the queue: Neuroscience and cognitive science
- 2026-11-07: Neuroscience Learning Foundation set up: 70 courses (49 reused, 21 new), brief, review template, validated example lesson, rebranded app, trial build passes; next: write the 21 new courses
- 2026-11-07: Writers started for C11-C15
- 2026-11-07: C11 and C13 written and in review; C12, C14, C15, C16 and C17 being written
- 2026-11-08: C11 and C13 reviewed with follow-ups; C14 written and in review; C12, C15, C16, C17 and C18 being written
- 2026-11-08: C15 written and in review; C19 started
- 2026-11-08: C14 reviewed; C20 started
- 2026-11-08: C12 written and in review; C15 reviewed with follow-up; C24 started
- 2026-11-08: C12 reviewed with follow-ups
- 2026-11-08: C18 and C20 written and in review; C16, C17, C19, C24, C25 and C26 being written
- 2026-11-08: Neuro: C16, C17, C19 written; C18 (7 fixes), C19 (13), C20 (4) reviewed with follow-ups; reviews of C16 and C17 running; writers C24, C25, C26, C27, C30, P1 running; BRIEF adds the OECD 2019 neurotechnology recommendation
- 2026-11-08: Neuro: C24 written (review running); C16 (7 fixes) and C17 (17 fixes) reviewed with follow-ups; P2 and P3 started; BRIEF adds graduate attributions, Cogitate 2025, the 2023 IIT letter and the 2024 New York Declaration
- 2026-11-08: Neuro: C24 reviewed (20 fixes); P4 started; BRIEF adds NIH data-sharing and public-access dates and reporting guidelines; writers C25, C26, C27, C30, P1, P2, P3, P4 running; P5 and P6 next
- 2026-11-08: Neuro: C30 written (review running); writers C25, C26, C27, P1, P2, P3, P4 running; P5 and P6 next
- 2026-11-08: Neuro: C26 written (review running); reviews of C26 and C30 running; writers C25, C27, P1, P2, P3, P4 running; P5 and P6 next
- 2026-11-08: Neuro: C25 written (review running); C30 reviewed (11 fixes); P5 and P6 started, so all 21 new courses are written or in progress; writers C27, P1–P6 and reviews of C25 and C26 running
- 2026-11-08: Neuro: C27, P1, P2, P3 written; C25 (18 fixes), C26 (11), P2 (11) reviewed with follow-ups; reviews of C27, P1, P3 running; writers P4, P5, P6 running
- 2026-11-08: Neuro: P3 reviewed (12 fixes; hot-zone attribution restored to Koch and colleagues 2016 after a check); reviews of C27 and P1 running; writers P4, P5, P6 running
- 2026-11-08: Neuro: C27 reviewed (9 fixes); 17 of 21 new courses written and reviewed; review of P1 running; writers P4, P5, P6 running
- 2026-11-08: Neuro: P4 written (review running); reviews of P1 and P4 running; writers P5 and P6 running; trial build running
- 2026-11-08: Neuro: P5 and P6 written, so all 21 new courses are written; P1 reviewed (24 fixes); reviews of P4, P5, P6 running; trial build fine (one Try-it float fixed in C15)
- 2026-11-08: Neuro: all 21 new courses written and independently reviewed (P4 6 fixes, P5 6, P6 8, with follow-ups); spelling audit clean; final validation and build next, then the owner is asked before publishing
- 2026-11-08: Neuro: steps 2–4 done; step 5 (integrate and build) in progress
- 2026-11-08: Neuro: all 70 courses validate; page built (16.7 MB) and tested (292 routes, no math or page errors); publish/index.html ready; waiting for the owner's yes
- 2026-11-08: Neuro: published (owner's yes, Nov 8) at https://cbaird26.github.io/neuroscience-learning-foundation/ (70 courses; checked live: title, 70 courses, Python runs); added to the hub; next school in the queue: Mathematics
- 2026-11-08: Neuro: hub checked live (8 schools, neuro card links to the live school)
- 2026-11-08: Team mode: AGENTS.md (rules) and TEAM.md (assignments) added so Claude, Codex and Grok can work in parallel; Claude leads; second-opinion reviews of the live Neuroscience school assigned (Grok: C30, P3; Codex: C24, C25); next: design the Mathematics school
- 2026-11-09: Math: owner chose PhD-quals scope with Python; curriculum (64 courses, 45 reused, 19 new), brief, review template, validated example lesson and rebranded app done; trial build fine; writing starts
- 2026-11-09: Math: writing started for Claude's share (C9-C12, C23, P1, P7); Codex and Grok start their shares after their Neuroscience reviews
- 2026-11-09: Math: P7 written (0 errors), internal review running; C9-C12, C23, P1 being written
- 2026-11-09: Math: P7 reviewed internally (10 fixes); ready for Codex's cross-model review; C9-C12, C23, P1 being written
- 2026-11-09: Math: C10 written (0 errors), internal review running; C9, C11, C12, C23, P1 being written
- 2026-11-09: Math: C12 written (0 errors), internal review running; reviews of C10 and C12 running; C9, C11, C23, P1 being written
- 2026-11-09: Math: C9 written (0 errors), internal review running; reviews of C9, C10, C12 running; C11, C23, P1 being written
- 2026-11-09: Math: Claude's seven courses all written (C9-C12, C23, P1, P7); P7 reviewed internally; internal reviews of C9, C10, C11, C12, C23, P1 running
- 2026-11-09: Math: C10 reviewed internally (about 11 edits); ready for Codex review; internal reviews of C9, C11, C12, C23, P1 running
- 2026-11-09: Math: C12 reviewed internally (4 edits); ready for Codex review; internal reviews of C9, C11, C23, P1 running
- 2026-11-09: Math: C9 reviewed internally (5 fixes plus one follow-up); ready for Codex review; internal reviews of C11, C23, P1 running
- 2026-11-09: Math C11 and C23 reviewed internally (C11 readings now name Judson's chapters and sections); both ready for Codex's review
- 2026-11-09: Math P1 reviewed internally; all seven of Claude's new courses (C9-C12, C23, P1, P7) are ready for Codex's review
- 2026-11-09: Math trial build of the 52 existing courses passed (696 routes, Try-it, practice code, exam); American-spelling pass (149 words, mostly reused K-12 courses); stage blurbs corrected; publish README written; hub entry prepared
- 2026-11-09: Math: owner chose (Nov 10) that Claude writes the last 12 courses too; Codex and Grok switch to second-opinion reviews; publish when all 64 are done
- 2026-11-09: Math: started writing P2-P6, C13, C14, C15 (C16-C19 next)
- 2026-11-10: Math P6 written (0 errors); internal review running; C16 started
- 2026-11-10: Math C13 written (0 errors); internal review running; C17 started; BRIEF: cmath and int/float .conjugate() fail in the browser
- 2026-11-10: Math C14, C15, P5 written (0 errors); internal reviews running; C18, C19 started
- 2026-11-10: Math P6 reviewed internally; ready for Codex's review
- 2026-11-10: Math P3, P4 written (0 errors); internal reviews running
- 2026-11-10: Math C13, C14, P5 reviewed internally (ready for second opinions); P2 written, internal review running
- 2026-11-10: Math C15 reviewed internally (25 fixes); ready for Codex's review
- 2026-11-10: Math P3, P4 reviewed internally; ready for Grok's review
- 2026-11-10: Math P2 reviewed internally; ready for Grok's review
- 2026-11-10: Math C17 written (0 errors); internal review running
- 2026-11-10: Math C19 written (0 errors); internal review running; C16, C18 writers and the C17 review resumed after a usage-limit stop
- 2026-11-10: Math: all 19 new courses written (C16, C18 reviews running); BRIEF and the site's Python note now cover a browser for-loop difference
- 2026-11-10: Math C17 reviewed internally; ready for Codex's review
- 2026-11-10: Math C16 reviewed internally; ready for Codex's review
- 2026-11-10: Math C18 reviewed internally; ready for Grok's review
- 2026-11-10: Math: C19 reviewed internally; all 19 new courses written and reviewed internally; integrating next
- 2026-11-10: Math: all 64 courses integrated, built and tested; ready to publish
- 2026-11-10: Math published (Nov 10) at https://cbaird26.github.io/learning-foundation/mathematics/ and on the hub
- 2026-12-02: Economics school designed: 66 courses (46 reused, 20 new), brief, review template, validated example lesson (price elasticity and total revenue), rebranded app, trial build of the 46 reused courses. Next: write the 20 new courses (Claude writes all).
- 2026-12-02: Economics: writing C8, C9, C10, C12, C14, P1, P3 and P5 (first wave). Math: the method page's fairness paragraph had text left over from the neuroscience school; fixed in `schools/math/src/app_static.js`, and the live page will be rebuilt with the owner's yes.
- 2026-12-02: Economics P5 and C8 written (0 errors); internal reviews running; C15 and C16 started
- 2026-12-02: Economics C14 written (0 errors); internal review running
- 2026-12-02: Economics C10 written (0 errors); internal review running
- 2026-12-02: Economics C9 written (0 errors); internal review running; C17 started
- 2026-12-02: Economics C12 written (0 errors); internal review running
- 2026-12-02: Economics C8, P5 and C14 reviewed internally; ready for Codex's review; C18, C19 and C20 started
- 2026-12-02: Economics C10 reviewed internally (9 fixes plus one follow-up); ready for Codex's review
- 2026-12-02: Economics P3 written (0 errors); internal review running; C21 started
- 2026-12-02: Economics C9 reviewed internally (8 fixes); ready for Codex's review; C22 started
- 2026-12-02: Economics C12 reviewed internally (9 fixes); ready for Codex's review; P2 started
- 2026-12-02: Economics P1 written (0 errors); internal review running; P4 started
- 2026-12-02: Economics P3 reviewed internally (14 fixes plus two follow-ups); ready for Codex's review
- 2026-12-02: Economics C16 written (0 errors); internal review running; P7 started (all 20 new courses now started)
- 2026-12-02: Economics C15 written (0 errors); internal review running
- 2026-12-02: Economics C19 written (0 errors); internal review running
- 2026-12-02: Economics C16 reviewed internally (10 fixes); ready for Grok's review
- 2026-12-02: Economics P1 reviewed internally (25 fixes plus one follow-up); ready for Codex's review
- 2026-12-02: Economics C19 reviewed internally (6 fixes plus two follow-ups); ready for Grok's review
- 2026-12-02: Economics C15 reviewed internally (21 fixes plus one follow-up); ready for Grok's review
- 2026-12-02: Economics C17 and C18 written (0 errors); internal reviews running
- 2026-12-02: Economics C22 written (0 errors); internal review running
- 2026-12-02: Economics C20 written (0 errors); internal review running
- 2026-12-02: Economics C21 written (0 errors); internal review running
- 2026-12-02: Economics C17 reviewed internally (22 fixes plus one follow-up); ready for Grok's review
- 2026-12-02: Economics C18 reviewed internally (19 fixes); ready for Grok's review
- 2026-12-02: Economics C22 reviewed internally (16 fixes); ready for Grok's review
- 2026-12-02: Economics C20 and C21 reviewed internally; ready for Grok's review; P7 written (0 errors), internal review running
- 2026-12-02: Economics P7 reviewed internally (3 fixes); ready for Grok's review. The usage limit had stopped the P2 and P4 writers and the P7 reviewer; all resumed after the owner's "Try again"
- 2026-12-02: Economics P2 and P4 written (0 errors); internal reviews running. P6 had not been started (it dropped out of the launch list); it is being written now
- 2026-12-02: Economics P4 reviewed internally; ready for Codex's review. Route test of the reviewed new courses: no page or math errors; two over-wide formulas fixed
- 2026-12-02: Economics P2 reviewed internally (21 fixes plus a follow-up); ready for Codex's review. Only P6 remains (being written)
- 2026-12-02: Economics exam test: all 65 ready courses' finals scored 100 percent with the answer key in the built page; privacy scan clean
- 2026-12-02: Economics P6 written (0 errors); internal review running (the last of the 20)
- 2026-12-02: Economics P6 reviewed internally (16 fixes); all 20 new courses written and reviewed internally. Next: integrate, build and test all 66 courses
- 2026-12-02: Economics built and tested (all 66 courses); waiting for the owner's yes to publish
- 2026-12-02: Economics published (owner's yes) at https://cbaird26.github.io/learning-foundation/economics/ and listed on the hub (ten schools); Mathematics republished with the corrected method page (owner's yes). Both checked live in a browser. Codex and Grok second-opinion reviews of the 20 new Economics courses are welcome by pull request (see TEAM.md). Next in the queue: 5. Electrical and computer engineering
- 2026-12-03: Started Electrical and computer engineering (owner: Python for circuits and signals; FE plus all three PE exams; Claude writes all). Designed: 73 courses (51 reused and revalidated, 22 new), brief with low-voltage safety rules and rules for codes and exam facts, review template, validated example lesson, rebranded app (`ecelf`). Next: write the 22 new courses.
- 2026-12-05: Electrical and computer engineering: all 22 new courses written (0 errors each); 20 reviewed internally with follow-up fixes (among them a cyclomatic-complexity bound stated the wrong way round, exam claims beyond the brief's facts, and items that reused worked-example data). C28 and P5 in review; P5's reviewer is replacing an ampacity table that copied a published standard's values with invented ones
- 2026-12-05: Electrical and computer engineering: C28 and P5 reviewed internally (25 and 9 fixes; P5's ampacity tables now use invented values); all 22 new courses written and reviewed. All 73 courses validate and build into one page, and all 73 finals score 100 percent with the answer key in the built page
- 2026-12-05: Electrical and computer engineering layout fixes from screenshots: header shortened to "ECE Learning Foundation" so all seven links fit at laptop widths; display equations in lesson text may now grow into the rest of the article before scrolling (a CSS container query in `schools/ece/src/app.css`; worth porting to the other schools, since their courses that ECE reuses show the same wide equations); nine very wide equations split into lines
- 2026-12-05: Electrical and computer engineering built and tested (all 73 courses: 3,518 route visits with 0 problems, every final at 100 percent with the key, UI flow passes); waiting for the owner's yes to publish
- 2026-12-05: Electrical and computer engineering published (owner's yes) at https://cbaird26.github.io/learning-foundation/electrical-and-computer-engineering/ and listed on the hub (eleven schools); the hub's no-script intro and school list regenerated from its data (new `tools/hub_static_sync.py`). Checked live in a browser: lessons render and in-page Python runs. Codex and Grok second-opinion reviews of the 22 new courses are welcome by pull request (see TEAM.md). Next in the queue: 6. Nursing (to the NCLEX-RN)
- 2026-12-05: Started Nursing (owner: NCLEX-RN; NCLEX-style case studies and unlimited dosage practice; Claude writes all). Designed: 60 courses (30 reused from Medicine and revalidated, 30 new), the Next Generation NCLEX item types and unfolding case studies in the parser, validator, grader and app, dosage generators for N7, a brief with safety rules, medication and dose rules and the NCLEX facts lessons may state, review template, validated example lesson (in place as N8 L03), rebranded app (`nurslf`). Next: write the 30 new courses.
- 2026-12-05: Nursing: twelve writers started (C4, C5, C9, C10, N1, N2, N4, N5, N7, N8, N11, N13); the other 18 courses follow as these finish
- 2026-12-05: Nursing: C4 written (0 errors) and in internal review; N9 started
- 2026-12-05: Nursing: 8 of 30 courses written (C4, C5, C9, C10, N1, N2, N5, N7); C4 and C10 reviewed internally; five reviews running; 12 writers running. The brief's trailing-zero rule now applies to doses and other medication quantities, not to laboratory values
- 2026-12-05: Nursing: 10 of 30 courses written; C4, C5, C9, C10, N2 and N7 reviewed internally with follow-up fixes (ready for second-opinion review); N1, N4, N5 and N8 in review; 12 writers running
- 2026-12-05: Nursing: N13 written and in review; N5 reviewed internally (7 courses now ready for second-opinion review); C7 started
- 2026-12-05: Nursing: 12 of 30 courses written; 11 reviewed internally with follow-ups (C4, C5, C9, C10, N1, N2, N4, N5, N7, N8, N13); N11 in review; the validator now requires the 988 Lifeline line wherever a lesson mentions suicide or self-harm; 14 writers running
- 2026-12-05: Nursing: N11 reviewed internally (12 courses written and reviewed)
- 2026-12-05: Nursing: N15 written and in review; N19 started (only P1–P3 not yet started)
- 2026-12-05: Nursing: N15 reviewed internally (13 courses written and reviewed); N3 written and in review; P1–P3 started, so every course is now written or being written. The writer prompt's common faults now list the patterns reviews keep finding
- 2026-12-05: Nursing: N16 and N6 written and in review (16 of 30 courses written)
- 2026-12-05: Nursing: N12 and C6 written and in review (18 of 30 courses written; five reviews running)
- 2026-12-05: Nursing: N9 written and in review (19 of 30 courses written)
- 2026-12-05: Nursing: 19 courses reviewed internally (C4, C5, C6, C9, C10, N1–N9, N11–N13, N15, N16); C7, N10, N14 and N18 written and in review; the brief now gives the 2024 international consensus elements for diabetic ketoacidosis, and N4 and N9 were updated to them
- 2026-12-06: Nursing: the 5-hour usage limit had stopped seven writers (C8, C11, N17, N19, P1, P2, P3) and four reviewers (C7, N10, N14, N18) mid-task; all eleven resumed from where they stopped
- 2026-12-06: Nursing: C8, C11 and N17 written and in review (26 of 30 courses written; N19 and P1–P3 still being written)
- 2026-12-06: Nursing: C7 reviewed internally (20 courses reviewed)
- 2026-12-06: Nursing: N10 and N14 reviewed internally (22 courses reviewed); N10's DKA lesson now follows the 2024 consensus
- 2026-12-06: Nursing: N17 reviewed internally (23 courses reviewed)
- 2026-12-06: Nursing: C8, C11 and N18 reviewed internally; N19 written and in review (27 of 30 written; P1–P3 still being written). The validator now requires the items of each case study to follow the clinical judgment steps in order; 18 existing cases in ten courses are being fixed
- 2026-12-06: Nursing: N19 reviewed internally (27 courses written and reviewed; P1–P3 still being written)
- 2026-12-06: Nursing: the 18 out-of-order case studies are fixed (no answers changed); N18 reviewed internally; all 27 courses written so far validate and are reviewed internally; P1–P3 still being written
- 2026-12-06: Nursing: all 30 courses written (P2 and P3 finished last); P1 reviewed internally (28 reviewed); P2 and P3 in review. A trial build of the whole school passes the UI flow and Next Generation item tests; route and exam tests over the new courses are running
- 2026-12-06: Nursing: P2 and P3 reviewed: all 30 courses written and reviewed internally, and all validate with 0 errors and 0 warnings. Every file that shows the brief's reference ranges now says that laboratories set their own; the brief's NCLEX facts gained two checked against nclex.com and the 2026 candidate bulletin. Final build made (10.0 MB); a phone-width overflow from long week titles fixed; UI, Next Generation and generator tests pass; full route and exam tests running
- 2026-12-06: Nursing: testing done on the final build (3,612 route visits with 0 problems after fixing one phone overflow in the reused H2 L11; all 60 finals at 100% with the key; UI, Next Generation and generator tests pass; privacy scan clean). Waiting for the owner's yes to publish
- 2026-12-06: Nursing published with the owner's yes ("Yes, publish and add to hub"): live at https://cbaird26.github.io/learning-foundation/nursing/ (hub folder `nursing/`; the Pages deployment succeeded) and listed on the hub, whose no-script fallback now names all twelve schools. Codex and Grok can start their second-opinion reviews (TEAM.md). Next in the queue: 7. Accounting (to the CPA exam) (in progress)
- 2026-12-06: Accounting started (owner's choices: "CPA: Core plus all three Disciplines", "CPA-style simulations", "Unlimited journal-entry practice", "Python in the page", "Claude writes all"). Design done: 66 courses (43 reused from Finance and revalidated with 0 errors; 23 new), the `journal` and `table` item types in the parser, validator, grader and app (cards on phones), simulations with exhibits, Python restored from ECE, journal-entry and worksheet generators for all twelve A1 lessons, the brief with verified 2026 tax amounts, One Big Beautiful Bill Act provisions, CPA Exam facts and licensure paths, the review template and the validated example lesson (A2 L03). Next: the writers
- 2026-12-06: Accounting: first wave of twelve writers started (A1, A2 around the example L03, A3, A4, A5, A6, A7, A8, A10, A11, A13, A16)
- 2026-12-06: Accounting: second wave of eight writers started (A9, A12, A14, A15, A17, P1, P2, P3); P4, P5 and P6 start as slots free up (at most 20 agents run at once)
- 2026-12-07: Accounting: the usage limit stopped all twenty writers on Dec 6 (69 lesson files saved); all resumed. A6 (governmental and not-for-profit) done: 116 items, 0 errors. P4 started
- 2026-12-07: Accounting: A1, A2, A4, A7, A8, A9, A13 and A16 written with 0 errors (9 of 23 with A6); P5 and P6 started; internal reviews started for A6, A1, A2, A4, A16 and A7
- 2026-12-07: Accounting: 16 of 23 courses written with 0 errors (A3, A5, A10, A11, A17, P2 and P3 added); internal reviews done for A1 (9 fixes), A2 (5), A6 (13), A7 (11) and A16 (6). The validator now rejects a journal account list holding two acceptable accounts (the commonest fault); it caught two more, fixed
- 2026-12-07: Accounting: A15 and P1 written (18 of 23); reviews done for A4 (10 fixes) and A9 (5)
- 2026-12-07: Accounting: A12, A14, P4 and P5 written with 0 errors (22 of 23; P6 writing) and sent to internal review; reviews done for A3, A5, A8, A10, A11, A13, A15, A17, P1, P2 and P3 (18 of 23 reviewed). The lead fixed points the reviewers were unsure of, among them the Chapter 7 priority order, the COSO cube, GASB 103's subsidy subtotal, AU-C 315's current grouping, independence in agreed-upon procedures engagements and two quiz items that repeated practice answers. Also restored the step 4 rows of the six earlier schools in this file, which an Accounting update on Dec 7 had overwritten
- 2026-12-07: Accounting: all 23 new courses written (P6 last); reviews done for A12 (31 fixes) and A14 (24), with lead fixes; P4, P5 and P6 under review. A preliminary build of all 66 courses passes every new course's final, midterm and challenge at 100% with the key
- 2026-12-07: Accounting: internal reviews done for P4 (22 fixes), P5 (23) and P6 (34), so all 23 new courses are reviewed (322 reviewer fixes, 40 lead fixes). Matrix items now become cards on phones; ten practice sessions no longer widen the page on phones. Next: the full route test, then the owner's yes to publish
- 2026-12-07: Accounting: tests done. Every new course's final, midterm and challenge and every reused course's final pass at 100% with the key; the full route test (3,972 visits) found four reused lessons with phone-width formulas, now fixed. Ready to publish at the owner's yes; the hub entry (ledger glyph, taupe color, counting words to Twenty) is drafted
- 2026-12-08: Accounting published with the owner's yes ("Yes, publish and add to hub"): live at https://cbaird26.github.io/learning-foundation/accounting/ (hub folder `accounting/`; the Pages deployment succeeded) and listed on the hub, whose no-script fallback now names all thirteen schools. A last full route test found 0 problems in 3,972 visits. Codex and Grok can start their second-opinion reviews (TEAM.md). Next in the queue: 8. Psychology (to licensure via the EPPP, or a research PhD)
- 2026-12-08: Psychology started (owner's choices: "EPPP plus research methods"; "Clinical case vignettes", "Statistics in Python" and "Experiment simulators"; "Claude writes all"). Curriculum done: 70 courses (43 reused from Neuroscience and revalidated with 0 errors; 27 new: nine for the degree, fifteen doctoral foundations and three EPPP reviews). EPPP facts checked with ASPPB: the current Part 1-Knowledge (eight content areas) and Part 2-Skills, and the integrated EPPP from the fourth quarter of 2027 (six domains; the only exam from April 1, 2028). Next: the brief, the app and the example lesson
- 2026-12-08: Psychology: brief, review template, writer notes and the validated example lesson (C10 L05, anxiety disorders) done; `psystats` added to the in-page Python (checked against SciPy, in CPython and the browser); twenty writers started (G1, G2, G4, C2, C3, C10, G5–G10, G15, P1–P3, C1, C15, G11, G13); C7, C8, C9, C16, G12, G14 and G17 wait for free slots
- 2026-12-11: Psychology: all 27 new courses written and internally reviewed (lead fixes logged); validator person-first check fixed for C11's retinal bipolar cells; site built (70 courses); UI, Lab, exam, checker and generator tests pass; route test of every course running; draft hub entry tested. Next: the owner's yes to publish at `psychology/`.
- 2026-12-11: Psychology tests done: full route test (4,228 visits) found two reused phone-width formulas (H2 L11, C6 L12), now display math and retested; every new course's final, midterm and challenge and every reused course's final pass at 100% with the key. Ready to publish at `psychology/` once the owner says yes.
- 2026-12-15: Psychology published with the owner's yes ("Yes, publish and add to hub"): live at https://cbaird26.github.io/learning-foundation/psychology/ (hub folder `psychology/`; the Pages deployment succeeded) and listed on the hub (fourteen schools). Also with the owner's yes ("Yes, fix Accounting too"): the live Accounting page's Python scratchpad now opens with an accounting example (a loan amortization schedule) instead of the circuit example left over from the ECE school; `schools/accounting/src/app_code.js` updated to match. Next: Public health and epidemiology.
- 2026-12-15: Public health and epidemiology started (owner's choices: "MPH plus epidemiology PhD prep"; "Outbreak simulator", "Biostatistics in Python", "Outbreak and policy case studies" and "Data dashboards to explore"; "Claude writes all"). First step: current CPH exam and MPH competency facts.
- 2026-12-15: Public health: curriculum done (77 courses: 48 reused and revalidated, 29 new); brief with current CPH, CEPH and global health facts, review template, writer notes and the validated example lesson (M4 L07) written; phstats added to the in-page Python. Next: writers, and the app with the outbreak simulator and dashboards.
- 2026-12-17: Public health: outbreak simulator and three data dashboards built and tested (numbers checked against Python and SciPy); 12 of 29 new courses written (C8, M1, M2, M3, M4, M9, E1, E2, E4, E5, E7, P1), 12 more being written after a usage-limit pause; lead review of the written courses next.
- 2026-12-17: Public health: M1 practice generators (12 lessons) built and checked against SciPy; publish README written; 20 of 29 new courses written; internal reviews started (P1 done).
- 2026-12-17: Public health: all 29 new courses written; 14 internally reviewed; phone overflow from long inline formulas fixed in the app; P3 no longer promises a site-supplied full-length exam.
- 2026-12-17: Public health: 28 of 29 new courses internally reviewed (345 reviewer fixes and the lead's fact checks); full route test of all 77 courses running.
- 2026-12-17: Public health: all 29 new courses reviewed; all 77 validate; exams, interface, simulator and dashboards tested; route test running.
- 2026-12-17: Public health: route test done (every course at desktop and phone width, 0 problems); ready to publish at `public-health/` once the owner says yes. Also fixed: an earlier status edit today had overwritten the AI section's steps 4 to 6; they are restored.
- 2026-12-17: Public health published with the owner's yes ("Yes, publish and add to hub"): live at https://cbaird26.github.io/learning-foundation/public-health/ (hub folder `public-health/`; the Pages deployment succeeded) and listed on the hub (fifteen schools); checked live in a browser. Next: Actuarial science (queue item 10).
- 2026-12-17: Actuarial science started (owner's choices: "All ASA exams"; "Fresh exam-style problems", "Interest and annuity tools", "Python for actuarial models" and "Life table and loss explorers"; "Claude writes all"). First step: current ASA exam facts from the SOA.
- 2026-12-17: Actuarial science: curriculum done (66 courses: 47 reused and revalidated, 19 new); current ASA exam facts from the SOA recorded in the brief; the in-page `actuarial` Python module built and checked (SULT values match the published table). Next: example lesson, review template, writers, and the tools and explorers.
- 2026-12-17: Actuarial science: writer brief, review template and example lesson (C7 L07) done; twelve writers started (C1, C5, C6, C7, C16, A1-A6, A8); A7 and P1-P6 queued. Next: the interest and annuity tools, the explorers and the generators.
- 2026-12-17: Actuarial science: tools (time value of money, loans, bonds, yields, duration and immunization) and explorers (life table, loss) built and checked against the module; generator framework in `src/gen/`; writers finished C1, C5-C7, C16, A1-A6 and A8; reviews started. Lead fact checks: the Code's precept numbers (SOA's copy of the Code), VEE timing (SOA VEE FAQ), the ASOPs' term "deviation" (ASOP No. 1).
- 2026-12-18: Actuarial science: a usage limit paused eight agents overnight; all resumed. All 19 new courses written (2,235 lesson items) and reviewed by Claude (215 fixes, plus lead fixes in `work/review_notes.txt`); the validator's leftover CPH rule requiring a case in every exam-review lesson was removed. Generators for every lesson of C5, C7, A1 and A2 (48 generators, 233 kinds) pass a 2,000-seed test and an independent Python cross-check (24,240 values, 0 mismatches); a wording review of every kind is running. All 66 courses validate (6,197 items); the 19 new courses' 1,172 routes show no problems. Also repaired: status edits made with a first-match pattern had overwritten the AI section's step 4, the Psychology section's step 2 and the Public health section's step 3; they are restored from history, and actuarial rows are now edited only inside their own section.
- 2026-12-18: Actuarial science: generator wording reviewed (about 250 fixes, no wrong keys); all 66 courses validate; every new course's final, midterm and challenge graded right with its key in the browser; interface, tools and explorers tested; route test of all 66 courses at desktop and phone width (3,992 visits) found no problems. Ready to publish at `actuarial-science/` once the owner says yes.
- 2026-12-18: Actuarial science published with the owner's yes ("Yes, publish and add to hub"): live at https://cbaird26.github.io/learning-foundation/actuarial-science/ (hub folder `actuarial-science/`; the Pages deployment succeeded; checked live) and listed on the hub (sixteen schools). Its 19 new courses are ready for Codex and Grok second-opinion reviews (TEAM.md). Next: Architecture (queue item 11).
- 2026-12-18: Architecture started (owner's choices: "Degree plus all six ARE divisions"; "Fresh ARE-style problems", "Structures and building science tools", "Drawing-based hotspot questions" and "Python for building performance"; "Claude writes all"). Step 0 done: current ARE 5.0, AXP, licensure and NAAB facts from NCARB and NAAB.
- 2026-12-18: Architecture step 1 done: curriculum (65 courses: 35 reused from Electrical and computer engineering, 30 new), catalog and course files; the reused courses revalidated with 0 errors. Next: the brief, the drawing and hotspot item type, the `building` Python module, the tools and the example lesson.
- 2026-12-18: Architecture step 2 mostly done: drawings and hotspot questions, the building Python module (checked, identical in the browser), the brief, review template, writer prompts and the example lesson (C10 week 7); writers started for the first 12 new courses.
- 2026-12-19: Architecture: a usage limit stopped twelve agents on Dec 18; all resume from their files. 15 of 30 new courses written with 0 validator errors and 7 reviewed (166 reviewer fixes plus lead fixes in `work/review_notes.txt`); the generator framework, its 2,000-seed test, drawing check, figure renderer, example and writer spec are in `schools/architecture/gen/`. Next: generators for C7, C10, C12 and C14; the remaining writers and reviews.
- 2026-12-19: Architecture: C5, C14 and C6 reviewed (10 courses reviewed in all) with lead fixes; generator writers started for C7 and C14; the UI flow test passes, with hotspot misses reaching the error log.
- 2026-12-19: Architecture: C10, C12 and C8 reviewed (13 courses reviewed in all) with lead fixes; generator writers running for C7, C10, C12 and C14; the publish README written; C21 writing.
- 2026-12-19: Architecture: C9 and C15 written (17 of 30); the validator warns about overlapping words in drawings (two fixed in C12 and C16); reviewers now render and look at every week's drawings.
- 2026-12-19: Architecture: C13 and C17 written (19 of 30); route test of 14 finished courses (868 visits, 0 problems); page tests moved into `tests/`; the hub entry script prepared and checked on a copy (not run; publishing waits for the owner's yes).
- 2026-12-19: Architecture: C18 written (20 of 30); C9 and C15 reviewed (15 in all); a lead check corrected C9's door-swing rule to ADA 603.2.3; finals, midterms and challenges of 13 reviewed courses all graded right with the key; P1 (first ARE review) writing.
- 2026-12-19: Architecture: C19 and C20 written (22 of 30); C13 and C17 reviewed (17 in all); P1-P3 writing.
- 2026-12-19: Architecture: J10 written (23 of 30); C18 and C19 reviewed (19 in all); P4 and P5 writing.
- 2026-12-19: Architecture: C21 written (24 of 30, every degree course done); C20 reviewed (20 in all); all six ARE reviews (P1-P6) writing, with H15 and H16.
- 2026-12-19: Architecture: H15 written (25 of 30); the C12 generators finished (12 generators, 85 kinds, all checks pass) and went to a wording review (gen/gen_review_template.txt, gen/make_gen_review.py).
- 2026-12-19: Architecture: the C14 generators finished (12 generators, 62 kinds, all checks pass) and went to wording review.
- 2026-12-19: Architecture: H16 written (26 of 30: every course but the six ARE reviews); J10 reviewed (21 in all).
- 2026-12-19: Architecture: all four generator parts written (C7, C10, C12 and C14: 48 generators, about 296 kinds; every check passes and was rerun by the lead) and in wording review; C21 reviewed (22 in all).
- 2026-12-19: Architecture: P1 written (27 of 30); H15 and H16 reviewed (24 in all, every course except the ARE reviews).
- 2026-12-19: Architecture: P2 written (28 of 30); P1 reviewed (25 in all); C12 generator wording reviewed; all 48 generators pass together; the Architecture courses are listed in TEAM.md for Codex and Grok second-opinion reviews (25 ready).
- 2026-12-20: Architecture: a usage limit stopped eight agents late on Dec 19 (the P3-P6 writers, the P2 review and the C7, C10 and C14 generator reviews); all resumed from their files after it reset. The generator parts still pass their tests.
- 2026-12-20: Architecture: P4 written (29 of 30 with P3, P5 and P6 still part written); C14 generator wording reviewed (about 40 fixes).
- 2026-12-20: Architecture: P3 written; C10 generator wording reviewed (about 45 fixes, no key changed); only P5 and P6 remain to write.
- 2026-12-20: Architecture: all 30 new courses written (P5 and P6 last); 27 reviewed; all four generator parts reviewed and final (lead fix to the column problems' elastic-buckling claim).
- 2026-12-20: Architecture: P4 reviewed (28 in all) with lead fixes; the full route test of all 65 courses is running; P5 and P6 under review.
- 2026-12-20: Architecture: all 30 new courses written and reviewed (701 reviewer fixes plus lead fixes); P5 and P6 reviewed last; TEAM.md marks all 30 ready for second-opinion review; the site rebuilt (18.1 MB) and the final tests running.
- 2026-12-20: Architecture: route test of all 65 courses passes (3,984 visits; one phone overflow fixed); all 30 new finals graded right with the key; privacy scan clean.
- 2026-12-20: Architecture: every new course's midterm and challenge graded right with the key (30 challenges 13/13); UI flow test 27/27; the page rebuilt after a last check found one stale sentence in C9's project review guide, and all 65 courses in it now match their sources. Built, tested and ready to publish on the owner's yes.
- 2026-12-20: Architecture published with the owner's yes ("Yes, publish and add to hub"): live at https://cbaird26.github.io/learning-foundation/architecture/ (hub folder `architecture/`; the Pages deployment succeeded; both pages fetched live) and listed on the hub (seventeen schools). Its 30 new courses are ready for Codex and Grok second-opinion reviews (see TEAM.md). Next: queue item 12.
- 2026-12-20: Pharmacy chosen as the next school (queue item 12), with the owner's choices: features "Fresh exam-style problems", "Calculation tools", "Case studies" and "Python in the page"; "Claude writes all", with Codex and Grok second-opinion reviews. Step 0 (current exam, licensure and accreditation facts) started.
- 2026-12-20: Pharmacy step 1 done: 82 courses (50 reused and revalidated, 32 new: 14 in pharmacy practice and the pharmaceutical sciences, 12 in pharmacotherapy, 2 in advanced practice, 4 licensure reviews); catalog and course files built; step 2 (brief, tools, generators, pharmacy Python module, rebranding) started.
- 2026-12-20: Pharmacy step 2: the in-page pharmacy Python module written and verified (209 independent checks; 159 calls identical in the browser); the app rebranded; seven calculation tools built and checked against the module in a browser (226 values, 0 problems).
- 2026-12-20: Pharmacy: the writer brief and reviewer prompt rewritten for pharmacy (units, drug names, person-first language, the rule that doses and targets are given rather than recalled, the safety rules, the exam and accreditation facts); the validator retuned (patient cases with care-process steps, course-level case and calculation requirements, checks for error-prone abbreviations that spare laboratory units and chemistry); a validated example lesson written (D13 week 4, sampling and interpreting drug levels); all 50 reused courses revalidated (4,306 items, 0 errors).
- 2026-12-20: Pharmacy step 2 nearly done: the validated example lesson, the rewritten generator framework, the first generator part (D2 Pharmaceutical calculations: 12 generators, 2,000 seeds each, 4,800 items cross-checked in Python with 0 mismatches), and writer prompts for all 32 new courses. Step 3 (writing the courses) started.
- 2026-12-21: Pharmacy steps 3, 4 and 5 done: all 32 new courses written and each reviewed by a different agent (1,022 reviewer fixes, followed by the lead's own checks of what the reviewers could not confirm); the 82 courses build into one page of 22.6 MB that matches its sources; a Practice exams page added (NAPLEX-style, Foundations and pharmacy law sittings) because the review courses promised long timed sittings the page could not supply. The last review found a HIPAA Privacy Rule amendment published on 19 November 2026, now taught in both law courses. Step 6 (testing the page) is under way; steps 7 and 8 wait for the owner's yes.
- 2026-12-22: Pharmacy step 6 done: the final build passes every suite (4,996 route visits at two widths with no problem after one heading fix; every new course's final, midterm and challenge with the key; the practice exams and their drills; the tools and the Python module), matches its sources and holds nothing personal. Added on the way: a Foundations practice exam and one-area drills, the law exam scored by the outline's areas, and the 32 new courses listed in TEAM.md for second-opinion reviews. Steps 7 and 8 (publish, add to the hub) are prepared and rehearsed on a scratch copy and wait for the owner's yes.
- 2026-12-22: Pharmacy published with the owner's yes ("Yes, publish and add to hub"): live at https://cbaird26.github.io/learning-foundation/pharmacy/ (hub folder `pharmacy/`, commit `bc139f1`; the Pages deployment succeeded; checked by fetching it and by loading it in a real browser: 82 courses, the practice exams and drills, rendered math, the tools, no script error), and listed on the hub, which now says eighteen schools. In the same answer the owner chose the next school, Chemistry and biochemistry (queue item 13), with fresh problems, chemistry tools, click-the-structure questions and Python in the page.
- 2026-12-22: Chemistry and biochemistry, step 0 done: the path ends at the first year of a PhD (placement exams in five areas, first-year courses, cumulative exams and the research proposal); the degree standards are the 2023 ACS guidelines and ASBMB's four core concepts; every GRE subject test in the field is gone, so the practice sittings follow the ACS placement exams' lengths with the school's own questions.
- 2026-12-22: Chemistry and biochemistry, step 1 done: 85 courses (51 reused, 34 new) in `schools/chemistry`, with catalog, briefs and reused lessons validated; the app, brief and tests there are still Pharmacy's copies until step 2.
- 2026-12-22: Chemistry and biochemistry, step 2, first part: the structure engine (`src/mol.js`) and click-the-structure questions are in (lesson format, validator checks, page, tests: 508 checks, with the drawn wedges of 136 stereocenters read back from the picture). The rest of step 2 is listed in its row, in order: the `chem` Python module, the tools, the practice sittings, the rebrand, the brief and writers' pack, the generators, the page tests.
- 2026-12-22: Chemistry and biochemistry, step 2 done: the `chem` Python module and seventeen tools, six practice exams, the school's own pages and colors, the writers' brief with a validated example lesson, the review guide and 34 writer prompts, generators of fresh problems for 31 lessons (173 kinds, checked against the Python module), and the page tests. Four faults found and fixed on the way are in the step's row; one of them, a grader that marked any answer right for a key smaller than 1e-12 (three reused questions, two in high-school physics and one in general biology, have such keys), is also in the live schools that share those lessons and waits for the owner's yes. Next: the owner chooses who writes the 34 new courses.
- 2026-12-23: Chemistry and biochemistry, step 3 under way with helper agents (the owner's choice). U3, U1, U7 and U8 are drafted and validate (120 questions each, 0 errors, 0 warnings, both audits clean) and are with their reviewers; C3, C11 and B1 are being written. **A fault found through U7's writer and fixed in the structure engine** (`src/mol.js`, `shape()`): the count of different carbons went by bonds alone plus R/S labels, so it gave 4 carbon-13 signals for 2-methylbut-2-ene (it shows 5: the two CH3 on C2 differ, one being cis to the third), 2 for N,N-dimethylformamide (3), 9 for menthol (10), and 3 for meso-butane-2,3-diol (2: its R and S centers are mirror images). The engine now lists every renumbering of the atoms that keeps the bonds and keeps those that are a turn or a mirror image of the whole molecule (every four-bonded atom kept the same way round, or every one reversed; cis partners kept cis across double bonds and amide bonds); atoms that such a renumbering exchanges are the same. Where the count depends on something the SMILES leaves open, it says so and gives no number. Checked against 127 compounds with known counts (`tests/mol_test.js`, 687 checks, 0 failed). What it touched: two generators (the carbon-signal counts of C15-01 and U7-08) could draw four library compounds with a wrong key (2-methylbut-2-ene, 4-methylpent-3-en-2-one, a methylhexadiene, geraniol); they now use only compounds whose count is the same by either rule. No lesson key changed: all 51 reused courses and the four drafts validate against the corrected engine, and the reviewers of U7 and U8 have been told to compare every spectrum's signal count with the corrected tool. Nothing of this school is live yet. `toolkit/BRIEF.md` (Symmetry) and `toolkit/structinfo.py` describe the rule; `struct(s).carbons_by_constitution` gives the count by bonds alone.
- 2026-12-23: Chemistry and biochemistry: U3 reviewed (27 fixes, no key changed; report in `work/reviews/U3.md`). Three things its reviewer raised for the lead are done: the checker now reads subscripted symbols typed side by side (`T_1T_2`, `P_1V_1/T_1`, `T_{1}`; before, a learner saw "Cannot read properties of null"); the tolerance audit reads a prompt that names two counts of significant figures; and the audit now lists answers on a rounding edge (asked to decimal places with a half-unit tolerance while the unrounded answer lies within 0.15 of a unit of a rounding boundary, so that a learner who rounds along the way is marked wrong). The brief and the review guide now make one unit of the last place the tolerance for any answer that takes more than one step. The structure engine also declines to count signals for an ion whose charge can be drawn on more than one atom (cyclopentadienide, a 1,3-dialkylimidazolium ion).
- 2026-12-24: Chemistry and biochemistry: the agents were stopped by the plan's 5-hour usage limit on the evening of Dec 23 and resumed on Dec 24. The reviews of U1, U7 and U8 were partway: their edits are in `content/` and each report in `work/reviews/` says how far it got ("IN PROGRESS" until it has a Final line). The writers of C11, B1 and C3 had saved nothing yet; writers are now told to save and validate each lesson before starting the next.
- 2026-12-24: Chemistry and biochemistry: U1, U7 and U8 reviewed (60, 57 and 17 fixes; reports in `work/reviews/`). In U1 the table of EDTA fractions did not follow from the acid constants printed above it and two nickel results did not follow from their weighings; in U7 the project printed its own answer key in a rubric line and several shifts lay outside the ranges beside them; in U8 two equilibria mixed pKa scales and an exam item repeated a worked example. No answer key asked of a learner was wrong except the nickel standard deviation. What the reviewers raised about the tools is done: the validator refuses matrix rows whose right answers follow the order of the columns, alternate or cycle (nine items had them; all reordered); a worksheet blank whose exact value lies near a rounding boundary also accepts the neighboring value, and fresh generated answers follow the same rule; a tiny worksheet blank no longer accepts zero; a project can have a `key:` that stays folded until opened; the structure explorer shows how many different carbons a structure has; and every structure generator leaves out the compounds its lesson already uses (`scripts/gen_used.js`, run by `scripts/build_generators.py`). All 51 reused courses still validate. The page test passes: 39 checks, 321 questions of the new lessons graded right with their keys.
- 2026-12-24: Chemistry and biochemistry, first ten new courses written and reviewed: U1, U2, U3, U4, U6, U7, U8, B1, C3 and C11 (about 1,160 questions). Fixes by reviewers: 60, 39, 27, 36, 38, 57, 17, 50, 119 and 40. The most serious: C3 keyed two incompatible oxidizers as safe to store together and averaged portions of different mass as replicates; U4 keyed a forbidden transition as the longest-wavelength absorption; B1 said that 3N samples find every variant of a library (they cover 95% of it) and its project data removed the wrong side of a pH profile; nine C11 code items accepted programs with the mistake the lesson warns about. Raised by reviewers and done by the lead: the validator now also warns when the right choice of a multiple-choice item is clearly the longest, or habitually the longest or the shortest; a worksheet accepts a typed plus sign; project answers live only in the folded `key:` field, because the page prints every other line of a project from the start; programming writers must run wrong solutions against their tests. Safety facts of C3 that its reviewer could not open were confirmed by the lead with page text (benzoic acid's hazard classes, the federal rule on waste labels, cylinder tolerances, the oxygen limit).
- 2026-12-24 (evening): Chemistry and biochemistry: the writers of U13, U14, B2, B3, U5 and U9 were stopped by the usage limit at 18:38 New York time and resumed at 21:00. The page now shuffles every question that does not outright name a choice by its place (`tests/shuffle_test.py`).
- 2026-12-25 (UTC): Chemistry and biochemistry: U13, U14, B2, B3 and U5 drafted and validated, and in review; U9 is being written. Worked examples now render tables and lists as blocks.
- 2026-12-25: Chemistry and biochemistry published with the owner's yes: live at https://cbaird26.github.io/learning-foundation/chemistry/ (hub folder `chemistry/`, commit `cfa1d72`) and listed on the hub, which now says nineteen schools. **What the last hour before publishing taught:** the lead read the lessons whose reviewers had left a doubt, and found faults that the writer, the reviewer, the lead's first reading and the independent check had all passed: an aldol product drawn as the wrong diastereomer, a triene drawn in a form that cannot close, a selectivity explained backward in five places, a solubility 3.5 times too high, nine reading lines pointing to chapters a book does not have, a matrix row with no clear key. All fixed (`work/lead_checks.txt`, with sources). Two new audits came from it, `tests/stereo_audit.py` and `tests/scheme_balance.js`. The page's Method section and the README now say that no chemist has reviewed the school and that mistakes remain, most likely in the graduate courses. The most useful work left here is a second fact check of G1 to G9 by a different AI.
- 2026-12-26: The faults that the live schools share are fixed in the sources of all nineteen schools and tested; nothing is republished yet (see "Waiting for the owner"). **What the day taught:** every school had been tested inside a wrapper, or without looking, so nobody noticed that the live pages lack a two-line style reset that the first app relied on: everything marked `hidden` showed, and every worked example gave away all its steps at once. Test the file that is served, with nothing around it, and look at it. The checks that found the rest are now in `tools/` and run on every school: `build.sh`, `test_grader.js`, `test_page.py`. A slow reading taken on a busy machine is no longer stored as a failure by the validator or the page builder.
- 2026-12-27: On the owner's yes, republished all nineteen schools with the fixes of December 26 (the hub repository's eleven, seven in their own repositories, and law with its tutor kept). Checked live: every page served that day's version; finance and law byte for byte the tested files, worked examples open with one step, law's tutor connects. The owner chose Earth and climate science as the next school.
