"""Build the site catalog (src/catalog.json) and the writer briefs (toolkit/courses/<CODE>.json) from work/courses_raw.json."""
import json, os

ROOT = '/home/claude/architecture'
raw = json.load(open(f'{ROOT}/work/courses_raw.json'))
meta = json.load(open(f'{ROOT}/work/meta.json'))
STAGE_NAME = {s['key']: s['name'] for s in meta['stages']}

PROFILE_LABEL = {'Y': 'Y young learner', 'T': 'T technical and theory', 'W': 'W reading and writing', 'L': 'L laboratory science',
                 'P': 'P programming and modeling', 'E': 'E professional practice', 'D': 'D design studio', 'H': 'H history and theory',
                 'X': 'X exam review'}
AUDIENCE = {
    'elementary': 'a child in grades K–5 working with an adult helper who reads along',
    'middle': 'a student in grades 6–8',
    'high': 'a high-school student (grades 9–12) or an adult reviewing high-school work',
    'college': 'a college student in a professional architecture degree (B.Arch or M.Arch), or an adult studying the same material on their own',
    'professional': 'an architecture graduate or licensure candidate preparing for one of the six divisions of the ARE 5.0, usually while earning AXP experience'
}
AUDIENCE_STAGE = {}

PROFILES = {
    'Y': {'name': 'Young learner', 'weights': [['Practice', 40], ['Check-ups', 20], ['Final check', 20], ['Project', 20]],
          'evidence': 'Gets most questions right again a week later and can explain the idea in their own words, with objects or drawings.'},
    'T': {'name': 'Technical and theory', 'weights': [['Problem sets', 25], ['Quizzes', 10], ['Midterm', 20], ['Final', 30], ['Project', 15]],
          'evidence': 'Two independent cumulative attempts near 85%, with sound reasoning and repaired prerequisites.'},
    'W': {'name': 'Reading and writing', 'weights': [['Writing assignments', 40], ['Reading quizzes', 20], ['Midterm', 15], ['Final', 15], ['Project', 10]],
          'evidence': 'A clear, well-sourced essay on an unseen prompt, written in standard English.'},
    'L': {'name': 'Laboratory science', 'weights': [['Problem sets', 25], ['Lab work', 25], ['Midterm', 15], ['Final', 25], ['Project', 10]],
          'evidence': 'Two cumulative attempts near 85%, plus a lab report built on your own experiment data or supplied data, with a defensible conclusion.'},
    'P': {'name': 'Programming and modeling', 'weights': [['Programming exercises', 30], ['Quizzes', 10], ['Midterm', 15], ['Final', 25], ['Project', 20]],
          'evidence': 'Two cumulative attempts near 85% on unseen problems, and a working, tested program you built yourself.'},
    'D': {'name': 'Design studio', 'weights': [['Studio exercises and critiques', 40], ['Quizzes', 10], ['Midterm', 10], ['Final', 15], ['Project', 25]],
          'evidence': 'A complete design project, clearly drawn and explained, that would pass a studio review, plus near 85% on an unseen cumulative check of the course\'s technical content.'},
    'H': {'name': 'History and theory', 'weights': [['Writing assignments', 35], ['Reading quizzes', 20], ['Midterm', 15], ['Final', 15], ['Project', 15]],
          'evidence': 'A clear, well-sourced essay on an unseen prompt that analyzes buildings with evidence from looking and from texts.'},
    'E': {'name': 'Professional practice', 'weights': [['Cases and written work', 35], ['Quizzes', 15], ['Final', 20], ['Project', 30]],
          'evidence': 'Case analyses and a written product a supervising architect would accept with small changes, plus near 85% on an unseen cumulative check.'},
    'X': {'name': 'Exam review', 'weights': [['Timed sets', 30], ['Quizzes', 10], ['Midterm', 15], ['Practice exams', 30], ['Project', 15]],
          'evidence': 'Two full-length timed practice exams at a comfortable passing level, with an error log showing that the weakest sections were repaired.'},
}

