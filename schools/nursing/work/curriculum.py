"""The Nursing Learning Foundation curriculum: kindergarten through a BSN-level nursing degree to the NCLEX-RN.
K-12 is shared with the Med School Learning Foundation (science-focused, without trigonometry and calculus, which nursing
programs do not require), and so are general biology, general chemistry and psychology and sociology (same lessons,
renumbered). The college prerequisites specific to nursing, the nursing major and the NCLEX-RN review are new.
Writes work/courses_raw.json (writer-facing) and work/meta.json (site-facing extras)."""
import json, copy

ROOT = '/home/claude/nursing'
KIT = '/home/claude/learning-foundation-kit/schools'
SRC = {s: {c['code']: c for c in json.load(open(f'{KIT}/{s}/work/courses_raw.json'))} for s in ('med',)}

STAGES = [
    ('K', 'Elementary school (K–5)', 'Numbers, reading and writing, science and the world around us, learned with a grown-up close by.'),
    ('J', 'Middle school (6–8)', 'Ratios to algebra, reading and writing, life, physical and earth science, and history.'),
    ('H', 'High school (9–12)', 'Algebra, geometry and statistics, biology, chemistry and physics, and English and history.'),
    ('C', 'College prerequisites for nursing', 'Biology and chemistry, anatomy and physiology, microbiology, nutrition, lifespan development, psychology and sociology, statistics, medical terminology and writing: the courses nursing programs require before the nursing major.'),
    ('N', 'Nursing degree (BSN level)', 'Professional nursing, fundamentals and health assessment, pathophysiology and pharmacology, dosage calculation, adult, critical, maternal-newborn, pediatric, mental health, older-adult and community nursing, research, leadership and clinical judgment.'),
    ('P', 'Licensure: the NCLEX-RN', 'A complete review for the NCLEX-RN across the test plan\'s Client Needs categories, with Next Generation NCLEX case studies and full practice exams.'),
]
LEVEL = {'K': 'elementary', 'J': 'middle', 'H': 'high', 'C': 'college', 'N': 'college', 'P': 'professional'}
FINAL_MIN = {'elementary': 30, 'middle': 45, 'high': 60, 'college': 120, 'professional': 180}
HOURS = {'elementary': '2–3', 'middle': '3–4', 'high': '4–6', 'college': '8–12', 'professional': '10–14'}

COURSES = []


def C(code, title, profile, req, soft, purpose, why, ready, reading, units, project, supplement=None, elective=False):
    assert len(units) == 6, code
    assert 'Week 7 midterm' in units[3][2], code
    lvl = LEVEL[code[0]]
    fm = FINAL_MIN[lvl]
    u = []
    for i, (a, b, d) in enumerate(units):
        u.append({'weeks': [2 * i + 1, 2 * i + 2], 'topics': [a, b], 'deliverable': d})
    u.append({'weeks': [13, 14], 'topics': ['Project and review', 'Cumulative final'],
              'deliverable': f'Submit the project; take an unseen {fm} minute final in week 14.'})
    completion = 'finish the project, take the week 7 midterm and week 14 cumulative final, then complete a new cumulative assessment after 1 to 2 weeks. Explain one major idea aloud without notes.'
    COURSES.append({'code': code, 'title': title, 'stage': code[0], 'level': lvl, 'profile': profile, 'req': req, 'soft': soft,
                    'prerequisites': (', '.join(req) if req else 'None') + ('; helpful: ' + ', '.join(soft) if soft else '') + '.',
                    'purpose': purpose, 'why': why, 'ready': ready,
                    'reading': {'title': reading[0], 'url': reading[1]}, 'readingScope': None, 'readingNote': None,
                    'units': u, 'project': project, 'completion': completion,
                    'supplement': ({'text': supplement[0], 'links': supplement[1]} if supplement else None), 'elective': elective})


# ---------------- reused courses from the Med School Learning Foundation: old code -> new code, with a nursing reason ----------------
REUSE = [
    ('med', 'K1', 'K1', 'Counting and number sense are where every measurement and every dose begins.'),
    ('med', 'K2', 'K2', 'Place value, multiplication and fractions are the arithmetic of every medication calculation.'),
    ('med', 'K3', 'K3', 'Multi-digit operations, fractions and decimals complete the arithmetic that safe dosing depends on.'),
    ('med', 'K4', 'K4', 'Reading opens every book, chart and instruction.'),
    ('med', 'K5', 'K5', 'Clear reading and writing let you follow directions and explain what you see.'),
    ('med', 'K6', 'K6', 'Explaining your reasons in writing is the first step toward clear nursing documentation.'),
    ('med', 'K7', 'K7', 'Science gives you living things to observe, measure and compare.'),
    ('med', 'K8', 'K8', 'Life, matter and energy are the first biology and physics a nurse meets.'),
    ('med', 'K9', 'K9', 'Communities and how people live and work show who nurses care for.'),
    ('med', 'J1', 'J1', 'Ratios, rates and rational numbers are the language of doses, rates and concentrations.'),
    ('med', 'J2', 'J2', 'Proportions and equations are how every dosage problem is solved.'),
    ('med', 'J3', 'J3', 'Pre-algebra and functions prepare you for formulas such as flow rates and body surface area.'),
    ('med', 'J4', 'J4', 'Reading and writing well underlies charting, teaching and every course that follows.'),
    ('med', 'J5', 'J5', 'Cells, body systems and heredity are the first anatomy and physiology.'),
    ('med', 'J6', 'J6', 'Matter, motion and energy explain pressure, flow and heat in the body and its equipment.'),
    ('med', 'J7', 'J7', 'Earth and space science shows how environments shape health.'),
    ('med', 'J8', 'J8', 'History and geography show how communities, cultures and health care came to be.'),
    ('med', 'H1', 'H1', 'Algebra is the tool for dosage formulas, rates and concentrations.'),
    ('med', 'H2', 'H2', 'Geometry builds spatial and logical reasoning, from body surface area to proof.'),
    ('med', 'H6', 'H3', 'Statistics lets you read research, judge screening tests and interpret unit data.'),
    ('med', 'H7', 'H4', 'Biology is the foundation of anatomy, physiology and microbiology.'),
    ('med', 'H8', 'H5', 'Chemistry explains fluids, electrolytes, acids and bases, and how drugs work.'),
    ('med', 'H9', 'H6', 'Physics explains pressure, flow, heat and the equipment nurses use.'),
    ('med', 'H10', 'H7', 'Careful reading and clear writing are core professional skills.'),
    ('med', 'H11', 'H8', 'Research and professional writing prepare you for papers, care plans and patient teaching.'),
    ('med', 'H12', 'H9', 'Government and history explain the laws and institutions that shape health care.'),
    ('med', 'H13', 'H10', 'World history and geography build the cultural understanding that good care needs.'),
    ('med', 'C1', 'C1', 'Cells, molecules and metabolism come before anatomy, physiology and microbiology.'),
    ('med', 'C3', 'C2', 'General chemistry explains solutions, concentrations, acids and bases and the chemistry of drugs.'),
    ('med', 'C11', 'C3', 'Patient behavior, coping, development and the social determinants of health all draw on psychology and sociology.'),
]
TITLE = {'C3': 'Psychology and sociology for health care'}
READY = {}
NEWCODE = {(s, old): new for s, old, new, _ in REUSE}
REQ_OVERRIDE = {  # reused courses whose source prerequisites are not in this school
    'H6': (['H1'], ['H2']),
    'C2': (['H5', 'H1'], ['C1']),
    'C3': (['H3'], ['H4']),
}

dropped = []
for s, old, new, why in REUSE:
    t = copy.deepcopy(SRC[s][old])
    t['code'] = new
    t['title'] = TITLE.get(new, t['title'])
    t['stage'], t['level'] = new[0], LEVEL[new[0]]
    t['why'] = why
    t['reusedFrom'] = f'{s}:{old}'
    t['elective'] = False
    t.setdefault('supplement', None)
    t.setdefault('readingScope', None)
    t.setdefault('readingNote', None)
    if not t.get('ready'):
        t['ready'] = READY[new]
    t.pop('page', None)
    if new in REQ_OVERRIDE:
        t['req'], t['soft'] = REQ_OVERRIDE[new]
    else:
        req, soft = [], []
        for lst, out in ((t.get('req') or [], req), (t.get('soft') or [], soft)):
            for r in lst:
                if (s, r) in NEWCODE:
                    out.append(NEWCODE[(s, r)])
                else:
                    dropped.append((new, r))
        t['req'], t['soft'] = req, soft
    t['prerequisites'] = (', '.join(t['req']) if t['req'] else 'None') + ('; helpful: ' + ', '.join(t['soft']) if t['soft'] else '') + '.'
    COURSES.append(t)

