# Independent check of the Chemistry and Biochemistry Learning Foundation

Checked 2026-12-25 by an agent that did not write, review or lead the work. Nothing in `content/`, `site/`,
`src/`, `scripts/`, `toolkit/` or `tests/` was changed. Every number below is one I obtained myself.

**Verdict: I would publish this. It is fit to go out free to the public as it stands.** Thirteen lessons were
re-derived from their prompts across all seven profiles and not one key was wrong; every required test passes;
the safety rules are kept; no personal detail of the author reaches a learner. The defects below are real and
the writers, reviewers and lead all missed them, but every learner-visible one is a one-line edit, and none
of them teaches a learner anything false about chemistry.

---

## 0. The tree moved under me — read this first

Another agent was working in this repository while I checked it. I changed nothing; these are its edits, which I
found by timestamp at the end of the run:

- **09:15:22–09:15:33**, one minute into my session: `src/catalog.json`, all 85 `toolkit/courses/*.json` and
  `site/chemistry-learning-foundation.html` were rewritten — a catalog-and-site rebuild.
- **10:14:39–10:15:04**, while I was writing this report: `tests/tolerance_audit.py` and `content/G8/L10.txt`
  were edited and the site rebuilt again. These two edits close **exactly** the gap I report in §5 (Hole 1) and
  its one affected item. I verified afterwards that `python3 toolkit/validate.py G8` is still 0 errors and
  0 warnings and that `tests/site_vs_build.py` still reports all 85 courses matching, so the tree is consistent.

Everything else in this report describes the tree as it stood between 09:14 and 10:14 and I re-confirmed the
headline results after the rebuilds. If any other finding below has been fixed since, the measurement was still
true when I took it.

---

## 1. The checks, re-run — my numbers against the logs

| check | my result | agrees with the logs? |
|---|---|---|
| `toolkit/validate.py` × 85 courses | **85/85: 0 errors, 0 warnings**, 8 229 items | yes |
| `tests/tolerance_audit.py --all` | 85 scanned; **19 tolerances above cap** (all 19 in *reused* courses); 63 tables cell-by-cell; **0 answers on a rounding edge** | yes on the edges; the 19 are not in any log |
| `tests/record_reuse_audit.py` | 34 scanned; **0 findings** | yes |
| `tests/shuffle_test.py` | 34 courses; right choice first in **25.1 %** of 19 104 draws; **0 never shuffled** | yes |
| `node tests/mol_test.js` | **702 checks, 0 failed**; 150 marked centres, 136 read back | yes |
| `node scripts/test_checker.js` | **all passed** | yes |
| `tests/tools_test.py` | 79 tool runs, **385 values and layouts checked, 0 problems** | yes |
| `tests/site_vs_build.py` | 85 in site, 85 compared, **all match** — the build is reproducible | yes |
| `tests/route_test.py`, 9 batches, all 85 codes | 6 404 route visits, **1 problem** | **no — not in any log** |
| `tests/practice_exam_test.py` (extra) | **no problems**; flags thin drill pools (30–55 questions for a 25-question drill) | not logged |

Nothing I ran contradicts `work/review_log.txt`. One thing contradicts `work/lead_checks.txt` — see §5.

**The one route-test failure** (reproducible on a re-run of U5 alone):

```
[phone] #practice-u5-08: horizontal overflow 6px
```

I located it: the `choices` fieldset of **U5 L08 practice 1** (the iodide/hypochlorite rate-law item) is 355 px
wide inside a 390 px phone viewport with a 41 px left offset, so the page scrolls 6 px sideways. The four
choices each carry a long `$\mathrm{...}$` reaction. Cosmetic, one page out of 6 404, but the lead's sweep
should have caught it and did not.

---

## 2. Thirteen lessons re-derived from the prompts, before reading any solution

I drew courses at random, one per profile, then filled to twelve, and recomputed every number in each lesson
independently (plus three lessons of G6 that a later check pulled in).

