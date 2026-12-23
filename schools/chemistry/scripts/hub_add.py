"""Add the Pharmacy Learning Foundation to a copy of the hub repo (run only after the owner says yes to publishing):
python3 hub_add.py REPO SITE_HTML
Adds the color tokens (light #6e2d51, dark #ffd4e3: OKLab distance at least 10 from every other school's color in both
themes, 12.8 and 10.9 at the nearest, with contrast 9.73 and 13.72 against the page), a mortar-and-pestle glyph, the
school record in its alphabetical place after nursing, the static lede, the no-script list, the README table row, and
the school folder pharmacy/ with index.html, README.md and THIRD-PARTY-NOTICES.md.
Every edit asserts what it expects to find first, so a hub that has moved on stops the script instead of being damaged.
"""
raise SystemExit('Not adapted for Chemistry yet: this is still the Pharmacy script. Rewrite it at steps 7 and 8, after the owner says yes.')
import json
import os
import re
import shutil
import sys

repo, site = sys.argv[1], sys.argv[2]
p = os.path.join(repo, 'index.html')
s = open(p, encoding='utf-8').read()
if '"id": "pharmacy"' in s:
    sys.exit('already added')

COURSES = len(json.load(open('/home/claude/chemistry/src/catalog.json'))['courses'])

# 1. color tokens: light (first occurrence), dark (both occurrences), hung off nursing's so the pairs stay together
assert s.count('--c-nursing: #0b7a6e;') == 1
s = s.replace('--c-nursing: #0b7a6e;', '--c-nursing: #0b7a6e; --c-pharmacy: #6e2d51;', 1)
assert s.count('--c-nursing: #5fd0c2;') == 2
s = s.replace('--c-nursing: #5fd0c2;', '--c-nursing: #5fd0c2; --c-pharmacy: #ffd4e3;')

# 2. glyph: a mortar with a pestle leaning in it
g = "    heartplus: '"
assert s.count(g) == 1
s = s.replace(g, "    mortar: '<path d=\"M5 10.5h14v1.5a7 7 0 0 1-14 0z\"/>"
                 "<path d=\"M8.5 21h7\"/><path d=\"M12 19v2\"/><path d=\"M15 10.5l3.5-6\"/>',\n" + g)

# 3. the school record, in the alphabetical place the hub keeps: after nursing, before psychology
rec = '''  {
    "id": "pharmacy", "key": "rxlf", "title": "Pharmacy", "field": "pharmacy", "school": "Pharmacy Learning Foundation",
    "url": "https://cbaird26.github.io/learning-foundation/pharmacy/", "color": "pharmacy", "glyph": "mortar",
    "from": "Kindergarten", "to": "the NAPLEX", "courses": %d, "extra": "Patient cases",
    "blurb": "From counting and measuring through the pre-pharmacy sciences and a Doctor of Pharmacy to the NAPLEX and the pharmacy law exams, with patient cases that unfold as you decide, fresh exam-style calculations, timed practice exams, seven calculation tools, and Python in the page.",
    "stages": ["K\\u20135", "6\\u20138", "9\\u201312", "Pre-pharmacy", "PharmD", "Pharmacotherapy", "Advanced practice", "Licensure review"]
  },
''' % COURSES
m = re.search(r'  \{\n    "id": "nursing".*?\n  \},\n', s, re.S)
assert m, 'no nursing record to insert after'
s = s[:m.end()] + rec + s[m.end():]

# 4. the static lede, for readers with no script
old = ('Seventeen self-study schools, in accounting, actuarial science, AI and machine learning, architecture, coding, '
       'economics, electrical and computer engineering, finance, law, mathematics, medicine, metaphysics, neuroscience '
       'and cognitive science, nursing, psychology, public health, and theoretical physics.')
new = ('Eighteen self-study schools, in accounting, actuarial science, AI and machine learning, architecture, coding, '
       'economics, electrical and computer engineering, finance, law, mathematics, medicine, metaphysics, neuroscience '
       'and cognitive science, nursing, pharmacy, psychology, public health, and theoretical physics.')
assert s.count(old) == 1, 'the lede has changed: read it and update this script'
s = s.replace(old, new)

# 5. the no-script list, in its alphabetical place
li = '          <li><a href="https://cbaird26.github.io/learning-foundation/nursing/">Nursing Learning Foundation</a></li>\n'
assert s.count(li) == 1
s = s.replace(li, li + '          <li><a href="https://cbaird26.github.io/learning-foundation/pharmacy/">'
                       'Pharmacy Learning Foundation</a></li>\n')
open(p, 'w', encoding='utf-8').write(s)

# 6. README table
r = os.path.join(repo, 'README.md')
t = open(r, encoding='utf-8').read()
m = re.search(r'^\| \[Nursing Learning Foundation\]\(.*\|$', t, re.M)
assert m, 'no nursing row in the README'
row = ('| [Pharmacy Learning Foundation](https://cbaird26.github.io/learning-foundation/pharmacy/) '
       '| Kindergarten to the NAPLEX | %d |' % COURSES)
t = t[:m.end()] + '\n' + row + t[m.end():]
open(r, 'w', encoding='utf-8').write(t)

# 7. the school folder
d = os.path.join(repo, 'pharmacy')
os.makedirs(d, exist_ok=True)
shutil.copyfile(site, os.path.join(d, 'index.html'))
for f in ('README.md', 'THIRD-PARTY-NOTICES.md'):
    shutil.copyfile(os.path.join('/home/claude/chemistry/publish', f), os.path.join(d, f))
print('hub updated in %s: %d courses, the pharmacy folder written from %s' % (repo, COURSES, site))