# ---------------- free readings (each checked online on Dec 5, 2026) ----------------
AP = ('OpenStax Anatomy and Physiology 2e (free)', 'https://openstax.org/details/books/anatomy-and-physiology-2e')
MICRO = ('OpenStax Microbiology (free)', 'https://openstax.org/details/books/microbiology')
NUTR = ('OpenStax Nutrition for Nurses (free)', 'https://openstax.org/books/nutrition/pages/preface')
LIFE = ('OpenStax Lifespan Development (free)', 'https://openstax.org/books/lifespan-development/pages/preface')
STATS = ('OpenStax Introductory Statistics 2e (free)', 'https://openstax.org/details/books/introductory-statistics-2e')
WRITE = ('OpenStax Writing Guide with Handbook (free)', 'https://openstax.org/details/books/writing-guide')
TERMS = ('Building a Medical Terminology Foundation (eCampusOntario, free open textbook)', 'https://ecampusontario.pressbooks.pub/medicalterminology/')
MGMT = ('Open RN Nursing Management and Professional Concepts (free open textbook)', 'https://open.umn.edu/opentextbooks/textbooks/nursing-management-and-professional-concepts')
FUND = ('OpenStax Fundamentals of Nursing (free)', 'https://openstax.org/books/fundamentals-nursing/pages/preface')
SKILLS = ('Open RN Nursing Skills (free open textbook)', 'https://wtcs.pressbooks.pub/nursingskills/')
CLIN = ('OpenStax Clinical Nursing Skills (free)', 'https://openstax.org/books/clinical-nursing-skills/pages/preface')
PATHO = ('Montgomery College Open Textbook on Pathophysiology and Pharmacology (free)', 'https://pressbooks.montgomerycollege.edu/pathophysiologyandpharmacology/')
PHARM = ('OpenStax Pharmacology for Nurses (free)', 'https://openstax.org/books/pharmacology/pages/index')
MEDSURG = ('OpenStax Medical-Surgical Nursing (free)', 'https://openstax.org/books/medical-surgical-nursing/pages/preface')
MATNEW = ('OpenStax Maternal-Newborn Nursing (free)', 'https://openstax.org/books/maternal-newborn-nursing/pages/preface')
PSYCH = ('OpenStax Psychiatric-Mental Health Nursing (free)', 'https://openstax.org/books/psychiatric-mental-health/pages/preface')
POP = ('OpenStax Population Health for Nurses (free)', 'https://openstax.org/books/population-health/pages/preface')
NGN = ('NCSBN: Next Generation NCLEX and the Clinical Judgment Measurement Model (free)', 'https://nclex.com/next-generation-nclex.htm')
TESTPLAN = ('NCSBN: the 2026 NCLEX-RN Test Plan (free)', 'https://www.ncsbn.org/publications/2026-nclex-rn-test-plan')
CDC_ACT = ['CDC: Learn the Signs. Act Early. (free developmental milestone materials)', 'https://www.cdc.gov/act-early/']
NIA = ['National Institute on Aging: health information (free)', 'https://www.nia.nih.gov/health']

# ---------------- new college prerequisites ----------------
C('C4', 'Anatomy and physiology I', 'L', ['C1'], ['C2', 'H5'],
  'Learn the structure and function of the human body from cells to the nervous and endocrine systems: anatomical terms and body organization; the chemistry of life, cells and tissues; the integumentary, skeletal and muscular systems; the nervous system and special senses; and the endocrine system, with homeostasis as the unifying idea.',
  'Every nursing assessment, disease process and drug action is a change in normal structure and function; anatomy and physiology is the foundation the nursing major builds on.',
  'Names and locates the major structures of each system covered, explains how each maintains homeostasis, and predicts the effect of a disturbance.',
  AP,
  [('Body organization, anatomical terms and homeostasis', 'The chemistry of life and the cell', 'Describe a supplied feedback loop and label body regions, planes and cavities on a diagram.'),
   ('Tissues and membranes', 'The integumentary system', 'Identify tissue types from supplied descriptions and explain how skin protects the body and regulates temperature.'),
   ('Bone tissue and the skeleton', 'Joints and the muscular system', 'Explain bone remodeling and the steps of a skeletal muscle contraction.'),
   ('Nervous tissue and the action potential', 'The central nervous system', 'Week 7 midterm; trace an action potential and a reflex arc.'),
   ('The peripheral and autonomic nervous systems', 'The special senses', 'Compare sympathetic and parasympathetic effects on each organ and explain how a sense organ transduces a stimulus.'),
   ('The endocrine system', 'Integration: homeostasis across systems', 'Explain hormone feedback control in a supplied endocrine scenario.')],
  'Homeostasis case file: for three supplied (fictional) scenarios, a fever, a fall with a broken wrist and stress hyperglycemia, explain the structures involved, the feedback loops and the expected findings with labeled diagrams you draw, and record your own resting pulse and temperature as a reference.')

C('C5', 'Anatomy and physiology II', 'L', ['C4'], ['C2'],
  'Continue through the systems that sustain life: blood; the heart and blood vessels; the lymphatic and immune systems; the respiratory system; the digestive system and metabolism; the urinary system; fluid, electrolyte and acid–base balance; and the reproductive system, development and inheritance.',
  'Cardiac output, gas exchange, kidney function and fluid balance are what nurses monitor every shift; this course gives the normal physiology against which every abnormal finding is judged.',
  'Explains circulation, respiration, digestion, kidney function, fluid and acid–base balance and reproduction, and predicts how the body compensates for a disturbance.',
  AP,
  [('Blood', 'The heart', 'Explain the cardiac cycle and the components of a complete blood count.'),
   ('Blood vessels, blood pressure and circulation', 'The lymphatic and immune systems', 'Compute mean arterial pressure from supplied readings and compare innate and adaptive immunity.'),
   ('The respiratory system', 'Gas exchange and the control of breathing', 'Interpret supplied lung volumes and explain the oxygen–hemoglobin dissociation curve.'),
   ('The digestive system', 'Metabolism and nutrition', 'Week 7 midterm; trace the digestion and absorption of a supplied meal.'),
   ('The urinary system', 'Fluid, electrolyte and acid–base balance', 'Explain how the kidneys regulate volume and pH in a supplied scenario.'),
   ('The reproductive systems', 'Development and inheritance', 'Explain the hormonal control of the menstrual cycle and the stages of prenatal development.')],
  'Physiology in motion: narrate what each system does across a fictional person\'s day (a run in hot weather, a meal, a stressful exam and sleep), predicting the changes in vital signs, fluids and acid–base balance and the feedback loops that correct them, and include your own resting and after-exercise pulse and breathing rate.')

C('C6', 'Microbiology for health professions', 'L', ['C1'], ['C2', 'C4'],
  'Learn microbial structure, growth and genetics; bacteria, viruses, fungi, protozoa and helminths; the chain of infection and how pathogens cause disease; immunity and vaccines; antimicrobial drugs and resistance; and infection prevention and control in health care.',
  'Infection prevention is one of the most important things a nurse does; knowing how microbes grow, spread and resist drugs makes every precaution and every antibiotic order make sense.',
  'Explains the chain of infection, chooses the right transmission-based precautions for a supplied organism, and interprets a culture and sensitivity report.',
  MICRO,
  [('The microbial world and microscopy', 'Prokaryotic and eukaryotic cells', 'Classify supplied organisms and explain how a Gram stain distinguishes bacteria.'),
   ('Microbial growth and metabolism', 'Microbial genetics', 'Compute generation times from supplied growth data and explain how resistance genes spread.'),
   ('Viruses', 'Fungi, protozoa and helminths', 'Compare the replication of a DNA virus with that of a retrovirus.'),
   ('Pathogenicity and the chain of infection', 'The epidemiology of infectious disease', 'Week 7 midterm; break the chain of infection for a supplied outbreak.'),
   ('Innate and adaptive immunity', 'Vaccines and the principles of immunization', 'Explain how a vaccine produces immunity and why booster doses are used.'),
   ('Antimicrobial drugs and resistance', 'Infection prevention and control in health care', 'Interpret a supplied culture and sensitivity report and choose the precautions for supplied organisms.')],
  'Infection prevention plan: for a supplied (fictional) outbreak of a resistant organism on a hospital unit, map the chain of infection, choose standard and transmission-based precautions, design a hand-hygiene audit and explain antimicrobial stewardship; include a safe home test of hand-washing technique with a washable marker or glow lotion (never culture microbes at home).')