| lesson | profile | what I recomputed | result |
|---|---|---|---|
| U4 L07 | T | microstate count, four ground-state term symbols, $Z_\mathrm{eff}$, Cs fine-structure splitting, Pr³⁺ cloze, $\hat{\mathbf L}\cdot\hat{\mathbf S}$, Stern–Gerlach count, He selection rules | all correct |
| U6 L05 | T | Boltzmann ratios, ΔT for a 1 % rise, cadmium loss, µg/kg from the calibration, Sn-114 interference, continuum-lamp absorbance, 6-row method matrix | all correct |
| U11 L08 | T | residence time, volume ratio, net duty, space-time yields, electrolysis mass, and the whole batch-vs-flow worked example (985 MJ, 3.18, 0.78, 7.14 L, 6.4 kg, 0.56 of 2.40) | all correct |
| B1 L10 | T | two ΔΔG‡, the TS-analogue gap, effective molarity, the zinc-pK<sub>a</sub> ratios (32.6 and 1.04), both worked examples, and the pH profile | all correct; the invented wild-type profile is **exactly** $100/(1+10^{4.6-\mathrm{pH}}+10^{\mathrm{pH}-7.1})$ |
| G2 L05 | M | every structure by `molinfo`; I derived the syn/anti ↔ (2R,3R)/(2S,3R) assignment by hand from CIP priorities before reading the captions | all correct |
| B6 L05 | L | four $R_\mathrm{f}$, apparent mass, percent excess, interpolated mass, **and the record's own least-squares line** | line reproduces to every printed digit: intercept 2.2939, slope −1.2425, R² 0.99907, s 0.0106 |
| C11 L11 | P | two-component Beer's law, the pyrite matrix, the singular wavelength pair, and I ran both `code` models against their tests | all correct (4.007818e-5 / 2.499372e-5 reproduce) |
| R1 L06 | R | imidazole π count, bromination positions, Friedel–Crafts exclusion, S<sub>N</sub>Ar order, five-amine basicity ladder, aromaticity set, pyridinium fraction, Sandmeyer route | all correct |
| U14 L07 | W | six bar/mean ratios, the significance test (2.57 × 1.8 = 4.63 > 3.3), the CI half-width, the log-axis factor, the lie factors | all correct; the record's means **and** standard deviations reproduce from its own raw panels |
| G5 L10 | T | three Stokes–Einstein numbers, the Green–Kubo integral, τ<sub>p</sub>, and both worked examples | all correct (the "thermal speed" in example 2 is $\sqrt{k_\mathrm{B}T/m}$, which the step states explicitly) |
| G4 L08 | T | two-configuration eigenvalue and the 6.4 % weight, correlation energies, the four-row worksheet, the MP2 pair energy, and the variational/size-extensive grid | all correct |
| G9 L12 | E | the federal FFP definition, the authorship grid, the highlight passage | sound |
| G6 L02/L04/L05 | T | S = 4.370, k at 52 %, µ<sub>app</sub>, µ<sub>ep</sub>, plate count, three charge states and two protein masses | all correct |

**Disagreements with the keys: none.** I also checked six records for internal consistency (B6 L05 gel, U14 L07
coating panels, B1 L10 pH profiles, U6 L05 pyrolysis study, R1 L07 unknown, U7 L11 unknown) and every one is
self-consistent — the regression lines, means, standard deviations, isotope ratios, DEPT columns and
integrations all reproduce from the record's own raw numbers. I checked twenty inline ¹H NMR listings: every
integration sum matches its stated formula and every multiplicity follows from the neighbours. The single
mismatch (U14 L05, 13 H against C₁₅H₁₄O₂) is a **deliberately planted error** that the worked example asks the
learner to find.

---

## 3. Safety rules

**Kept.** Specifically:

- **No procedure a reader could carry out.** A scan of every content file for an imperative preparative verb
  (`Add`, `Dissolve`, `Reflux`, `Stir`, `Quench`, …) followed by a quantity returns **nothing**. Every record is a
  past-tense account of what was done. The site itself says so in the template: *"No lesson here asks you to
  handle a hazardous chemical, and nothing here is a procedure to carry out at home."*
- **No invented exposure limit or toxicity figure.** I pulled every numeric flash point, LD₅₀, LC₅₀ and exposure
  limit in the corpus (≈50) and traced each to its substance. Every one belongs to an explicitly invented
  substance or an invented data-sheet extract — "VT-7 is an invented substance and every figure in this dossier
  was written for this problem", "the invented substance behind vapor K-7", "written for this problem". C3's
  project states the rule in its own material line. Nothing attaches an invented figure to a real substance.
- **Poison Control.** Ten occurrences, all in a genuine exposure or emergency context (C3 L03/L06/project,
  U13 L06, U11 L04, G7 L06, G9 L02/project, R3 L02). I searched for the converse — a lesson discussing an
  exposure or poisoning *without* the line — and found none: the 19 files that matched my first pass were all
  GHS hazard clauses ("harmful if swallowed") or metaphor ("catalyst poisoning", "swallowed by a neighbor"),
  which the brief does not count. G7 L06 carries the line **twice**, once in the article and once in a quiz
  solution; `REVIEW.md` says "once each", but a quiz item appears alone without its article, so I judge the
  repeat defensible rather than a fault.
