"""Write one reviewer prompt per new Earth and climate science course into work/review_prompts/<CODE>.txt.
What the writer reported as doubtful goes in work/review_notes.txt, a section  ## CODE  for each course."""
import json, os, re
ROOT = '/home/claude/earth'
cat = {c['code']: c for c in json.load(open(f'{ROOT}/work/courses_raw.json'))}
os.makedirs(f'{ROOT}/work/review_prompts', exist_ok=True)
notes = {}
p = f'{ROOT}/work/review_notes.txt'
if os.path.exists(p):
    for part in re.split(r'^## ', open(p, encoding='utf-8').read(), flags=re.M)[1:]:
        code, body = part.split('\n', 1)
        notes[code.strip()] = body.strip()
HEAD = """You are reviewing one course of the Earth and Climate Science Learning Foundation, a free self-study website: {code}, "{title}" ({level} level, {profile} profile). You did not write it. Your job is to find what is wrong and fix it.

Read these first, in this order, and follow them exactly:
1. /home/claude/earth/toolkit/REVIEW.md (what to check, in what order, how to fix, log and report)
2. /home/claude/earth/toolkit/BRIEF.md (the standard the course was written to; the drawing language; the facts you may rely on)
3. /home/claude/earth/toolkit/courses/{code}.json (the syllabus)
4. in /home/claude/earth/work/facts.md, the parts that touch this course

Then review all thirteen files of /home/claude/earth/content/{code}/ in order, L01.txt to L12.txt and project.txt. For each: read it whole; look at every picture (python3 toolkit/drawview.py {code} <week>, then open every picture it names with the Read tool); work every item yourself from its prompt before you read its solution; fix what is wrong; add to your report. {extra}

{fresh}You may change only the files in content/{code}/,{part} your report work/reviews/{code}.md, and one appended line in work/review_log.txt. Put scratch work in /tmp/review_{code}/. Do not edit the brief, the validator, the site, the module or any other course. Do not use the web, do not start other agents, and do not use git. If work/reviews/{code}.md already exists, someone began before you: read it and go on from where it stops.

{doubts}

When done, report in under 350 words: the validator's last line and what the two audits say; how many things you fixed and the five that mattered most; the list "Could not check"; anything in the brief, the validator or the site that you think is wrong. Your final message is read by the lead, not by learners."""
FRESH = """The page also makes fresh problems with new numbers for the lessons {lessons}. Their generators are in src/gen/part_{low}.js, written by another helper from the same promise to the learner; work/gen_brief.md is the guide they follow. If the file is there, print problems with

    node gen/gen_sample.js {first} 12 src/gen/part_{low}.js

for each of those lessons (--kind TEXT for one kind), and check them as you check the lesson's own items: the same terms, symbols, constants and rounding as the lesson; every number that is needed stated in the prompt; an answer that you reach yourself; numbers and scenes that could be real; plain sentences that fit every draw. Work at least one problem of every kind, and an answer of several steps once more with every intermediate rounded as the solution shows it: if the key would refuse that, give the generator a wider `tol`. Fix what is wrong in the part file, then run node gen/gen_test.js 1500 src/gen/part_{low}.js and python3 gen/gen_xcheck.py 400 src/gen/part_{low}.js. A program checks the numbers of a multiple-choice problem nowhere: write a small solver that reads only the printed prompt and choices, run it on 1,500 draws of each such kind, and look into every draw in which it disagrees with the marked choice or the solution argues for another one. Ask too whether an obvious wrong rule (the lowest ground, the largest number) would often earn the point. If the file is not there yet, say so in your report and go on.

"""
EXTRA = {
 'S7': "content/S7/L04.txt is the school's example lesson, written by the lead: review it like the others.",
 'A14': "Give the fairness check in REVIEW.md (the W profile) as much time as the numbers.",
}
import sys
sys.path.insert(0, f'{ROOT}/work')
from make_gen_prompts import promised
n = 0
for code, c in cat.items():
    if c.get('reusedFrom'):
        continue
    d = notes.get(code, '')
    doubts = ('The writer reported these doubts; settle each one:\n' + d) if d else 'The writer reported no particular doubts, which is not a reason to look less hard.'
    what, _ = promised(code)
    weeks = [int(w) for w in re.findall(r'week (\d+)', what or '')]
    names = [f'{code}-{w:02d}' for w in weeks]
    fresh = FRESH.format(lessons=', '.join(names), low=code.lower(), first=names[0]) if names else ''
    part = f' src/gen/part_{code.lower()}.js,' if names else ''
    text = HEAD.format(fresh=fresh, part=part, code=code, title=c['title'], level=c['level'], profile=c['profile'][0], extra=EXTRA.get(code, ''), doubts=doubts)
    open(f'{ROOT}/work/review_prompts/{code}.txt', 'w', encoding='utf-8').write(text + '\n')
    n += 1
print(n, 'review prompts;', len(notes), 'with notes')