C('C7', 'Human nutrition for health care', 'T', ['C1'], ['C4', 'C2'],
  'Learn macronutrients and micronutrients, digestion and energy balance, dietary guidance and nutrition assessment, nutrition across the lifespan, food safety and food insecurity, and medical nutrition therapy for common conditions such as diabetes and cardiovascular and kidney disease, with enteral and parenteral nutrition.',
  'Nurses screen for malnutrition, teach diets, manage tube feedings and recognize food–drug interactions; good nutrition care speeds healing and prevents complications.',
  'Assesses a supplied diet and nutritional status, computes energy and protein needs, and explains a therapeutic diet to a patient in plain language.',
  NUTR,
  [('Nutrition basics and dietary guidance', 'Carbohydrates and fiber', 'Evaluate a supplied day of eating against general dietary guidance.'),
   ('Lipids', 'Proteins', 'Compute protein needs from a supplied body weight and explain complementary proteins.'),
   ('Vitamins', 'Minerals and water', 'Match deficiency signs to nutrients in supplied cases.'),
   ('Energy balance and body weight', 'Nutrition assessment and screening', 'Week 7 midterm; compute BMI and estimated energy needs for a supplied adult and interpret a screening tool.'),
   ('Nutrition across the lifespan', 'Food safety, culture and food insecurity', 'Plan nutrition teaching for a supplied pregnant patient and a supplied older adult.'),
   ('Medical nutrition therapy', 'Enteral and parenteral nutrition', 'Explain a therapeutic diet for a supplied condition and compute a tube-feeding rate.')],
  'Nutrition care plan: for a supplied (fictional) adult with type 2 diabetes and early kidney disease, assess intake, compute energy and protein needs, identify the nutrition problems, set measurable goals and write a plain-language teaching handout, checking its reading level.')

C('C8', 'Human growth and development across the lifespan', 'T', ['C3'], ['C4'],
  'Follow physical, cognitive, emotional and social development from conception to death: prenatal development and birth; infancy and toddlerhood; early and middle childhood; adolescence; early, middle and late adulthood; and death and grief, with the major developmental theories and the influence of culture and environment.',
  'Nurses care for people of every age; assessment, communication, teaching and safety all depend on a person\'s developmental stage.',
  'Identifies the expected milestones and developmental tasks of any age, applies the major theories, and adapts communication and teaching to a supplied person\'s stage.',
  LIFE,
  [('Theories and methods of development', 'Heredity, prenatal development and birth', 'Compare the major developmental theories on a supplied case.'),
   ('Infancy: physical and cognitive development', 'Infancy and toddlerhood: emotional and social development', 'Identify the expected milestones for a supplied infant age.'),
   ('Early childhood', 'Middle childhood', 'Plan age-appropriate explanations of a procedure for a preschool and a school-age child.'),
   ('Adolescence: physical and cognitive development', 'Adolescence: identity and relationships', 'Week 7 midterm; analyze a supplied adolescent case with the theories studied.'),
   ('Early adulthood', 'Middle adulthood', 'Describe the developmental tasks and health priorities of a supplied adult.'),
   ('Late adulthood', 'Death, dying and grief', 'Distinguish normal aging from disease in a supplied case and describe common responses to grief.')],
  'Development portfolio: for three supplied (fictional) people at different life stages, compare their development with the theories studied and write age-appropriate health teaching for each.',
  supplement=('For milestone checklists, use the CDC\'s free Learn the Signs. Act Early. materials.', [CDC_ACT]))

C('C9', 'Statistics for the health sciences', 'T', ['H3'], ['H1'],
  'Learn to describe and display data; probability and the normal distribution; sampling distributions; confidence intervals and hypothesis tests for means and proportions; chi-square tests; correlation and regression; and the measures of health research: risk, odds, sensitivity, specificity, predictive values and number needed to treat.',
  'Evidence-based practice requires reading research critically, and quality improvement requires interpreting unit data; both rest on statistics.',
  'Chooses and interprets the right statistic, interval or test for a supplied health question, and explains what a p-value and a confidence interval do and do not mean.',
  STATS,
  [('Data, variables and study design', 'Describing data with graphs and numbers', 'Summarize a supplied data set and choose an appropriate graph.'),
   ('Probability', 'Discrete distributions and the binomial', 'Compute probabilities for a supplied screening scenario.'),
   ('The normal distribution', 'Sampling distributions and the central limit theorem', 'Use z-scores to compare supplied measurements with a reference distribution.'),
   ('Confidence intervals', 'Hypothesis testing', 'Week 7 midterm; compute and interpret a confidence interval for a supplied mean.'),
   ('Comparing two groups', 'Chi-square tests', 'Test a supplied two-group comparison and interpret the result.'),
   ('Correlation and regression', 'Statistics in health research: risk, odds and diagnostic accuracy', 'Compute relative risk, an odds ratio, sensitivity and specificity from a supplied table.')],
  'Data analysis for practice: analyze a supplied (fictional) unit data set on patient falls before and after a prevention program; describe the data, choose and carry out an appropriate test by hand or in a spreadsheet, compute an effect size, and write a one-page summary for a nurse manager that states what the data can and cannot show.')

C('C10', 'Writing and communication in health care', 'W', ['H8'], ['C3'],
  'Develop academic and professional writing and communication: reading and summarizing sources; argument and evidence; research writing in APA style; plain language and health literacy; professional email, reports and presentations; and structured clinical communication such as SBAR, with attention to accuracy, confidentiality and respect.',
  'Nurses write care plans, documentation, patient teaching and papers, and pass on critical information in seconds; clear, accurate communication prevents errors and builds trust.',
  'Writes a clear, well-sourced paper in APA style, turns technical health information into plain language at a suitable reading level, and gives a concise, complete SBAR report.',
  WRITE,
  [('Reading critically and summarizing', 'The writing process', 'Summarize a supplied article accurately in 150 words.'),
   ('Argument and evidence', 'Finding and evaluating sources', 'Evaluate three supplied sources for credibility and bias.'),
   ('APA style: citations and references', 'Using sources ethically and avoiding plagiarism', 'Format a supplied set of references and in-text citations in APA style.'),
   ('Writing a research paper', 'Revising and editing', 'Week 7 midterm; revise a supplied draft paragraph for clarity and evidence.'),
   ('Plain language and health literacy', 'Writing patient education materials', 'Rewrite a supplied discharge instruction at about a sixth-grade reading level.'),
   ('Professional email, reports and presentations', 'Structured clinical communication: SBAR and handoffs', 'Give an SBAR report on a supplied change in a patient\'s condition.')],
  'Health topic paper and handout: write a 1,500-word APA-style paper on a supplied nursing practice question using at least five credible sources, then turn its key points into a one-page plain-language patient handout and a two-minute SBAR-style summary for a colleague.')

C('C11', 'Medical terminology', 'T', ['H4'], ['C4'],
  'Learn to build, break down, spell and define medical terms from roots, prefixes and suffixes, organized by body system, with common abbreviations (including those on do-not-use lists), the language of diagnostic tests and procedures, and how to read a clinical note.',
  'Medical terminology is the working language of health care; nurses read and write it in every chart, order and handoff, and a misread term or abbreviation can cause harm.',
  'Builds and defines terms for every body system, decodes a supplied clinical note, and recognizes error-prone abbreviations.',
  TERMS,
  [('Word parts: roots, prefixes, suffixes and combining forms', 'Body organization and directional terms', 'Break down and define 20 supplied terms.'),
   ('The integumentary and musculoskeletal systems', 'The nervous system and special senses', 'Translate a supplied orthopedic note into plain language.'),
   ('The cardiovascular and lymphatic systems', 'The respiratory system', 'Decode supplied cardiology and pulmonary reports.'),
   ('The digestive system', 'The urinary system', 'Week 7 midterm; build terms for supplied procedures and conditions.'),
   ('The endocrine and reproductive systems', 'Blood, immunity and oncology', 'Define the terms in a supplied endocrine and oncology note.'),
   ('Pharmacology, diagnostic tests and abbreviations', 'Reading clinical documentation', 'Rewrite a supplied note to remove error-prone abbreviations.')],
  'Clinical note decoder: for three supplied (fictional) clinical notes, define every medical term, expand the abbreviations, flag the error-prone ones and rewrite the notes safely, then write a plain-language summary a patient could understand.')

# ---------------- the nursing major ----------------
C('N1', 'Professional nursing: roles, ethics and law', 'E', ['C10'], ['C3'],
  'Learn what professional nursing is and how it is regulated: nursing history and theory; educational paths and roles; nurse practice acts, licensure and scope of practice; ethical principles and the profession\'s code of ethics; legal concepts such as negligence, malpractice, consent and confidentiality; documentation and risk management; patient rights and advocacy; cultural humility and health equity; and professional identity and self-care.',
  'Every nursing decision is shaped by law, ethics and professional standards; knowing them protects patients and nurses and is tested throughout the NCLEX.',
  'Explains the scope of registered nurse practice and the path to licensure, analyzes a supplied ethical dilemma with ethical principles, and identifies the legal duties in a supplied situation.',
  MGMT,
  [('Nursing history, theory and the nursing process', 'Educational paths, roles and the health care system', 'Compare registered nurse education paths and describe the nurse\'s role in a supplied care setting.'),
   ('Regulation: nurse practice acts, licensure and scope of practice', 'Professional standards and organizations', 'Decide whether supplied tasks are within registered nurse scope and explain the general basis.'),
   ('Ethical principles and theories', 'The code of ethics and ethical decision making', 'Analyze a supplied ethical dilemma with a decision-making model.'),
   ('Legal foundations: torts, negligence and malpractice', 'Consent, confidentiality and privacy', 'Week 7 midterm; identify the elements of negligence in a supplied case.'),
   ('Documentation, incident reports and risk management', 'Patient rights, advocacy and advance directives', 'Write an objective incident report for a supplied event.'),
   ('Cultural humility, health equity and inclusive care', 'Professional identity, self-care and lifelong learning', 'Plan culturally responsive care for a supplied patient.')],
  'Professional practice portfolio: analyze two supplied (fictional) cases, an ethical dilemma at the end of life and a medication-error report, with ethical principles and the legal concepts studied; write a statement of your professional values; and outline your state\'s licensure steps from its board of nursing website.')