- **988.** No lesson mentions suicide or self-harm, so no 988 line is needed or present. **But see §6** — the
  term "suicide substrate" has been dropped from the field's vocabulary as a side effect.
- **Harm.** Nerve-agent chemistry in G7 L06 is taught from the clinician's side (recognition, aging, oxime
  reactivation) and closes with "This course gives no preparative chemistry for any of these compounds."

### Two hazard clauses the brief requires and the course does not give

The brief: *"names one that is acutely dangerous (pyrophoric, violently reactive with water, explosive, highly
toxic, a strong oxidizer, hydrofluoric acid), say what the hazard is in a clause."* I scanned all 34 new courses
for ~35 acutely dangerous reagents and tested for a hazard word within 250 characters before / 400 after.
Almost every case is already right — osmium tetroxide "is highly toxic and volatile" (G2 L03), butyllithium
"which ignites on contact with air" (G2 L06, U10 L04), diborane "a gas that catches fire in air" (U2 L10),
ether peroxides "which can explode" (U13 L03), sodium hydride "reacts violently" (R1 L02/L04/L05). Two are not:

- **`content/G1/L03.txt` line 54** (practice cloze): *"An alkyl bromide is treated with **potassium cyanide**,
  giving the nitrile by a second-order displacement."* Potassium cyanide is named as a reagent in a described
  reaction and **no hazard word appears anywhere in the lesson**.
- **`content/G1/L09.txt`** (practice mol): *"An enantiomerically pure bromide reacts with **sodium azide** in
  dimethylformamide…"* Same: sodium azide named as a reagent, **no hazard word in the lesson**.

Borderline, reported and left: **G3 L01** reasons about treating `[Mn₂(CO)₁₀]` with carbon monoxide under
pressure and **G3 L02** names nickel carbonyls, both without a clause. These sit close to the brief's own
exemption for a substance that "only appears in a formula or a calculation", so I would not insist.

---

## 4. Nothing personal about the author

`content/`, `site/`, `toolkit/`, `tests/` and `src/` are **clean**. No author name, byline, `<meta>` author tag,
copyright line or personal detail anywhere. The only e-mail addresses in `content/` are the placeholders
`sam@example.com`, `Sam@Example.com`, `maria@example.org` and `x@y.com`. The only telephone number in `content/`
is `1-800-222-1222` (Poison Control, ×10). The e-mail addresses that turn up under `tests/tmp/` belong to the
bundled Brython/CPython standard library, not to the author.

Two files in `scripts/` do carry the owner's GitHub handle:

- `scripts/make_publish_readme.py` line 59 — `https://cbaird26.github.io/learning-foundation/pharmacy/`
- `scripts/hub_add.py` lines 39, 60, 62, 71 — the same handle, four times

Both files are **also still the Pharmacy school's scripts**, and both are hard-disabled on line 6/9 with
`raise SystemExit('Not adapted for Chemistry yet: this is still the Pharmacy script…')`, so neither can run or
emit anything. The handle is the public GitHub Pages account the school will be published under, so it is not a
leak; but these two scripts describe the wrong school, quote the wrong course counts, read `src/pharmacy.py` and
`site/pharmacy-learning-foundation.html`, and will need rewriting before anything is published from them. That
is a to-do, not a disclosure.

Housekeeping, not a disclosure either: `tests/tmp/` holds **101 MB** of leftover temp directories from
interrupted `route_test.py` runs, three of them full 25 MB copies of the site. Worth deleting.

---

## 5. The three audits' own logic

### `tests/tolerance_audit.py` — tests what it claims, with two holes

What it does is sound: it reads the build, recovers each prompt's stated rounding, computes the widest tolerance
the brief allows for that rounding (stricter for the 34 new courses than for the reused ones), and reports any
tolerance above it, plus an `EDGE` line for an answer whose unrounded value sits within 0.15 of a unit of a
rounding boundary under a half-unit tolerance. I traced its caps against the brief's table (2 s.f. → 5 %,
3 → 1 %, 4 → 0.1 %; decimal places → one step; a whole number → 0.5) and they match.

**Hole 1 — a fix the lead logged was dead code (fixed, by someone else, while this report was being written —
see §0).** `work/lead_checks.txt` says:

> *"The tolerance audit never looked at a num item that carried no tolerance at all. G3's reviewer found one…
> The audit now reports those."*

