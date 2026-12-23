"""Build the site catalog (src/catalog.json) and the writer briefs (toolkit/courses/<CODE>.json) from work/courses_raw.json."""
import json, os

ROOT = '/home/claude/chemistry'
raw = json.load(open(f'{ROOT}/work/courses_raw.json'))
meta = json.load(open(f'{ROOT}/work/meta.json'))
STAGE_NAME = {s['key']: s['name'] for s in meta['stages']}

PROFILE_LABEL = {'Y': 'Y young learner', 'T': 'T technical and theory', 'W': 'W reading and writing', 'L': 'L laboratory and skills',
                 'P': 'P programming and modeling', 'E': 'E research practice', 'M': 'M structure and mechanism',
                 'R': 'R placement exam review'}
AUDIENCE = {
    'elementary': 'a child in grades K–5 working with an adult helper who reads along',
    'middle': 'a student in grades 6–8',
    'high': 'a high-school student (grades 9–12) or an adult reviewing high-school work',
    'college': "a college student working toward a bachelor's degree in chemistry or biochemistry, or an adult studying the same material on their own",
    'graduate': "a graduate of a bachelor's degree in chemistry or biochemistry who is entering, or preparing to enter, a PhD program, or an adult studying the same material on their own",
}
AUDIENCE_STAGE = {}

PROFILES = {
    'Y': {'name': 'Young learner', 'weights': [['Practice', 40], ['Check-ups', 20], ['Final check', 20], ['Project', 20]],
          'evidence': 'Gets most questions right again a week later and can explain the idea in their own words, with objects or drawings.'},
    'T': {'name': 'Technical and theory', 'weights': [['Problem sets', 25], ['Quizzes', 10], ['Midterm', 20], ['Final', 30], ['Project', 15]],
          'evidence': 'Two independent cumulative attempts near 85%, with sound reasoning and repaired prerequisites.'},
    'M': {'name': 'Structure and mechanism', 'weights': [['Problem sets', 25], ['Quizzes', 10], ['Midterm', 20], ['Final', 30], ['Project', 15]],
          'evidence': 'Two independent cumulative attempts near 85%, with structures and mechanisms drawn by hand and checked against the worked solutions.'},
    'W': {'name': 'Reading and writing', 'weights': [['Writing assignments', 40], ['Reading quizzes', 20], ['Midterm', 15], ['Final', 15], ['Project', 10]],
          'evidence': 'A clear, well-sourced essay on an unseen prompt, written in standard English.'},
    'L': {'name': 'Laboratory and skills', 'weights': [['Problem sets', 25], ['Lab and skills work', 25], ['Midterm', 15], ['Final', 25], ['Project', 10]],
          'evidence': 'Two cumulative attempts near 85%, plus a laboratory record built on your own work or supplied data, with defensible conclusions. No score here stands for hours at the bench.'},
    'P': {'name': 'Programming and modeling', 'weights': [['Programming exercises', 30], ['Quizzes', 10], ['Midterm', 15], ['Final', 25], ['Project', 20]],
          'evidence': 'Two cumulative attempts near 85% on unseen problems, and a working, tested program you built yourself.'},
    'E': {'name': 'Research practice', 'weights': [['Written work and critiques', 35], ['Quizzes', 15], ['Final', 20], ['Project', 30]],
          'evidence': 'Written work a research advisor would accept with small changes, plus near 85% on an unseen cumulative check.'},
    'R': {'name': 'Placement exam review', 'weights': [['Timed sets', 30], ['Quizzes', 10], ['Midterm', 15], ['Practice exams', 30], ['Project', 15]],
          'evidence': 'Two full-length timed practice exams at a comfortable passing level, with an error log showing that the weakest areas were repaired.'},
}

RESOURCES = [
    {'level': 'Elementary school', 'free': [['Khan Academy math by grade', 'https://www.khanacademy.org/math'], ['Reading Rockets', 'https://www.readingrockets.org/'], ['Code.org', 'https://code.org/']],
     'paid': 'A library card for picture books and early readers; simple measuring cups, a kitchen scale and a ruler for hands-on measuring.', 'paidUrl': None},
    {'level': 'Middle and high school', 'free': [['Khan Academy', 'https://www.khanacademy.org/'], ['CK-12', 'https://www.ck12.org/'], ['Python for Everybody', 'https://www.py4e.com/']],
     'paid': 'A tutor or a study group if weekly practice stalls; a scientific calculator.', 'paidUrl': None},
    {'level': "College and the bachelor's degree", 'free': [['OpenStax Chemistry 2e', 'https://openstax.org/details/books/chemistry-2e'], ['OpenStax Organic Chemistry', 'https://openstax.org/details/books/organic-chemistry'], ['LibreTexts: Analytical Chemistry 2.1 (Harvey)', 'https://chem.libretexts.org/Bookshelves/Analytical_Chemistry/Analytical_Chemistry_2.1_(Harvey)'], ['LibreTexts: Inorganic Chemistry', 'https://chem.libretexts.org/Bookshelves/Inorganic_Chemistry/Inorganic_Chemistry_(LibreTexts)'], ['LibreTexts physical and theoretical chemistry bookshelf', 'https://chem.libretexts.org/Bookshelves/Physical_and_Theoretical_Chemistry_Textbook_Maps'], ['LibreTexts: Fundamentals of Biochemistry (Jakubowski and Flatt)', 'https://bio.libretexts.org/Bookshelves/Biochemistry/Fundamentals_of_Biochemistry_(Jakubowski_and_Flatt)'], ["Hans Reich's collection of organic chemistry data", 'https://organicchemistrydata.org/hansreich/'], ['Prudent Practices in the Laboratory', 'https://www.ncbi.nlm.nih.gov/books/NBK55878/']],
     'paid': "Laboratory courses, which a real degree requires (at least 350 hours beyond general chemistry for a degree certified by the American Chemical Society) and which no page can replace; a molecular model kit; standard textbooks if you prefer print, which are often in libraries; a degree itself, which this school does not award.", 'paidUrl': None},
    {'level': 'Placement exams and graduate school', 'free': [['ACS Exams Institute: the list of examinations', 'https://uwm.edu/acs-exams/instructors/assessment-materials/exams/'], ['ASBMB: the four core concepts', 'https://asbmb.org/education/accreditation/characteristics'], ['MIT OpenCourseWare 5.61 Physical Chemistry', 'https://ocw.mit.edu/courses/5-61-physical-chemistry-fall-2017/'], ['MIT OpenCourseWare 5.08J Biological Chemistry II', 'https://ocw.mit.edu/courses/5-08j-biological-chemistry-ii-spring-2016/'], ['Myers group handouts on organic synthesis', 'https://myers.faculty.chemistry.harvard.edu/pages/chemistry-215-handouts'], ['PDB-101: Guide to Understanding PDB Data', 'https://pdb101.rcsb.org/learn/guide-to-understanding-pdb-data/'], ['On Being a Scientist (National Academies)', 'https://www.nationalacademies.org/read/12192']],
     'paid': "Application fees for graduate programs (PhD programs in chemistry and biochemistry in the United States usually pay a stipend and charge admitted students no tuition; check each program); the ACS Exams Institute's own study materials, if the department you are joining uses its examinations; research experience in a laboratory, which matters more to admission than any course.", 'paidUrl': None},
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