C('N2', 'Fundamentals of nursing practice', 'L', ['C5', 'N1'], ['C6', 'C11'],
  'Learn the foundational knowledge and skills of nursing care: the nursing process and clinical judgment; therapeutic communication; patient safety and fall prevention; infection prevention and asepsis; vital signs; hygiene, comfort and sleep; mobility, positioning and safe patient handling; skin integrity and wound care basics; nutrition support, elimination and oxygenation; pain assessment; documentation; and the principles of medication administration.',
  'These are the everyday actions all specialty care rests on, and Safety and Infection Prevention and Control and Basic Care and Comfort are major NCLEX categories.',
  'Plans and justifies basic nursing care for a supplied patient with the nursing process, chooses the right precautions and safety measures, and explains each step of a basic skill and its reason.',
  FUND,
  [('The nursing process and clinical judgment', 'Therapeutic communication', 'Write a nursing process plan for a supplied patient and rewrite three nontherapeutic responses.'),
   ('Patient safety and fall prevention', 'Infection prevention: standard and transmission-based precautions', 'Choose the safety measures and precautions for supplied patients.'),
   ('Vital signs', 'Hygiene, comfort and sleep', 'Interpret a supplied set of vital signs and decide which values need follow-up.'),
   ('Mobility, positioning and safe patient handling', 'Skin integrity and wound care basics', 'Week 7 midterm; stage supplied pressure injury descriptions and plan prevention.'),
   ('Nutrition support and elimination', 'Oxygenation basics', 'Plan care for a supplied patient with constipation and for one receiving oxygen therapy.'),
   ('Pain assessment and comfort', 'Documentation and the principles of medication administration', 'Document a supplied assessment objectively and check a supplied medication order for completeness.')],
  'Fundamentals simulation: for a supplied (fictional) patient admitted after a fall, write a complete nursing process plan with prioritized problems, measurable outcomes and interventions with rationales; practice the noninvasive skills only on yourself or a consenting adult in your household (vital signs with a home monitor, hand hygiene, body mechanics); and document your findings objectively.',
  supplement=('For step-by-step skills, use Open RN Nursing Skills (free).', [list(SKILLS)]))

C('N3', 'Health assessment across the lifespan', 'L', ['C5', 'N2'], ['C8', 'C11'],
  'Learn to take a complete health history and perform a systematic physical examination: interviewing; the general survey, vital signs and pain; skin, head and neck, eyes and ears; lungs; heart and peripheral vessels; abdomen; musculoskeletal and neurological systems and mental status; and adapting assessment to infants, children, pregnant patients and older adults, with accurate documentation of normal and abnormal findings.',
  'Assessment is the first step of the nursing process and of clinical judgment: recognizing cues starts with knowing what normal looks, sounds and feels like.',
  'Takes a complete health history, performs and documents a head-to-toe assessment, and distinguishes normal findings from abnormal ones that need follow-up.',
  SKILLS,
  [('The health history interview', 'General survey, vital signs and pain', 'Write a complete health history from a supplied interview transcript.'),
   ('Skin, hair and nails', 'Head, neck, eyes and ears', 'Document supplied skin, head and neck findings with correct terms.'),
   ('The respiratory system', 'The cardiovascular system', 'Identify the abnormal findings in supplied lung and heart assessments.'),
   ('The peripheral vascular and lymphatic systems', 'The abdomen', 'Week 7 midterm; sequence and document an abdominal assessment.'),
   ('The musculoskeletal system', 'The neurological system and mental status', 'Score a supplied Glasgow Coma Scale and interpret supplied neurological findings.'),
   ('Assessment of infants, children, pregnant patients and older adults', 'The head-to-toe assessment and its documentation', 'Document a complete supplied head-to-toe assessment and flag the findings that need follow-up.')],
  'Head-to-toe assessment: with a consenting adult in your household (or on yourself), take a health history and perform a noninvasive inspection, vital signs and observation of gait and range of motion using only home equipment; document the findings with correct terms; then compare them with a supplied abnormal case and explain which findings need follow-up and why. Never diagnose or advise; refer any concern to a health professional.')

C('N4', 'Pathophysiology', 'T', ['C5', 'C6'], ['C1'],
  'Learn how disease disrupts normal function: cellular adaptation, injury and death; inflammation and healing; fluid, electrolyte and acid–base disorders; immunity and its disorders; infection and sepsis; neoplasia and genetic disorders; and the major disorders of the cardiovascular, respiratory, renal, gastrointestinal, endocrine, neurological, musculoskeletal and reproductive systems, with the manifestations each produces.',
  'Pathophysiology explains why patients have the signs and symptoms they do, so nurses can anticipate complications, recognize cues and understand treatments.',
  'Explains the mechanism behind the manifestations of a supplied disorder and predicts its complications and laboratory changes.',
  PATHO,
  [('Cellular adaptation, injury and death', 'Inflammation and tissue healing', 'Explain the cellular changes behind supplied findings.'),
   ('Fluid and electrolyte imbalances', 'Acid–base imbalances', 'Interpret supplied arterial blood gases and electrolyte panels.'),
   ('Immunity, hypersensitivity and immunodeficiency', 'Infection and sepsis', 'Explain the mechanism of a supplied hypersensitivity reaction.'),
   ('Neoplasia and genetic disorders', 'Cardiovascular disorders', 'Week 7 midterm; explain the manifestations of heart failure from its mechanisms.'),
   ('Respiratory disorders', 'Renal and urinary disorders', 'Compare obstructive with restrictive lung disease, and acute kidney injury with chronic kidney disease.'),
   ('Gastrointestinal, endocrine and neurological disorders', 'Musculoskeletal, integumentary and reproductive disorders', 'Explain the manifestations and complications of a supplied endocrine disorder.')],
  'Concept map portfolio: build concept maps for three supplied (fictional) patients with linked disorders (diabetes with kidney disease, heart failure with fluid overload, and pneumonia leading to sepsis), connecting causes, mechanisms, manifestations, laboratory changes, complications and the nursing priorities each implies.')

C('N5', 'Pharmacology I: principles and cardiovascular, respiratory and autonomic drugs', 'T', ['N4'], ['C2'],
  'Learn the principles of pharmacology and the major drug classes acting on the autonomic, cardiovascular, renal, respiratory and gastrointestinal systems: drug regulation and names; pharmacokinetics and pharmacodynamics; adverse effects and interactions; lifespan, genetic and cultural considerations; adrenergic and cholinergic drugs; antihypertensives, diuretics and drugs for heart failure, angina and dysrhythmias; anticoagulants, antiplatelets and lipid-lowering drugs; respiratory and gastrointestinal drugs; and the nursing process for each.',
  'Pharmacological and Parenteral Therapies is one of the largest NCLEX categories, and safe medication practice depends on knowing each class\'s action, effects, risks and nursing assessments.',
  'For any prototype drug in these classes, states its class, action, use, major adverse effects and interactions, and the nursing assessments before and after giving it.',
  PHARM,
  [('Drug regulation, names and the nursing process in pharmacology', 'Pharmacokinetics', 'Compute a half-life and the time to steady state from supplied data.'),
   ('Pharmacodynamics, adverse effects and interactions', 'Lifespan, genetic and cultural considerations', 'Explain the adverse effects and interactions for supplied drug pairs.'),
   ('Adrenergic and adrenergic-blocking drugs', 'Cholinergic and anticholinergic drugs', 'Predict the effects of supplied autonomic drugs on each organ.'),
   ('Antihypertensives and diuretics', 'Drugs for heart failure, angina and dysrhythmias', 'Week 7 midterm; plan the nursing assessments for a supplied cardiac medication list.'),
   ('Anticoagulants, antiplatelets and thrombolytics', 'Lipid-lowering drugs', 'Interpret supplied coagulation results for a patient on anticoagulants.'),
   ('Respiratory drugs', 'Gastrointestinal drugs', 'Teach a supplied patient to use two inhalers in the right order.')],
  'Medication teaching plan: for a supplied (fictional) patient going home after a heart attack with a list of practice medications, write a drug card for each (class, action, key adverse effects, interactions, nursing assessments and teaching), identify interactions and duplications, and write a plain-language teaching plan.')

