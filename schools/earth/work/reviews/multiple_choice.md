# Check of the multiple-choice fresh problems

Task: work/mc_check_prompt.txt. One line for each kind, written as the work goes: kind | draws | disagreements | what was fixed.
Parts in scope: every src/gen/part_*.js except part_a11, part_a12, part_s12, part_g1 to part_g5, part_r1, part_r2 (part_s11 was added on 30 Dec after its review).
Solvers are in /tmp/mc_check/solve_*.py (they are given the printed prompt and choices only; `python3 solve_s9.py 2000 S9-08` runs one lesson); the part files as they were before this check are in /tmp/mc_check/orig/.

**Finished on 30 Dec.** 93 kinds. First pass 202,000 draws (the table), second pass with other seeds 558,000 draws (6,000 of each kind): the marked choice agreed with the solver in every draw. In the table "disagreements" are: solver against marked choice / solution text at odds with the draw.

## Kinds

| lesson | kind | draws | disagreements (solver / solution) | what was fixed |
|---|---|---|---|---|
| C9-04 | Q and direction | 2,000 | 0 / 0 | nothing |
| C9-08 | precipitate or not | 2,000 | 0 / 0 | nothing (all 11 salts and their ion counts checked) |
| A1-01 | lightest or heaviest | 2,000 | 0 / 0 | nothing |
| A1-02 | thickest or thinnest | 2,000 | 0 / 0 | nothing |
| A1-04 | highest or lowest | 2,000 | 0 / 0 | nothing |
| A1-05 | where water condenses | 2,000 | 0 / 1,325 | the last sentence said the air's own saturation "does not keep the colder surfaces dry", though one or two of them stay dry -> "the coldest surface", "the two coldest surfaces" or "these colder surfaces", by the draw |
| A1-06 | most or least vapor | 2,000 | 0 / 0 | nothing |
| A1-09 | on or back | 2,000 | 0 / 0 | nothing |
| A2-03 | which side | 2,000 | 0 / 0 | nothing |
| A2-04 | best balance | 2,000 | 0 / 0 | nothing |
| A2-06 | around a high | 2,000 | 0 / 0 | nothing |
| A2-07 | where the cold air is | 2,000 | 0 / 0 | nothing |
| A2-09 | which way (coast and open sea) | 2,000 | 0 / 0 | nothing |
| A3-06 | which ridges | 2,000 | 0 / 0 | nothing |
| A3-07 | which wave moves west | 2,000 | 0 / 0 | nothing |
| A3-09 | which grows fastest | 2,000 | 0 / 0 | nothing |
| A4-01 | how many times | 2,000 | 0 / 0 | nothing |
| A4-02 | longer path | 2,000 | 0 / 0 | nothing |
| A4-10 | stronger echo | 2,000 | 0 / 0 | nothing |
| A5-07 | busiest layer | 2,000 | 0 / 0 | nothing |
| A5-11 | what the table shows | 2,000 | 0 / 0 | nothing |
| A6-03 | helicity of one layer | 2,000 | 0 / 0 | nothing |
| A6-11 | deeper storm | 2,000 | 0 / 0 | nothing |
| A6-12 | two shelves | 2,000 | 0 / 0 | nothing |
| A7-01 | fit for service | 2,000 | 0 / 0 | nothing |
| A7-04 | setting that serves both | 4,000 | 0 / 0 | nothing |
| A7-07 | which relation fits | 4,000 | 0 / 0 | nothing |
| A8-01 | rising air (repaired by the A8 review) | 2,000 | 0 / 0 | nothing more; the repair holds |
| A8-02 | share that is left | 2,000 | 0 / 0 | nothing |
| A8-11 | higher stack | 2,000 | 0 / 0 | nothing |
| A9-03 | which way | 2,000 | 0 / 0 | nothing |
| A9-04 | most upwelling | 2,000 | 0 / 0 | nothing |
| A9-09 | which wavelength | 2,000 | 0 / 0 | nothing |
| A9-10 | reached first | 2,000 | 0 / 0 | nothing |
| A10-01 | spread unevenly | 2,000 | 0 / 0 | nothing |
| A10-02 | strongest uptake | 2,000 | 0 / 0 | nothing |
| A10-03 | what a process does | 2,000 | 0 / 0 | nothing |
| A10-11 | most carbon | 2,000 | 0 / 0 | nothing |
| C1-02 | balance | 2,000 | 0 / 0 | nothing |
| C1-08 | order of events | 2,000 | 0 / 0 | nothing (relations read from each sentence; exactly one order fits in every draw) |
| C1-10 | epicenter | 2,000 | 0 / 0 | nothing |
| C1-11 | which layer | 2,000 | 0 / 0 | nothing |
| C2-02 | fossil bed | 2,000 | 0 / 0 | nothing |
| C3-03 | highest dew point | 2,000 | 0 / 0 | nothing |
| C3-04 | stable or not | 2,000 | 0 / 0 | nothing |
| C3-06 | direction and speed | 2,000 | 0 / 0 | nothing |
| C4-07 | fastest wave | 2,000 | 0 / 0 | nothing |
| C5-01 | warmest or coldest | 2,000 | 0 / 0 | nothing |
| C5-03 | longest stay | 2,000 | 0 / 0 | nothing |
| C5-07 | strongest rise | 2,000 | 0 / 0 | nothing |
| C6-02 | steepest | 2,000 | 0 / 0 | the prompt said four maps "each with its own scale", but two of them share a scale in every draw -> "not all of them at the same scale" |
| C6-03 | level or steep | 2,000 | 0 / 0 | nothing |
| C6-05 | thickest bed | 2,000 | 0 / 0 | nothing |
| H15-03 | percent decayed | 2,000 | 0 / 0 | nothing |
| H15-07 | fastest | 2,000 | 0 / 0 | nothing |
| H15-10 | who emits more | 2,000 | 0 / 0 | nothing |
| S1-02 | which face | 2,000 | 0 / 0 | nothing |
| S1-04 | which planes | 2,000 | 0 / 0 | nothing |
| S1-08 | which formula | 2,000 | 0 / 0 | nothing |
| S2-03 | what is left | 8,000 | 0 / 11 | the solution said the mineral that runs out was the more abundant one also when the rock held 50% of each -> said only when it is true |
| S2-05 | two lavas | 8,000 | 0 / 0 | nothing |
| S3-01 | best sorted | 2,000 | 0 / 0 | nothing |
| S3-02 | which stream | 2,000 | 0 / 0 | nothing |
| S3-12 | hidden pause | 2,000 | 0 / 0 | nothing |
| S4-01 | which plane | 2,000 | 0 / 0 | nothing |
| S4-03 | which slips first | 2,000 | 0 / 0 | nothing |
| S4-10 | which plane | 2,000 | 0 / 0 | nothing |
| S4-11 | which place | 2,000 | 0 / 0 | nothing |
| S5-04 | which river | 2,000 | 0 / 0 | nothing |
| S5-05 | fastest interval | 2,000 | 0 / 0 | nothing |
| S5-11 | oldest moraine | 2,000 | 0 / 0 | nothing |
| S6-03 | most carbon dioxide | 2,000 | 0 / 0 | nothing |
| S6-04 | dissolve or deposit | 2,000 | 0 / 0 | nothing |
| S6-08 | off the line | 2,000 | 0 / 0 | the key was right, but in 274 draws exchange with rainwater (87Sr/86Sr near 0.709) was said to have raised the ratio of plagioclase, which it would lower -> when plagioclase is the one, only the warm fluid that passed through the rock |
| S6-09 | what the ages say | 2,000 | 0 / 0 | nothing |
| S6-11 | evaporated water | 2,000 | 0 / 0 | nothing |
| S7-04 | ratio | 2,000 | 0 / 0 | nothing |
| S8-01 | storage | 2,000 | 0 / 0 | nothing |
| S8-05 | larger storm | 2,000 | 0 / 0 | nothing |
| S8-07 | rising water | 2,000 | 0 / 0 | nothing |
| S8-08 | most exposed | 2,000 | 0 / 0 | nothing |
| S9-02 | direction | 2,000 | 0 / 0 | nothing |
| S9-03 | clay seam | 2,000 | 0 / 0 | nothing |
| S9-07 | three distances | 2,000 | 0 / 0 | nothing |
| S9-08 | same drawdown | 2,000 | 0 / 0 | a wrong choice read "After about 1 minutes" in about 2% of draws -> "1 minute" |
| S9-11 | two fronts | 2,000 | 0 / 0 | nothing |
| S10-02 | tightest packing | 2,000 | 0 / 769 | the last sentence called the driest sample "loose", but in 769 draws it was not the loosest of the four and could be the second tightest -> "packed more loosely", which is true of every draw |
| S10-03 | change | 2,000 | 0 / 0 | nothing |
| S10-04 | second stage | 2,000 | 0 / 0 | nothing |
| S10-07 | rule | 2,000 | 0 / 0 | nothing |
| S11-01 | most metal | 2,000 | 0 / 0 | nothing |
| S11-10 | pay | 2,000 | 0 / 0 | nothing |
| S11-12 | two plans | 2,000 | 0 / 0 | nothing |