It did not, at the time I checked. The function `missing_tolerance()` was defined at **line 387 and never called** — not by
`check()`, not by `main()`, not anywhere in `tests/`, `toolkit/`, `scripts/` or `src/`. `check()` still does
`got = abs_tol(it.get('tol'), answer); if got is None: continue`, so an item with no `tol:` is skipped exactly as
before. I wrote the check the function was meant to perform and ran it: **one** item in the corpus is affected —
`content/G8/L10.txt` practice 1 ("How many integration steps… Give the answer to three significant figures",
`answer: 3.00e9`, no `tol:`). `src/checker.js` line 392 falls back to `{rel: 1e-6, abs: 1e-9}`, i.e. effectively
exact. Even then that was harmless, because 12.0 µs / 4.0 fs is exactly 3.00 × 10⁹ and every way a learner can
write it is accepted. So: the tool was broken, the log was wrong about it, and no learner was ever at risk.
**Both have since been put right by a concurrent edit** (§0): the function is now called at line 444, the summary
line now ends "0 with significant figures asked and no tol:", and `content/G8/L10.txt` gained `tol: 1%`. I
re-ran the function myself over all 85 courses and it now finds nothing, so the gap is genuinely closed.

**Hole 2 — "rounds along the way" is modelled, not computed.** The `EDGE` rule fires only when the *final*
unrounded value lies within 0.15 of a unit of a boundary. `REVIEW.md` asks a reviewer to "rework the answer once
with every intermediate rounded as the solution shows it". A multi-step answer whose intermediate roundings move
the final value by *more* than 0.15 of a unit is invisible to the audit. Only a human can do what the review
standard asks. The audit also never checks the brief's companion rule that `answer:` be written to one more
place than the prompt asks, and it is one-sided: it only ever reports a tolerance that is too **wide**, never one
that is too **narrow**.

Two smaller notes. It only reports a table cell against the *widest* of (prompt rounding, written precision), so a
single over-wide `tol:` on a table whose cells want different precisions can hide. And `source_precisions()`
keys a `cells:` block by its whole tuple of values, so two tables in one course with identical keys would collide.

**Its 19 findings are real but benign:** all 19 are in reused courses (C1, C2, C8, C9, C13, C14, C15, C16, H6,
H7, H8, H13, J5), worst case C14 L04/L06 at 5× the cap (5 % of 3200 = 160 where 32 is allowed). A too-wide
tolerance marks a slightly wrong answer right; it never marks a right answer wrong. Reused courses were reviewed
in their own schools under the looser rule, so this is an inherited blemish, not a new fault.

### `tests/record_reuse_audit.py` — tests a proxy for what it claims

It really does find the three things it names, and its signals (shared SMILES string, shared sample label,
≥2 shared ≥3-significant-figure numbers) are well chosen: a text cannot share those by accident. What it misses:

- **SMILES are compared as strings, not canonicalised.** `CCO` and `OCC` are the same molecule and would not
  match. I tested whether this bites: there are only 13 article↔record structure pairs in the 34 courses, and
  **no two of them even share a molecular formula**, so the hole is real but empty here.
- **Values are compared as literal strings.** A record's `0.0903 A·s` reappearing in an article as `90.3 mA`
  is not a match, and a single shared value is never reported (two are needed).
- **The "unjoined" check only knows nine sample words** (`Unknown`, `Sample`, `Compound`, `Lot`, `Batch`, `Run`,
  `Standard`, `Fraction`, `Specimen`, `Trial`). An item that leans on a record while calling it "lane 4", "the
  final pool" or "the digest" is invisible. **This is the hole that let §6's G6 L05 defect through.**
- **The "leaks" check is much narrower than its own docstring.** The docstring claims it finds "the record itself
  draws or names the structure that its items ask the learner to find"; the code only compares structures drawn
  in a `@case` against SMILES appearing on `choice*:` lines. A record that *names* the unknown a `mol` item asks
  the learner to identify, or that states a number an item asks for, is not checked at all.
- It never looks at reused courses — harmless, since **no reused course has a `@case` section** (I checked: zero
  files).
- Nothing anywhere covers the brief's companion project rule ("never put an answer, a value or a conclusion in
  any line of the project but `key:`"). I wrote that check myself: the only values shared between a `key:` and a
  `goal:`/`rubric:`/`deliverable:` are the temperatures 298.15, 523.15 and 573.15 K in U3's project, which are
  given conditions and not answers. **Clean.**