C('N6', 'Pharmacology II: anti-infective, endocrine, neurological, psychiatric and high-alert drugs', 'T', ['N5'], ['C6'],
  'Continue with the remaining major drug classes: antibiotics, antivirals and antifungals; insulin, drugs for diabetes and thyroid, adrenal and pituitary drugs; analgesics, including the safe use of opioids, and anesthetics; anticonvulsants and drugs for Parkinson disease and dementia; psychiatric drugs; drugs for cancer and immune modulation; drugs in pregnancy and lactation; and high-alert medications, medication safety and error prevention.',
  'These classes include many high-alert and frequently tested medications, and nurses must give them safely, monitor for toxicity and teach patients.',
  'States the action, uses, major adverse effects, monitoring and teaching for prototype drugs in these classes, and names the safeguards that high-alert medications need.',
  PHARM,
  [('Antibiotics', 'Antivirals, antifungals and antituberculosis drugs', 'Choose the monitoring for supplied anti-infective therapies.'),
   ('Insulin and drugs for diabetes', 'Thyroid, adrenal and pituitary drugs', 'Match supplied insulins to their onset, peak and duration and plan hypoglycemia monitoring.'),
   ('Analgesics: nonopioids and opioids', 'Anesthetics and neuromuscular blockers', 'Plan safe opioid monitoring for a supplied patient.'),
   ('Anticonvulsants and drugs for Parkinson disease and dementia', 'Antidepressants and anxiolytics', 'Week 7 midterm; name the adverse effects to monitor for supplied neurological and psychiatric drugs.'),
   ('Antipsychotics and mood stabilizers', 'Drugs for cancer and immune modulation', 'Recognize the signs of supplied serious adverse reactions and the nurse\'s response.'),
   ('Drugs in pregnancy, lactation and women\'s health', 'High-alert medications and medication safety', 'Analyze a supplied medication error and propose system safeguards.')],
  'High-alert medication safety review: for a supplied (fictional) medical unit, analyze three medication events involving high-alert drugs (insulin, an anticoagulant and an opioid), identify contributing factors, propose safeguards using the hierarchy of controls, and write patient teaching for each drug.')

C('N7', 'Dosage calculation and medication safety', 'T', ['N2'], ['H1', 'N5'],
  'Master the mathematics of safe medication administration: systems of measurement and conversions; reading orders and labels; dimensional analysis; oral, liquid and injectable doses; reconstitution; weight-based dosing and safe dose ranges; pediatric dosing; intravenous flow rates and infusion times; heparin, insulin and other high-alert calculations and titrations; and intake and output, with the checks that catch errors. Practice sessions generate fresh problems every time.',
  'A misplaced decimal can kill. Dosage calculation is tested in nursing programs and on the NCLEX, and getting it right every time is a basic professional duty.',
  'Computes oral, injectable, weight-based and intravenous doses and rates accurately by dimensional analysis, rounds by the stated rule, and checks every answer for reasonableness.',
  CLIN,
  [('Systems of measurement and conversions', 'Dimensional analysis', 'Convert supplied quantities between units by dimensional analysis.'),
   ('Reading medication orders and labels', 'Oral doses: tablets, capsules and liquids', 'Compute supplied oral doses and check each order for completeness.'),
   ('Injectable doses and syringes', 'Reconstitution of powdered medications', 'Compute supplied injectable doses and reconstituted volumes.'),
   ('Weight-based dosing', 'Safe dose ranges and pediatric dosing', 'Week 7 midterm; check supplied pediatric practice orders against their safe ranges.'),
   ('Intravenous flow rates in mL/h and drops per minute', 'Infusion times and intermittent infusions', 'Compute supplied intravenous rates and completion times.'),
   ('High-alert infusions: heparin, insulin and titrations', 'Intake and output and preventing medication errors', 'Compute supplied titration rates and total a supplied intake and output record.')],
  'Medication administration record check: for a supplied (fictional) patient\'s practice orders and labels over a shift, compute every dose and rate, check each against its safe range, find the three planted errors, and explain how a nurse would catch each one before it reached the patient.')

C('N8', 'Adult health I: perioperative, fluid, respiratory, cardiovascular and hematologic nursing', 'X', ['N3', 'N4', 'N5'], ['N7'],
  'Learn medical-surgical nursing of adults with common acute and chronic conditions: perioperative care; fluid, electrolyte and acid–base imbalances and intravenous therapy; respiratory disorders such as pneumonia, asthma, COPD and pulmonary embolism; cardiovascular disorders such as hypertension, coronary artery disease, acute coronary syndrome, heart failure, dysrhythmias and peripheral vascular disease; and anemia and clotting disorders.',
  'Adult medical-surgical patients are the core of hospital nursing and of the NCLEX categories Physiological Adaptation and Reduction of Risk Potential.',
  'Recognizes and prioritizes cues, plans and evaluates evidence-based nursing care for adults with these conditions, and identifies complications early.',
  MEDSURG,
  [('Preoperative and intraoperative nursing', 'Postoperative nursing and complications', 'Prioritize the postoperative assessments for a supplied patient.'),
   ('Fluid and electrolyte imbalances', 'Acid–base imbalances and intravenous therapy', 'Interpret supplied laboratory results and blood gases and choose the nursing actions.'),
   ('Pneumonia, asthma and COPD', 'Pulmonary embolism, lung cancer and chest tubes', 'Prioritize care for a supplied patient whose breathing is getting worse.'),
   ('Hypertension and coronary artery disease', 'Acute coronary syndrome', 'Week 7 midterm; prioritize the first actions for a supplied patient with chest pain.'),
   ('Heart failure', 'Dysrhythmias and basic ECG interpretation', 'Identify supplied rhythm strip descriptions and the nurse\'s response.'),
   ('Peripheral vascular disease and venous thromboembolism', 'Anemia and clotting disorders', 'Plan care for a supplied patient with deep vein thrombosis on anticoagulation.')],
  'Unfolding case study: follow a supplied (fictional) older adult from elective surgery through a postoperative complication; at each stage recognize and analyze cues, prioritize hypotheses, choose and justify nursing actions and evaluate outcomes; write SBAR reports and a discharge teaching plan.')

C('N9', 'Adult health II: renal, gastrointestinal, endocrine, neurological, musculoskeletal and immune nursing', 'X', ['N8'], ['N6'],
  'Continue medical-surgical nursing of adults: acute kidney injury, chronic kidney disease, dialysis and urinary disorders; gastrointestinal bleeding and liver and pancreatic disorders; diabetes and thyroid, adrenal and pituitary disorders; stroke, seizures, head injury, degenerative neurological disorders and spinal cord injury; musculoskeletal disorders and orthopedic care; and immune disorders, cancer care, burns and skin disorders.',
  'These conditions fill medical-surgical units and are heavily represented on the NCLEX; nurses must recognize their complications and manage complex treatments safely.',
  'Plans, prioritizes and evaluates nursing care for adults with these conditions, recognizing early signs of deterioration and complications.',
  MEDSURG,
  [('Acute kidney injury and chronic kidney disease', 'Dialysis and urinary disorders', 'Prioritize care for a supplied patient receiving hemodialysis.'),
   ('Upper gastrointestinal disorders and bleeding', 'Lower gastrointestinal, liver and pancreatic disorders', 'Recognize the cues of a supplied gastrointestinal bleed and choose the first actions.'),
   ('Diabetes mellitus', 'Thyroid, adrenal and pituitary disorders', 'Plan care and teaching for a supplied patient with newly diagnosed diabetes.'),
   ('Stroke and increased intracranial pressure', 'Seizures and head injury', 'Week 7 midterm; prioritize the care of a supplied patient with an acute stroke.'),
   ('Degenerative neurological disorders and spinal cord injury', 'Musculoskeletal disorders and orthopedic care', 'Recognize the complications in a supplied patient after hip replacement.'),
   ('Immune disorders, HIV and cancer care', 'Burns and skin disorders', 'Plan care for a supplied patient with neutropenia after chemotherapy.')],
  'Unfolding case study: follow a supplied (fictional) adult with diabetes and chronic kidney disease through an admission for a foot infection and an episode of hyperkalemia; recognize and prioritize cues, act and evaluate, and write discharge teaching and an interprofessional referral plan.')

