"""Add the Chemistry and Biochemistry Learning Foundation to a copy of the hub repo (run only after the owner says yes
to publishing):
python3 hub_add.py REPO SITE_HTML
Adds the color tokens (light #33157e, dark #a0fffd: OKLab distance at least 10 from every other school's color in both
themes, 16.5 and 14.3 at the nearest, with contrast 13.55 and 14.82 against the cards), a flask glyph, the school record
in its alphabetical place after architecture, the static lede, the page description (which had stopped at twelve schools
and is now written from the records), the no-script list, the README table row, and the school folder chemistry/ with
index.html, README.md and THIRD-PARTY-NOTICES.md.
Every edit asserts what it expects to find first, so a hub that has moved on stops the script instead of being damaged.
"""
import filecmp
import json
import os
import re
import shutil
import sys

repo, site = sys.argv[1], sys.argv[2]
ROOT = '/home/claude/chemistry'
URL = 'https://cbaird26.github.io/learning-foundation/chemistry/'
p = os.path.join(repo, 'index.html')
s = open(p, encoding='utf-8').read()
if '"id": "chemistry"' in s:
    sys.exit('already added')

COURSES = len(json.load(open(f'{ROOT}/src/catalog.json', encoding='utf-8'))['courses'])

# 1. color tokens: light (first occurrence), dark (both occurrences), hung off architecture's so the pairs stay together
assert s.count('--c-architecture: #826496;') == 1
s = s.replace('--c-architecture: #826496;', '--c-architecture: #826496; --c-chemistry: #33157e;', 1)
assert s.count('--c-architecture: #e6b4ff;') == 2
s = s.replace('--c-architecture: #e6b4ff;', '--c-architecture: #e6b4ff; --c-chemistry: #a0fffd;')

# 2. glyph: the flask of the school's own mark
g = "    heartplus: '"
assert s.count(g) == 1 and '    flask: ' not in s
s = s.replace(g, "    flask: '<path d=\"M9 3.5h6\"/><path d=\"M10 3.5v5.6L5 17.8a1.8 1.8 0 0 0 1.6 2.7h10.8a1.8 1.8 0 0 0 1.6-2.7L14 9.1V3.5\"/>"
                 "<path d=\"M7.6 14.6h8.8\"/>',\n" + g)

# 3. the school record, in the alphabetical place the hub keeps: after architecture, before coding
rec = '''  {
    "id": "chemistry", "key": "chemlf", "title": "Chemistry and biochemistry", "field": "chemistry and biochemistry", "school": "Chemistry and Biochemistry Learning Foundation",
    "url": "%s", "color": "chemistry", "glyph": "flask",
    "from": "Kindergarten", "to": "the first year of a PhD", "courses": %d, "extra": "Structures you click",
    "blurb": "From counting and measuring through the school sciences and the classroom side of a bachelor's degree in chemistry and biochemistry to placement review and the first year of a PhD, with molecules you click, fresh problems with new numbers, timed practice exams, seventeen chemistry tools that show their work, and Python in the page.",
    "stages": ["K\\u20135", "6\\u20138", "9\\u201312", "Introductory college courses", "Chemistry in depth", "Biochemistry", "Placement review", "First-year PhD"]
  },
''' % (URL, COURSES)
m = re.search(r'  \{\n    "id": "architecture".*?\n  \},\n', s, re.S)
assert m, 'no architecture record to insert after'
s = s[:m.end()] + rec + s[m.end():]
assert re.match(r'  \{\n    "id": "coding"', s[m.end() + len(rec):]), 'coding no longer follows architecture'

# 4. the static lede, for readers with no script
old = ('Eighteen self-study schools, in accounting, actuarial science, AI and machine learning, architecture, coding, '
       'economics, electrical and computer engineering, finance, law, mathematics, medicine, metaphysics, neuroscience '
       'and cognitive science, nursing, pharmacy, psychology, public health, and theoretical physics.')
assert s.count(old) == 1, 'the lede has changed: read it and update this script'
s = s.replace(old, old.replace('Eighteen', 'Nineteen').replace('architecture, coding', 'architecture, chemistry and biochemistry, coding'))

# 5. the page description that search engines show: every field the records name, in their order
data = json.loads(re.search(r'<script[^>]*id="school-data"[^>]*>(.*?)</script>', s, re.S).group(1))
fields = [x['field'] for x in data]
assert len(data) == 19 and [x['title'].lower() for x in data] == sorted(x['title'].lower() for x in data), 'records out of order'
m = re.search(r'(<meta name="description" content="Free self-study schools in )([^"]*?)(\. Each is a complete path[^"]*">)', s)
assert m, 'the description has changed: read it and update this script'
s = s[:m.start()] + m.group(1) + ', '.join(fields[:-1]) + ', and ' + fields[-1] + m.group(3) + s[m.end():]

# 6. the no-script list, in its alphabetical place
li = '          <li><a href="https://cbaird26.github.io/learning-foundation/architecture/">Architecture Learning Foundation</a></li>\n'
assert s.count(li) == 1
s = s.replace(li, li + '          <li><a href="%s">Chemistry and Biochemistry Learning Foundation</a></li>\n' % URL)
open(p, 'w', encoding='utf-8').write(s)

# 7. README table
r = os.path.join(repo, 'README.md')
t = open(r, encoding='utf-8').read()
m = re.search(r'^\| \[Architecture Learning Foundation\]\(.*\|$', t, re.M)
assert m, 'no architecture row in the README'
t = t[:m.end()] + ('\n| [Chemistry and Biochemistry Learning Foundation](%s) | Kindergarten to the first year of a PhD in chemistry '
                   'and biochemistry | %d |' % (URL, COURSES)) + t[m.end():]
open(r, 'w', encoding='utf-8').write(t)

# 8. the school folder
d = os.path.join(repo, 'chemistry')
os.makedirs(d, exist_ok=True)
shutil.copyfile(site, os.path.join(d, 'index.html'))
assert filecmp.cmp(site, os.path.join(d, 'index.html'), shallow=False)
for f in ('README.md', 'THIRD-PARTY-NOTICES.md'):
    shutil.copyfile(os.path.join(ROOT, 'publish', f), os.path.join(d, f))
print('hub updated in %s: %d schools, %d courses, the chemistry folder written from %s' % (repo, len(data), COURSES, site))