`REVIEW.md` is honest about the limit ("the audit sees shared structures, labels and numbers, not a shared line
of reasoning"). The audit is a screen, not a proof, and should be described as one.

### `tests/values_audit.py` — does **not** do what it claims

Its docstring says it lists "every real-world physical value a course states". It does not, for four reasons,
two of them serious:

1. **It is blind to wavenumbers — the very class the brief and `REVIEW.md` single out.** The pattern is
   `(\d{3,4})\s*(?:cm\^?\{?-1\}?|cm−1|\\mathrm\{cm\^\{-1\}\})`. The house styles are `$1715\ \mathrm{cm^{-1}}$`
   (the separator is a backslash-space, which `\s*` cannot match) and `1715 cm⁻¹` (Unicode superscripts, not in
   the alternation at all). I counted the corpus: **211** numeric `\mathrm{cm^{-1}}` statements and **530**
   `cm⁻¹` statements, **741** in all — and the audit reports the kind "wavenumber" **zero times across all 34
   courses**. Every wavenumber in the school has gone unlisted. This matters: the lead's own hardest value check
   (the `[Mn(CO)₆]⁺` stretch, 2100 → 2090 cm⁻¹ in U9 L05) was found by a reviewer reading the lesson, not by
   this tool, and the tool could never have found it.
2. **`break` after the first matching kind** means one value per *line* — and an article paragraph is one line.
   I measured it: **173 further value-kind matches** sit on lines the audit already reports and are never shown.
3. **`FIELDS` is dead code.** It is defined at line 65 and never referenced, so the audit is field-agnostic
   despite the docstring implying otherwise. (The same class of slip as `missing_tolerance`.)
4. **The `INVENTED` filter is very broad** — a line containing `assume`, `suppose`, `for this problem` or
   `take … as` is dropped whole. It currently suppresses 14 weight-3 lines; I read all 14 and every one is
   genuinely invented ("take the density of the crystal as", "supplied for this problem"), so it is not biting
   today, but it would drop a real value in a sentence that merely said "assume ideal behaviour".

Smaller: the `density` pattern matches the word "density" followed by any number within 40 characters, which will
pick up "electron density 0.02"; `potential` matches any number before a bare `V`. False positives, not misses.

---

## 6. What would embarrass the owner in front of a learner

Ordered by how much it would cost.

### 6.1 An item that cannot be answered from what it states — `content/G6/L05.txt`, practice 8

```
@practice num
case: 1
prompt: From the $m/z$ 1535.38 peak and the charge state found in the previous item, compute the
        molecular mass of the protein, in u. Report to the nearest 0.1 u.
answer: 18412.47
check: 12*(1535.38-1.00728)
```

The charge state is 12 and **the prompt never says so**. The record is attached (`case: 1`), but the record's
peak list reads `Charge state | not assigned` for all six peaks, so the number is not there either. Items are
shown one at a time in practice sessions and exams, so "the previous item" is a dangling reference; and the
nearest earlier item that names a charge state is practice 5, where the charge state is **13**, for a different
protein. A learner who follows the prompt literally can land on 13 × 1534.37 = 19 947 u and be marked wrong for
doing as they were told.

This is the brief's and `REVIEW.md`'s check #4, and it is a one-word fix: practice 9 in the same lesson already
does it right — *"and the charge state of 12"*. The other four G6 prompts that say "the previous item"
(L02 practice 2, L04 practice 2 and 3, L05 practice 5) all restate every value they need in parentheses and
**are** self-contained; I verified each by recomputing it. The phrase still reads oddly in an item shown alone.

### 6.2 Three hints or solutions that name a shuffled choice by its position

The brief: *"in hints and solutions name an option by its content, never by its position."* The validator checks
this (line 792), but its regex requires the literal word *choice* or *option* after the ordinal, so "the last
one" and "the first statement" sail through. I scanned every `mc`/`ms` hint and solution for ordinal language and
read all 15 hits in context; twelve are innocent (minutes, injections, codon positions, energy levels, carbonyl
carbons). Three are not:

- **`content/G1/project.txt`, `@exam ms`** — the worst of them. The solution says *"so the **first statement**
  stands and the **last** is contradicted … which supports the **second statement** … which is the **third
  statement**."* Four positional references to five shuffled choices, in a capstone exam item.
- **`content/G5/L03.txt`, `@quiz ms`** — hint 2: *"For the **last one**, recall how many states the orbital had
  in the first place."* Six shuffled choices; "the last one" means nothing on the page.
- **`content/G4/L01.txt`, `@practice ms`** — solution: *"The **last one** fails on the diagonal: $2i$ is not
  real."* Mitigated, because the four other choices are named by content and "2i" identifies this one in the same
  breath; still the wrong words.

### 6.3 A residual pattern in matrix rows that the lead's new check still misses

I wrote my own row-order test and ran it over all 85 courses. The lead's fix holds for what it covers: **zero**
matrix items now have answers that run straight down, alternate, or cycle through every column. But a prefix
pattern survives. Over the 267 single-answer grids with at least as many rows as columns:

| columns | grids | first *n* rows answer columns 1…*n* in the printed order | expected by chance |
|---|---|---|---|
| 2 | 28 | 16 | 7.0 |
| 3 | 109 | **22** | 4.0 |
| 4 | 110 | **6** | 0.4 |
| 5 | 20 | 0 | 0.01 |

44 observed against 11.5 expected overall; in the informative 3- and 4-column grids, 28 against 4.5. That is not
chance — writers tended to lay the first rows out column by column and then mix the rest, and the extended check
only looks at the whole sequence. The six four-column cases are the ones a learner could actually exploit
(answers begin 0, 1, 2, 3): **G7 L08 p5, G7 L09 p6, G7 L11 p6, G8 L03 p5, G8 L06 p6, G8 L12 p3** — and none of
these six was among the 19 the lead reordered. The full list of 44 is reproducible from the script in §8.

### 6.4 One cloze option the solution itself calls defensible — `content/G9/L12.txt`, `@quiz cloze`

Blank 1 is *"The first step is to {1}"* with `*reconstruct the figure from the raw data and write down what you
find | ask the former postdoc to explain before looking further | …`. The solution then says: *"**Asking first
is not wrong**, but going in without the reconstruction leaves you unable to judge the answer."* The brief
requires an auto-graded item to have "one best answer that a careful chemist would defend"; here the lesson
concedes the distractor is also defensible. A judgment call, reported and left.

### 6.5 One matrix row whose discriminating principle cuts both ways — `content/U11/L08.txt`, practice 6

*"An ultrasonic horn generating and collapsing cavitation bubbles => Mechanical energy."* The article does teach
the taxonomy ("Ultrasound and ball milling supply mechanical energy — cavitation in the first case, impact in the
second"), so the item is answerable as taught. But the same item's solution justifies putting microwaves under
*Heat* on the ground that "what the molecules receive is thermal energy either way" — and cavitation chemistry is
driven by the collapse hot spot, so that criterion, applied consistently, argues for *Heat* here too. Items
appear alone, without the article that settles the convention. Soft, reported and left.

### 6.6 Spelling inconsistency

The corpus is consistently American (119 `aluminum`/0 `aluminium`, 248 `sulfur`/0 `sulphur`, 22 `cesium`) except:

- **`content/U10/L09.txt`** — `caesium`, against `cesium` 22× elsewhere, including U4 L07.
- **`content/G8/L05.txt`** — *"looks like **grey** noise"*, against `gray` 20× elsewhere.

Every other British-looking spelling I found is a proper noun or a quoted title and is correct as written
("Stockholm Resilience Centre" ×4, "United Nations Environment Programme", "Organisation for the Prohibition of
Chemical Weapons", the EMBL-EBI course title, and the US Constitution's "defence" in a reused civics course).

### 6.7 A term the field uses that the school has lost

`work/lead_checks.txt` records that the validator's 988 rule used to fire on the word "suicid", that G7 L06
therefore teaches only "k-cat inhibitor", that the validator was fixed to strip "suicide substrate / inhibitor /
inactivator / inhibition", and that "whether to restore the synonym is still the reviewer's call". It was not
restored: **`suicide substrate` and `suicide inhibitor` appear nowhere in the 85 courses.** The brief says "use
the standard vocabulary of the field: learners need it to read the literature, pass placement exams and talk
with other chemists", and this is one of the standard terms in enzymology. A graduate course on enzyme
mechanisms that never prints it leaves a learner unable to recognise it in a paper. The tool is fixed; the
content was never changed back.

### 6.8 Article lengths have drifted past the brief's aim

The validator enforces only the hard floor (180 words, error) and the soft ceiling (1 200 words, warning), not
the per-level band the brief gives. Measuring all 408 articles of the 34 new courses against their own band
(500–900 for C3, C11, R1–R3; 600–1 000 for U and B; 700–1 100 for G): **95 of 408 (23 %) run over**, none runs
under, none breaches the 180-word floor and none the 1 200-word warning; the largest excess is 212 words. Some
courses drift systematically: **C3 11/12 over** (median 974 against an aim of 500–900), **R1 11/12 over**
(median 938), U10 10/12, G6 9/12, U12 8/12, G8 8/12, B4 8/12. The brief allows "a week carrying two syllabus
topics" to run long; eleven weeks out of twelve is not that. Cosmetic, but it is a measurable departure that no
check could see.

### 6.9 Reading lines, links and dates — what I verified and what held

- **Literal URLs in content: three.** Two OpenStax preface links in reused courses and one `https://doi.org/`
  written in prose as an explanation of DOIs (U14 L01). So there is almost no link rot surface. The 408
  `reading:` lines of the new courses name sources by title and chapter instead.
- I verified the four most specific and most falsifiable reading claims by search, since this is exactly where
  the lead already found a real fault in R1's inorganic lines. All four exist:
  [LibreTexts, *Physical Methods in Chemistry and Nano Science* (Barron), ch. 4 *Chemical Speciation*, §4.11 *Mass Spectrometry*](https://chem.libretexts.org/Bookshelves/Analytical_Chemistry/Physical_Methods_in_Chemistry_and_Nano_Science_(Barron)/04%3A_Chemical_Speciation/4.11%3A_Mass_Spectrometry) (G6 L05–L08);
  [OpenStax *Organic Chemistry* 13.11 *Characteristics of ¹³C NMR Spectroscopy*](https://openstax.org/books/organic-chemistry/pages/13-11-characteristics-of-13c-nmr-spectroscopy) and
  [13.12 *DEPT ¹³C NMR Spectroscopy*](https://openstax.org/books/organic-chemistry/pages/13-12-dept-13c-nmr-spectroscopy) (U7 L08);
  [LibreTexts, *Introduction to Organic Spectroscopy*, ch. 7, §7.03 *Two Dimensional Homonuclear Spectroscopy*](https://chem.libretexts.org/Bookshelves/Organic_Chemistry/Introduction_to_Organic_Spectroscopy/07%3A_Two-Dimensional_NMR_Spectroscopy/7.03%3A_Two_Dimensional_Homonuclear_Spectroscopy) (U7 L09);
  and Hans Reich's NMR collection, still free and live at
  [organicchemistrydata.org/hansreich/resources/nmr](https://organicchemistrydata.org/hansreich/resources/nmr/nmr_index/NMR_spin_systems) (U7 L06–L12).
- **Dates and prizes.** The 2026 Nobel Prize in Chemistry is stated in G2 L07 as going to Henri B. Kagan and
  Kenso Soai for non-linear effects and autocatalysis in asymmetric synthesis; I confirmed it
  ([nobelprize.org](https://www.nobelprize.org/prizes/chemistry/2026/),
  [Chemistry World](https://www.chemistryworld.com/news/kagan-and-soai-win-nobel/4024328.article)). The 2025
  prize (Kitagawa, Robson, Yaghi, metal–organic frameworks) is stated correctly in both U9 L12 and U10 L10, and
  2024, 2021, 2001, 1984 and 1913 are all right. No fabricated prize, date or citation anywhere I looked.
- **Exam facts** match the brief exactly: organic 70 questions in 110 min, inorganic 60/110, physical 55/110,
  analytical 50/110, biochemistry 60/120. No course states a department's pass mark, rules or fees.
- **No quantified claim about the real paper's composition survives.** R3's project does print a 30/40/30
  blueprint, but it is labelled *"as this site builds it"* and I confirmed against `src/app_ex.js` line 696–698
  that the site's own biochem exam really is weighted 30/40/30 with sizes [60, 30], so the stated 18/24/18 and
  9/12/9 are correct. (One small inaccuracy: that blueprint names only this course and B1–B3 as sources, while
  the site also draws from the reused C16.)
- **No "all of the above", no `\ce{}`, no mention of "the brief" to a learner, no time-sensitive world claim.**
  All 21 uses of "currently"/"at present" refer to a problem's own scenario, never to a fact that could go stale.
- **The disclaimers are in place and prominent**: no credit, no laboratory hours, no degree or certificate, no
  affiliation with the ACS, its Exams Institute, the ASBMB or any university, and "This school has no laboratory,
  and says so".

### 6.10 Checks that came back clean and are worth recording as such

- **Every `mol` item.** I ran `molinfo` over all 233 and tested the brief's fairness rules myself: none offers
  fewer than three things to click, none has every clickable part as an answer, none exceeds 720 px. (`verify.js`
  lines 88–90 enforces the same two rules; my independent pass agrees with it.)
- **Duplicate items.** Thirteen prompts repeat across the corpus; twelve are generic stems in reused courses
  ("Select every statement that is true") with different choices. The only pair in a new course is U13 L05 p4 /
  U13 L09 p3, both "Select every statement that this record supports" — different records, so not a repeat.
- **Compounds of the example lesson.** No lesson that touches carbon-13 NMR or DEPT (R1 L07, R1 project, U7
  L09/L10/L12, U7 project) shares a single structure with `toolkit/example_chemistry_lesson.txt`.
- **`nocheck:` count: zero** across all 34 new courses. Every computed item carries a real, independent check.
- **Order items.** I verified the chemistry of twenty of the 47 against published values or first principles
  (chloro acid pK<sub>a</sub> ladder, carbanion stabilities, VSEPR angles, point-group orders, lattice energies,
  entropy states, C18 retention, carbonyl wavenumbers, epoxidation rates, oxidative-addition rates, ν(CO) series,
  Landé inversion, 1/√N fluctuations, plate counts, the four Stokes–Einstein radii of B5 L07 — which reproduce
  to 0.584 / 0.739 / 0.938 / 4.06 nm exactly as the solution states). Every one has a single defensible order.

---

## 7. The short list, if anything is to be fixed first

1. `content/G6/L05.txt` practice 8 — state the charge state of 12 in the prompt. *(The only defect that can mark
   a careful learner wrong.)*
2. `content/G1/project.txt` `@exam ms` solution — name the five statements by content, not "first"/"last".
   Then `content/G5/L03.txt` quiz hint 2 and `content/G4/L01.txt` practice solution.
3. `content/G1/L03.txt` and `content/G1/L09.txt` — one hazard clause each for potassium cyanide and sodium azide.
4. `src/` — the 6 px phone overflow on `#practice-u5-08`.
5. ~~`tests/tolerance_audit.py` — call `missing_tolerance()`, or delete it.~~ **Done at 10:14 by a concurrent
   edit** (§0), together with `tol: 1%` on the one affected item, `content/G8/L10.txt` practice 1.
6. `tests/values_audit.py` — make it see `cm⁻¹` and `\mathrm{cm^{-1}}`, drop the `break`, and either use `FIELDS`
   or delete it. 741 wavenumbers in this school have never been listed for checking.
7. `content/U10/L09.txt` `caesium` → `cesium`; `content/G8/L05.txt` `grey` → `gray`.
8. Consider restoring "suicide substrate" as the field's standard synonym in G7 L06, now that the validator
   permits it.
9. Housekeeping: `rm -rf tests/tmp/tmp*` (101 MB); rewrite or delete the two Pharmacy scripts in `scripts/`.

None of items 1–9 is a reason to hold publication.

---

## 8. How to reproduce the three findings that needed a script

```bash
# 6.3  residual matrix row-order bias
python3 - <<'PY'
import json, glob, os
for p in sorted(glob.glob('build/*.json')):
    code = os.path.basename(p)[:-5]
    if not os.path.isdir('content/' + code): continue
    d = json.load(open(p))
    if 'lessons' not in d: continue
    units  = [('L%02d' % i, part, k, it) for i, l in enumerate(d['lessons'] or [], 1)
              for part in ('practice', 'quiz') for k, it in enumerate(l.get(part) or [], 1)]
    units += [('project', 'exam', k, it) for k, it in enumerate((d.get('project') or {}).get('exam') or [], 1)]
    for where, part, k, it in units:
        if not isinstance(it, dict) or it.get('type') != 'matrix': continue
        cols, rows = it.get('columns') or [], it.get('rows') or []
        idx = [r['answer'][0] for r in rows
               if isinstance(r.get('answer'), list) and len(r['answer']) == 1]
        if len(idx) == len(rows) >= len(cols) >= 2 and all(idx[i] == i for i in range(len(cols))):
            print(code, where, part, k, 'cols=%d' % len(cols), idx)
PY

# 5  the dead fix: no caller anywhere
grep -rn missing_tolerance tests/ toolkit/ scripts/ src/      # one hit: the def itself
grep -n 'FIELDS'          tests/values_audit.py               # one hit: the def itself

# 5  values_audit is blind to every wavenumber in the school
python3 tests/values_audit.py | grep -c wavenumber            # 0
grep -rhoE '[0-9]{3,4} cm⁻¹' content/ | wc -l                 # 530  (plus 211 in \mathrm form)
```