C('N10', 'Adult health III: complex and critical care', 'X', ['N9'], ['N7', 'N6'],
  'Learn nursing care of critically ill adults: recognizing deterioration and rapid response; shock and sepsis; the basics of hemodynamic monitoring; acute respiratory failure, ARDS, airway management and mechanical ventilation; complex cardiac care and cardiac arrest; neurological emergencies; diabetic ketoacidosis and hyperosmolar hyperglycemic state; trauma and burns; multiple organ dysfunction; and end-of-life care and family support in intensive care.',
  'New nurses must recognize life-threatening changes in any setting and act quickly, and critical care concepts appear in many of the NCLEX\'s hardest items.',
  'Recognizes early deterioration, prioritizes the interventions for life-threatening conditions, and explains the monitoring and therapies used in critical care.',
  MEDSURG,
  [('Recognizing deterioration and rapid response', 'Shock: types and early management', 'Classify supplied shock presentations and choose the first actions.'),
   ('Sepsis and septic shock', 'The basics of hemodynamic monitoring', 'Interpret supplied hemodynamic trends as improvement or worsening.'),
   ('Acute respiratory failure and ARDS', 'Airway management and mechanical ventilation', 'Respond to supplied ventilator alarms and blood gas changes.'),
   ('Complex cardiac care and cardiac arrest', 'Neurological emergencies', 'Week 7 midterm; prioritize the care of a supplied patient after cardiac arrest.'),
   ('Diabetic ketoacidosis and hyperosmolar hyperglycemic state', 'Trauma and burns', 'Plan the fluid, insulin and potassium monitoring for a supplied patient in diabetic ketoacidosis.'),
   ('Multiple organ dysfunction', 'End-of-life care and family support in critical care', 'Plan family communication for a supplied critically ill patient.')],
  'Critical care simulation: work through a supplied (fictional) six-hour unfolding case of a patient who develops septic shock after surgery, with trend tables of vital signs and laboratory results; at each stage write the cues, hypotheses, priority actions with rationales, an SBAR report to the provider and an evaluation of the response.')

C('N11', 'Maternal-newborn nursing', 'X', ['N8'], ['C8', 'N6'],
  'Learn nursing care of families through pregnancy, birth and the newborn period: reproductive health, conception and fetal development; normal pregnancy and prenatal care; pregnancy complications; labor and birth and fetal heart rate monitoring; pain management and intrapartum complications; cesarean birth; the postpartum period and its complications; and the healthy newborn, newborn complications and breastfeeding, with family-centered, culturally responsive care.',
  'Maternal-newborn care is a distinct specialty with its own emergencies, and the NCLEX tests normal and high-risk pregnancy, birth and newborn care.',
  'Assesses and plans care for pregnant, laboring and postpartum patients and newborns, interprets basic fetal heart rate patterns, and recognizes obstetric and newborn emergencies.',
  MATNEW,
  [('Reproductive health, conception and fetal development', 'Normal pregnancy and prenatal care', 'Calculate an estimated date of birth and plan prenatal teaching for a supplied patient.'),
   ('Pregnancy complications: hypertensive disorders and diabetes', 'Bleeding in pregnancy and other complications', 'Recognize the cues of preeclampsia in a supplied case and the priority actions.'),
   ('Labor and birth', 'Fetal heart rate monitoring', 'Classify supplied fetal heart rate patterns and the nurse\'s response.'),
   ('Pain management in labor and intrapartum complications', 'Cesarean birth', 'Week 7 midterm; prioritize the care of a supplied patient with an intrapartum complication.'),
   ('The postpartum period', 'Postpartum complications', 'Recognize postpartum hemorrhage in a supplied case and choose the first actions.'),
   ('The newborn: assessment and care', 'Newborn complications and breastfeeding', 'Score a supplied Apgar and plan the care of a newborn with jaundice.')],
  'Family care plan: follow a supplied (fictional) family from a prenatal visit through labor, birth and the first postpartum day, including one complication; plan and prioritize care at each stage, interpret the supplied fetal heart rate description and newborn findings, and write discharge teaching for the parents.')

C('N12', 'Nursing care of children', 'X', ['N8', 'C8'], ['N7', 'N11'],
  'Learn nursing care of infants, children and adolescents and their families: growth, development and health promotion; family-centered and atraumatic care; pediatric assessment, safe medication administration and fluids; common respiratory, cardiovascular, gastrointestinal, renal, neurological, musculoskeletal, hematologic, oncologic and endocrine conditions; communicable diseases and the principles of immunization; and recognizing and reporting child maltreatment and pediatric emergencies.',
  'Children are not small adults: their physiology, development, dosing and family needs differ, and pediatric care is tested across the NCLEX.',
  'Adapts assessment and care to a child\'s developmental stage, recognizes deterioration in children, and plans family-centered care for common pediatric conditions.',
  LIFE,
  [('Growth, development and health promotion in childhood', 'Family-centered and atraumatic care', 'Plan age-appropriate preparation for a procedure for a supplied child.'),
   ('Pediatric assessment and vital signs', 'Safe medication administration and fluids in children', 'Check supplied pediatric practice orders against safe ranges and compute maintenance fluids.'),
   ('Respiratory conditions', 'Cardiovascular conditions', 'Recognize respiratory distress in a supplied child and choose the priority actions.'),
   ('Gastrointestinal conditions and dehydration', 'Renal and genitourinary conditions', 'Week 7 midterm; assess dehydration in a supplied child and plan rehydration care.'),
   ('Neurological and musculoskeletal conditions', 'Hematologic, oncologic and endocrine conditions', 'Plan care for a supplied child in sickle cell crisis.'),
   ('Communicable diseases and the principles of immunization', 'Child maltreatment and pediatric emergencies', 'Recognize supplied cues of possible maltreatment and describe the nurse\'s duty to report.')],
  'Pediatric case portfolio: for three supplied (fictional) children of different ages (an infant with bronchiolitis, a school-age child with type 1 diabetes and an adolescent after a sports injury), plan developmentally appropriate care, compute practice-order doses and fluids with safe-range checks, and write teaching for each child and family.',
  supplement=('There is no free pediatric nursing textbook of the same scope; use OpenStax Lifespan Development for growth and development, OpenStax Medical-Surgical Nursing for disease processes, and the CDC\'s free milestone materials.', [CDC_ACT, list(MEDSURG)]))

C('N13', 'Psychiatric-mental health nursing', 'X', ['N2', 'C3'], ['N6'],
  'Learn nursing care of people with mental health conditions: therapeutic communication and the nurse–patient relationship; legal and ethical issues in mental health care; anxiety, obsessive-compulsive and trauma-related disorders; depressive and bipolar disorders; schizophrenia spectrum disorders; personality and neurocognitive disorders; substance use disorders and withdrawal; eating disorders; suicide risk assessment and safety; crisis intervention and de-escalation; psychopharmacology; and community mental health care.',
  'Mental health conditions are common in every setting, and Psychosocial Integrity is an NCLEX category; therapeutic communication and safety assessment are core nursing skills.',
  'Uses therapeutic communication, assesses mental status and risk, plans safe care for people with major mental health conditions, and recognizes the adverse effects of psychiatric drugs.',
  PSYCH,
  [('Therapeutic communication and the nurse–patient relationship', 'Legal and ethical issues in mental health care', 'Rewrite supplied nontherapeutic responses and explain the patient\'s rights in a supplied admission.'),
   ('Anxiety and obsessive-compulsive disorders', 'Trauma and stress-related disorders', 'Plan care for a supplied patient with severe anxiety.'),
   ('Depressive disorders', 'Bipolar disorders', 'Recognize the cues in a supplied case and plan safety-focused care.'),
   ('Schizophrenia spectrum disorders', 'Psychopharmacology review', 'Week 7 midterm; recognize supplied adverse effects of antipsychotics and the nurse\'s response.'),
   ('Personality and neurocognitive disorders', 'Substance use disorders and withdrawal', 'Monitor a supplied patient for alcohol withdrawal with a scoring tool.'),
   ('Suicide risk assessment, crisis intervention and de-escalation', 'Eating disorders and community mental health care', 'Plan the safety care of a supplied patient at risk of suicide.')],
  'Mental health care plan: for a supplied (fictional) patient admitted with major depression and alcohol use disorder, write a mental status examination summary, a risk assessment and safety plan, therapeutic communication examples, a medication monitoring plan and a discharge plan with community resources.')

C('N14', 'Care of older adults and palliative care', 'X', ['N8'], ['C8', 'N6'],
  'Learn gerontological and palliative nursing: normal aging and comprehensive geriatric assessment; communication and health promotion with older adults; delirium, dementia and depression; falls, frailty and functional decline; polypharmacy and medication safety; elder mistreatment; transitions of care, long-term care and caregiving; the principles of palliative care and symptom management; and end-of-life care, grief and care after death.',
  'Older adults are a large and growing share of patients in every setting, and palliative and end-of-life care are essential nursing skills.',
  'Distinguishes normal aging from disease, prevents common geriatric syndromes, manages symptoms in serious illness, and supports patients and families at the end of life.',
  FUND,
  [('Normal aging and comprehensive geriatric assessment', 'Communication and health promotion with older adults', 'Distinguish normal aging from disease in supplied findings.'),
   ('Delirium, dementia and depression', 'Falls, frailty and functional decline', 'Tell delirium from dementia in a supplied case and plan prevention.'),
   ('Polypharmacy and medication safety in older adults', 'Elder mistreatment and legal issues', 'Review a supplied medication list for high-risk drugs and interactions.'),
   ('Transitions of care and long-term care', 'Chronic illness and caregiving', 'Week 7 midterm; plan a safe discharge for a supplied frail older adult.'),
   ('The principles of palliative care', 'Symptom management: pain, breathlessness, nausea and delirium', 'Plan symptom management for a supplied patient with advanced illness.'),
   ('End-of-life care and the dying process', 'Grief, bereavement and care after death', 'Plan care for a supplied actively dying patient and the family.')],
  'Geriatric and palliative care plan: for a supplied (fictional) 84-year-old with heart failure, mild dementia and repeated falls, complete a geriatric assessment summary, a medication review and a fall-prevention plan, then, as the illness advances, a palliative care plan with family communication and advance care planning.',
  supplement=('For older-adult health topics, use the National Institute on Aging\'s free health information.', [NIA]))

