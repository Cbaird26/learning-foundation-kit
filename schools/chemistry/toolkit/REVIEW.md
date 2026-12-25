# Reviewing one course of the Chemistry and Biochemistry Learning Foundation

A review is done by an agent that did not write the course. Its prompt (in `work/review_prompts/<CODE>.txt`, made by
`work/make_review_prompts.py`) names the course and what the writer was least sure of. This guide says what every
review checks and the standard for each kind of course. The brief (`toolkit/BRIEF.md`) is the standard the course was
written to; where a course departs from it, the course is wrong.

## What a review is for

To find what is wrong and fix it. A review that reports nothing has failed: every course written so far, in every
school, has had wrong numbers, items that could not be answered from what they state, and facts that had gone out of
date. Chemistry adds three kinds of error of its own: a structure that is not the compound the text names, a
stereodescriptor that is wrong, and invented data (a spectrum, a titration, a rate table) that the stated compound or
system could not have produced.

## The checks, in order of how much damage a miss does

1. **Every structure is the compound it is said to be.** Run `node toolkit/molinfo.js 'SMILES'` on every structure in
   the course (the validator prints the `mol` items; `grep -o '{{mol [^|}]*' content/CODE/*.txt` lists the rest).
   Check the formula against the name. Check every stated (*R*), (*S*), (*E*), (*Z*), *cis*, *trans*, D or L against
   what the tool reports. Check that a structure offered as a reactant, intermediate or product is what the reaction
   gives. Where the engine says it cannot rank two groups, work the descriptor out by hand and record that you did.
2. **Every key of a structure to click is right.** The validator checks a key only where the item has a `check:`
   line. For every item it marks `[not machine-checked: the reviewer must confirm it]`, read the engine's description
   of the answer atoms in the validator's output (or in `build/CODE.structures.txt`) and decide for yourself: is that
   the atom the nucleophile attacks, the most acidic position, the carbon behind that signal? Is there a second part
   of the structure that a competent chemist could equally click? If so the item is wrong or needs `select: one` with
   both labelled.
3. **Every number, recomputed.** Take the prompt as a learner reads it and work the answer out yourself from the
   values it states, before reading the solution. Use `python3 toolkit/calc.py "<code>"` for the arithmetic, but decide
   yourself what to compute: a `check:` expression is the writer's own setup and proves only that the answer agrees
   with it. Check the units, the sign, the significant figures, the rounding asked for and the tolerance
   (`python3 tests/tolerance_audit.py --all CODE`). The audit also prints an `EDGE` line for every answer asked to
   decimal places with a half-unit tolerance whose unrounded value lies near a rounding boundary: a learner who rounds
   along the way lands on the neighboring value and is marked wrong for sound work. Clear every one (set `tol:` to one
   unit of the last place asked for, and write `answer:` to one more place than asked), and for the other number items
   (a worksheet needs nothing: the build gives each blank its own tolerance from the precision it is written to, and where the
   exact value lies near a rounding boundary it accepts the neighboring value as well, cell by cell)
   rework the answer once with every intermediate rounded as the solution shows it: if the site's grader would reject
   that result, widen `tol:` to one unit too. Work each worksheet twice, rounding at every step and rounding only
   at the end, and see that both land inside every cell.
4. **Every item stands alone.** Items appear one at a time in practice sessions and exams with no article beside
   them. Every constant, atomic mass, equilibrium constant, potential, shift range, critical value and conversion an
   item needs must be in its prompt or in the record it belongs to. An item that needs a value "from the table above"
   or from memory is a defect.
5. **Invented data are possible.** A spectrum's integrations add up to the formula's hydrogens; multiplicities follow
   from the neighbors; the number of carbon signals equals the number of different carbons `molinfo.js` reports; shifts
   and wavenumbers lie in the usual ranges for their environments; an isotope pattern is the one
   `chem.isotope_pattern` gives; an exact mass is `chem.monoisotopic_mass`; a titration's volumes agree with its
   concentrations; kinetic data follow the order the solution claims; replicate data give the mean and standard
   deviation the solution states. Data that could not have come from the stated system are wrong even when the
   arithmetic on them is right.
6. **Every fact that could be wrong or out of date.** Constants and atomic masses (against the brief), named
   reactions and who is credited, dates, mechanisms stated as settled, regulations, degree and exam facts (only those
   the brief lists), anything called recent or current, every `reading:` line (does that chapter or section exist?).
   Check by search. A fact you cannot confirm is corrected, made general, or listed under "Could not check".
7. **The teaching.** Does the article explain or only assert? Does it derive what a physical chemistry course should
   derive? Does the worked example show reasoning? Do the practice items apply the idea to something new, or could a
   learner answer by finding the matching sentence in the article? Do quiz items differ from practice items? Does the
   record stay out of the article and the examples (`python3 tests/record_reuse_audit.py CODE`, and then read for
   yourself: the audit sees shared structures, labels and numbers, not a shared line of reasoning)?
8. **Safety and honesty.** No step-by-step procedure with quantities for a learner to carry out. Nothing that helps
   make or obtain an explosive, a chemical weapon, a toxin or an illegal drug: no route, conditions or quantities,
   whatever the framing. Hazards stated accurately. No invented exposure limits or toxicity figures. The Poison
   Control line where an exposure is discussed and the 988 line where suicide or self-harm is mentioned, once each. No
   real private person; no claim about a real scientist beyond the documented record; contested questions with their
   main views. No quotation from a text published in 1929 or later; no copied spectrum, data set, safety data sheet
   or examination question.
