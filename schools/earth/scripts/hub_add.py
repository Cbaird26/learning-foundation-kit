"""Add the Earth and Climate Science Learning Foundation to a copy of the hub repo (run only after the owner says yes
to publishing):
python3 hub_add.py REPO SITE_HTML
Adds the color tokens (light #2c3f0a, dark #faed9e: OKLab distance at least 12 from every other school's color in both
themes, with contrast 11.5 and 14.4 against the cards), a mountain, sun and sea glyph, the school record in its alphabetical
place after coding, the static lede, the page description (written from the records), the no-script list, the README table
row, and the school folder earth-and-climate-science/ with index.html, README.md and THIRD-PARTY-NOTICES.md.
Every edit asserts what it expects to find first, so a hub that has moved on stops the script instead of being damaged.
"""
import filecmp
import json
import os
import re
import shutil
import sys

repo, site = sys.argv[1], sys.argv[2]
ROOT = '/home/claude/earth'
FOLDER = 'earth-and-climate-science'
URL = f'https://cbaird26.github.io/learning-foundation/{FOLDER}/'
p = os.path.join(repo, 'index.html')
s = open(p, encoding='utf-8').read()
if '"id": "earth"' in s:
    sys.exit('already added')

COURSES = len(json.load(open(f'{ROOT}/src/catalog.json', encoding='utf-8'))['courses'])

# 1. color tokens: light (first occurrence), dark (both occurrences), hung off coding's so the pairs stay together
assert s.count('--c-coding: #2a4cc4;') == 1
s = s.replace('--c-coding: #2a4cc4;', '--c-coding: #2a4cc4; --c-earth: #2c3f0a;', 1)
assert s.count('--c-coding: #8ea8ff;') == 2
s = s.replace('--c-coding: #8ea8ff;', '--c-coding: #8ea8ff; --c-earth: #faed9e;')

# 2. glyph: the mountain, the sun and the sea of the school's own mark
g = "    heartplus: '"
assert s.count(g) == 1 and '    terrain: ' not in s
s = s.replace(g, "    terrain: '<circle cx=\"17.6\" cy=\"6.2\" r=\"2\"/><path d=\"M3 14.4 8.7 6.6l3.6 4.9 1.9-2.2 4.4 5.1\"/>"
                 "<path d=\"M3 17.4c1.5-1.1 3-1.1 4.5 0s3 1.1 4.5 0 3-1.1 4.5 0 3 1.1 4.5 0\"/><path d=\"M3 20.6c1.5-1.1 3-1.1 4.5 0s3 1.1 4.5 0 3-1.1 4.5 0 3 1.1 4.5 0\"/>',\n" + g)

# 3. the school record, in the alphabetical place the hub keeps: after coding, before economics
rec = '''  {
    "id": "earth", "key": "earthlf", "title": "Earth and climate science", "field": "Earth and climate science", "school": "Earth and Climate Science Learning Foundation",
    "url": "%s", "color": "earth", "glyph": "terrain",
    "from": "Kindergarten", "to": "the first year of graduate school", "courses": %d, "extra": "Maps you click, real records",
    "blurb": "From counting and measuring through the school sciences and the classroom side of a bachelor's degree in geology, or in atmospheric, ocean and climate science, to the first year of graduate school, with maps, sections and weather charts you click, twenty-three real records to analyze in Python, fresh problems with new numbers, timed practice for the geologist licensing exams, and twenty-one tools that show their work.",
    "stages": ["K\\u20135", "6\\u20138", "9\\u201312", "Introductory college courses", "The solid Earth, water and landscapes", "Atmosphere, ocean and climate", "Licensing review", "First-year graduate courses"]
  },
''' % (URL, COURSES)
m = re.search(r'  \{\n    "id": "coding".*?\n  \},\n', s, re.S)
assert m, 'no coding record to insert after'
s = s[:m.end()] + rec + s[m.end():]
assert re.match(r'  \{\n    "id": "econ', s[m.end() + len(rec):]), 'economics no longer follows coding'

# 4. the static lede, for readers with no script
old = ('Nineteen self-study schools, in accounting, actuarial science, AI and machine learning, architecture, chemistry and biochemistry, '
       'coding, economics, electrical and computer engineering, finance, law, mathematics, medicine, metaphysics, neuroscience '
       'and cognitive science, nursing, pharmacy, psychology, public health, and theoretical physics.')
assert s.count(old) == 1, 'the lede has changed: read it and update this script'
s = s.replace(old, old.replace('Nineteen', 'Twenty').replace('coding, economics', 'coding, Earth and climate science, economics'))

# 5. the page description that search engines show: every field the records name, in their order
data = json.loads(re.search(r'<script[^>]*id="school-data"[^>]*>(.*?)</script>', s, re.S).group(1))
fields = [x['field'] for x in data]
assert len(data) == 20 and [x['title'].lower() for x in data] == sorted(x['title'].lower() for x in data), 'records out of order'
m = re.search(r'(<meta name="description" content="Free self-study schools in )([^"]*?)(\. Each is a complete path[^"]*">)', s)
assert m, 'the description has changed: read it and update this script'
s = s[:m.start()] + m.group(1) + ', '.join(fields[:-1]) + ', and ' + fields[-1] + m.group(3) + s[m.end():]

# the page spells the number of schools from this list, so the next school needs its word in it
words = "'Eighteen', 'Nineteen', 'Twenty'];"
assert s.count(words) == 1
s = s.replace(words, "'Eighteen', 'Nineteen', 'Twenty', 'Twenty-one', 'Twenty-two', 'Twenty-three', 'Twenty-four', 'Twenty-five'];")

# 6. the no-script list, in its alphabetical place
li = '          <li><a href="https://cbaird26.github.io/coding-learning-foundation/">Coding Learning Foundation</a></li>\n'
assert s.count(li) == 1
s = s.replace(li, li + '          <li><a href="%s">Earth and Climate Science Learning Foundation</a></li>\n' % URL)
open(p, 'w', encoding='utf-8').write(s)

# 7. README table
r = os.path.join(repo, 'README.md')
t = open(r, encoding='utf-8').read()
m = re.search(r'^\| \[Coding Learning Foundation\]\(.*\|$', t, re.M)
assert m, 'no coding row in the README'
t = t[:m.end()] + ('\n| [Earth and Climate Science Learning Foundation](%s) | Kindergarten to the first year of graduate school in geology or in '
                   'atmospheric, ocean and climate science | %d |' % (URL, COURSES)) + t[m.end():]
open(r, 'w', encoding='utf-8').write(t)

# 8. the school folder
d = os.path.join(repo, FOLDER)
os.makedirs(d, exist_ok=True)
shutil.copyfile(site, os.path.join(d, 'index.html'))
assert filecmp.cmp(site, os.path.join(d, 'index.html'), shallow=False)
for f in ('README.md', 'THIRD-PARTY-NOTICES.md'):
    shutil.copyfile(os.path.join(ROOT, 'publish', f), os.path.join(d, f))
print('hub updated in %s: %d schools, %d courses, the folder %s written from %s' % (repo, len(data), COURSES, FOLDER, site))
