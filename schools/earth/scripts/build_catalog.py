"""Build the site catalog (src/catalog.json) and the writer briefs (toolkit/courses/<CODE>.json) from work/courses_raw.json."""
import json, os

ROOT = '/home/claude/earth'
raw = json.load(open(f'{ROOT}/work/courses_raw.json'))
meta = json.load(open(f'{ROOT}/work/meta.json'))
STAGE_NAME = {s['key']: s['name'] for s in meta['stages']}

PROFILE_LABEL = {'Y': 'Y young learner', 'T': 'T technical and theory', 'W': 'W reading and writing', 'L': 'L laboratory and skills',
                 'P': 'P programming and modeling', 'E': 'E research practice', 'F': 'F field, maps and materials',
                 'R': 'R licensing exam review'}
AUDIENCE = {
    'elementary': 'a child in grades K–5 working with an adult helper who reads along',
    'middle': 'a student in grades 6–8',
    'high': 'a high-school student (grades 9–12) or an adult reviewing high-school work',
    'college': "a college student working toward a bachelor's degree in geology or in atmospheric, ocean and climate science, or an adult studying the same material on their own",
    'graduate': "a graduate of a bachelor's degree in the Earth sciences who is entering, or preparing to enter, graduate school, or an adult studying the same material on their own",
}
AUDIENCE_STAGE = {
    'R': "a geology graduate, or a geologist with working experience, who is preparing for a national licensing exam (ASBOG Fundamentals of Geology or Practice of Geology)",
}

PROFILES = {
    'Y': {'name': 'Young learner', 'weights': [['Practice', 40], ['Check-ups', 20], ['Final check', 20], ['Project', 20]],
          'evidence': 'Gets most questions right again a week later and can explain the idea in their own words, with objects or drawings.'},
    'T': {'name': 'Technical and theory', 'weights': [['Problem sets', 25], ['Quizzes', 10], ['Midterm', 20], ['Final', 30], ['Project', 15]],
          'evidence': 'Two independent cumulative attempts near 85%, with sound reasoning and repaired prerequisites.'},
    'F': {'name': 'Field, maps and materials', 'weights': [['Problem sets', 25], ['Map and description work', 25], ['Midterm', 15], ['Final', 25], ['Project', 10]],
          'evidence': 'Two cumulative attempts near 85%, plus maps, sections and descriptions made by hand from supplied data and checked against the worked solutions. No score here stands for days in the field.'},
    'W': {'name': 'Reading and writing', 'weights': [['Writing assignments', 40], ['Reading quizzes', 20], ['Midterm', 15], ['Final', 15], ['Project', 10]],
          'evidence': 'A clear, well-sourced essay on an unseen prompt, written in standard English.'},
    'L': {'name': 'Laboratory and skills', 'weights': [['Problem sets', 25], ['Lab and skills work', 25], ['Midterm', 15], ['Final', 25], ['Project', 10]],
          'evidence': 'Two cumulative attempts near 85%, plus a laboratory record built on your own work or supplied data, with defensible conclusions. No score here stands for hours at the bench.'},
    'P': {'name': 'Programming and modeling', 'weights': [['Programming exercises', 30], ['Quizzes', 10], ['Midterm', 15], ['Final', 25], ['Project', 20]],
          'evidence': 'Two cumulative attempts near 85% on unseen problems, and a working, tested program you built yourself.'},
    'E': {'name': 'Research practice', 'weights': [['Written work and critiques', 35], ['Quizzes', 15], ['Final', 20], ['Project', 30]],
          'evidence': 'Written work a research advisor would accept with small changes, plus near 85% on an unseen cumulative check.'},
    'R': {'name': 'Licensing exam review', 'weights': [['Timed sets', 30], ['Quizzes', 10], ['Midterm', 15], ['Practice exams', 30], ['Project', 15]],
          'evidence': 'Two full-length timed practice exams at a comfortable level, with an error log showing that the weakest domains were repaired.'},
}

RESOURCES = [
    {'level': 'Elementary school', 'free': [['Khan Academy math by grade', 'https://www.khanacademy.org/math'], ['Reading Rockets', 'https://www.readingrockets.org/'], ['Code.org', 'https://code.org/']],
     'paid': 'A library card for picture books and early readers; a rain gauge, a thermometer, a magnifying glass and a ruler for looking closely outdoors.', 'paidUrl': None},
    {'level': 'Middle and high school', 'free': [['Khan Academy', 'https://www.khanacademy.org/'], ['CK-12', 'https://www.ck12.org/'], ['Python for Everybody', 'https://www.py4e.com/'], ['NOAA JetStream', 'https://www.noaa.gov/jetstream']],
     'paid': 'A tutor or a study group if weekly practice stalls; a scientific calculator; a small set of labeled rocks and minerals.', 'paidUrl': None},
    {'level': "College and the bachelor's degree", 'free': [['Physical Geology, 2nd edition (Earle)', 'https://opentextbc.ca/physicalgeology2ed/'], ['LibreTexts geosciences bookshelves', 'https://geo.libretexts.org/Bookshelves'], ['Practical Meteorology (Stull)', 'https://www.eoas.ubc.ca/books/Practical_Meteorology/'], ['Introduction to Oceanography (Webb)', 'https://rwu.pressbooks.pub/webboceanography/']],
     'paid': 'A field course and laboratory courses, which a real degree requires and no page can replace; a hand lens, a compass with a clinometer and a field notebook; standard textbooks if you prefer print.', 'paidUrl': None},
    {'level': 'Licensing exams and graduate school', 'free': [['ASBOG: the national geology exams', 'https://testing.asbog.org/exam.php'], ['Office of Personnel Management: meteorology series 1340', 'https://www.opm.gov/policy-data-oversight/classification-qualifications/general-schedule-qualification-standards/1300/meteorology-series-1340/'], ['MIT OpenCourseWare: Earth, Atmospheric, and Planetary Sciences', 'https://ocw.mit.edu/search/?d=Earth%2C%20Atmospheric%2C%20and%20Planetary%20Sciences']],
     'paid': "Exam and license fees, which each state board sets; the exam board's own study materials; application fees for graduate programs (many research degrees in the Earth sciences in the United States pay a stipend and charge admitted students no tuition; check each program).", 'paidUrl': None},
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