## Second pass and test of the checks

- 6,000 draws of each kind with other seeds, after the fixes: 0 disagreements of key and solver, 0 errors.
- The checks were tested too: with one mark in ten moved on purpose, all 93 solvers and all 93 checks of the solutions caught every moved mark. Four checks of solutions (C1-02, C1-08, C4-07, S6-09) had been too loose in the first pass; they were tightened and run again on 6,000 draws each: 0.
- A search of the printed text for a plural after 1, wrong articles, doubled words, a hyphen as a minus and unfilled slots, 12,000 draws of each lesson: only S9-08.

## Faults fixed (six files, one line each; gen_test 1500 and gen_xcheck 400 pass on each)

No kind has the fault of A8-01: no marked choice was wrong. What was wrong was a sentence around it.
1. A1-05, where water condenses: "does not keep the colder surfaces dry" although one or two of them stay dry (two draws in three) -> the surfaces that do get wet are named by number.
2. C6-02, steepest: "four invented maps, each with its own scale" although two always share one (every draw) -> "not all of them at the same scale".
3. S2-03, what is left: "although there was more of it in the rock" for a rock of 50% and 50% (1 draw in 700) -> only when it is true.
4. S6-08, off the line: rainwater said to have raised the strontium ratio of plagioclase, which it would lower (1 draw in 7) -> the warm fluid only.
5. S9-08, same drawdown: "After about 1 minutes" (1 draw in 60) -> "1 minute".
6. S10-02, tightest packing: "the driest one is loose" although it was not the loosest of the four (3 draws in 8) -> "packed more loosely".

