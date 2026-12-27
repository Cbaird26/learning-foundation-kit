# Handoff: Learning Foundation

Read this first if you are an AI agent (or a person) picking up this project. It explains what exists, the rules,
how a school is built, and how to keep this handoff current. **STATUS.md** says exactly where the work stopped.

Several agents (Claude, Codex and Grok) now work in this kit at the same time. Read **AGENTS.md** for how that
works, and take your work from **TEAM.md**.

## What this project is

A family of free, Khan Academy-style self-study schools. Each school is a complete path of courses from the basics to
the frontier of one field: every course has 12 weekly lessons (reading, worked examples, common mistakes, free
readings), auto-graded practice, quizzes, a project, a cumulative exam, mastery levels and an error log. Each school is
**one self-contained HTML page** hosted on GitHub Pages, and a hub page links them all.

| School | Live page | Repo | Courses | Storage prefix |
| --- | --- | --- | --- | --- |
| Hub | https://cbaird26.github.io/learning-foundation/ | `learning-foundation` | | reads all below |
| Accounting | https://cbaird26.github.io/learning-foundation/accounting/ | `learning-foundation` (folder `accounting/`) | 66 | `acctlf` |
| Actuarial science | https://cbaird26.github.io/learning-foundation/actuarial-science/ | `learning-foundation` (folder `actuarial-science/`) | 66 | `aslf` |
| AI and machine learning | https://cbaird26.github.io/ai-learning-foundation/ | `ai-learning-foundation` | 66 | `alf` |
| Architecture | https://cbaird26.github.io/learning-foundation/architecture/ | `learning-foundation` (folder `architecture/`) | 65 | `archlf` |
| Chemistry and biochemistry | https://cbaird26.github.io/learning-foundation/chemistry/ | `learning-foundation` (folder `chemistry/`) | 85 | `chemlf` |
| Coding | https://cbaird26.github.io/coding-learning-foundation/ | `coding-learning-foundation` | 63 | `clf` |
| Economics | https://cbaird26.github.io/learning-foundation/economics/ | `learning-foundation` (folder `economics/`) | 66 | `econlf` |
| Electrical and computer engineering | https://cbaird26.github.io/learning-foundation/electrical-and-computer-engineering/ | `learning-foundation` (folder `electrical-and-computer-engineering/`) | 73 | `ecelf` |
| Finance | https://cbaird26.github.io/finance-learning-foundation/ | `finance-learning-foundation` | 63 | `flf` |
| Law | https://cbaird26.github.io/law-school-learning-foundation/ | `law-school-learning-foundation` | 67 | `lsl` |
| Mathematics | https://cbaird26.github.io/learning-foundation/mathematics/ | `learning-foundation` (folder `mathematics/`) | 64 | `mathlf` |
| Medicine | https://cbaird26.github.io/med-school-learning-foundation/ | `med-school-learning-foundation` | 74 | `msl` |
| Metaphysics | https://cbaird26.github.io/metaphysics-learning-foundation/ | `metaphysics-learning-foundation` | 63 | `mlf` |
| Neuroscience and cognitive science | https://cbaird26.github.io/neuroscience-learning-foundation/ | `neuroscience-learning-foundation` | 70 | `nlf` |
| Nursing | https://cbaird26.github.io/learning-foundation/nursing/ | `learning-foundation` (folder `nursing/`) | 60 | `nurslf` |
| Pharmacy | https://cbaird26.github.io/learning-foundation/pharmacy/ | `learning-foundation` (folder `pharmacy/`) | 82 | `rxlf` |
| Psychology | https://cbaird26.github.io/learning-foundation/psychology/ | `learning-foundation` (folder `psychology/`) | 70 | `psychlf` |
| Public health | https://cbaird26.github.io/learning-foundation/public-health/ | `learning-foundation` (folder `public-health/`) | 77 | `phlf` |
| Theoretical physics | https://cbaird26.github.io/toe-learning-foundation/ | `toe-learning-foundation` | 39 | `toe` |

All repos are under the GitHub account `Cbaird26`. This repo (`learning-foundation-kit`) holds the **sources** for every
school and the tools to build new ones; the school repos hold only the built page (Mathematics and Economics live as
folders of the hub repo, because new repos could not be created from the session; either can move to its own repo later).

