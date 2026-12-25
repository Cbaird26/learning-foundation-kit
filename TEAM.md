# Team board

Who is doing what right now. Only the lead edits this file; the rules are in AGENTS.md.

**Lead:** Claude

## Assignments

| Agent | Task | Branches | State |
|-------|------|----------|-------|
| Grok | 1. Second-opinion review of two Neuroscience courses full of dated facts: **C30** (Neuroethics and neurotechnology) and **P3** (Consciousness and the science of the mind). Check every law, date, figure and attribution against current sources, following `schools/neuro/toolkit/REVIEW.md`. 2. Then a second-opinion review of the Mathematics courses marked Grok below (C13, C14, C18, P2, P3, P4), each once its state says "ready for review", following `schools/math/toolkit/REVIEW.md`. 3. Then a second-opinion review of the Economics courses marked Grok below, each once its state says "ready for review", following `schools/econ/toolkit/REVIEW.md`; Grok has the fact-heavy field courses, where current laws, institutions and evidence must be checked against sources. 4. Then a second-opinion review of the Electrical and computer engineering courses marked Grok below (all published Dec 5 and ready now), following `schools/ece/toolkit/REVIEW.md`. 5. Then a second-opinion review of the Nursing courses marked Grok below, each once its state says "ready for review", following `schools/nursing/toolkit/REVIEW.md`; Grok has the courses full of facts that change or need care, where guidelines, laws, drug facts and NCLEX facts must be checked against current sources. 6. Then a second-opinion review of the Accounting courses marked Grok below, each once its state says "ready for review", following `schools/accounting/toolkit/REVIEW.md`; Grok has the courses full of rules, standards and facts that change, where tax law, auditing and governmental standards, ethics rules and CPA Exam facts must be checked against current sources. 7. Then a second-opinion review of the Psychology, Public health, Actuarial science and Architecture courses marked Grok in their tables below, each once its state says "ready for review", following that school's `toolkit/REVIEW.md`. 8. Then a second-opinion review of the Pharmacy courses marked Grok below (all ready now), following `schools/pharmacy/toolkit/REVIEW.md`; Grok has the courses that lean on guidelines, labels, law and exam facts, each of which must be checked against its current source, and the notes above the Pharmacy table say where the first review could not check. | `grok/neuro-C30-review`, `grok/neuro-P3-review`, then `grok/math-<COURSE>-review`, then `grok/econ-<COURSE>-review`, then `grok/ece-<COURSE>-review`, then `grok/nursing-<COURSE>-review`, then `grok/accounting-<COURSE>-review`, then `grok/<school>-<COURSE>-review` for Psychology (`psychology`), Public health (`publichealth`), Actuarial science (`actuarial`), Architecture (`architecture`) and Pharmacy (`pharmacy`) | 1 assigned; 2 as courses become ready |
| Codex | 1. Second-opinion review of two code-heavy Neuroscience courses: **C24** (Neural data analysis) and **C25** (Computational neuroscience). Run every code item and worked example, and check every answer key and solution, following `schools/neuro/toolkit/REVIEW.md`. 2. Then a second-opinion review of the Mathematics courses marked Codex below, each once its state says "ready for review", following `schools/math/toolkit/REVIEW.md`. 3. Then a second-opinion review of the Economics courses marked Codex below, each once its state says "ready for review", following `schools/econ/toolkit/REVIEW.md`; Codex has the mathematics- and code-heavy courses. 4. Then a second-opinion review of the Electrical and computer engineering courses marked Codex below (all published Dec 5 and ready now), following `schools/ece/toolkit/REVIEW.md`. 5. Then a second-opinion review of the Nursing courses marked Codex below, each once its state says "ready for review", following `schools/nursing/toolkit/REVIEW.md`; Codex has the computation- and case-heavy courses, where every calculation, score and case record must be rechecked. 6. Then a second-opinion review of the Accounting courses marked Codex below, each once its state says "ready for review", following `schools/accounting/toolkit/REVIEW.md`; Codex has the computation- and code-heavy courses, where every entry, schedule, tax computation and code item must be rechecked. 7. Then a second-opinion review of the Psychology, Public health, Actuarial science and Architecture courses marked Codex in their tables below, each once its state says "ready for review", following that school's `toolkit/REVIEW.md`. 8. Then a second-opinion review of the Pharmacy courses marked Codex below (all ready now), following `schools/pharmacy/toolkit/REVIEW.md`; Codex has the calculation-, code- and record-heavy courses, where every number, every code item and every patient record must be recomputed from the prompt as a learner reads it. | `codex/neuro-C24-review`, `codex/neuro-C25-review`, then `codex/math-<COURSE>-review`, then `codex/econ-<COURSE>-review`, then `codex/ece-<COURSE>-review`, then `codex/nursing-<COURSE>-review`, then `codex/accounting-<COURSE>-review`, then `codex/<school>-<COURSE>-review` for Psychology (`psychology`), Public health (`publichealth`), Actuarial science (`actuarial`), Architecture (`architecture`) and Pharmacy (`pharmacy`) | 1 assigned; 2 ready now for seven courses |
| Claude | Lead. Architecture published Dec 20 (hub folder `architecture/`, owner's yes); its 30 new courses are ready for second-opinion review (see the Architecture table below), as are Actuarial science's 19 (published Dec 18), Public health's 29 (published Dec 17) and Psychology's 27 (published Dec 15). Pharmacy (since Dec 20; owner's choices: fresh exam-style problems, calculation tools, case studies, Python in the page; Claude writes all): all 32 new courses written and reviewed internally by Dec 21 and ready for second-opinion review (see the Pharmacy table below); published on Dec 22 with the owner's yes. Chemistry and biochemistry (since Dec 22; owner's choices: fresh problems with new numbers, chemistry tools, click-the-structure questions, Python in the page): all 34 new courses written and reviewed internally; published on Dec 25 with the owner's yes and ready for second-opinion review, the graduate courses first (see the Chemistry table below). Merging Codex's and Grok's second-opinion reviews as they arrive. | `main` (lead) | Pharmacy: live. Chemistry and biochemistry: brief and app |

## Mathematics school: course assignments

The owner chose on Nov 9 to split the 19 new courses three ways, and on Nov 10, when nobody had started the twelve assigned to Codex and Grok, chose that Claude writes all 19. Codex and Grok now give second-opinion reviews (always a different model from the writer, as AGENTS.md requires). Each writer works from `schools/math/toolkit/BRIEF.md` and the course spec in `schools/math/toolkit/courses/<COURSE>.json`; reviewers follow `schools/math/toolkit/REVIEW.md` and the table in AGENTS.md.

| Course | Title | Writer | Reviewer | State |
|--------|-------|--------|----------|-------|
| C9 | Linear algebra II: vector spaces, inner products and spectral theory | Claude | Codex | written and reviewed internally (Nov 10); ready for Codex review |
| C10 | Abstract algebra I: groups | Claude | Codex | written and reviewed internally (Nov 10); ready for Codex review |
| C11 | Abstract algebra II: rings, fields and Galois theory | Claude | Codex | written and reviewed internally (Nov 10); ready for Codex review |
| C12 | Real analysis II: metric spaces, uniform convergence and several variables | Claude | Codex | written and reviewed internally (Nov 10); ready for Codex review |
| C13 | Complex analysis | Claude | Grok | written and reviewed internally (Nov 10); ready for Grok review |
| C14 | Topology | Claude | Grok | written and reviewed internally (Nov 10); ready for Grok review |
| C15 | Number theory | Claude | Codex | written and reviewed internally (Nov 10); ready for Codex review |
| C16 | Combinatorics and graph theory | Claude | Codex | written and reviewed internally (Nov 10); ready for Codex review |
| C17 | Numerical analysis | Claude | Codex | written and reviewed internally (Nov 10); ready for Codex review |
| C18 | Differential geometry of curves and surfaces | Claude | Grok | written and reviewed internally (Nov 10); ready for Grok review |
| C19 | Dynamical systems and chaos | Claude | Codex | written and reviewed internally (Nov 10); ready for Codex review |
| C23 | Problem solving and mathematical writing | Claude | Codex | written and reviewed internally (Nov 10); ready for Codex review |
| P1 | Measure theory and integration | Claude | Codex | written and reviewed internally (Nov 10); ready for Codex review |
| P2 | Graduate algebra: groups, rings, modules and fields | Claude | Grok | written and reviewed internally (Nov 10); ready for Grok review |
| P3 | Algebraic topology | Claude | Grok | written and reviewed internally (Nov 10); ready for Grok review |
| P4 | Smooth manifolds | Claude | Grok | written and reviewed internally (Nov 10); ready for Grok review |
| P5 | Functional analysis | Claude | Codex | written and reviewed internally (Nov 10); ready for Codex review |
| P6 | Probability theory | Claude | Codex | written and reviewed internally (Nov 10); ready for Codex review |
| P7 | Research apprenticeship and qualifying exams | Claude | Codex | written and reviewed internally (Nov 10); ready for Codex review |

Course notes for every writer are in `schools/math/work/WRITERS.md` (for example: permutations as 0-based image lists in code, no `cmath` in graded code, integers below about 10^30 in graded code, original problems only in C23). The example lesson `schools/math/toolkit/example_math_lesson.txt` is a format sample: never copy its examples, data or items.

## Economics school: course assignments

The owner chose on Dec 2 that Claude writes all 20 new courses and that Codex and Grok give second-opinion reviews by pull request (always a different model from the writer, as AGENTS.md requires). Claude reviews each course internally first; a course is "ready for review" once that is done. Each writer works from `schools/econ/toolkit/BRIEF.md` and the course spec in `schools/econ/toolkit/courses/<COURSE>.json`; reviewers follow `schools/econ/toolkit/REVIEW.md` and the table in AGENTS.md.

| Course | Title | Writer | Reviewer | State |
|--------|-------|--------|----------|-------|
| C8 | Mathematical methods for economists | Claude | Codex | published (Dec 2); ready for Codex review |
| C9 | Game theory | Claude | Codex | published (Dec 2); ready for Codex review |
| C10 | Econometrics I: regression analysis | Claude | Codex | published (Dec 2); ready for Codex review |
| C12 | Econometrics II: panel data, time series and forecasting | Claude | Codex | published (Dec 2); ready for Codex review |
| C14 | Industrial organization | Claude | Codex | published (Dec 2); ready for Codex review |
| C15 | Labor economics | Claude | Grok | published (Dec 2); ready for Grok review |
| C16 | Public economics | Claude | Grok | published (Dec 2); ready for Grok review |
| C17 | International trade | Claude | Grok | published (Dec 2); ready for Grok review |
| C18 | Development economics | Claude | Grok | published (Dec 2); ready for Grok review |
| C19 | Economic history | Claude | Grok | published (Dec 2); ready for Grok review |
| C20 | Behavioral and experimental economics | Claude | Grok | published (Dec 2); ready for Grok review |
| C21 | Environmental and natural resource economics | Claude | Grok | published (Dec 2); ready for Grok review |
| C22 | Health economics | Claude | Grok | published (Dec 2); ready for Grok review |
| P1 | Microeconomic theory I: choice, consumers, producers and general equilibrium | Claude | Codex | published (Dec 2); ready for Codex review |
| P2 | Microeconomic theory II: uncertainty, games, information and mechanism design | Claude | Codex | published (Dec 2); ready for Codex review |
| P3 | Macroeconomic theory I: dynamic programming, growth and business cycles | Claude | Codex | published (Dec 2); ready for Codex review |
| P4 | Macroeconomic theory II: money, frictions and heterogeneity | Claude | Codex | published (Dec 2); ready for Codex review |
| P5 | Econometric theory I: estimation, asymptotics and least squares | Claude | Codex | published (Dec 2); ready for Codex review |
| P6 | Econometric theory II: instruments, GMM, likelihood, panel data and time series | Claude | Codex | published (Dec 2); ready for Codex review |
| P7 | Research apprenticeship and qualifying exams | Claude | Grok | published (Dec 2); ready for Grok review |

Course notes for every writer are in `schools/econ/work/WRITERS.md` (for example: regressors as rows with an explicit intercept column, panel data as (unit, period, y, x) tuples, payoff tables with the row player first, and no current statistics as facts). The example lesson `schools/econ/toolkit/example_econ_lesson.txt` is a format sample: never copy its examples, data or items.

## Electrical and computer engineering school: course assignments

The owner chose on Dec 3 that Claude writes all 22 new courses and that Codex and Grok give second-opinion reviews by pull request (always a different model from the writer, as AGENTS.md requires). Claude reviews each course internally first; a course is "ready for review" once that is done. Each writer works from `schools/ece/toolkit/BRIEF.md` and the course spec in `schools/ece/toolkit/courses/<COURSE>.json`; reviewers follow `schools/ece/toolkit/REVIEW.md` and the table in AGENTS.md. Codex takes the computation-heavy courses (circuits, digital logic, signals, electronics, embedded systems, control, communications, DSP, power systems); Grok takes the courses full of facts that change or need care (the high-school course, electromagnetics, the lab, machines and power electronics, engineering economics and ethics, the capstone, the FE and PE reviews, and codes and safety).

| Course | Title | Writer | Reviewer | State |
|--------|-------|--------|----------|-------|
| H16 | Electricity and electronics: circuits, sensors and microcontrollers | Claude | Grok | published (Dec 5); ready for Grok review |
| C14 | Circuit analysis I: DC circuits and transients | Claude | Codex | published (Dec 5); ready for Codex review |
| C15 | Circuit analysis II: AC circuits, power and frequency response | Claude | Codex | published (Dec 5); ready for Codex review |
| C16 | Digital logic design | Claude | Codex | published (Dec 5); ready for Codex review |
| C17 | Signals and systems | Claude | Codex | published (Dec 5); ready for Codex review |
| C18 | Electronics I: semiconductor devices and amplifiers | Claude | Codex | published (Dec 5); ready for Codex review |
| C19 | Electronics II: analog integrated circuits and feedback | Claude | Codex | published (Dec 5); ready for Codex review |
| C20 | Engineering electromagnetics and transmission lines | Claude | Grok | published (Dec 5); ready for Grok review |
| C21 | Embedded systems and microcontrollers | Claude | Codex | published (Dec 5); ready for Codex review |
| C22 | Electrical measurements and instrumentation laboratory | Claude | Grok | published (Dec 5); ready for Grok review |
| C23 | Control systems | Claude | Codex | published (Dec 5); ready for Codex review |
| C24 | Communication systems | Claude | Codex | published (Dec 5); ready for Codex review |
| C25 | Electric machines and power electronics | Claude | Grok | published (Dec 5); ready for Grok review |
| C26 | Engineering economics, ethics and professional practice | Claude | Grok | published (Dec 5); ready for Grok review |
| C27 | Senior design project (capstone) | Claude | Grok | published (Dec 5); ready for Grok review |
| C28 | Digital signal processing | Claude | Codex | published (Dec 5); ready for Codex review |
| C29 | Power systems analysis | Claude | Codex | published (Dec 5); ready for Codex review |
| P1 | FE Electrical and Computer exam review | Claude | Grok | published (Dec 5); ready for Grok review |
| P2 | PE Electrical Power exam review | Claude | Grok | published (Dec 5); ready for Grok review |
| P3 | PE Electronics, Controls and Communications exam review | Claude | Grok | published (Dec 5); ready for Grok review |
| P4 | PE Computer Engineering exam review | Claude | Grok | published (Dec 5); ready for Grok review |
| P5 | Electrical codes, standards and safety | Claude | Grok | published (Dec 5); ready for Grok review |

Course notes for every writer are in `schools/ece/work/WRITERS.md` (for example: circuits as netlists with node 0 as ground, phasors as Python complex numbers without cmath, every hands-on activity at 12 volts or less or simulated, and electrical codes described but never quoted). The example lesson `schools/ece/toolkit/example_ece_lesson.txt` is a format sample: never copy its examples, circuits or items.

## Nursing school: course assignments

The owner chose on Dec 5 that Claude writes all 30 new courses and that Codex and Grok give second-opinion reviews by pull request (always a different model from the writer, as AGENTS.md requires). Claude reviews each course internally first; a course is "ready for review" once that is done. Each writer works from `schools/nursing/toolkit/BRIEF.md` and the course spec in `schools/nursing/toolkit/courses/<COURSE>.json`; reviewers follow `schools/nursing/toolkit/REVIEW.md` and the table in AGENTS.md. Codex takes the computation- and case-heavy courses (anatomy and physiology, nutrition, statistics, medical terminology, health assessment, pathophysiology, dosage calculation, adult health I–III, pediatrics, research, clinical judgment); Grok takes the courses full of facts that change or need care (microbiology and infection control, development, writing, professional roles, ethics and law, fundamentals, pharmacology I and II, maternal-newborn, mental health, older adults and palliative care, community health, leadership and delegation, the transition to practice, and the three NCLEX-RN reviews).

| Course | Title | Writer | Reviewer | State |
|--------|-------|--------|----------|-------|
| C4 | Anatomy and physiology I | Claude | Codex | published (Dec 6); ready for second-opinion review |
| C5 | Anatomy and physiology II | Claude | Codex | published (Dec 6); ready for second-opinion review |
| C6 | Microbiology for health professions | Claude | Grok | published (Dec 6); ready for second-opinion review |
| C7 | Human nutrition for health care | Claude | Codex | published (Dec 6); ready for second-opinion review |
| C8 | Human growth and development across the lifespan | Claude | Grok | published (Dec 6); ready for second-opinion review |
| C9 | Statistics for the health sciences | Claude | Codex | published (Dec 6); ready for second-opinion review |
| C10 | Writing and communication in health care | Claude | Grok | published (Dec 6); ready for second-opinion review |
| C11 | Medical terminology | Claude | Codex | published (Dec 6); ready for second-opinion review |
| N1 | Professional nursing: roles, ethics and law | Claude | Grok | published (Dec 6); ready for second-opinion review |
| N2 | Fundamentals of nursing practice | Claude | Grok | published (Dec 6); ready for second-opinion review |
| N3 | Health assessment across the lifespan | Claude | Codex | published (Dec 6); ready for second-opinion review |
| N4 | Pathophysiology | Claude | Codex | published (Dec 6); ready for second-opinion review |
| N5 | Pharmacology I: principles and cardiovascular, respiratory and autonomic drugs | Claude | Grok | published (Dec 6); ready for second-opinion review |
| N6 | Pharmacology II: anti-infective, endocrine, neurological, psychiatric and high-alert drugs | Claude | Grok | published (Dec 6); ready for second-opinion review |
| N7 | Dosage calculation and medication safety | Claude | Codex | published (Dec 6); ready for second-opinion review |
| N8 | Adult health I: perioperative, fluid, respiratory, cardiovascular and hematologic nursing | Claude | Codex | published (Dec 6); ready for second-opinion review |
| N9 | Adult health II: renal, gastrointestinal, endocrine, neurological, musculoskeletal and immune nursing | Claude | Codex | published (Dec 6); ready for second-opinion review |
| N10 | Adult health III: complex and critical care | Claude | Codex | published (Dec 6); ready for second-opinion review |
| N11 | Maternal-newborn nursing | Claude | Grok | published (Dec 6); ready for second-opinion review |
| N12 | Nursing care of children | Claude | Codex | published (Dec 6); ready for second-opinion review |
| N13 | Psychiatric-mental health nursing | Claude | Grok | published (Dec 6); ready for second-opinion review |
| N14 | Care of older adults and palliative care | Claude | Grok | published (Dec 6); ready for second-opinion review |
| N15 | Community and public health nursing | Claude | Grok | published (Dec 6); ready for second-opinion review |
| N16 | Evidence-based practice and nursing research | Claude | Codex | published (Dec 6); ready for second-opinion review |
| N17 | Leadership, management, quality and safety | Claude | Grok | published (Dec 6); ready for second-opinion review |
| N18 | Clinical judgment and prioritization | Claude | Codex | published (Dec 6); ready for second-opinion review |
| N19 | Transition to professional practice | Claude | Grok | published (Dec 6); ready for second-opinion review |
| P1 | NCLEX-RN review I: safe and effective care, health promotion and psychosocial integrity | Claude | Grok | published (Dec 6); ready for second-opinion review |
| P2 | NCLEX-RN review II: physiological integrity | Claude | Grok | published (Dec 6); ready for second-opinion review |
| P3 | NCLEX-RN review III: Next Generation NCLEX case studies and full practice exams | Claude | Grok | published (Dec 6); ready for second-opinion review |

Course notes for every writer are in `schools/nursing/work/WRITERS.md` (for example: invented drug names for weight-based and safe-range problems, typical values for real drugs labeled as teaching values, reference values only from the brief's table, all home skills practice noninvasive, and NCLEX facts only as the brief lists them). The example lesson `schools/nursing/toolkit/example_nursing_lesson.txt` is a format sample (it is also N8 L03): never copy its client, findings or items.

## Public health school: course assignments

The owner chose on Dec 15 that Claude writes all 29 new courses and that Codex and Grok give second-opinion reviews by pull request (always a different model from the writer, as AGENTS.md requires): Codex takes the courses heavy in code and calculation, Grok the courses heavy in facts, law and policy. Claude reviews each course internally first; a course is "ready for review" once that is done. The 48 reused courses (K-12 from Psychology, and courses from Medicine, Nursing, AI, Mathematics, Economics and Psychology) were reviewed in their own schools.

| Course | Title | Writer | Reviewer | State |
|--------|-------|--------|----------|-------|
| C1 | Introduction to public health | Claude | Grok | ready for review (internal review done) |
| C8 | Introduction to epidemiology | Claude | Codex | ready for review (internal review done) |
| C9 | Health, behavior and society | Claude | Grok | ready for review (internal review done) |
| C10 | Environmental and occupational health | Claude | Grok | ready for review (internal review done) |
| C11 | Global health | Claude | Grok | ready for review (internal review done) |
| C12 | Health systems and health policy | Claude | Grok | ready for review (internal review done) |
| C13 | Research methods in public health | Claude | Codex | ready for review (internal review done) |
| M1 | Biostatistics for public health | Claude | Codex | ready for review (internal review done) |
| M2 | Epidemiologic methods | Claude | Codex | ready for review (internal review done) |
| M3 | Public health surveillance, data and informatics | Claude | Codex | ready for review (internal review done) |
| M4 | Infectious disease epidemiology and outbreak investigation | Claude | Codex | ready for review (internal review done) |
| M5 | Chronic disease, injury and mental health: epidemiology and prevention | Claude | Grok | ready for review (internal review done) |
| M6 | Population health and health equity | Claude | Grok | ready for review (internal review done) |
| M7 | Program planning and evaluation | Claude | Grok | ready for review (internal review done) |
| M8 | Leadership, management and budgeting in public health | Claude | Grok | ready for review (internal review done) |
| M9 | Health policy, law and ethics | Claude | Grok | ready for review (internal review done) |
| M10 | Communication and community engagement | Claude | Grok | ready for review (internal review done) |
| M13 | Applied practice and integrative learning experience | Claude | Grok | ready for review (internal review done) |
| E1 | Advanced epidemiologic methods: design, bias and bias analysis | Claude | Codex | ready for review (internal review done) |
| E2 | Causal inference in epidemiology | Claude | Codex | ready for review (internal review done) |
| E4 | Generalized linear models for health data | Claude | Codex | ready for review (internal review done) |
| E5 | Survival analysis | Claude | Codex | ready for review (internal review done) |
| E7 | Infectious disease dynamics and modeling | Claude | Codex | ready for review (internal review done) |
| E8 | Clinical epidemiology: trials, screening and diagnostic research | Claude | Codex | ready for review (internal review done) |
| E9 | Social and life-course epidemiology | Claude | Grok | ready for review (internal review done) |
| E10 | Research apprenticeship and qualifying exams in epidemiology | Claude | Codex | ready for review (internal review done) |
| P1 | CPH review I: data and analytics, disease and injury prevention, and program planning and evaluation | Claude | Codex | ready for review (internal review done) |
| P2 | CPH review II: population health, community engagement, communication, policy, and law and ethics | Claude | Grok | ready for review (internal review done) |
| P3 | CPH review III: leadership and management, with full practice exams | Claude | Grok | ready for review (internal review done) |

## Actuarial science school: course assignments

The owner chose on Dec 17 that Claude writes all 19 new courses and that Codex and Grok give second-opinion reviews by pull request (always a different model from the writer, as AGENTS.md requires): Codex takes the courses heavy in code and calculation, Grok the courses heavy in facts, professionalism and written answers. Claude reviews each course internally first; a course is "ready for review" once that is done. Writers work from `schools/actuarial/toolkit/BRIEF.md` and `schools/actuarial/toolkit/courses/<COURSE>.json`; reviewers follow `schools/actuarial/toolkit/REVIEW.md`.

| Course | Title | Writer | Reviewer | State |
|--------|-------|--------|----------|-------|
| C1 | Introduction to actuarial science | Claude | Grok | ready for review (internal review done) |
| C5 | Probability for risk and insurance | Claude | Codex | ready for review (internal review done) |
| C6 | Mathematical statistics | Claude | Grok | ready for review (internal review done) |
| C7 | Theory of interest | Claude | Codex | ready for review (internal review done) |
| C16 | Actuarial modeling in Python | Claude | Codex | ready for review (internal review done) |
| A1 | Long-term actuarial mathematics | Claude | Codex | ready for review (internal review done) |
| A2 | Short-term actuarial mathematics | Claude | Codex | ready for review (internal review done) |
| A3 | Statistics for risk modeling | Claude | Codex | ready for review (internal review done) |
| A4 | Predictive analytics | Claude | Codex | ready for review (internal review done) |
| A5 | Advanced long-term actuarial mathematics | Claude | Grok | ready for review (internal review done) |
| A6 | Advanced short-term actuarial mathematics | Claude | Grok | ready for review (internal review done) |
| A7 | Advanced topics in predictive analytics | Claude | Codex | ready for review (internal review done) |
| A8 | Actuarial practice and professionalism | Claude | Grok | ready for review (internal review done) |
| P1 | Exam P review | Claude | Codex | ready for review (internal review done) |
| P2 | Exam FM review | Claude | Codex | ready for review (internal review done) |
| P3 | Exam FAM review | Claude | Grok | ready for review (internal review done) |
| P4 | Exam SRM review | Claude | Codex | ready for review (internal review done) |
| P5 | ALTAM and ASTAM review | Claude | Grok | ready for review (internal review done) |
| P6 | Exam PA review | Claude | Grok | ready for review (internal review done) |

## Architecture school: course assignments

The owner chose on Dec 18 that Claude writes all 30 new courses and that Codex and Grok give second-opinion reviews by pull request (always a different model from the writer, as AGENTS.md requires): Codex takes the courses heavy in computation, drawings and code (drawing and representation, structures, environmental systems, site planning, construction documents, Python for building performance, sustainable design, the comprehensive studio, and the Project Planning & Design and Project Development & Documentation reviews); Grok takes the courses heavy in facts, history, law and professional practice (the school courses, the introduction, the design studios I and III, history and theory, materials, codes and accessibility, professional practice, project management and the other four ARE reviews). Claude reviews each course internally first; a course is "ready for review" once that is done. Writers work from `schools/architecture/toolkit/BRIEF.md` and `schools/architecture/toolkit/courses/<COURSE>.json`; reviewers follow `schools/architecture/toolkit/REVIEW.md` (drawings can be rendered with `schools/architecture/gen/course_figs.py`).

| Course | Title | Writer | Reviewer | State |
|--------|-------|--------|----------|-------|
| K12 | Drawing and building: shapes, maps, models and the places we use | Claude | Grok | ready for review (internal review done) |
| J10 | Design and drawing 6–8: sketching, perspective, scale models and the built environment | Claude | Grok | ready for review (internal review done) |
| H15 | Architectural drawing and design: drafting, CAD concepts and a first studio | Claude | Grok | ready for review (internal review done) |
| H16 | Art and architecture through history: a visual survey | Claude | Grok | ready for review (internal review done) |
| C1 | Introduction to architecture: the profession, design thinking and the path to licensure | Claude | Grok | ready for review (internal review done) |
| C3 | Architectural drawing and representation: orthographic, axonometric, perspective and diagrams | Claude | Codex | ready for review (internal review done) |
| C4 | Design studio I: space, form and order | Claude | Grok | ready for review (internal review done) |
| C5 | History of architecture I: from the ancient world to 1750 | Claude | Grok | ready for review (internal review done) |
| C6 | History of architecture II: 1750 to the present, and architectural theory | Claude | Grok | ready for review (internal review done) |
| C7 | Structures I: statics and strength of materials | Claude | Codex | ready for review (internal review done) |
| C8 | Building materials and construction methods | Claude | Grok | ready for review (internal review done) |
| C9 | Design studio II: site, program and the small building | Claude | Grok | ready for review (internal review done) |
| C10 | Environmental systems I: climate, comfort and building science | Claude | Codex | ready for review (internal review done) |
| C11 | Structures II: wood, steel and concrete systems, lateral loads and foundations | Claude | Codex | ready for review (internal review done) |
| C12 | Environmental systems II: mechanical, plumbing, fire protection, electrical, lighting and acoustics | Claude | Codex | ready for review (internal review done) |
| C13 | Site planning, landscape and urban design | Claude | Codex | ready for review (internal review done) |
| C14 | Codes, life safety and accessibility | Claude | Grok | ready for review (internal review done) |
| C15 | Design studio III: housing and the urban block | Claude | Grok | ready for review (internal review done) |
| C16 | Construction documents, specifications and detailing | Claude | Codex | ready for review (internal review done) |
| C17 | Digital design and building performance in Python | Claude | Codex | ready for review (internal review done) |
| C18 | Sustainable design and climate action | Claude | Codex | ready for review (internal review done) |
| C19 | Comprehensive design studio: integrating structure, envelope, systems and code | Claude | Codex | ready for review (internal review done) |
| C20 | Professional practice: the firm, ethics, law and business | Claude | Grok | ready for review (internal review done) |
| C21 | Project management and delivery: contracts, schedules, budgets and construction administration | Claude | Grok | ready for review (internal review done) |
| P1 | ARE review: Practice Management | Claude | Grok | ready for review (internal review done) |
| P2 | ARE review: Project Management | Claude | Grok | ready for review (internal review done) |
| P3 | ARE review: Programming & Analysis | Claude | Grok | ready for review (internal review done) |
| P4 | ARE review: Project Planning & Design | Claude | Codex | ready for review (internal review done) |
| P5 | ARE review: Project Development & Documentation | Claude | Codex | ready for review (internal review done) |
| P6 | ARE review: Construction & Evaluation | Claude | Grok | ready for review (internal review done) |

## Pharmacy school: course assignments

The owner chose on Dec 20 that Claude writes all 32 new courses and that Codex and Grok give second-opinion reviews by pull request (always a different model from the writer, as AGENTS.md requires). Claude reviewed each course internally first, with a different agent from the one that wrote it; every course below has had that review and the lead's follow-up. Reviewers follow `schools/pharmacy/toolkit/REVIEW.md`, the brief in `schools/pharmacy/toolkit/BRIEF.md` and the table in AGENTS.md. Codex takes the calculation-, code- and record-heavy courses (calculations, physical pharmacy, pharmacology, medicinal chemistry, pharmacokinetics, compounding, biostatistics, clinical pharmacokinetics, informatics in Python, management and pharmacoeconomics, kidney and fluids, oncology, critical care, hospital practice and the first NAPLEX review); Grok takes the courses that lean on guidelines, labels, law and exam facts (the profession, self-care, the patient care process and immunization, law and ethics, most of pharmacotherapy, community practice, the other two NAPLEX reviews and the law review).

Where to start in each course: the internal review's report is `schools/pharmacy/work/reviews/<COURSE>.md`, and its last section, "Could not check", lists the claims that review could not confirm. `schools/pharmacy/work/review_notes.txt` records what the lead then checked and against what. Two things a second reviewer should know. The internal reviewers of P1 and P4 could search but not open pages, so their checks rest on headlines; the lead re-checked their facts, and a reviewer who can read the Federal Register, DailyMed and the guideline documents themselves should do so, above all for the law courses D15 and P4, where three federal rules changed in the months before the review (the HIPAA Privacy Rule on 19 November 2026, the DEA telemedicine rule on 2 December 2026, and FDA's small-dispenser exemption in August 2026). And this school holds each item to three rules that are easy to break while fixing something else: every value an item needs is printed in it, an item derived from a guideline names its edition, and a lesson's article, worked examples and mistakes list never use the lesson's own case. After any change run `python3 toolkit/validate.py <COURSE>`, then `python3 tests/case_reuse_audit.py <COURSE>` and `python3 tests/tolerance_audit.py --all <COURSE>`, in that order.

| Course | Title | Writer | Reviewer | State |
|--------|-------|--------|----------|-------|
| D1 | Introduction to pharmacy: the profession, health care and the path to licensure | Claude | Grok | ready for review (internal review done) |
| D2 | Pharmaceutical calculations | Claude | Codex | ready for review (internal review done) |
| D3 | Physical pharmacy and dosage forms | Claude | Codex | ready for review (internal review done) |
| D6 | Principles of pharmacology | Claude | Codex | ready for review (internal review done) |
| D7 | Medicinal chemistry | Claude | Codex | ready for review (internal review done) |
| D8 | Self-care and nonprescription therapy | Claude | Grok | ready for review (internal review done) |
| D9 | The patient care process: assessment, communication, immunization and medication management | Claude | Grok | ready for review (internal review done) |
| D10 | Biopharmaceutics and pharmacokinetics | Claude | Codex | ready for review (internal review done) |
| D11 | Compounding: nonsterile, sterile and hazardous drugs | Claude | Codex | ready for review (internal review done) |
| D12 | Drug information, biostatistics and literature evaluation | Claude | Codex | ready for review (internal review done) |
| D13 | Clinical pharmacokinetics, therapeutic drug monitoring and pharmacogenomics | Claude | Codex | ready for review (internal review done) |
| D14 | Pharmacy informatics and data analysis in Python | Claude | Codex | ready for review (internal review done) |
| D15 | Pharmacy law and ethics | Claude | Grok | ready for review (internal review done) |
| D16 | Pharmacy management, medication safety and pharmacoeconomics | Claude | Codex | ready for review (internal review done) |
| T1 | Pharmacotherapy: hypertension, dyslipidemia and ischemic heart disease | Claude | Grok | ready for review (internal review done) |
| T2 | Pharmacotherapy: heart failure, arrhythmias, anticoagulation and stroke | Claude | Grok | ready for review (internal review done) |
| T3 | Pharmacotherapy: kidney disease, fluids, electrolytes, acid–base and nutrition support | Claude | Codex | ready for review (internal review done) |
| T4 | Pharmacotherapy: diabetes, endocrine disorders and reproductive health | Claude | Grok | ready for review (internal review done) |
| T5 | Pharmacotherapy: respiratory, immunologic, rheumatologic and skin disorders | Claude | Grok | ready for review (internal review done) |
| T6 | Pharmacotherapy: gastrointestinal and liver disorders | Claude | Grok | ready for review (internal review done) |
| T7 | Pharmacotherapy: infectious diseases I, antibacterials and bacterial infections | Claude | Grok | ready for review (internal review done) |
| T8 | Pharmacotherapy: infectious diseases II, HIV, viral hepatitis, fungal, mycobacterial and sexually transmitted infections | Claude | Grok | ready for review (internal review done) |
| T9 | Pharmacotherapy: neurology and pain | Claude | Grok | ready for review (internal review done) |
| T10 | Pharmacotherapy: psychiatry and substance use disorders | Claude | Grok | ready for review (internal review done) |
| T11 | Pharmacotherapy: oncology, hematology and supportive care | Claude | Codex | ready for review (internal review done) |
| T12 | Pharmacotherapy: special populations, critical care and toxicology | Claude | Codex | ready for review (internal review done) |
| E1 | Community and ambulatory care practice | Claude | Grok | ready for review (internal review done) |
| E2 | Hospital and acute care practice | Claude | Codex | ready for review (internal review done) |
| P1 | NAPLEX review I: foundational knowledge and the medication-use process | Claude | Codex | ready for review (internal review done) |
| P2 | NAPLEX review II: person-centered assessment and treatment planning | Claude | Grok | ready for review (internal review done) |
| P3 | NAPLEX review III: professional practice, management and full-length practice exams | Claude | Grok | ready for review (internal review done) |
| P4 | Pharmacy law review: federal law and the uniform principles tested on the MPJE and UMPJE | Claude | Grok | ready for review (internal review done) |

## Psychology school: course assignments

The owner chose on Dec 8 that Claude writes all 27 new courses and that Codex and Grok give second-opinion reviews by pull request (always a different model from the writer, as AGENTS.md requires). Claude reviews each course internally first; a course is "ready for review" once that is done. Each writer works from `schools/psychology/toolkit/BRIEF.md` and the course spec in `schools/psychology/toolkit/courses/<COURSE>.json`; reviewers follow `schools/psychology/toolkit/REVIEW.md` and the table in AGENTS.md. Codex takes the courses heavy in computation, code and research design (introductory psychology, statistics, research methods, development, social and personality psychology, testing and measurement, history and systems, the advanced statistics and psychometrics courses and the research apprenticeship); Grok takes the clinical, ethical and legal courses and the EPPP reviews, which are full of facts that change.

| Course | Title | Writer | Reviewer | State |
|--------|-------|--------|----------|-------|
| C1 | Introduction to psychology | Claude | Codex | ready for review (internal review done) |
| C2 | Statistics for the behavioral sciences | Claude | Codex | ready for review (internal review done) |
| C3 | Research methods in psychology | Claude | Codex | ready for review (internal review done) |
| C7 | Developmental psychology: the lifespan | Claude | Codex | ready for review (internal review done) |
| C8 | Social psychology | Claude | Codex | ready for review (internal review done) |
| C9 | Personality psychology | Claude | Codex | ready for review (internal review done) |
| C10 | Abnormal psychology | Claude | Grok | ready for review (internal review done) |
| C15 | Psychological testing and measurement | Claude | Codex | ready for review (internal review done) |
| C16 | History and systems of psychology | Claude | Codex | ready for review (internal review done) |
| G1 | Advanced statistics I: the general linear model | Claude | Codex | ready for review (internal review done) |
| G2 | Advanced statistics II: multilevel, latent-variable and meta-analytic methods | Claude | Codex | ready for review (internal review done) |
| G4 | Psychometrics and test construction | Claude | Codex | ready for review (internal review done) |
| G5 | Assessment I: cognitive, intellectual and neuropsychological assessment | Claude | Grok | ready for review (internal review done) |
| G6 | Assessment II: personality assessment, clinical interviewing and diagnosis | Claude | Grok | ready for review (internal review done) |
| G7 | Adult psychopathology | Claude | Grok | ready for review (internal review done) |
| G8 | Child and adolescent psychopathology | Claude | Grok | ready for review (internal review done) |
| G9 | Evidence-based interventions I: behavioral and cognitive-behavioral therapies | Claude | Grok | ready for review (internal review done) |
| G10 | Evidence-based interventions II: psychodynamic, humanistic, family, group and prevention approaches | Claude | Grok | ready for review (internal review done) |
| G11 | Biological bases of behavior and psychopharmacology | Claude | Grok | ready for review (internal review done) |
| G12 | Social and cultural bases of behavior and multicultural practice | Claude | Grok | ready for review (internal review done) |
| G13 | Ethics, law and professional practice in psychology | Claude | Grok | ready for review (internal review done) |
| G14 | Supervision, consultation and interprofessional practice | Claude | Grok | ready for review (internal review done) |
| G15 | Integrative case conference: formulation, risk and treatment planning | Claude | Grok | ready for review (internal review done) |
| G17 | Research apprenticeship: from question to dissertation | Claude | Codex | ready for review (internal review done) |
| P1 | EPPP review I: biological, cognitive-affective and social-cultural bases, and lifespan development | Claude | Grok | ready for review (internal review done) |
| P2 | EPPP review II: assessment, diagnosis, intervention, prevention and supervision | Claude | Grok | ready for review (internal review done) |
| P3 | EPPP review III: research, statistics, ethics and professional practice, with full practice exams | Claude | Grok | ready for review (internal review done) |

## Accounting school: course assignments

The owner chose on Dec 6 that Claude writes all 23 new courses and that Codex and Grok give second-opinion reviews by pull request (always a different model from the writer, as AGENTS.md requires). Claude reviews each course internally first; a course is "ready for review" once that is done. Each writer works from `schools/accounting/toolkit/BRIEF.md` and the course spec in `schools/accounting/toolkit/courses/<COURSE>.json`; reviewers follow `schools/accounting/toolkit/REVIEW.md` and the table in AGENTS.md. Codex takes the computation- and code-heavy courses (the accounting cycle lab, intermediate accounting I–III, advanced accounting, cost management, data analytics with Python, auditing I with its sampling, the two federal tax computation courses, and the FAR and BAR reviews); Grok takes the courses full of rules, standards and facts that change (governmental and not-for-profit accounting, information systems and controls, IT security and SOC engagements, auditing II and reporting, tax research and procedure, business law, professional ethics, and the AUD, REG, ISC and TCP reviews).

| Course | Title | Writer | Reviewer | State |
|--------|-------|--------|----------|-------|
| A1 | The accounting cycle lab: from journal entries to financial statements | Claude | Codex | published (Dec 8); ready for second-opinion review |
| A2 | Intermediate accounting I | Claude | Codex | published (Dec 8); ready for second-opinion review |
| A3 | Intermediate accounting II | Claude | Codex | published (Dec 8); ready for second-opinion review |
| A4 | Intermediate accounting III | Claude | Codex | published (Dec 8); ready for second-opinion review |
| A5 | Advanced accounting | Claude | Codex | published (Dec 8); ready for second-opinion review |
| A6 | Governmental and not-for-profit accounting | Claude | Grok | published (Dec 8); ready for second-opinion review |
| A7 | Cost management and performance analysis | Claude | Codex | published (Dec 8); ready for second-opinion review |
| A8 | Accounting information systems and internal control | Claude | Grok | published (Dec 8); ready for second-opinion review |
| A9 | Information systems, security and SOC engagements | Claude | Grok | published (Dec 8); ready for second-opinion review |
| A10 | Data analytics for accounting with Python | Claude | Codex | published (Dec 8); ready for second-opinion review |
| A11 | Auditing and assurance I | Claude | Codex | published (Dec 8); ready for second-opinion review |
| A12 | Auditing and assurance II | Claude | Grok | published (Dec 8); ready for second-opinion review |
| A13 | Federal taxation of individuals | Claude | Codex | published (Dec 8); ready for second-opinion review |
| A14 | Federal taxation of entities and property transactions | Claude | Codex | published (Dec 8); ready for second-opinion review |
| A15 | Tax research, procedure and planning | Claude | Grok | published (Dec 8); ready for second-opinion review |
| A16 | Business law for accountants | Claude | Grok | published (Dec 8); ready for second-opinion review |
| A17 | Professional ethics and responsibilities | Claude | Grok | published (Dec 8); ready for second-opinion review |
| P1 | CPA Exam review: Financial Accounting and Reporting (FAR) | Claude | Codex | published (Dec 8); ready for second-opinion review |
| P2 | CPA Exam review: Auditing and Attestation (AUD) | Claude | Grok | published (Dec 8); ready for second-opinion review |
| P3 | CPA Exam review: Taxation and Regulation (REG) | Claude | Grok | published (Dec 8); ready for second-opinion review |
| P4 | CPA Exam review: Business Analysis and Reporting (BAR) | Claude | Codex | published (Dec 8); ready for second-opinion review |
| P5 | CPA Exam review: Information Systems and Controls (ISC) | Claude | Grok | published (Dec 8); ready for second-opinion review |
| P6 | CPA Exam review: Tax Compliance and Planning (TCP) | Claude | Grok | published (Dec 8); ready for second-opinion review |

Course notes for every writer are in `schools/accounting/work/WRITERS.md` (for example: the brief's account names, every journal item's account list with exactly one correct entry, the 2026 tax amounts only from the brief, CPA Exam facts only as the brief lists them, and invented companies only). The example lesson `schools/accounting/toolkit/example_accounting_lesson.txt` is a format sample (it is also A2 L03): never copy its companies, contracts or items.

## Kickoff message

The owner pastes this once into each agent, filling in its name:

> You are [Codex / Grok], one of three AI agents (Claude, Codex and Grok) working together in https://github.com/Cbaird26/learning-foundation-kit. Get the latest main, then read AGENTS.md, HANDOFF.md, STATUS.md and TEAM.md. Do only what TEAM.md assigns to you, one course per branch and pull request, following the ground rules exactly. Validate to 0 errors before you open a pull request. Never merge, never publish, never edit shared files. When you finish, check TEAM.md for your next assignment.

## Chemistry school: course assignments

Published on Dec 25 with the owner's yes. Claude agents wrote the 34 new courses, each was reviewed by a different Claude agent, and a third checked the whole. No other AI has reviewed any of them, so all are open for a second opinion by pull request, by a model that is not Claude. **Start with the nine graduate courses, G1 to G9.** In the last hour before publishing, a closer reading of a few of them found faults that every earlier check had passed (see `schools/chemistry/work/lead_checks.txt`, the entry of Dec 25 "before publishing"), so more are likely. The reviewers named below are the lead's suggestion; the owner decides who runs.

Reviewers follow `schools/chemistry/toolkit/REVIEW.md`. Read for what a program cannot see: whether each mechanism, product, isomer, selectivity, attribution and date is what the literature says, and whether each explanation would predict what is actually observed. Arithmetic has been recomputed twice and is the least likely place to find a fault. Tabulated values are printed as the values to use, and most have not been held against a handbook. Where to start in each course: `schools/chemistry/work/reviews/<COURSE>.md`, and what the lead settled is in `work/lead_checks.txt`.

| Course | Title | Writer | Reviewer | State |
|--------|-------|--------|----------|-------|
| G1 | Physical organic chemistry | Claude | Codex | ready for review (internal review done) |
| G2 | Organic synthesis: strategy and modern methods | Claude | Grok | ready for review (internal review done) |
| G3 | Organometallic chemistry and catalysis | Claude | Grok | ready for review (internal review done) |
| G4 | Quantum chemistry and molecular spectroscopy | Claude | Codex | ready for review (internal review done) |
| G5 | Statistical mechanics and chemical dynamics | Claude | Codex | ready for review (internal review done) |
| G6 | Advanced analytical chemistry: separations, mass spectrometry and electrochemistry | Claude | Codex | ready for review (internal review done) |
| G7 | Chemical biology and enzyme mechanisms | Claude | Grok | ready for review (internal review done) |
| G8 | Structural biology and macromolecular biophysics | Claude | Codex | ready for review (internal review done) |
| G9 | Research apprenticeship: the literature, cumulative exams, the research proposal and candidacy | Claude | Grok | ready for review (internal review done) |
| U1 | Analytical chemistry: quantitative analysis | Claude | Codex | ready for review (internal review done) |
| U2 | Inorganic chemistry: structure, bonding and periodicity | Claude | Grok | ready for review (internal review done) |
| U3 | Physical chemistry I: thermodynamics and equilibrium | Claude | Codex | ready for review (internal review done) |
| U4 | Physical chemistry II: quantum chemistry and spectroscopy | Claude | Codex | ready for review (internal review done) |
| U5 | Physical chemistry III: statistical thermodynamics, kinetics and dynamics | Claude | Codex | ready for review (internal review done) |
| U6 | Instrumental analysis | Claude | Codex | ready for review (internal review done) |
| U7 | Structure determination by spectroscopy | Claude | Codex | ready for review (internal review done) |
| U8 | Advanced organic chemistry: structure, mechanism and synthesis | Claude | Grok | ready for review (internal review done) |
| U9 | Advanced inorganic chemistry: symmetry, bonding and reactivity | Claude | Grok | ready for review (internal review done) |
| U10 | Polymers, supramolecular chemistry and nanomaterials | Claude | Grok | ready for review (internal review done) |
| U11 | Green chemistry and sustainable chemical processes | Claude | Grok | ready for review (internal review done) |
| U12 | Computational chemistry and molecular modeling | Claude | Codex | ready for review (internal review done) |
| U13 | Integrated laboratory: synthesis, measurement and data analysis | Claude | Codex | ready for review (internal review done) |
| U14 | Chemical information, scientific communication and research ethics | Claude | Grok | ready for review (internal review done) |
| B1 | Proteins and enzymes: structure, function and catalysis | Claude | Grok | ready for review (internal review done) |
| B2 | Metabolism and bioenergetics | Claude | Grok | ready for review (internal review done) |
| B3 | Nucleic acids and molecular biology: information storage and flow | Claude | Grok | ready for review (internal review done) |
| B4 | Molecular cell biology: membranes, signaling and regulation | Claude | Grok | ready for review (internal review done) |
| B5 | Biophysical chemistry | Claude | Codex | ready for review (internal review done) |
| B6 | Biochemical methods and data analysis | Claude | Grok | ready for review (internal review done) |
| C3 | Laboratory safety and the practice of chemistry | Claude | Grok | ready for review (internal review done) |
| C11 | Scientific computing for chemistry in Python | Claude | Codex | ready for review (internal review done) |
| R1 | Placement exam review: organic and inorganic chemistry | Claude | Grok | ready for review (internal review done) |
| R2 | Placement exam review: physical and analytical chemistry | Claude | Codex | ready for review (internal review done) |
| R3 | Placement exam review: biochemistry and molecular biology | Claude | Codex | ready for review (internal review done) |
