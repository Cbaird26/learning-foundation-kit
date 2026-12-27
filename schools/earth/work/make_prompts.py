"""Write one writer prompt per new Earth and climate science course into work/prompts/<CODE>.txt."""
import json, os
ROOT = '/home/claude/earth'
cat = {c['code']: c for c in json.load(open(f'{ROOT}/work/courses_raw.json'))}
os.makedirs(f'{ROOT}/work/prompts', exist_ok=True)

LEVEL = {
 'F': ("Field, maps and materials course (F profile): the course reads rocks, maps and landscapes. A picture in nearly every lesson (at least ten of "
       "the twelve): a section, a map with dip symbols, a column, a texture as a pattern, a stereonet, a phase diagram. A hotspot on such a picture in "
       "at least six lessons, a case with exhibits in at least four, a num or table item in at least six. Teach observation first and "
       "interpretation second, and keep them apart in the words you use: what is seen, what it means, what else it could mean."),
 'T': ("Technical course (T profile): a concrete question first (a well losing its water, a storm that turned, a core to date), then the concept and "
       "the method with its equation, derived where the subject derives it, then a worked example, then a check, a limit of validity or a "
       "connection onward. Units, signs and conventions stated everywhere. A num, table or expr item in at least eight of the twelve lessons, and in "
       "practice in every one; a drawing in at least nine (six in a graduate course); a hotspot in at least four (two in a graduate course); mc, ms, "
       "matrix, cloze, order and self items carry the conceptual work. Every constant and tabulated value a calculation needs is given in the prompt "
       "as the value to use."),
 'L': ("Laboratory and skills course (L profile), for a high school learner without a laboratory: real places and records first, plain exact "
       "sentences, every formula explained in words, mathematics no harder than Algebra I. A picture in at least nine lessons, a hotspot in at least "
       "four, a num or table item in at least six, a case in at least two, a real record in at least two."),
 'P': ("Programming course (P profile): every lesson has at least two code items among its practice and quiz items, usually three, each teaching a "
       "real computation of the field with fair, complete tests that compare floats with a tolerance. Plain Python and the standard library, with the "
       "site's earth module for the heavy lifting once the lesson has taught the idea by hand; no NumPy or other packages. At least eight lessons "
       "of C7 and A13 read a real record with earth.data. Programs draw with earth.plot where a picture helps. Beside the code, num, table and self "
       "items on what the result means and where the method fails. The tests of a code item have to refuse a wrong program, and the validator cannot "
       "see whether they do: for every code item write three wrong solutions of the kind a beginner writes, among them the very mistake the lesson "
       "warns about, run them against your tests, and add a test for each one that passes; then write one right solution unlike your model and see "
       "that it passes."),
 'R': ("Licensing exam review course (R profile): written as an experienced licensed geologist coaching a candidate. What the domain covers, how to "
       "recognize what a question is asking, the standard calculations and patterns to have at hand, the common traps, and how to reason through an "
       "unfamiliar question. Items are exam-style, original and realistic, with full rationales: mc with exactly four choices and one best answer, "
       "each workable in about two minutes from what it states, with num and hotspot items for practice in depth. A drawing in at least nine lessons, "
       "a hotspot in at least six, a num or table item in at least six, a case in at least four. Never reproduce or paraphrase an ASBOG question, "
       "its study materials or a commercial review question; the exam facts are exactly the ones the brief lists."),
 'W': ("Reading and writing course (W profile): the prose teaches by example. self items with model answers and rubrics for summaries, critiques, "
       "paragraphs and briefs; highlight items on passages you write for the problem (a report's summary, a news story, a public comment, a council "
       "memo); matrix, order, cloze and mc items on what the evidence or a rule says; numbers where numbers decide. A drawing in at least four "
       "lessons, a num or table item in at least three, a hotspot in at least one, at least three auto-graded items in every lesson. Policy is taught "
       "as a set of choices argued by people of good will: every option gets its strongest case for and against, in equal length and tone, and no "
       "item marks a policy position as the correct one."),
 'E': ("Research practice course (E profile): how a doctoral student reads, plans, writes and defends. Sound advice, honest about what varies "
       "between departments and fields; no single department's rules presented as general. self items with model answers and rubrics for aims, "
       "critiques, plans and answers to hard questions; highlight, order and matrix items on documents you write for the problem; mc and ms items "
       "on what a proposal, a review or a defense requires. At least three auto-graded items in every lesson."),
}

