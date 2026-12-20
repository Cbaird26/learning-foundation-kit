"""Build the site catalog (src/catalog.json) and the writer briefs (toolkit/courses/<CODE>.json) from work/courses_raw.json."""
import json, os

ROOT = '/home/claude/pharmacy'
raw = json.load(open(f'{ROOT}/work/courses_raw.json'))
meta = json.load(open(f'{ROOT}/work/meta.json'))
STAGE_NAME = {s['key']: s['name'] for s in meta['stages']}

PROFILE_LABEL = {'Y': 'Y young learner', 'T': 'T technical and theory', 'W': 'W reading and writing', 'L': 'L laboratory and skills',
                 'P': 'P programming and modeling', 'E': 'E professional practice', 'X': 'X clinical pharmacotherapy and patient care',
                 'R': 'R licensure exam review'}
AUDIENCE = {
    'elementary': 'a child in grades K–5 working with an adult helper who reads along',
    'middle': 'a student in grades 6–8',
    'high': 'a high-school student (grades 9–12) or an adult reviewing high-school work',
    'college': 'a college student taking the sciences a Doctor of Pharmacy (PharmD) program requires, or an adult studying the same material on their own',
    'graduate': 'a student in a Doctor of Pharmacy (PharmD) program, or an adult studying the same material on their own',
    'professional': 'a PharmD graduate or final-year student preparing for the NAPLEX or a pharmacy law exam (the MPJE or the Uniform MPJE)'
}
AUDIENCE_STAGE = {}

PROFILES = {
    'Y': {'name': 'Young learner', 'weights': [['Practice', 40], ['Check-ups', 20], ['Final check', 20], ['Project', 20]],
          'evidence': 'Gets most questions right again a week later and can explain the idea in their own words, with objects or drawings.'},
    'T': {'name': 'Technical and theory', 'weights': [['Problem sets', 25], ['Quizzes', 10], ['Midterm', 20], ['Final', 30], ['Project', 15]],
          'evidence': 'Two independent cumulative attempts near 85%, with sound reasoning and repaired prerequisites.'},
    'W': {'name': 'Reading and writing', 'weights': [['Writing assignments', 40], ['Reading quizzes', 20], ['Midterm', 15], ['Final', 15], ['Project', 10]],
          'evidence': 'A clear, well-sourced essay on an unseen prompt, written in standard English.'},
    'L': {'name': 'Laboratory and skills', 'weights': [['Problem sets', 25], ['Lab and skills work', 25], ['Midterm', 15], ['Final', 25], ['Project', 10]],
          'evidence': 'Two cumulative attempts near 85%, plus a lab or skills record built on your own work or supplied data, with defensible conclusions.'},
    'P': {'name': 'Programming and modeling', 'weights': [['Programming exercises', 30], ['Quizzes', 10], ['Midterm', 15], ['Final', 25], ['Project', 20]],
          'evidence': 'Two cumulative attempts near 85% on unseen problems, and a working, tested program you built yourself.'},
    'E': {'name': 'Professional practice', 'weights': [['Cases and written work', 35], ['Quizzes', 15], ['Final', 20], ['Project', 30]],
          'evidence': 'Case analyses and a written product a supervising pharmacist would accept with small changes, plus near 85% on an unseen cumulative check.'},
    'X': {'name': 'Clinical pharmacotherapy and patient care', 'weights': [['Case work', 30], ['Quizzes', 15], ['Midterm', 15], ['Board-style final', 30], ['Project', 10]],
          'evidence': 'Patient cases worked to a plan a preceptor would accept, plus near 85% on two unseen board-style cumulative checks.'},
    'R': {'name': 'Licensure exam review', 'weights': [['Timed sets', 30], ['Quizzes', 10], ['Midterm', 15], ['Practice exams', 30], ['Project', 15]],
          'evidence': 'Two full-length timed practice exams at a comfortable passing level, with an error log showing that the weakest areas were repaired.'},
}

RESOURCES = [
    {'level': 'Elementary school', 'free': [['Khan Academy math by grade', 'https://www.khanacademy.org/math'], ['Reading Rockets', 'https://www.readingrockets.org/'], ['Code.org', 'https://code.org/']],
     'paid': 'A library card for picture books and early readers; simple measuring cups, a kitchen scale and a ruler for hands-on measuring.', 'paidUrl': None},
    {'level': 'Middle and high school', 'free': [['Khan Academy', 'https://www.khanacademy.org/'], ['CK-12', 'https://www.ck12.org/'], ['Python for Everybody', 'https://www.py4e.com/']],
     'paid': 'A tutor or a study group if weekly practice stalls; a scientific calculator.', 'paidUrl': None},
    {'level': 'Pre-pharmacy and the PharmD', 'free': [['OpenStax: Pharmacology for Nurses', 'https://openstax.org/books/pharmacology/pages/1-introduction'], ['David Bourne: Pharmacokinetics and Biopharmaceutics (free online course)', 'https://www.boomer.org/c/p4/'], ['Merck Manual Professional Version', 'https://www.merckmanuals.com/professional'], ['DailyMed: official drug labels', 'https://dailymed.nlm.nih.gov/dailymed/'], ['CPIC pharmacogenomics guidelines', 'https://cpicpgx.org/guidelines/'], ['CDC: the Pink Book on vaccines', 'https://www.cdc.gov/pinkbook/hcp/table-of-contents/']],
     'paid': 'Laboratory work, compounding practice and supervised practice experiences, which a real PharmD program provides; standard references such as drug-information databases and pharmacotherapy textbooks, which are not free but are often in university libraries; an ACPE-accredited degree itself, which this school does not award.', 'paidUrl': None},
    {'level': 'The NAPLEX, the law exams and licensure', 'free': [['NABP: NAPLEX Content Outline', 'https://nabp.pharmacy/wp-content/uploads/NAPLEX-Content-Outline.pdf'], ['NABP Candidate Application Bulletin: the NAPLEX', 'https://read.nxtbook.com/nabp/bulletin/naplex_mpje_bulletin/what_is_the_naplex.html'], ['NABP: Uniform MPJE Content Outline', 'https://nabp.pharmacy/wp-content/uploads/Uniform-MPJE-Content-Outline.pdf'], ['NABP: MPJE Content Outline', 'https://nabp.pharmacy/wp-content/uploads/MPJE-Content-Outline.pdf'], ["DEA: Pharmacist's Manual", "https://www.deadiversion.usdoj.gov/GDP/(DEA-DC-046R1)(EO-DEA154R1)_Pharmacist's_Manual_DEA.pdf"]],
     'paid': "NAPLEX and MPJE or UMPJE fees and your state board's licensing fees (check NABP and your board for current amounts); NABP's official practice exams (the Pre-NAPLEX and Pre-MPJE or Pre-UMPJE) cost a fee; commercial review is optional.", 'paidUrl': None},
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
