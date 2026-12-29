# Adding the standard names to finished courses

You are improving courses of the Earth and Climate Science Learning Foundation, a free self-study site (one web page) that takes a learner from kindergarten to the first year of a doctoral program. The courses you are given are written and checked. They explain ideas well in plain words, but many lessons never give the standard name of what they explain: a lesson describes the bowl that ice cuts into a mountainside and does not say *cirque*. A learner who opens a textbook, sits a licensing exam or talks to a geologist needs those names. Your job is to put them in, and nothing else.

Work in /home/claude/earth. The lessons are `content/<CODE>/L01.txt` to `L12.txt` and `project.txt`. The format is described in `toolkit/BRIEF.md`; read its part on articles (the lesson file, `@article`, markdown) and the paragraph "Teach the standard names", and `toolkit/example_earth_lesson.txt` if the format is unclear. Do not use the web. Do not start other agents. Change only the files of the courses you were given, plus the two notes named below.

For each course:

1. Copy its folder to `/tmp/names_<CODE>/orig` first. Run `python3 tests/terms_audit.py <CODE>` for the list of standard words that the course never uses.
2. Read all twelve lessons from beginning to end. For every missing word decide:
   - **The idea is taught without its name.** Add the name where the idea is taught, in bold, so that the sentence stays plain: "a bowl that ice has cut into the mountainside, a **cirque**".
   - **The idea is not taught, but the index of a standard textbook for this week's topic would have it.** Add a clause or one or two exact sentences that say what it is, where they fit the argument of the article. Never a bare list of words, never a definition dropped between two sentences that belonged together.
   - **It belongs to another course of the path, or this course does not need it.** Leave it out and note why in a few words.
   Then ask the same of every page yourself: the list is not complete. Which names would a good textbook print in bold here?
3. Let the names be used, too. In each lesson, use some of them in the wording of a question, a hint or a solution that rests on them, where this reads naturally and changes no key, no number and no difficulty. If a prompt would now give its own answer away, leave it as it was.
4. Keep everything else as it is: numbers, keys, tolerances, checks, drawings, cases, examples and links. If you find an error, fix it only when it is certain, and report it. An article stays under 1,200 words. The style is plain, exact American English: short sentences, no filler, no exclamation marks, no "simply" or "of course", no praise of the learner; it does not address the learner's ability; "one" and "you" as the lesson already uses them. A name is explained before or as it is used. Etymologies and lists of synonyms are not needed, except where two names are in common use (give both once).
5. Facts must be right. Write a definition only when you are certain of it; when textbooks differ (the sizes of ripples and dunes, the limits of a facies), use the values that the lesson already uses.
6. When a course is done run `python3 toolkit/validate.py <CODE>` (it must report 0 errors and 0 warnings), `python3 tests/record_reuse_audit.py <CODE>`, `python3 tests/traps_audit.py <CODE>`, and `python3 tests/terms_audit.py <CODE>` again. Then read the changed passages once more in their paragraphs, as a learner would.
7. Append one line to `work/names_log.txt`: the code, how many names you added, and how many words of the audit remain missing. Write the words left out with the reason, and any error you fixed, to `work/reviews/<CODE>_names.md` (short).

Report in under 200 words: for each course the names added (a number), what is left out and why (in groups), errors found, and anything you were not certain of.
