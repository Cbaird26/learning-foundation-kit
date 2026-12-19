"""Add the Architecture Learning Foundation to a copy of the hub repo (run only after the owner says yes to publishing):
python3 hub_add.py REPO SITE_HTML
Adds the color tokens (light #826496, dark #e6b4ff: OKLab distance at least 10 from every other school's color in both
themes), a house glyph, the school record after AI, the static lede, the no-script list, the README table row, and the
school folder architecture/ with index.html, README.md and THIRD-PARTY-NOTICES.md."""
import os, re, shutil, sys
repo, site = sys.argv[1], sys.argv[2]
p = os.path.join(repo, 'index.html')
s = open(p, encoding='utf-8').read()
if '"id": "architecture"' in s:
    sys.exit('already added')
# 1. color tokens: light (first occurrence), dark (both occurrences)
assert s.count('--c-ai: #a8326f;') == 1
s = s.replace('--c-ai: #a8326f;', '--c-ai: #a8326f; --c-architecture: #826496;', 1)
assert s.count('--c-ai: #f28ec4;') == 2
s = s.replace('--c-ai: #f28ec4;', '--c-ai: #f28ec4; --c-architecture: #e6b4ff;')
# 2. glyph: a house in outline (roof, walls and a door)
g = "    ledger: '"
assert s.count(g) == 1
s = s.replace(g, "    house: '<path d=\"M3.5 11.5L12 4.5l8.5 7\"/><path d=\"M5.5 10v10.5h13V10\"/><path d=\"M10 20.5v-5.5h4v5.5\"/>',\n" + g)
# 3. the school record after AI
rec = '''  {
    "id": "architecture", "key": "archlf", "title": "Architecture", "field": "architecture", "school": "Architecture Learning Foundation",
    "url": "https://cbaird26.github.io/learning-foundation/architecture/", "color": "architecture", "glyph": "house",
    "from": "Kindergarten", "to": "the ARE", "courses": 65, "extra": "Drawings you can click",
    "blurb": "From drawing rooms and maps through a professional architecture degree to all six divisions of the ARE, with drawings you can click, fresh ARE-style problems, and structures and building science tools.",
    "stages": ["K–5", "6–8", "9–12", "Architecture degree", "ARE review"]
  },
'''
m = re.search(r'  \{\n    "id": "ai".*?\n  \},\n', s, re.S)
assert m
s = s[:m.end()] + rec + s[m.end():]
# 4. the static lede
old = 'Sixteen self-study schools, in accounting, actuarial science, AI and machine learning, coding,'
assert s.count(old) == 1
s = s.replace(old, 'Seventeen self-study schools, in accounting, actuarial science, AI and machine learning, architecture, coding,')
# 5. the no-script list
li = '          <li><a href="https://cbaird26.github.io/ai-learning-foundation/">AI Learning Foundation</a></li>\n'
assert s.count(li) == 1
s = s.replace(li, li + '          <li><a href="https://cbaird26.github.io/learning-foundation/architecture/">Architecture Learning Foundation</a></li>\n')
open(p, 'w', encoding='utf-8').write(s)
# 6. README table
r = os.path.join(repo, 'README.md')
t = open(r, encoding='utf-8').read()
m = re.search(r'^\| \[AI Learning Foundation\]\(.*\|$', t, re.M)
assert m
row = '| [Architecture Learning Foundation](https://cbaird26.github.io/learning-foundation/architecture/) | Kindergarten to the ARE | 65 |'
t = t[:m.end()] + '\n' + row + t[m.end():]
open(r, 'w', encoding='utf-8').write(t)
# 7. the school folder
d = os.path.join(repo, 'architecture')
os.makedirs(d, exist_ok=True)
shutil.copyfile(site, os.path.join(d, 'index.html'))
for f in ('README.md', 'THIRD-PARTY-NOTICES.md'):
    shutil.copyfile(os.path.join('/home/claude/architecture/publish', f), os.path.join(d, f))
print('hub updated in', repo)
