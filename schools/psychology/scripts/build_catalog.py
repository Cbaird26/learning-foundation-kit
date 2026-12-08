"""Build the site catalog (src/catalog.json) and the writer briefs (toolkit/courses/<CODE>.json) from work/courses_raw.json."""
import json, os

ROOT = '/home/claude/psychology'
raw = json.load(open(f'{ROOT}/work/courses_raw.json'))
meta = json.load(open(f'{ROOT}/work/meta.json'))
STAGE_NAME = {s['key']: s['name'] for s in meta['stages']}

PROFILE_LABEL = {'Y': 'Y young learner', 'T': 'T theory', 'W': 'W reading and writing', 'L': 'L laboratory science',
                 'P': 'P programming and modeling', 'E': 'E professional practice', 'S': 'S simulations'}
AUDIENCE = {
    'elementary': 'a child in grades K–5 working with an adult helper who reads along',
    'middle': 'a student in grades 6–8',
    'high': 'a high-school student (grades 9–12) or an adult reviewing high-school work',
    'college': 'a college student in a psychology degree, or an adult studying the same material on their own',
    'graduate': 'a doctoral student in clinical, counseling or school psychology or in a psychology research program, or a psychology graduate studying the same material on their own',
    'professional': 'a psychology doctoral graduate or advanced doctoral student preparing for the EPPP'
}

PROFILES = {
    'Y': {'name': 'Young learner', 'weights': [['Practice', 40], ['Check-ups', 20], ['Final check', 20], ['Project', 20]],
          'evidence': 'Gets most questions right again a week later and can explain the idea in their own words, with objects or drawings.'},
    'T': {'name': 'Theory', 'weights': [['Problem sets', 25], ['Quizzes', 10], ['Midterm', 20], ['Final', 30], ['Project', 15]],
          'evidence': 'Two independent cumulative attempts near 85%, with sound reasoning and repaired prerequisites.'},
    'W': {'name': 'Reading and writing', 'weights': [['Writing assignments', 40], ['Reading quizzes', 20], ['Midterm', 15], ['Final', 15], ['Project', 10]],
          'evidence': 'A clear, well-sourced essay on an unseen prompt, written in standard English.'},
    'L': {'name': 'Laboratory science', 'weights': [['Problem sets', 25], ['Lab work', 25], ['Midterm', 15], ['Final', 25], ['Project', 10]],
          'evidence': 'Two cumulative attempts near 85%, plus a lab report built on your own experiment data or supplied data, with a defensible conclusion.'},
    'P': {'name': 'Programming and modeling', 'weights': [['Programming exercises', 30], ['Quizzes', 10], ['Midterm', 15], ['Final', 25], ['Project', 20]],
          'evidence': 'Two cumulative attempts near 85% on unseen problems, and a working program you built yourself.'},
    'S': {'name': 'Simulations', 'weights': [['Simulations and problem sets', 30], ['Quizzes', 10], ['Midterm', 15], ['Exam-style final', 30], ['Project', 15]],
          'evidence': 'Two exam-style cumulative attempts near 80%, including case simulations, and a written case analysis a clinical supervisor would accept with small changes.'},
    'E': {'name': 'Professional practice', 'weights': [['Cases and written work', 35], ['Quizzes', 15], ['Final', 20], ['Project', 30]],
          'evidence': 'Case analyses and a written product a supervising psychologist or research mentor would accept with small changes, plus near 85% on an unseen cumulative check.'},
}