C('N15', 'Community and public health nursing', 'T', ['N2', 'C9'], ['C6'],
  'Learn nursing care of communities and populations: public health, population health and the levels of prevention; the social determinants of health and health equity; epidemiology for nurses; community assessment; health promotion and screening programs; communicable disease control and immunization programs; environmental and occupational health; vulnerable populations; home health, school and occupational nursing; disaster preparedness and emergency response; global health; and policy, advocacy and program evaluation.',
  'Health is shaped where people live and work; community and public health nurses prevent disease, respond to outbreaks and disasters and reduce inequities, and the NCLEX tests health promotion and disaster principles.',
  'Assesses a community\'s health needs from data, plans a prevention program with measurable objectives, explains outbreak control and disaster triage, and applies the levels of prevention.',
  POP,
  [('Public health, population health and the levels of prevention', 'Social determinants of health and health equity', 'Classify supplied interventions by level of prevention.'),
   ('Epidemiology for nurses', 'Community assessment', 'Compute incidence, prevalence and rates from supplied community data.'),
   ('Health promotion, teaching and screening programs', 'Communicable disease control and immunization programs', 'Plan an outbreak response for a supplied communicable disease.'),
   ('Environmental and occupational health', 'Vulnerable populations', 'Week 7 midterm; identify the environmental risks in a supplied community.'),
   ('Home health, school and occupational nursing', 'Disaster preparedness and emergency response', 'Triage supplied mass-casualty victims with a standard triage system.'),
   ('Global health', 'Policy, advocacy and program evaluation', 'Evaluate a supplied program\'s outcomes and propose improvements.')],
  'Community health program: using supplied (fictional) data for a town, complete a community assessment, choose the top-priority problem, and design a prevention program with measurable objectives, a simple budget and an evaluation plan.')

C('N16', 'Evidence-based practice and nursing research', 'T', ['C9', 'C10'], ['N2'],
  'Learn to find, appraise and use evidence: evidence-based practice and the research process; clinical questions in PICOT form and searching databases; quantitative, qualitative and mixed-methods designs; sampling, measurement, validity and reliability; reading the statistics in research reports; appraising evidence and levels of evidence; systematic reviews and practice guidelines; evidence-based practice models and implementation; quality improvement; and research ethics.',
  'Nursing practice should rest on the best evidence; nurses must judge research quality, apply guidelines and lead practice changes.',
  'Writes a PICOT question, finds and appraises relevant studies, interprets their results, and proposes an evidence-based practice change with an evaluation plan.',
  FUND,
  [('Evidence-based practice and the research process', 'Clinical questions in PICOT form and searching for evidence', 'Write a PICOT question for a supplied clinical problem and plan the search.'),
   ('Quantitative research designs', 'Qualitative and mixed-methods research', 'Identify the design of supplied study summaries.'),
   ('Sampling and measurement: validity and reliability', 'Reading the statistics in research reports', 'Interpret the statistics in a supplied results section.'),
   ('Appraising evidence and levels of evidence', 'Systematic reviews, meta-analyses and practice guidelines', 'Week 7 midterm; appraise a supplied study and rate its level of evidence.'),
   ('Evidence-based practice models and implementation', 'Quality improvement and its methods', 'Plan a Plan-Do-Study-Act cycle for a supplied unit problem.'),
   ('Research ethics and the protection of participants', 'Disseminating and sustaining practice change', 'Identify the ethical issues in a supplied study design.')],
  'Evidence-based practice proposal: for a supplied (fictional) unit problem such as catheter-associated urinary tract infections, write a PICOT question, summarize and appraise five supplied study abstracts, synthesize the evidence, and propose a practice change with an implementation and evaluation plan.',
  supplement=('For quality improvement and evidence-based practice in nursing management, use Open RN Nursing Management and Professional Concepts (free).', [list(MGMT)]))

C('N17', 'Leadership, management, quality and safety', 'E', ['N8'], ['N16', 'N1'],
  'Learn the leadership and management skills of the professional nurse: leadership and management theories; prioritization; delegation, assignment and supervision; teamwork, communication and conflict resolution; staffing, resource management and cost-effective care; quality improvement and patient safety, including error analysis, safety culture and just culture; informatics and health care technology; and leading change, advocacy and health policy.',
  'Management of Care is the largest NCLEX category, and new nurses immediately prioritize care for several patients, delegate to assistive personnel and contribute to quality and safety.',
  'Prioritizes care for a group of patients, delegates and assigns safely within scope, resolves team conflicts constructively, and analyzes errors with a systems approach.',
  MGMT,
  [('Leadership and management theories', 'Prioritization frameworks', 'Prioritize a supplied group of four patients and justify the order.'),
   ('Delegation and assignment', 'Supervising and evaluating delegated care', 'Decide what can be delegated to supplied team members and how to supervise it.'),
   ('Teamwork and communication', 'Conflict resolution and incivility', 'Resolve a supplied team conflict with a structured approach.'),
   ('Staffing, scheduling and resource management', 'Budgets and cost-effective care', 'Week 7 midterm; make the assignments for a supplied unit at the start of a shift.'),
   ('Quality improvement and patient safety', 'Error analysis, safety culture and just culture', 'Analyze a supplied event with a root cause analysis.'),
   ('Informatics and health care technology', 'Leading change, advocacy and health policy', 'Propose a supplied unit change and plan how to lead it.')],
  'Charge nurse simulation: for a supplied (fictional) 24-bed unit at the start of a night shift, make assignments for registered nurses, licensed practical nurses and assistive personnel, prioritize the first hour, handle three unfolding events (a deteriorating patient, a staff call-out and a medication error), and write the safety report and a quality improvement proposal.')

C('N18', 'Clinical judgment and prioritization', 'X', ['N9', 'N11', 'N12', 'N13'], ['N10', 'N17'],
  'Develop clinical judgment explicitly with the NCSBN Clinical Judgment Measurement Model (recognize cues, analyze cues, prioritize hypotheses, generate solutions, take action and evaluate outcomes), practiced in unfolding case studies across adult, critical care, maternal-newborn, pediatric, mental health and community settings, with priority-setting frameworks and the Next Generation NCLEX item formats.',
  'The NCLEX now measures clinical judgment directly, and safe practice depends on noticing what matters, interpreting it correctly and acting in time.',
  'Works through an unseen unfolding case, identifying the relevant cues, the most likely problem, the priority actions and how to evaluate them, in the Next Generation NCLEX formats.',
  NGN,
  [('The Clinical Judgment Measurement Model', 'Recognizing cues', 'Identify the relevant and irrelevant cues in a supplied case.'),
   ('Analyzing cues', 'Prioritizing hypotheses', 'Rank the most likely problems in a supplied case and justify the ranking.'),
   ('Generating solutions', 'Taking action', 'Choose and sequence the actions for a supplied case.'),
   ('Evaluating outcomes', 'Priority frameworks: airway, breathing, circulation, safety and needs', 'Week 7 midterm; complete a supplied six-item case study.'),
   ('Cases in adult health and critical care', 'Cases in maternal-newborn and pediatric nursing', 'Complete supplied unfolding cases in these settings.'),
   ('Cases in mental health and community settings', 'Cases with several patients: prioritization and delegation', 'Prioritize a supplied group of patients in a multiple-patient case.')],
  'Case study author: write two original six-item unfolding case studies in the Next Generation NCLEX formats (one in adult health and one in a specialty setting), with a client record that changes over time, an answer key, a rationale for every option and the clinical judgment step each item measures; then work through a supplied case and compare your reasoning with the key.')