## Left as they are, for the lead to judge

- S2-05: "Melting 3% instead of 9% would raise thorium about as much": 2.50 times against 2.22 in about 1 draw in 1,000, because the percentage is whole. The choice is decided by nickel, so the key is not in doubt.
- S9-08: 22.5 minutes is printed as 23, also after an equals sign. No other choice is near.
- C3-03: "Neither the hottest nor the most humid air has to win" stands also under the draws (391 of 3,000) in which the hottest air does win. True as a rule, but odd to read there.
- S6-08: that rain has a strontium ratio near 0.709 is from general knowledge, not from the prompt or the module.

## Not checked

The parts left alone hold 34 more kinds: part_a11 3, part_a12 4, part_s12 2, part_g1 2, part_g2 4, part_g3 3, part_g4 3, part_g5 3, part_r1 5, part_r2 5.

## For the guide and the tools

- gen_brief.md, rule 3: say that it holds for `mc` as well. The right choice, the wrong ones and `why` must be made from one and the same rounded values. That is what went wrong in A8-01.
- gen_brief.md, rule 7: a closing sentence that compares the choices ("the driest one is loose") is a claim about every draw. Test it in code or choose it by the draw, ties included.
- gen_xcheck.py skips every `mc`. Let an `mc` whose choices hold a number carry `meta.py` for the number of the right choice, and compare the two as for `num`. (The simpler rule "a number of the marked choice must appear in `why`" was tried on the 83 kinds with numbers in their choices and does not work: it fails 17 kinds that are right, because of units, percents and rounding.)
- gen_test.js: fail on "1" before a plural.
- The solvers in /tmp/mc_check could be moved to tests/ and run after every change of a part file; /tmp does not last.
