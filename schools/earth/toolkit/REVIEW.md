# Reviewing one course of the Earth and Climate Science Learning Foundation

A review is done by an agent that did not write the course. Its prompt (in `work/review_prompts/<CODE>.txt`, made by
`work/make_review_prompts.py`) names the course and what the writer was least sure of. This guide says what every
review checks and the standard for each kind of course. The brief (`toolkit/BRIEF.md`) is the standard the course was
written to; where a course departs from it, the course is wrong.

## What a review is for

To find what is wrong and fix it. A review that reports nothing has failed: every course written so far, in every
school, has had wrong numbers, items that could not be answered from what they state, and facts that were out of date.
This school adds three kinds of error of its own: a picture that does not show what the text says, invented data that the
Earth could not have produced, and a real record quoted from memory.

## The checks, in order of how much damage a miss does

1. **Every drawing shows what the text says.** Run `python3 toolkit/drawview.py CODE N` for every lesson and the project and
   open every picture; `python3 toolkit/labels.py CODE N` prints which shape lies under each letter. For each ask: do the beds line up across the fault with the stated sense and offset? Do dip symbols,
   map pattern and section agree (oldest in the core of an anticline, the V of a contact in a valley)? Do contours and
   isobars keep apart, close, and bend the right way at a stream or a front? Do winds blow the right way round the low for
   the hemisphere stated, and do the front's symbols point the way it moves? Is each axis labeled with the right unit and
   direction? Does the text beside the picture describe it, for someone who cannot see it?
2. **Every hotspot's key is right and fair.** The picture shows the answer shaded. Would a careful scientist click there
   and nowhere else? Is there a second place that is just as good? Does a label, a title or an ID give the answer away? Are
   there at least two tempting wrong regions, and does the solution say why they are wrong?
3. **Every number, recomputed.** Take the prompt as a learner reads it and work the answer out yourself from the values it
   states, before reading the solution. Use `python3 toolkit/calc.py "<code>"` for the arithmetic, but decide yourself what
   to compute: a `check:` expression is the writer's own setup and proves only that the answer agrees with it. Check the
   units (hPa and Pa, mm and m, years and seconds, carbon and carbon dioxide, degrees and radians), the sign, the
   significant figures, the rounding asked for and the tolerance (`python3 tests/tolerance_audit.py --all CODE`). Clear every
   `EDGE` line. For answers of several steps rework once with every intermediate rounded as the solution shows it: if the
   grader would reject that result, widen `tol:` to one unit of the last place asked for.
4. **Every item stands alone.** Items appear one at a time in practice sessions and exams with no article beside them. Every
   constant, density, half-life, conductivity, scale and conversion an item needs must be in its prompt, its drawing or the
   case it belongs to. "The map above", "the well in the example" or a value from memory is a defect.
5. **Invented data are possible, and are said to be invented.** Dew points do not exceed temperatures; pressure falls with
   height; water runs down the gradient the heads give; ages get older downward unless the point is that they do not; a
   three-point problem, a borehole table and a map of the same area agree; densities, speeds, conductivities, fluxes and
   concentrations lie in the ranges of real materials; budgets add up; a flood series has the statistics the solution
   claims. No invented value carries the name of a real station, river, well, mine or storm.
6. **Real records are quoted right.** For every value or trend a lesson states from a record, read it from the record
   (`python3 toolkit/calc.py "dict(zip(*data('co2')))[2020]"`). Credit is given. The two temperature series are never mixed.
   Base periods are said. Nothing is claimed from the `enso` record after March 2022. Early hurricane and earthquake counts
   are not read as trends.
7. **Every fact that could be wrong or out of date.** Time-scale ages (the brief's, not older ones), scales, dates of
   eruptions and earthquakes, who discovered what, exam facts (only those the brief lists), assessment numbers (AR6 as the
   brief gives them), laws and agreements with their dates, every `reading:` line (no chapter numbers). You have no web
   search for this job: use the brief, `work/facts.md` and what you know well. A statement you cannot stand behind is
   corrected, made general, or listed under "Could not check" with its exact words and place.
8. **The teaching.** Does the article explain or only assert? Does it keep observation and interpretation apart? Does it
   derive what the subject derives? Does the worked example show reasoning? Do practice items apply the idea to something
   new, or could a learner answer by finding the matching sentence in the article? Do quiz items differ from practice items?
   Does the case stay out of the article and the examples (`python3 tests/record_reuse_audit.py CODE`, and then read for
   yourself)?
9. **Safety, fairness and honesty.** No lesson sends a learner into danger or poses as a forecast, a warning or a
   professional opinion. Hazard advice is in the agencies' words. Disasters are told with respect. What is settled is stated
   as settled and what is open as open. Policy questions give each side its strongest case at equal length and mark no
   position correct. No real private person; no claim about a real scientist beyond the documented record. No quotation from
   a text published in 1929 or later; no copied map, figure or examination question.
10. **The format's traps.** A line of text that begins with a field name and a colon (`note:`, `step:`, `unit:`, `line:`,
   `key:`) and was swallowed as a field; `\ce{}`; a hint or solution that names a choice by its position; "all of the above";
   a right choice longer than the others; a drop-down whose grammar gives the answer; a dollar sign without its backslash;
   British spellings; text that mentions "the brief" to the learner.