RESOURCES = [
    {'level': 'Elementary school', 'free': [['Khan Academy math by grade', 'https://www.khanacademy.org/math'], ['Reading Rockets', 'https://www.readingrockets.org/'], ['Code.org', 'https://code.org/']],
     'paid': 'A library card for picture books and early readers; paper, pencils, cardboard, tape and scissors for drawing and model building.', 'paidUrl': None},
    {'level': 'Middle and high school', 'free': [['Khan Academy', 'https://www.khanacademy.org/'], ['CK-12', 'https://www.ck12.org/'], ['Python for Everybody', 'https://www.py4e.com/'], ['Smarthistory: Architecture', 'https://smarthistory.org/artwork-type/architecture/']],
     'paid': 'A tutor or a study group if weekly practice stalls; a basic calculator; an architect\'s scale, drafting pencils, tracing paper and foam board for drawings and models.', 'paidUrl': None},
    {'level': 'The architecture degree', 'free': [['MIT OpenCourseWare 4.605: History and Theory of Architecture', 'https://ocw.mit.edu/courses/4-605-introduction-to-the-history-and-theory-of-architecture-spring-2012/'], ['MIT OpenCourseWare 4.401: Environmental Technologies in Buildings', 'https://ocw.mit.edu/courses/4-401-environmental-technologies-in-buildings-fall-2018/'], ['Basic Concepts of Structural Design for Architecture Students (open textbook)', 'https://open.umn.edu/opentextbooks/textbooks/1082'], ['Whole Building Design Guide: Building Envelope Design Guide', 'https://www.wbdg.org/article/BEDG'], ['ICC Digital Codes (free to read)', 'https://codes.iccsafe.org/codes/i-codes'], ['2010 ADA Standards for Accessible Design', 'https://www.ada.gov/law-and-regs/design-standards/2010-stds/']],
     'paid': 'Drawing and model supplies; design and BIM software (many vendors offer free student licenses); standard references such as Architectural Graphic Standards, which are not free but are often in university libraries; a NAAB-accredited degree itself, which this school does not award.', 'paidUrl': None},
    {'level': 'The ARE and licensure', 'free': [['NCARB: ARE 5.0 Guidelines', 'https://ncarb.org/sites/default/files/ARE-Guidelines_June-2026.pdf'], ['NCARB: How to Start ARE 5.0 (with the free practice exams)', 'https://www.ncarb.org/pass-are/are5'], ['NCARB: AXP Experience Requirements', 'https://www.ncarb.org/gain-axp-experience/experience-requirements'], ['NCARB: How to Earn Your Architecture License', 'https://www.ncarb.org/become-architect/earn-license'], ['NCARB: Pathways to Practice FAQs', 'https://www.ncarb.org/become-architect/pathways-to-practice/faqs']],
     'paid': 'NCARB Record and ARE division fees (check NCARB\'s current fees); your jurisdiction\'s licensing fees; commercial ARE prep is optional.', 'paidUrl': None},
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
        'code': c['code'], 'title': c['title'], 'stage': STAGE_NAME[c['stage']], 'level': c['level'], 'audience': AUDIENCE_STAGE.get(c['stage'], AUDIENCE[c['level']]),
        'profile': PROFILE_LABEL[c['profile']], 'prerequisites': c['prerequisites'], 'purpose': c['purpose'],
        'primary_reading': c['reading']['title'], 'weeks': weeks,
        'blocks': [{'weeks': u['weeks'], 'deliverable': u['deliverable']} for u in c['units']],
        'project': c['project'], 'completion': c['completion'],
        'files': {f'L{w:02d}.txt': weeks[str(w)] for w in range(1, 13)},
    }
    json.dump(brief, open(f'{ROOT}/toolkit/courses/{c["code"]}.json', 'w'), indent=1, ensure_ascii=False)
print(len(courses), 'courses in catalog;', os.path.getsize(f'{ROOT}/src/catalog.json') // 1024, 'KB')