RESOURCES = [
    {'level': 'Elementary school', 'free': [['Khan Academy math by grade', 'https://www.khanacademy.org/math'], ['Reading Rockets', 'https://www.readingrockets.org/'], ['Code.org', 'https://code.org/']],
     'paid': 'A library card: picture books and early readers for daily reading aloud.', 'paidUrl': None},
    {'level': 'Middle and high school', 'free': [['Khan Academy', 'https://www.khanacademy.org/'], ['CK-12', 'https://www.ck12.org/'], ['Python for Everybody', 'https://www.py4e.com/']],
     'paid': 'A tutor or a study group if weekly practice stalls; a basic calculator is enough.', 'paidUrl': None},
    {'level': 'The psychology degree', 'free': [['OpenStax Psychology 2e', 'https://openstax.org/books/psychology-2e/pages/preface'], ['OpenStax Lifespan Development', 'https://openstax.org/books/lifespan-development/pages/preface'], ['Research Methods in Psychology (open textbook)', 'https://kpu.pressbooks.pub/psychmethods4e/'], ['Learning Statistics with Python', 'https://ethanweed.github.io/pythonbook/landingpage'], ['Classics in the History of Psychology', 'https://psychclassics.yorku.ca/']],
     'paid': 'A computer for the in-page experiments and Python, and, for a career in psychology, an accredited degree program; for licensure, a doctoral program accredited by the American Psychological Association (or, in Canada, the Canadian Psychological Association) and supervised training that meets your jurisdiction\'s rules.', 'paidUrl': None},
    {'level': 'Doctoral foundations and licensure: the EPPP', 'free': [['ASPPB: the EPPP and the integrated EPPP', 'https://asppb.net/?p=235'], ['APA Ethics Code', 'https://www.apa.org/ethics/code'], ['APA practice guidelines', 'https://www.apa.org/practice/guidelines'], ['Society of Clinical Psychology: Psychological Treatments', 'https://div12.org/psychological-treatments/treatments/'], ['WHO ICD-11 diagnostic requirements for mental disorders', 'https://www.who.int/publications/i/item/9789240077263']],
     'paid': "The EPPP fee and your jurisdiction's licensing fees (check the current fees with ASPPB and your licensing board), clinical training under supervision, and optionally a paid EPPP review course or question bank for timed practice. Published tests such as intelligence and personality inventories must be bought, administered and interpreted under qualified supervision.", 'paidUrl': None},
]

order = [c['code'] for c in raw]
courses = []
for c in raw:
    units = []
    for n, u in enumerate(c['units'], 1):
        caps = [t[0].upper() + t[1:] for t in u['topics']]
        units.append({'n': n, 'weeks': u['weeks'], 'topics': caps, 'name': caps[0] + ' · ' + caps[1], 'deliverable': u['deliverable']})
    lvl = c['level']
    courses.append({
        'code': c['code'], 'title': c['title'], 'group': c['stage'], 'level': lvl, 'hours': meta['hours'][lvl], 'finalMinutes': meta['finalMin'][lvl],
        'prereqText': c['prerequisites'].rstrip('.'), 'req': c['req'], 'soft': c['soft'],
        'purpose': c['purpose'], 'why': c['why'], 'ready': c['ready'], 'reading': c['reading'], 'readingNote': c.get('readingNote'),
        'supplement': c.get('supplement'), 'units': units, 'project': c['project'], 'profile': c['profile'], 'completion': c['completion'],
        'elective': bool(c.get('elective')),
    })
for c in courses:
    c['leadsTo'] = [d['code'] for d in courses if c['code'] in d['req']]

catalog = {'groups': meta['stages'], 'courses': courses, 'profiles': PROFILES, 'resources': RESOURCES}
json.dump(catalog, open(f'{ROOT}/src/catalog.json', 'w'), ensure_ascii=False, separators=(',', ':'))

os.makedirs(f'{ROOT}/toolkit/courses', exist_ok=True)
for c in raw:
    weeks = {}
    for u in c['units']:
        for w, t in zip(u['weeks'], u['topics']):
            weeks[str(w)] = t[0].upper() + t[1:]
    brief = {
        'code': c['code'], 'title': c['title'], 'stage': STAGE_NAME[c['stage']], 'level': c['level'], 'audience': AUDIENCE[c['level']],
        'profile': PROFILE_LABEL[c['profile']], 'prerequisites': c['prerequisites'], 'purpose': c['purpose'],
        'primary_reading': c['reading']['title'], 'weeks': weeks,
        'blocks': [{'weeks': u['weeks'], 'deliverable': u['deliverable']} for u in c['units']],
        'project': c['project'], 'completion': c['completion'],
        'files': {f'L{w:02d}.txt': weeks[str(w)] for w in range(1, 13)},
    }
    json.dump(brief, open(f'{ROOT}/toolkit/courses/{c["code"]}.json', 'w'), indent=1, ensure_ascii=False)
print(len(courses), 'courses in catalog;', os.path.getsize(f'{ROOT}/src/catalog.json') // 1024, 'KB')