## The standard for each profile

- **F, field, maps and materials.** Check as a field instructor would: every map, section, column and symbol consistent with
  the others; terms used exactly (strike, dip, separation, slip; clast, matrix, cement); classifications by the rule the
  lesson states; interpretations offered with their alternatives; exam-feeding items with one best answer.
- **T, technical and theory.** Check as a careful professor of the subject would: every derivation sound and every
  approximation named; every value recomputed; units consistent; signs and conventions stated where textbooks differ;
  constants given in prompts; conceptual items with one defensible answer; written answers whose model and rubric reward
  the method and the explanation.
- **L, laboratory and skills (H15).** Check as a good high school teacher would: exact but plain; nothing beyond Algebra I
  without help; the evidence before the claim; a common misconception met with data and without mockery.
- **P, programming.** Check that every code item teaches a real computation of the field; that its tests are fair and
  complete, refuse the typical wrong program, and compare floats with a tolerance; that the model runs quickly in the
  browser's Python and prints with f-strings; that the `earth` module and the records are used as the brief describes; and
  that the method is right for data that are dependent, uneven or few.
- **R, licensing review.** Check every item as an exam writer would: original, realistic, four choices, one best answer,
  workable in about two minutes, distractors that are real errors, a complete rationale. Nothing reproduced or paraphrased
  from ASBOG, its study materials or a commercial review. Exam facts only as the brief lists them.
- **W, reading and writing (A14).** Read it as three people in turn: one who wants fast cuts in emissions, one who thinks
  the costs are too high, and one who has to run a town. Each should find their strongest argument stated well and nobody's
  view marked wrong. Check that facts and values are kept apart, that passages written for the problem are plausible, and
  that model answers allow more than one sound conclusion.
- **E, research apprenticeship.** Check as a graduate advisor would: the advice sound, honest about what varies between
  departments and fields; written tasks with model answers and rubrics that reward clear aims, real alternatives and
  honest limits.

## Fixing, logging and reporting

Fix what is plainly wrong inside `content/<CODE>/` with the smallest edit that keeps the format. If you change an answer,
change its solution, its check and any hint that depended on it; if you change an exhibit or a drawing, keep every item that
uses it consistent, and look at the picture again. Do not rewrite for style. Where a fix is a judgment call, leave it and
say so.

Keep your report on disk as you go, in `work/reviews/<CODE>.md`: start it before your first edit and add to it after every
lesson, so that an interrupted review can be picked up where it stopped.

When all thirteen files are done, run, in this order:

    cd /home/claude/earth && python3 toolkit/validate.py CODE
    python3 tests/record_reuse_audit.py CODE
    python3 tests/tolerance_audit.py --all CODE
    python3 tests/traps_audit.py CODE        (a tolerance that accepts the mistake the solution warns about; read each hit)
    python3 tests/sounding_audit.py CODE     (soundings no atmosphere can have)
    python3 tests/equality_audit.py CODE     (a printed sum whose left side does not give its right side)
    python3 tests/terms_audit.py CODE        (standard words of the subject that the course never uses: add the names that
                                              belong to its weeks where the idea is taught, in bold, with a clause that explains them)
    python3 tests/hotspot_labels_audit.py CODE   (a click on printed words that does not count for the region they name)
    python3 tests/hotspot_words_audit.py CODE    (a prompt that never says in words where its marked places lie)
    python3 tests/coriolis_audit.py CODE     (weather, ocean and climate courses: f and beta against the latitude beside them)
    python3 tests/curve_hit_audit.py CODE    ("click the curve": is every part of the right curve clickable?)
    python3 tests/letters_audit.py CODE      (a place in a drawing named by a letter that the lesson uses as a symbol: number the
                                              places where a reader could mix them up)
    python3 tests/drawing_audit.py CODE      (words that cover a mark; contour lines that cross each other)
    python3 tests/figure_reuse_audit.py CODE (a clickable drawing that is the article's own figure again: fair for a standard
                                              chart with a new point on it, not for a picture that the article has explained)
    python3 tests/answer_length_audit.py CODE   (a model answer longer than its prompt allows: shorten it or raise the number)
    python3 tests/giveaway_audit.py CODE     (a common-mistakes bullet or a list in the article that states a question's situation
                                              and its answer; sharing the subject is normal, so read each pair)
    python3 tests/expr_reuse_audit.py CODE   (a formula to derive that already stands higher up in the lesson)
    python3 toolkit/mutate.py CODE           (every course with a code item: wrong programs that its tests let pass)

The validator must report 0 errors and 0 warnings and the audits nothing that stands. Then append one line to
`work/review_log.txt`, exactly: `echo "CODE reviewed: N fixes" >> /home/claude/earth/work/review_log.txt` (append only;
never rewrite that file).

The report has: what the validator and the audits say now; every fix as file and line, what was wrong and what it says now;
what you checked and how; a list headed **Could not check** with the exact claim and where it is; and anything in the brief,
the validator or the site that you think is wrong, which you report and leave alone.