C('N19', 'Transition to professional practice', 'E', ['N10', 'N17', 'N18'], ['N14', 'N15', 'N16'],
  'Bring the program together and prepare for the first nursing job: organizing a full patient assignment; handoff communication and interprofessional collaboration; a simulated clinical immersion with deterioration, escalation and discharge; legal and ethical issues for new graduates; the licensure application and an NCLEX plan; the job search, résumé and interview; residency programs and the first year; resilience, self-care and preventing burnout; and lifelong learning and career paths.',
  'The move from student to nurse is demanding; a plan for licensure, an organized assignment and care for yourself make the first year safer for patients and for you.',
  'Manages a simulated full patient assignment safely, gives a complete handoff, and has a written licensure, NCLEX and professional development plan.',
  MGMT,
  [('From student to professional nurse', 'Organizing a full patient assignment', 'Build a time-organized plan for a supplied four-patient assignment.'),
   ('Handoff communication and interprofessional collaboration', 'Simulated clinical immersion: the first day', 'Give a structured handoff for supplied patients.'),
   ('Simulated clinical immersion: deterioration and escalation', 'Simulated clinical immersion: discharge and transitions', 'Escalate care for a supplied deteriorating patient and plan a discharge.'),
   ('Legal and ethical issues for new graduates', 'The licensure application and an NCLEX plan', 'Week 7 midterm; outline the licensure steps for a supplied state and a personal NCLEX study plan.'),
   ('The job search, résumé and interview', 'Residency programs and the first year of practice', 'Write a résumé and answer supplied interview questions with the STAR method.'),
   ('Resilience, self-care and preventing burnout', 'Lifelong learning, certification and career paths', 'Write a one-year professional development plan.')],
  'Capstone portfolio: complete a supplied (fictional) simulated 12-hour shift with four patients, including prioritization, medication calculations, documentation, a rapid response and handoffs; then write a reflective analysis, a licensure and NCLEX plan for your state and a professional development plan.')

# ---------------- licensure: the NCLEX-RN ----------------
C('P1', 'NCLEX-RN review I: safe and effective care, health promotion and psychosocial integrity', 'X', ['N17', 'N18'], ['N13', 'N15'],
  'Review for the NCLEX-RN across the first three Client Needs categories of the test plan: Management of Care (advocacy, legal and ethical practice, prioritization, delegation and assignment, consent, confidentiality, quality improvement and referrals); Safety and Infection Prevention and Control (error prevention, safe equipment, restraints, precautions and emergency response); Health Promotion and Maintenance (development across the lifespan, screening, pregnancy and newborn care, health promotion); and Psychosocial Integrity (coping, crisis, abuse, mental health conditions, substance use, therapeutic communication, culture, grief and end-of-life care).',
  'These categories make up much of the NCLEX-RN, and many of their questions turn on safety, priority and delegation decisions that reward structured review.',
  'Answers unseen NCLEX-style questions across these categories at a passing level and explains the reasoning for every option.',
  TESTPLAN,
  [('The NCLEX-RN: format, test plan and a study plan', 'Management of care: advocacy, legal and ethical practice', 'Build a study plan from a supplied diagnostic self-assessment.'),
   ('Management of care: prioritization, delegation and assignment', 'Management of care: consent, confidentiality, quality and referrals', 'Answer a supplied set of prioritization and delegation questions with rationales.'),
   ('Safety: error prevention, equipment and restraints', 'Infection prevention and control', 'Choose the precautions and safety measures for supplied patients.'),
   ('Emergency response, disasters and security', 'Health promotion: development across the lifespan and screening', 'Week 7 midterm; complete a timed mixed set of 50 questions.'),
   ('Health promotion: pregnancy, the newborn and family planning', 'Psychosocial integrity: coping, crisis, abuse and therapeutic communication', 'Answer a supplied set of psychosocial questions with rationales.'),
   ('Psychosocial integrity: mental health conditions and substance use', 'Psychosocial integrity: grief, end of life, culture and spirituality', 'Complete a timed mixed set and analyze your errors by category.')],
  'Category mastery plan: take the supplied diagnostic set, analyze every error by Client Needs category and clinical judgment step, write a remediation plan, and carry it out until a second unseen set reaches your target.')

C('P2', 'NCLEX-RN review II: physiological integrity', 'X', ['P1', 'N10'], ['N6', 'N7'],
  'Review the four Physiological Integrity subcategories of the test plan: Basic Care and Comfort (mobility, nutrition, elimination, hygiene, rest and nonpharmacological comfort); Pharmacological and Parenteral Therapies (expected and adverse effects, dosage calculation, blood products, central lines, parenteral nutrition and pain management); Reduction of Risk Potential (laboratory values, diagnostic tests, monitoring, complications of procedures and system-specific assessments); and Physiological Adaptation (alterations in body systems, fluid and electrolyte imbalances, hemodynamics, medical emergencies and unexpected responses to therapies).',
  'Physiological integrity is the largest part of the NCLEX-RN, and its questions require fast, accurate recall of drugs, laboratory values and the priorities of acute care.',
  'Answers unseen NCLEX-style questions in these subcategories at a passing level, with accurate calculations and sound priority reasoning.',
  TESTPLAN,
  [('Basic care and comfort', 'Pharmacology: expected and adverse effects by class', 'Answer a supplied basic care and pharmacology set with rationales.'),
   ('Pharmacology: high-alert drugs, blood products and parenteral therapies', 'Dosage calculation review', 'Compute a supplied set of doses and rates without error.'),
   ('Reduction of risk potential: laboratory values and diagnostic tests', 'Reduction of risk potential: monitoring and procedure complications', 'Interpret supplied laboratory results and choose the nursing action.'),
   ('Physiological adaptation: cardiovascular and respiratory', 'Physiological adaptation: fluids, electrolytes and acid–base', 'Week 7 midterm; complete a timed mixed set of 60 questions.'),
   ('Physiological adaptation: neurological, endocrine and renal', 'Physiological adaptation: gastrointestinal, hematologic and immune', 'Answer a supplied system-based set with rationales.'),
   ('Medical emergencies and unexpected responses to therapy', 'Integrated physiological review', 'Complete a timed mixed set and analyze your errors.')],
  'Physiological integrity remediation: build a personal review sheet of laboratory values, drug classes and priority actions from your error log, then complete two supplied unseen sets and report your progress by subcategory.')

C('P3', 'NCLEX-RN review III: Next Generation NCLEX case studies and full practice exams', 'X', ['P2', 'N18'], [],
  'Finish the review with the Next Generation NCLEX formats and full-length practice: how the computerized adaptive test works; strategies for each item type (multiple response, matrix, drop-down, bow-tie, highlight, trend and ordered response); unfolding case studies in every setting; timing, breaks and test-day logistics; managing test anxiety; and full-length practice exams with error analysis and remediation.',
  'Knowing the formats and building stamina under timed conditions let you show what you know on test day.',
  'Completes unseen case studies in every Next Generation format and a timed full-length practice set at a passing level, and has a final plan for test day.',
  NGN,
  [('How the computerized adaptive test works', 'Multiple response and matrix items', 'Complete a supplied set of multiple response and matrix items with rationales.'),
   ('Drop-down and ordered response items', 'Bow-tie, highlight and trend items', 'Complete a supplied set of bow-tie, highlight and trend items.'),
   ('Unfolding case studies: adult health', 'Unfolding case studies: maternal-newborn and pediatric nursing', 'Complete supplied case studies and analyze each step.'),
   ('Unfolding case studies: mental health and community settings', 'Test-day logistics, timing and anxiety', 'Week 7 midterm; complete a timed practice block with case studies.'),
   ('Full-length practice exam 1', 'Error analysis and targeted remediation', 'Analyze a supplied practice exam\'s errors by category and item type.'),
   ('Full-length practice exam 2', 'Final review and the plan for test day', 'Write your test-day plan and the schedule for your final week.')],
  'Final readiness check: complete two supplied full-length practice sets under timed conditions, analyze your errors by Client Needs category, clinical judgment step and item type, remediate, and write a final readiness statement with your test-day plan.',
  supplement=('Read the current NCLEX test plan and candidate information on nclex.com and ncsbn.org; your state board of nursing decides eligibility.', [list(TESTPLAN)]))

# ---------------- write ----------------
_ORDER = {k: i for i, (k, _, _) in enumerate(STAGES)}
_NUM = lambda c: int(''.join(ch for ch in c['code'][1:] if ch.isdigit()) or 0)
COURSES.sort(key=lambda c: (_ORDER[c['stage']], _NUM(c)))
for c in COURSES:
    assert c['units'][-1]['weeks'] == [13, 14], c['code']
codes = [c['code'] for c in COURSES]
assert len(codes) == len(set(codes)), codes
for c in COURSES:
    for r in c['req'] + c['soft']:
        assert r in codes, (c['code'], r)
json.dump(COURSES, open(f'{ROOT}/work/courses_raw.json', 'w'), indent=1, ensure_ascii=False)
json.dump({'stages': [{'key': k, 'name': n, 'blurb': b} for k, n, b in STAGES], 'hours': HOURS, 'finalMin': FINAL_MIN},
          open(f'{ROOT}/work/meta.json', 'w'), indent=1, ensure_ascii=False)
from collections import Counter
print(len(COURSES), 'courses;', sum(1 for c in COURSES if c.get('reusedFrom')), 'reused;', dict(Counter(c['stage'] for c in COURSES)),
      dict(Counter(c['profile'] for c in COURSES if not c.get('reusedFrom'))))
print('dropped prerequisites (not in this school):', dropped)