FAULTS = ("Two tests to apply to every practice and quiz item before you keep it, because reviews of every school so far have found the same two "
          "faults in every course. FIRST: could a learner answer this by searching the article for a sentence that matches? If so it tests "
          "recognition, not the idea, however new its numbers are. An item has to apply the idea to something the lesson does not contain: a new "
          "outcrop, a new map, a new record, a conclusion to judge, a prediction to make. SECOND: does the item supply its data and test only "
          "judgment? Items are shown one at a time in practice sessions and exams, with no article beside them, so every constant, density, "
          "half-life, conductivity, scale value and conversion the item turns on must be in the prompt itself, in its drawing or in the case it "
          "belongs to. The other faults reviews find most often (avoid them too): a drawing that does not say what the text says (a fault that moved "
          "the other way, beds that change thickness across it, a dip symbol that disagrees with the map pattern, isobars or contours that cross, "
          "fronts with their symbols on the cold side, a wind blowing the wrong way round a low); invented data that could not happen (a dew point "
          "above the temperature, water flowing up a gradient, ages in the wrong order, a density or a conductivity no rock has); a hotspot whose "
          "answer is labeled with the very words the prompt asks for, or that has fewer than two tempting wrong regions; practice or quiz items that "
          "reuse the place, numbers or situation of a worked example, the article or a common-mistakes bullet; a case's place or data appearing in "
          "the article; quiz items whose answer a practice item already gives; reading lines that name a chapter or section number (name the topic); "
          "learner-facing text that mentions \"the brief\" (learners never see it: state the fact); a check: that retypes the answer instead of "
          "computing it; a check that uses the module's constant where the prompt prints a rounder one; a module function used with the wrong units "
          "(hPa against Pa, mm against m, years against seconds, degrees against radians); a sign or a convention left unstated where textbooks "
          "differ; significant figures invented or thrown away; an expr item whose answer divides by a product without telling the learner how to "
          "type it; a tolerance wider than the rounding the prompt asks for; \\ce{...}, which the site does not have; a line of text that begins with "
          "a field name and a colon (note:, step:, unit:, line:, key:) and is swallowed as a field; position references to choices in hints and "
          "solutions; the right choice longer than the wrong ones; numeric mc distractors that are not real errors or that round to the same value as "
          "the answer; a drop-down sentence whose grammar gives the answer away; an interpretation stated as settled where it is disputed; a "
          "discovery, a date or a toll given from memory; a real place given invented data without saying so; the two temperature records mixed; a "
          "claim about the El Niño record after March 2022; carbon and carbon dioxide confused; a policy position marked correct; a dollar sign "
          "written without its backslash; British spellings; a sentence that sends a learner alone to a cliff, a quarry, a cave, a river in flood or "
          "a storm.")

FEED = ("This course feeds the timed licensing practice exams, which draw mc, num and hotspot items from your lessons: every lesson needs at least "
        "four of them, each a good exam question (self-contained, one best answer, workable in about two minutes). ")
FRESH = ("The page also makes fresh problems with new numbers for some of your lessons; teach these calculations in just these terms, so that the "
         "problems match the lesson: ")

NOTES = {}
exec(open(f'{ROOT}/work/notes_kc.py', encoding='utf-8').read())
exec(open(f'{ROOT}/work/notes_s.py', encoding='utf-8').read())
exec(open(f'{ROOT}/work/notes_a.py', encoding='utf-8').read())
exec(open(f'{ROOT}/work/notes_rg.py', encoding='utf-8').read())

HEAD = """You are writing one course for the Earth and Climate Science Learning Foundation, a free self-study website: {code}, "{title}" ({level} level, {profile} profile).

Read these first, in this order, and follow them exactly:
1. /home/claude/earth/toolkit/BRIEF.md (the whole of it: the format, the drawing language, the item rules, the facts you may rely on)
2. /home/claude/earth/toolkit/courses/{code}.json (your syllabus)
3. /home/claude/earth/toolkit/example_earth_lesson.txt (a complete valid lesson)
4. in /home/claude/earth/work/facts.md, the parts that touch your course

You create exactly thirteen files, content/{code}/L01.txt to L12.txt and content/{code}/project.txt, under /home/claude/earth, and nothing else there. Put scratch work in /tmp/{code}/. Do not edit the brief, the validator, the site, the module or any other course. Do not use the web, do not start other agents, and do not use git.

{lvl}

{note}

{faults}

Work lesson by lesson: write one, validate it (cd /home/claude/earth && python3 toolkit/validate.py {code}; missing later files are expected until the end), look at its pictures (python3 toolkit/drawview.py {code} <week>, then open every picture it names with the Read tool), fix it, go on. Compute with python3 toolkit/calc.py. If you stop early for any reason, leave finished files valid, so that the work can be picked up where you left it. When files already exist in content/{code}/, someone began before you: read them, keep what is good, and finish the rest.

You are done when the validator reports 0 errors and 0 warnings for {code}, `python3 tests/record_reuse_audit.py {code}` finds nothing and `python3 tests/tolerance_audit.py --all {code}` finds nothing. Then report in under 350 words: the validator's last line; what the two audits say; every item marked nocheck: and why; every statement you would want checked, with its lesson; what you were least sure of; anything in the brief, the drawing language, the module or the validator that got in your way. Your final message is read by the lead, not by learners."""

n = 0
for code, (prof, note) in NOTES.items():
    c = cat[code]
    assert c['profile'][0] == prof[0] or c['profile'] == prof, (code, c['profile'], prof)
    head = HEAD
    if code == 'S7':      # its week 4 is the school's example lesson
        head = head.replace('You create exactly thirteen files, content/{code}/L01.txt to L12.txt and content/{code}/project.txt, under /home/claude/earth, and nothing else there.',
                            'content/S7/L04.txt is already written: it is the example lesson; do not change it. You create the other twelve files, content/S7/L01.txt to L03.txt, L05.txt to L12.txt and project.txt, under /home/claude/earth, and nothing else there.')
        assert 'already written: it is the example' in head
    text = head.format(code=code, title=c['title'], level=c['level'], profile=prof, lvl=LEVEL[prof], note=note, faults=FAULTS)
    open(f'{ROOT}/work/prompts/{code}.txt', 'w', encoding='utf-8').write(text + '\n')
    n += 1
missing = [k for k, c in cat.items() if not c.get('reusedFrom') and k not in NOTES]
print(n, 'prompts written; courses without a note:', missing)