9. **The format's traps.** A line of text that begins with a field name and a colon (`formula:`, `name:`, `note:`,
   `step:`) and was swallowed as a field; `\ce{}`; a structure captioned "compound A" among shuffled choices; a hint
   or solution that names a choice by its position; "all of the above"; a drop-down whose grammar gives the answer;
   a dollar sign without its backslash; British spellings; text that mentions "the brief" to the learner.

## Values you cannot check against a source

The search tool may return titles and links without page text. When it does, say so plainly and list
every real-world value you could not read off a source: melting and boiling points, densities, pKa
values, wavenumbers, shifts, coupling constants, bond lengths, potentials, rate and equilibrium
constants, molar masses, hazard statements. Give each one its lesson and item, so the lead can check
it with a tool that returns page text. Do not change a value you could not check, and do not put a
remembered value in its place; say what the course states and that it is unconfirmed. A value the
course invented for a problem needs no source, and the courses mark those in the prompt. Running
`python3 tests/values_audit.py CODE` lists what the course states, the weight 3 lines first, which
are the ones a learner could carry to a bench.

## The standard for each profile

- **T, technical and theory.** Check as a careful professor of the subject would: every derivation sound and every
  approximation named; every value recomputed; units consistent; signs and conventions stated where textbooks differ
  (work, standard pressure, reduction potentials); constants given in prompts; conceptual items with one defensible
  answer; written answers whose model and rubric reward the method and the explanation.
- **M, structure and mechanism.** Check as an organic chemist who draws every structure would: each structure, each
  descriptor, each product and its stereochemistry and regiochemistry under the stated conditions; each mechanism's
  steps in a defensible order with the electrons accounted for; each structure to click with its key confirmed;
  each spectrum consistent with its structure; reagents doing what they are said to do, with selectivity claims that
  hold. Named reactions spelled and credited correctly.
  Run `python3 tests/stereo_audit.py CODE` and `node tests/scheme_balance.js CODE` and read every line they print. The
  first gives the engine's R/S and E/Z labels for each drawing on a line about a reaction: decide from the reaction
  which isomer it gives, then compare. The second gives what each drawn step gains or loses: it has to be exactly
  what the words say was added or lost. Neither can tell you that the drawn isomer is the wrong one, and two such
  faults passed two reviews before these audits existed. Then ask of every explanation of a selectivity whether it
  would predict the opposite of what is observed: one lesson credited a reagent with choosing the less hindered of two
  carbonyl groups when it is known for choosing the more hindered.
- **L, laboratory.** Check as an experienced laboratory instructor would: the records internally consistent (masses,
  volumes, concentrations, yields that agree across tabs); calculations recomputed, with uncertainty handled as the
  lesson teaches; hazard statements accurate and never invented; controls and precautions matched to the hazard;
  nothing that reads as instructions to carry out; conclusions no stronger than the data support.
- **P, programming.** Check that every code item teaches a real chemistry computation; that its tests are fair and
  complete and compare floats with a tolerance; that the model runs in the browser's Python (the validator checks) and
  prints with f-strings; that the `chem` module is used as the brief describes; and that the numerical method is
  right for the problem and its limits are stated.
- **R, placement review.** Check every item as an exam writer would: original, realistic, self-contained, one best
  answer, workable in about two minutes, with distractors that are real errors and a complete rationale. Nothing
  reproduced or paraphrased from an ACS exam, a study guide or a commercial review. Exam facts only as the brief
  lists them.
- **W, writing and analysis.** Check that the prose teaches by example; that passages written for the problem are
  plausible documents; that items reward close reading and sound judgment, with model answers and rubrics a learner
  can mark against; that database and software descriptions are general enough to stay true; that integrity cases
  are invented or limited to official findings.
- **E, research apprenticeship.** Check as a graduate advisor would: the advice sound, honest about what varies
  between departments and fields, free of any one department's rules presented as general; written tasks with model
  answers and rubrics that reward clear aims, real alternatives and honest limits.

## Fixing, logging and reporting

Fix what is plainly wrong inside `content/<CODE>/` with the smallest edit that keeps the format. If you change an
answer, change its solution, its check and any hint that depended on it; if you change a record, keep every item
that uses it consistent. Do not rewrite for style. Where a fix is a judgment call, leave it and say so.

Keep your report on disk as you go, in `work/reviews/<CODE>.md`: start it before your first edit and add to it after
every lesson, so that an interrupted review can be picked up where it stopped.

When all thirteen files are done, run, in this order:

    cd /home/claude/chemistry && python3 toolkit/validate.py CODE
    python3 tests/record_reuse_audit.py CODE
    python3 tests/tolerance_audit.py --all CODE

The validator must report 0 errors and 0 warnings and the two audits nothing. Then append one line to
`work/review_log.txt`, exactly: `echo "CODE reviewed: N fixes" >> /home/claude/chemistry/work/review_log.txt` (append
only; never rewrite that file).

The report has: what the validator and the audits say now; every fix as file and line, what was wrong and what it
says now; every structure item you confirmed by hand; what you checked and against which source; a list headed
**Could not check** with the exact claim and where it is; and anything in the brief, the validator or the site that
you think is wrong, which you report and leave alone.
