"""Build the site catalog (src/catalog.json) and the writer briefs (toolkit/courses/<CODE>.json) from work/courses_raw.json."""
import json, os

ROOT = '/home/claude/nursing'
raw = json.load(open(f'{ROOT}/work/courses_raw.json'))
meta = json.load(open(f'{ROOT}/work/meta.json'))
STAGE_NAME = {s['key']: s['name'] for s in meta['stages']}

PROFILE_LABEL = {'Y': 'Y young learner', 'T': 'T theory', 'W': 'W reading and writing', 'L': 'L laboratory and skills',
                 'P': 'P programming and modeling', 'E': 'E professional practice', 'X': 'X clinical'}
AUDIENCE = {
    'elementary': 'a child in grades K–5 working with an adult helper who reads along',
    'middle': 'a student in grades 6–8',
    'high': 'a high-school student (grades 9–12) or an adult reviewing high-school work',
    'college': 'a college student taking the prerequisites for, or enrolled in, a BSN or ADN nursing program, or an adult studying the same material on their own',
    'professional': 'a nursing student in the final term of a prelicensure program or a new graduate preparing for the NCLEX-RN'
}

PROFILES = {
    'Y': {'name': 'Young learner', 'weights': [['Practice', 40], ['Check-ups', 20], ['Final check', 20], ['Project', 20]],
          'evidence': 'Gets most questions right again a week later and can explain the idea in their own words, with objects or drawings.'},
    'T': {'name': 'Theory', 'weights': [['Problem sets', 25], ['Quizzes', 10], ['Midterm', 20], ['Final', 30], ['Project', 15]],
          'evidence': 'Two independent cumulative attempts near 85%, with sound reasoning and repaired prerequisites.'},
    'W': {'name': 'Reading and writing', 'weights': [['Writing assignments', 40], ['Reading quizzes', 20], ['Midterm', 15], ['Final', 15], ['Project', 10]],
          'evidence': 'A clear, well-sourced paper on an unseen prompt, and an accurate plain-language rewrite of unseen health information.'},
    'L': {'name': 'Laboratory and skills', 'weights': [['Problem sets', 25], ['Lab and skills work', 25], ['Midterm', 15], ['Final', 25], ['Project', 10]],
          'evidence': 'Two cumulative attempts near 85%, plus a lab or skills report built on safe, noninvasive observations or supplied data, with a defensible conclusion.'},
    'P': {'name': 'Programming and modeling', 'weights': [['Programming exercises', 30], ['Quizzes', 10], ['Midterm', 15], ['Final', 25], ['Project', 20]],
          'evidence': 'Two cumulative attempts near 85% on unseen problems, and a working program you built yourself.'},
    'X': {'name': 'Clinical', 'weights': [['Case work', 30], ['Quizzes', 15], ['Midterm', 15], ['Board-style final', 30], ['Project', 10]],
          'evidence': 'Two board-style cumulative attempts near 80%, and complete written cases with sound clinical judgment.'},
    'E': {'name': 'Professional practice', 'weights': [['Cases and written work', 35], ['Quizzes', 15], ['Final', 20], ['Project', 30]],
          'evidence': 'A complete professional portfolio or simulation a nurse educator would accept with small changes, plus near 85% on an unseen cumulative check.'},
}

RESOURCES = [
    {'level': 'Elementary school', 'free': [['Khan Academy math by grade', 'https://www.khanacademy.org/math'], ['Reading Rockets', 'https://www.readingrockets.org/'], ['NASA Kids Club', 'https://www.nasa.gov/learning-resources/nasa-kids-club/']],
     'paid': 'A library card for picture books to read aloud every day, and simple science kits or a magnifying glass if you want hands-on play.', 'paidUrl': None},
    {'level': 'Middle and high school', 'free': [['Khan Academy', 'https://www.khanacademy.org/'], ['OpenStax textbooks', 'https://openstax.org/'], ['CK-12', 'https://www.ck12.org/']],
     'paid': 'A first aid or CPR class from a recognized provider, and volunteering in a hospital, clinic or care home if one near you takes student volunteers.', 'paidUrl': None},
    {'level': 'College prerequisites and the nursing degree', 'free': [['OpenStax nursing textbooks', 'https://openstax.org/subjects/nursing'], ['Open RN nursing textbooks', 'https://www.wistechopen.org/open-rn-details'], ['OpenStax Anatomy and Physiology 2e', 'https://openstax.org/details/books/anatomy-and-physiology-2e']],
     'paid': 'A state-approved prelicensure nursing program (ADN, BSN or an accelerated or direct-entry program), which is required to take the NCLEX-RN; supervised clinical experience in it cannot be replaced by self-study. A basic life support (CPR) course and a home blood pressure monitor and stethoscope for practicing noninvasive skills.', 'paidUrl': None},
    {'level': 'Licensure: the NCLEX-RN', 'free': [['NCSBN: the 2026 NCLEX-RN Test Plan', 'https://www.ncsbn.org/publications/2026-nclex-rn-test-plan'], ['NCSBN: Next Generation NCLEX', 'https://nclex.com/next-generation-nclex.htm']],
     'paid': "The NCLEX registration fee and your state board of nursing's licensure application fee; check the current fees and eligibility rules on nclex.com and your board's website.", 'paidUrl': None},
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