## Ground rules (do not break these)

1. **Nothing personal, anywhere.** Never name the owner or the curriculum's author, and never put a personal name,
   email address, local file path or account detail in a site, README, commit message or this kit. The GitHub
   account name appears only inside the `github.io` and `github.com` URLs.
2. Never touch the owner's personal homepage repo (`cbaird26.github.io`); it stays private.
3. **Ask the owner before** creating a repo, publishing a site or pushing to a school's live repo. Building and
   testing locally needs no permission.
4. One school per public repo, named `<subject>-learning-foundation`, published with GitHub Pages from branch `main`,
   folder `/` (root). A school repo contains only `index.html` (the built page), `README.md`,
   `THIRD-PARTY-NOTICES.md` (when third-party code such as Brython or KaTeX fonts is embedded) and an empty
   `.nojekyll`.
5. Every new school uses a **new, unique three-letter storage prefix** (its browser data lives under
   `<prefix>-progress-v1`, `<prefix>-errorlog-v1`, `<prefix>-scratchpad-v1`). All schools share one web origin, so a
   reused prefix would mix two schools' progress.
6. Content standards (the full list is in each school's `toolkit/BRIEF.md`): accuracy first, and look up anything
   that can change (exam formats, laws, statistics, survey figures, who holds a role) instead of trusting memory;
   quotations only from texts first published before 1929, everything else paraphrased; contested questions
   (religion, politics, open scientific and philosophical debates) presented with the main views and their strongest
   arguments, never with one side marked "correct"; American spelling; no images (describe diagrams in words and
   tables); every school says plainly that scores do not award credit, degrees or any credential.
7. Commit messages and READMEs describe the work, not the people.

## Repository map

```
HANDOFF.md            this guide
STATUS.md             where the work stands, the next step, and the queue of future schools
package.json          KaTeX (needed by the site build and the math-rendering check)
tools/relocate.py     points every script at this checkout (run once after cloning)
tools/build.sh        validates every course and builds the page of each school named, in the order a fresh clone needs
tools/test_grader.js  the same cases on every school's copy of the answer checker (src/checker.js)
tools/test_page.py    drives a school's built page at the size of a small phone (or `--width 1280`) and checks what all schools share
tools/paths.json      the roots relocate.py last used
hub/index.html        the hub page; its school list is the JSON block id="school-data"
schools/<id>/
  content/<COURSE>/L01.txt … L12.txt, project.txt   lesson sources (the real work)
  toolkit/BRIEF.md       writer brief: the exact file format, item types, levels, content standards, workflow
  toolkit/REVIEW.md      reviewer prompt and checklist (one independent review per course)
  toolkit/example_*.txt  complete, valid example lessons (format samples; never copy their content)
  toolkit/courses/*.json per-course specs for writers: audience, level, weekly topics, project, readings
  toolkit/validate.py    validator: parses a course, runs every computed check, writes build/<COURSE>.json
  toolkit/pycheck.py     runs code items in the in-browser Python (Brython) through headless Chromium
  toolkit/verify.js      checks that every formula renders in KaTeX
  scripts/build_catalog.py  work/courses_raw.json + meta → src/catalog.json and toolkit/courses/*.json
  scripts/integrate.py   validates every course and reports which are ready
  scripts/build_site.py  builds the single-file site in site/
  scripts/pyworker.py    builds the in-browser Python worker (schools with code only)
  src/                   the app: index.template.html, app.css, app_core.js (store, mastery, home, courses),
                         app_ex.js (practice, quizzes, exams, error log), app_static.js (method, path, start pages),
                         app_tutor.js, app_code.js and pyrunner.js (Python), checker.js, mathtext.js, catalog.json
  vendor/brython/        Brython (Python in the browser), only in schools with code
  work/curriculum.py     the school's design: stages and every course (title, purpose, units, topics, project)
  work/courses_raw.json, work/meta.json   written by curriculum.py
  work/WRITERS.md        writer prompt template and course notes used to write the school
  publish/README.md, publish/THIRD-PARTY-NOTICES.md   what goes into the school's live repo with index.html
```

`schools/metaphysics` and `schools/finance` are the newest and most complete templates (Python in the page, all
validator rules). `schools/med` and `schools/law` are the templates without Python.

## Setup

Needs Python 3.10+ and Node 18+. Playwright with Chromium is optional (used for the in-browser Python checks and page tests).

```
git clone https://github.com/Cbaird26/learning-foundation-kit
cd learning-foundation-kit
npm install                      # KaTeX 0.16.47
python3 tools/relocate.py        # rewrites the absolute paths in scripts and briefs to this checkout
# optional, for code items and browser tests:
pip install playwright && python3 -m playwright install chromium
# without Playwright, skip the browser half of the code check:
export TOE_SKIP_BROWSER=1
```

Check the setup: `tools/build.sh nursing` should report the school as built (every course valid, then the page in
`schools/nursing/site/`). A school with Python needs its worker file (`scripts/pyworker.py`) before its courses can be
validated; `tools/build.sh` takes care of the order. Do not run heavy work beside a build: the code questions are timed.

## How a school is made

Work one school at a time and commit to this kit after every step, updating STATUS.md, so the next agent can continue.

1. **Design.** Copy the closest existing school to `schools/<id>` (with Python: metaphysics or finance). Edit
   `work/curriculum.py`: the stages, which elementary, middle and high school courses to reuse (copy their
   `content/<CODE>` folders unchanged from the school they come from), and every new course with its purpose, level,
   weekly topics (12 teaching weeks; weeks 13–14 are project, review and final), project and free readings. Run it,
   then `scripts/build_catalog.py`. Update `toolkit/BRIEF.md` (the field's content standards, notation, current facts
   with sources), `toolkit/REVIEW.md` (level sentences, field-specific checks) and add an example lesson for the field.
   Before reusing a college or professional course from another school, search its lessons for what only that
   school's page has: in-page links (`](#`), `@case` records, and calls to that school's Python module. A reused
   course must not depend on a feature of the school it came from (Chemistry dropped two Pharmacy courses for this).
2. **Rebrand the app.** In `src/`: page title, description and nav in `index.template.html`; the storage prefix
   (`LS_P`, `LS_E`, `PAD_KEY`), masthead and lede in `app_core.js` / `app_code.js`; method, path and start pages in
   `app_static.js`; tutor context in `app_tutor.js`. In `scripts/build_site.py`, the output file name.
3. **Write.** For each new course write `content/<CODE>/L01.txt … L12.txt` and `project.txt` exactly as
   `toolkit/BRIEF.md` specifies. After every few lessons run `python3 toolkit/validate.py <CODE>` and fix every error.
   Give each writer a prompt generated from the brief plus a per-course note and the list of faults reviews find most
   often (see `schools/pharmacy/work/make_prompts.py`), so the standard is in front of the writer rather than only in
   the review. Two faults turned up in every pharmacy course reviewed, so put both tests in the prompt: **could a
   learner answer this item by searching the article for a matching sentence?** (then it tests recognition, not the
   idea, however new its numbers are) and **can it be answered with nothing but its own prompt in front of them?**
   (items are shown alone in practice sessions and exams, so every value, threshold and rule must be in the prompt or
   in the case record; "the rule described in this lesson" is not available to a learner sitting an exam).
4. **Review.** Each course gets an independent review using `toolkit/REVIEW.md`, by a different agent from the writer:
   it recomputes every number from the prompt as a learner reads it (never from the solution or the `check:`), checks
   that every item stands alone, checks every fact that could go out of date against a source, fixes what is plainly
   wrong inside that course's files only, re-validates to 0 errors, and writes a report. Generate the review prompts
   too (`schools/pharmacy/work/make_review_prompts.py`), and put the writer's own reported doubts into them: a writer
   usually knows which three things it was least sure of, and that is where a review should start. Ask each report to
   separate what it fixed, what it found and left, what it verified and against which source, and what it could not
   check — the last list is what the lead follows up.

   Two rules learned the hard way, both worth putting in the brief of any school that teaches from guidelines:

   - **Print the rule, name the edition.** Every item derived from a guideline should state the rule it applies and
     say which edition it comes from. Pharmacy proved why: GOLD released its 2027 COPD report five weeks before the
     respiratory course was reviewed, so the course was teaching a superseded edition — and not one item needed
     re-keying, because each printed its rule and named it as the 2026 report's. The items went dated, not wrong. An
     item that silently assumes "the current guideline" breaks the day the guideline changes, and nothing in the
     validator can catch it. Expect at least one cited guideline per school to turn over mid-project, and check the
     release month of every guideline a course leans on before calling the course done.
   - **Supply the data, test the judgment.** The rule that a learner cannot be expected to recall a value is about
     numbers only: values, thresholds, dose bands, reference ranges and the point values of any score must be printed
     in the item. Professional judgment is the thing being tested, so an item may turn on what a guideline directs for
     a patient even though its answer is not in its own prompt. Write this distinction into the writer prompts, or
     reviewers will keep flagging sound knowledge items as defects and writers will keep rewriting items to print
     their own answers. Trivia is never the answer: not an edition year, a journal name, a guideline's internal
     numbering, or which of two guidelines says a thing.
   - **An audit that reads build output must refuse a stale or missing build.** `tests/tolerance_audit.py` reads
     `build/<CODE>.json`, not the content files, and it used to return nothing when that file was absent — so a
     course with no build at all reported as having no wide tolerances, and a course audited before its build was
     refreshed reported on the version before the last edit. Both now raise instead. The working order is always
     `validate.py <CODE>` (which rewrites the build every run) and then the audits. Check any audit you add for the
     same hazard: a check that cannot run must say so, never pass quietly, because a quiet pass is reported to the
     owner as a clean result.
   - **One tolerance over a table whose cells differ in precision is always wrong, and the example lesson is where
     it spreads from.** A single `tol:` applies to every blank, so it is set by the loosest cell and then accepts
     plainly wrong answers in the tightest: in pharmacy, a table asking doses to one decimal place and a glucose
     infusion rate to two, under one `tol: 0.06`, let a rate keyed at 1.06 accept anything from 1.00 to 1.12. Each
     blank's own written precision is already the right tolerance, so leave `tol:` out. Six courses written by six
     different agents carried this defect, and the reason they all did is that the school's example lesson carried
     it too. **Audit the example lesson as hard as a real one before the first writer reads it**: every defect in
     the model propagates, and it propagates silently, because each writer is copying something that validates.
   - **A rule you settle goes into the brief the same hour, not only into the reviewers' notes.** In pharmacy the rule
     that a lesson's opening never uses its own case patient was decided after one review and written where
     reviewers read it. Writers read the brief. Six more courses were written without the rule, all six arrived with
     the fault, and each reviewer spent part of the review rewriting openings that need never have been written that
     way. When a review settles something, ask who has to act on it first, and put it there.
   - **Agents are cut off without warning, and their state may not come back.** A usage limit stopped six agents at
     once and none could be resumed afterwards; each had to be replaced by a new agent working from what was on
     disk. Writers lose nothing, because each lesson is a file. A reviewer who has not yet written a report leaves a
     course full of edits nobody can account for, so the review prompt now requires the report file to be started
     before the first edit and added to after every lesson. Give every long-running agent a way to leave its progress
     on disk, and write the replacement's prompt from the disk, not from what you believe the first agent did.
   - **Check every promise in a syllabus against what the page can do.** Pharmacy's three NAPLEX review courses
     promised timed sets and two full-length practice exams of 225 questions. The page could show ten questions in
     a lesson and sixteen in a final. The writers did what they could, telling the learner to assemble a sitting by
     hand, and a writer and a reviewer each reported the gap. The lead built the feature the syllabus had promised
     (`schools/pharmacy/src/app_ex.js`, "practice exams", tested by `tests/practice_exam_test.py`): a long, timed,
     mixed sitting drawn across courses by a blueprint of areas and weights. Any school with a licensing exam at the
     end can reuse it by rewriting the `MOCKS` table. Read your own syllabus for verbs the page has to perform
     ("take", "sit", "complete a supplied set") before the writers start, not after. **And count the pool before
     you describe the feature.** Pharmacy's three exams draw 225 questions from about 2,690, 100 from about 790, and
     120 from 130: the lead wrote "a second sitting draws a different set" into the law review before counting, and
     for the law exam that is false. The test now prints each exam's pool and fails if any area is asked for more
     questions than it holds; the page and the course say that a full law sitting is nearly every such question the
     two law courses contain, and that its score is an upper bound. The same page has a 25-question drill for each
     single area of each exam, because two review projects told the learner to re-test a repaired area and the page
     had nothing shorter than a mixed sitting to offer.
   - **A test suite copied from the last school still tests the last school.** Pharmacy's route test had been
     visiting six of Architecture's tool pages, which do not exist in pharmacy, and passing. Open each copied test
     and read its list of routes, codes and names against this school before trusting a green run.
   - **An agent waiting on a permission nobody can give is stopped, not waited for.** Two pharmacy reviewers asked to
     fetch a web page, the fetch tool asked the owner for permission, the owner was away, and each agent sat for forty
     minutes with nothing done. A message from the lead does not answer that prompt. Tell every agent at launch which
     tools it may use, and for checking facts give it search only. The price is real and has to be stated: a
     search-only agent may see titles and links without page text, so its "checked" means a headline agreed. The lead
     then reads every change the agent made and takes its "could not check" list to its own sources. It is still worth
     doing: from headlines alone, pharmacy's last reviewer found a federal rule nobody on the project knew about.
   - **In a course about law, expect a final rule to land during the project.** Three did in pharmacy's last months:
     FDA extended an exemption in August, HHS amended the HIPAA Privacy Rule on 19 November (the time to act on a
     request for access falls from 30 days to 15 on 19 July 2027) and the DEA published its telemedicine rule on 2
     December. Before calling a law course done, search each agency it leans on for final rules in the last ninety
     days, and write a changing rule as both things: the rule in force on a stated date, and the change with its date.
   - **Where references disagree on a convention, say so and state the one each problem uses.** A reviewer noticed an
     item rounding a number needed to harm up. Some references round it up like a number needed to treat; the more
     cautious convention rounds a harm down. The course had taught one of them as "the convention" and the page's
     statistics tool had applied it without saying so. Neither key was wrong, because each item printed its rounding,
     but the teaching was. Fix the sentence that claims a single convention, not the key.
   - **Settle every doubt a reviewer left before you publish, by reading the lesson and not only the flag.** In
     chemistry the last flags looked like loose ends. Reading the lessons they sat in found faults nobody had flagged:
     a selectivity explained backward in five places, a drawn molecule that cannot do what the text says it does. The
     writer, the reviewer, the lead and an independent check had all passed them. Two habits follow. Where a drawing
     claims an outcome (a product, an isomer, a circuit after a change, a plan after a revision), have a program list
     every one with what it can compute about it, and read the list (`schools/chemistry/tests/stereo_audit.py` and
     `scheme_balance.js` are the pattern). And say on the page itself that no expert has reviewed the school, until
     one has: chemistry's Method page does.
   - **Check that a cited chapter exists.** Nine reading lines in one chemistry course named sections of a real, free
     book that has no such sections. Get the book's table of contents once and check every line of the course against it.
   - **The lesson format is not YAML.** One writer wrapped every title that contained a colon in quote marks, the
     validator accepted it, the reviewer did not notice, and the page printed the marks around six lesson titles. The
     validator now warns about a title wrapped in quotes. When a writer's habit from another format gets through,
     add the check rather than only fixing the files.
5. **Integrate and build.** `tools/build.sh <id>`, or by hand `python3 scripts/pyworker.py` (schools with Python),
   `python3 scripts/integrate.py` (all courses ok), then `python3 scripts/build_site.py`.
   Before building, run `python3 tests/tolerance_audit.py` (in `schools/pharmacy/tests/`, and it works in any school):
   it reports any graded answer whose tolerance is wider than the rounding its prompt asks for, which marks visibly
   wrong answers right. For generated problems, also check each one is solvable from the numbers its own prompt
   prints: a key that needs more precision than the prompt gives is a bug, and nine were found that way in pharmacy.
   `python3 tests/case_reuse_audit.py` finds lessons whose article opens by restating their own case patient, which
   hands the learner the record's facts in prose before they reach the record; a pharmacy review found that in ten of
   one course's twelve lessons, and the validator cannot see it because both halves are valid alone. A course that
   runs one case through several lessons on purpose will show up there too, so read the hits rather than acting on
   the count. After building, `python3 tests/site_vs_build.py` compares every course embedded in the page with its
   build JSON, which is how a stale course was caught in architecture.
6. **Test the page.** Run `python3 tools/test_page.py <id> --items` first: it works on every school and finds the faults
   that all of them can share (choices that never shuffle, answers refused for how they are typed, examples that show
   all their steps, anything that sticks out of a small phone's screen). **Test the file that is served, with nothing
   around it.** The first app was written for a host page with a small style reset; from November to December 26
   eighteen live schools lacked it, so everything marked `hidden` showed and nobody noticed, because the tests either
   added the reset or did not look. Then open `site/<name>.html` in a browser: home, courses, a lesson with math, practice (right and
   wrong answers), a quiz, a final exam, the error log, the Python page if any, phone width and dark mode; the console
   must show no errors. The automated versions of this live in `tests/`: `ui_test.py` walks the flows, `route_test.py`
   visits every route, and `exam_test.py` sits every final with its keys. When no browser can be reached from the
   session, render the built file itself in the container's headless Chromium and look at the screenshots: it is the
   same file that is served, so a home page, a lesson in dark mode and a page at 390 px answer the visual question,
   and the run reports page errors and horizontal overflow at the same time. The one thing it cannot show is the
   webfonts, which the container cannot fetch. Look at every tool's output too, at both widths: a test that compares
   numbers cannot see layout, and pharmacy's tools passed 226 value checks while two equations on one line ran
   together in six of the seven.
7. **Publish (with the owner's yes).** Create the public repo `<subject>-learning-foundation`; commit the built page as
   `index.html` plus `publish/README.md` (live link, what the school covers, accuracy and fairness note, no-credit
   note), `publish/THIRD-PARTY-NOTICES.md` if needed, and `.nojekyll`; turn on Pages (main, root); open the live URL.
8. **Add it to the hub.** Add one entry to the `school-data` JSON in `hub/index.html` (title, field, school name, URL,
   color, glyph, from/to, course count, stages, short description, storage prefix as `key`); add a `--c-<color>` pair
   in the hub's CSS if it needs a new color; run `python3 tools/hub_static_sync.py <hub index.html>` so the no-script
   intro and school list (what crawlers and link previews read) match the data; push to the `learning-foundation`
   repo (with the owner's yes); update the copy in this kit.

## Changing code that every school has

Each school carries its own copy of the app (`src/checker.js`, `app_core.js`, `app_ex.js`, `app.css` and so on), so a
fault found in one is usually in all of them, and a fix made in one stays in one. Make the change with a script that
replaces an exact piece of text and stops unless it finds that text exactly once in each school; then run
`node tools/test_grader.js` and `python3 tools/test_page.py <every school>`, and compare each rebuilt page with the live
one block by block, so that nothing else changes unnoticed. Republishing a live school needs the owner's yes.

## The lesson format in one glance

Full rules: `schools/metaphysics/toolkit/BRIEF.md` (and the field's own BRIEF). A lesson file looks like this:

```
@lesson
title: …
summary: one sentence: what the learner will be able to do
objective: … (2–4)
reading: a free source, named precisely

@article
Markdown with ### subheadings, tables, ```code``` blocks and $TeX$ math.

@example
title: …
problem: …
step: … (2–6 steps, revealed one at a time)
answer: …

@mistakes
- … (2–4)

@practice num        (5 practice items, easy to hard; types: num, mc, ms, self, code, text, list, tuple)
prompt: …
answer: 14
check: 7 * 2         (computed; the validator checks it equals the answer)
hint: …
solution: …

@quiz mc             (2–3 quiz items, new problems only)
prompt: …
choice: …
choice*: the correct one (the site shuffles choices: never refer to them by position)
hint: …
solution: …
```

Each lesson needs at least three auto-graded items. `project.txt` holds `@project`, `@review` and `@exam` items.

## Known defects in the published schools

These were found while building a later school and affect schools already live. None breaks a page; each marks some
wrong answers right, which is worse than being strict. Fixing them means editing the school in question, so the owner's
yes is needed for each, as for any change to a live school.

- **Tolerances wider than the rounding a prompt asks for.** `schools/pharmacy/tests/tolerance_audit.py` reads every
  built course and reports any graded answer whose tolerance is wider than the largest of 0.0015, one percent of the
  answer, and one step of the rounding the prompt asks for. Run it in any school: it needs that school's
  `build/*.json` and its `content/` files. In the pharmacy workspace, which holds fifty courses reused from Public
  health, Neuroscience, Medicine, Nursing and Architecture, it finds **26 such answers in the reused courses, 3 of
  them at least three times the cap**. The worst accept an answer a learner can see is wrong: a five percent
  tolerance on answers of 993 and 3,200, which passes anything within 50 and 160 of the key, and three percent on a
  value near 3.56 × 10¹⁵. Most of the rest are between one and two times the cap, typically a two percent tolerance
  where one percent would do. The generated problems have been held to this rule from the start by
  `gen/gen_test.js`; the hand-written items never were.

  *A correction to this entry.* It first said 70 answers, 11 of them at three times the cap, and gave as its worst
  cases a value of 0.6 with a tolerance of 0.05 and a whole-number answer with a five percent tolerance. Both of
  those examples were wrong, and so was the count. A key written 0.6 with a tolerance of 0.05 accepts exactly the
  values that round to 0.6, and five percent of an answer of 10 is the half unit a whole-number answer is allowed
  anyway. The audit at that time judged a tolerance only against the prompt's wording, so where a prompt stated no
  rounding it ignored the precision the key itself was written to, and it held every percentage to one percent
  whatever the percentage came to. It now reads each key's written precision from the content files and judges a
  percentage by its size in the answer's own units. An audit's first count deserves the same suspicion as a
  writer's first draft: read the worst cases it reports before repeating its total to anyone.
- **Prompts that do not say how to round.** Several of the findings above are items whose prompt states no rounding at
  all, so no tolerance can be judged against it. The brief has always required it of a `num` prompt; the validator does
  not enforce it, and a table prompt was never required to say it.

The cheapest fix for both is to make `toolkit/validate.py` check them, course by course, in each school, rather than to
hunt them by hand.

- **A long word in a title can widen a phone page.** Pharmacy's route test found one lesson whose page scrolled
  sideways at a 390px viewport: "Pharmacoepidemiology" in a 34px title is 381px wide in a 342px column. Pharmacy's
  stylesheet now scales the two largest headings down below about 450px of viewport and lets any heading break a word
  as a last resort (`schools/pharmacy/src/app.css`: the rules for `h1, h2, h3, h4`, `.lesson-title` and
  `.course-head h1`). The other schools still have the old rules. Each passed its own route test at 390px, so none
  overflows at that width, but no school has been tested at 360px or 320px, where a seventeen-letter word in a title
  would do the same thing. The three rules can be copied as they are. When you find what makes a page overflow, walk
  down from the root into whichever child is still too wide: the first search here blamed two formulas, which were
  KaTeX's hidden accessibility copies and were never visible, and the real cause was the heading above them.

## Keeping this handoff current

- After each step, update **STATUS.md** (what is done, what is next, any decisions) and commit with a short message.
- If you cannot push to GitHub, give the owner a zip of the changed files and say which ones changed.
- If you run low on budget, stop at a clean point (a finished, validated course), update STATUS.md, and commit.

## Prompt to give the next agent

> You are continuing the Learning Foundation project, a set of free self-study schools. Clone
> https://github.com/Cbaird26/learning-foundation-kit, read HANDOFF.md and STATUS.md, and follow the ground rules
> exactly (nothing personal anywhere; ask me before creating repos or publishing). Continue from the next step in
> STATUS.md, one course at a time, validating each course to 0 errors. After each finished step, update STATUS.md and
> commit to the kit (or give me a zip of changed files if you cannot push).
