"""The Public Health Learning Foundation curriculum: kindergarten through an undergraduate degree in public health and the
MPH core to the CPH exam (the Certified in Public Health examination), with an epidemiology track strong enough for
doctoral study. K-12 is shared with the Psychology and Neuroscience Learning Foundations; the degree reuses biology and
chemistry from Medicine, microbiology, nutrition and health statistics from Nursing, data science and causal inference
from AI, calculus, linear algebra and probability from Mathematics, health economics from Economics, and two graduate
statistics courses from Psychology: same lessons, renumbered.
Writes work/courses_raw.json (writer-facing) and work/meta.json (site-facing extras)."""
import json, copy

ROOT = '/home/claude/publichealth'
KIT = '/home/claude/learning-foundation-kit/schools'
SRC = {s: {c['code']: c for c in json.load(open(f'{KIT}/{s}/work/courses_raw.json'))}
       for s in ('psychology', 'med', 'nursing', 'ai', 'math', 'econ')}

STAGES = [
    ('K', 'Elementary school (K–5)', 'Numbers, reading and writing, science, the world around us and first programs, learned with a grown-up close by.'),
    ('J', 'Middle school (6–8)', 'Ratios to algebra, reading and writing, life and physical science, history and first programs in Python.'),
    ('H', 'High school (9–12)', 'Algebra through calculus and statistics, biology and the other sciences, English and history, and Python for data.'),
    ('C', 'Public health degree', 'The science of population health for an undergraduate: biology, chemistry and microbiology, statistics and epidemiology, health behavior and society, environmental and global health, health systems and policy, research methods, data science in Python, and the mathematics that graduate epidemiology needs.'),
    ('M', 'MPH core', 'The master of public health core: biostatistics and epidemiologic methods in Python, surveillance and data dashboards, outbreak investigation with an outbreak simulator, chronic disease and injury prevention, population health and health equity, program planning and evaluation, leadership and management, policy, law and ethics, communication and community engagement, and an applied practice capstone.'),
    ('E', 'Epidemiology doctoral preparation', 'The methods of a PhD in epidemiology: advanced design and bias analysis, causal inference, regression, generalized linear, survival and multilevel models in Python, infectious disease modeling, clinical and social epidemiology, and a research apprenticeship toward qualifying exams.'),
    ('P', 'Certification: the CPH exam', 'Review for the Certified in Public Health examination, organized by its ten domains, with scenario sets and full-length practice exams.'),
]
LEVEL = {'K': 'elementary', 'J': 'middle', 'H': 'high', 'C': 'college', 'M': 'graduate', 'E': 'graduate', 'P': 'professional'}
FINAL_MIN = {'elementary': 30, 'middle': 45, 'high': 60, 'college': 120, 'graduate': 150, 'professional': 180}
HOURS = {'elementary': '2–3', 'middle': '3–4', 'high': '4–6', 'college': '8–12', 'graduate': '10–14', 'professional': '10–14'}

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


# ---------------- reused courses: (school, old code, new code, public health reason) ----------------
REUSE = [
    ('psychology', 'K1', 'K1', 'Counting and number sense are where every count of cases and every rate begins.'),
    ('psychology', 'K2', 'K2', 'Place value, multiplication and fractions are the arithmetic behind every rate and percentage.'),
    ('psychology', 'K3', 'K3', 'Multi-digit operations, fractions and decimals complete the arithmetic that statistics depends on.'),
    ('psychology', 'K4', 'K4', 'Reading opens every book, report and health notice.'),
    ('psychology', 'K5', 'K5', 'Clear reading and writing let you follow directions and explain what you observed.'),
    ('psychology', 'K6', 'K6', 'Explaining your reasons in writing is the first step toward clear reports and health messages.'),
    ('psychology', 'K7', 'K7', 'Science teaches careful observation, the habit behind every investigation of illness.'),
    ('psychology', 'K8', 'K8', 'Life, matter and energy build the habits of evidence and checking.'),
    ('psychology', 'K9', 'K9', 'Communities and how people live together are the first look at the populations public health serves.'),
    ('psychology', 'K10', 'K10', 'Instructions, patterns and algorithms are the first steps toward analyzing data with a computer.'),
    ('psychology', 'K11', 'K11', 'First programs in Python start the path to analyzing health data yourself.'),
    ('psychology', 'J1', 'J1', 'Ratios, rates and rational numbers are the language of incidence, prevalence and risk.'),
    ('psychology', 'J2', 'J2', 'Proportions, equations and probability prepare you for samples, chance and risk.'),
    ('psychology', 'J3', 'J3', 'Pre-algebra and functions prepare you for the formulas of statistics and epidemiology.'),
    ('psychology', 'J4', 'J4', 'Reading and writing well underlies every report, brief and course that follows.'),
    ('psychology', 'J5', 'J5', 'Cells, body systems, heredity and ecology are the biology beneath health and disease.'),
    ('psychology', 'J6', 'J6', 'Physical science builds the habit of measuring carefully and checking units.'),
    ('psychology', 'J7', 'J7', 'Earth and space science explains the air, water and climate that environmental health studies.'),
    ('psychology', 'J8', 'J8', 'History and geography show how places and societies shape the health of their people.'),
    ('psychology', 'J9', 'J9', 'Variables, decisions, loops and functions in Python are the tools for analyzing data.'),
    ('psychology', 'H1', 'H1', 'Algebra and functions are the tools for every formula and model in biostatistics.'),
    ('psychology', 'H2', 'H2', 'Geometry trains the careful, step-by-step reasoning that good arguments need.'),
    ('psychology', 'H3', 'H3', 'Trigonometry and vectors complete the precalculus path.'),
    ('psychology', 'H4', 'H4', 'Precalculus brings exponential and logarithmic functions, the shapes of epidemic growth and decay.'),
    ('psychology', 'H5', 'H5', 'Calculus is the language of rates of change and of the models behind epidemics and statistics.'),
    ('psychology', 'H6', 'H6', 'Statistics and probability are the foundation of every survey, trial and surveillance report.'),
    ('psychology', 'H7', 'H7', 'Biology explains the body, the microbes and the genes that health depends on.'),
    ('psychology', 'H8', 'H8', 'Chemistry explains pollutants, toxins, drugs and the chemistry of the environment.'),
    ('psychology', 'H9', 'H9', 'Physics explains radiation, noise, heat and the forces behind injuries.'),
    ('psychology', 'H10', 'H10', 'Literature and composition build the reading and writing every public health professional uses.'),
    ('psychology', 'H11', 'H11', 'Rhetoric, research and professional writing prepare you for reports, briefs and grant proposals.'),
    ('psychology', 'H12', 'H12', 'U.S. history and government explain the laws and institutions behind public health.'),
    ('psychology', 'H13', 'H13', 'World history and geography show the range of places and peoples that global health serves.'),
    ('psychology', 'H14', 'H14', 'Python for data, algorithms and simulations prepares you for biostatistics and outbreak models in code.'),
    ('med', 'C1', 'C2', 'Cells, genes and metabolism are the biology beneath infection, chronic disease and toxic exposure.'),
    ('med', 'C2', 'C3', 'Evolution and physiology explain how bodies work, how pathogens change and how populations adapt.'),
    ('med', 'C3', 'C4', 'Chemistry is the basis of toxicology, environmental health and the measurement of exposures.'),
    ('nursing', 'C6', 'C5', 'Microbes, the chain of infection, immunity and vaccines are the science of infectious disease control.'),
    ('nursing', 'C7', 'C6', 'Diet is one of the largest drivers of chronic disease, and food insecurity is a public health problem in its own right.'),
    ('nursing', 'C9', 'C7', 'Statistics for the health sciences, with risk, odds and diagnostic accuracy, is the first biostatistics course.'),
    ('ai', 'C14', 'C14', 'Reading, cleaning, joining and charting tables in Python is the daily work of public health data.'),
    ('math', 'C1', 'C15', 'Integration and series are the mathematics behind survival models and epidemic models.'),
    ('math', 'C3', 'C16', 'Vectors and matrices are the language of regression and of models with many groups.'),
    ('math', 'C7', 'C17', 'Probability and statistical inference are the theory beneath every method of biostatistics and epidemiology.'),
    ('econ', 'C22', 'M11', 'Insurance, provider incentives, cost-effectiveness and health taxes are the economics behind health policy decisions.'),
    ('ai', 'C22', 'M12', 'Experiments, causal graphs, propensity scores, difference-in-differences and regression discontinuity are how programs and policies are evaluated.'),
    ('psychology', 'G1', 'E3', 'Multiple regression, interactions, diagnostics and the general linear model in Python are the base of every advanced epidemiologic model.'),
    ('psychology', 'G2', 'E6', 'Multilevel models, missing data and multiple imputation, and meta-analysis are standard tools of doctoral epidemiology.'),
]
NEWCODE = {(s, old): new for s, old, new, _ in REUSE}
REQ_OVERRIDE = {  # reused courses whose source prerequisites are not in this school under the same codes
    'C2': (['H7', 'H8'], []),
    'C3': (['C2'], []),
    'C4': (['H8', 'H1'], []),
    'C5': (['C2'], ['C4']),
    'C6': (['C2'], ['C3']),
    'C7': (['H1'], ['H6']),
    'C14': (['H14', 'C7'], []),
    'C15': (['H5'], ['H4']),
    'C16': (['H4'], ['C15']),
    'C17': (['C15'], ['C7', 'H14']),
    'M11': (['C12', 'C7'], ['M1']),
    'M12': (['M1'], ['C14', 'M2']),
    'E3': (['M1'], ['C16', 'C17']),
    'E6': (['E3'], ['E4']),
}
ELECTIVE = {'C6', 'M11'}

dropped = []
for s, old, new, why in REUSE:
    t = copy.deepcopy(SRC[s][old])
    t['code'] = new
    t['stage'], t['level'] = new[0], LEVEL[new[0]]
    t['why'] = why
    t['reusedFrom'] = f'{s}:{old}'
    t['elective'] = new in ELECTIVE
    t.setdefault('supplement', None)
    t.setdefault('readingScope', None)
    t.setdefault('readingNote', None)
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

# ---------------- free readings (each found online on Dec 15, 2026) ----------------
PHN = ('OpenStax Population Health for Nurses (free; its public health chapters suit any reader)', 'https://openstax.org/books/population-health/pages/preface')
POE = ('CDC, Principles of Epidemiology in Public Health Practice, 3rd edition (free, archived online)', 'https://archive.cdc.gov/www_cdc_gov/csels/dsepd/ss1978/index.html')
FEM = ('The CDC Field Epidemiology Manual (free online)', 'https://www.cdc.gov/field-epi-manual/php/about/index.html')
WHATIF = ('Causal Inference: What If, by Miguel Hernán and James Robins (free PDF from the authors\' site)', 'https://miguelhernan.org/whatifbook')
GLMN = ('Germán Rodríguez, lecture notes on generalized linear models (free online)', 'https://grodri.github.io/glms/notes')
SURV = ('Germán Rodríguez, survival analysis course materials (free online)', 'https://grodri.github.io/survival')
IMB = ('Introducing Mathematical Biology by Alex Best, University of Sheffield (free open textbook; chapters on epidemics)', 'https://sheffield.pressbooks.pub/introducingmathematicalbiology/')
CSDH = ('WHO Commission on Social Determinants of Health, Closing the Gap in a Generation (2008; free)', 'https://www.who.int/publications/i/item/9789241563703')
CERC = ('CDC Crisis and Emergency Risk Communication (CERC) Manual (free)', 'https://www.cdc.gov/cerc/php/cerc-manual/index.html')
DCP3 = ('Disease Control Priorities, 3rd edition, Volume 9: Improving Health and Reducing Poverty (World Bank; free)', 'https://openknowledge.worldbank.org/handle/10986/28877')
COCH = ('Cochrane Handbook for Systematic Reviews of Interventions (free online)', 'https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current')
KFF = ('KFF, Health Policy 101 (free)', 'https://www.kff.org/health-policy-101/')
PEF = ('CDC Program Evaluation Framework, 2024 (MMWR Recommendations and Reports; free)', 'https://www.cdc.gov/mmwr/volumes/73/rr/rr7306a1.htm')
CTB = ('The Community Tool Box, University of Kansas (free)', 'https://ctb.ku.edu/en/table-of-contents/overview/model-for-community-change-and-improvement')
CONSORT = ('CONSORT 2025 statement: updated guideline for reporting randomised trials (free)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11996237/')
SURVEIL = ('CDC, Updated Guidelines for Evaluating Public Health Surveillance Systems (MMWR, 2001; free)', 'https://www.cdc.gov/mmwr/preview/mmwrhtml/rr5013a1.htm')
WILKE = ('Fundamentals of Data Visualization by Claus O. Wilke (free online book)', 'https://clauswilke.com/dataviz/')
SSR = ('Social Science Research: Principles, Methods, and Practices by Anol Bhattacherjee (free open textbook)', 'https://digitalcommons.usf.edu/oa_textbooks/3/')
OIB = ('Introductory Statistics for the Life and Biomedical Sciences, from OpenIntro (free)', 'https://www.openintro.org/book/biostat')
TAAG = ('National Cancer Institute, Theory at a Glance: A Guide for Health Promotion Practice, 2nd edition (free)', 'https://cancercontrol.cancer.gov/sites/default/files/2020-06/theory.pdf')
PDTHE = ('WHO, Preventing Disease through Healthy Environments (2016; free)', 'https://www.who.int/publications/i/item/9789241565196')
PHLA = ('Public Health Law Academy, from ChangeLab Solutions and CDC (free)', 'https://www.changelabsolutions.org/phla/explore-public-health-law')
NUFF = ('Nuffield Council on Bioethics, Public Health: Ethical Issues (2007; free)', 'https://nuffieldbioethics.org/project/public-health')
CCI = ('CDC Clear Communication Index (free)', 'https://www.cdc.gov/ccindex/tool')
MAPP = ('NACCHO, MAPP 2.0 User\'s Handbook for community health assessment and improvement (free)', 'https://stacks.cdc.gov/view/cdc/149739')
WHS = ('WHO, World Health Statistics (free annual report)', 'https://www.who.int/publications/i/item/9789240110496')
STROBE = ('The STROBE checklist for reporting observational studies (EQUATOR Network; free)', 'https://resources.equator-network.org/reporting-guidelines/strobe/strobe-checklist.html')
CPH = ('NBPHE: the CPH content outline (free)', 'https://www.nbphe.org/certified-in-public-health/cph-content-outline/')
CPHSTUDY = ('NBPHE: CPH study resources and free practice exams', 'https://www.nbphe.org/certified-in-public-health/study-resources/')
CPH_SUPP = ('Read the current CPH content outline, candidate handbook and study resources from NBPHE; eligibility, fees and policies change, so check them before you register.', [list(CPH), list(CPHSTUDY)])

# ---------------- the public health degree ----------------
C('C1', 'Introduction to public health', 'T', [], ['H6', 'H7'],
  'Survey the field that keeps populations healthy: what public health is and how it differs from medicine, its history and great achievements, how a population\'s health is measured, the determinants of health, prevention at three levels, infectious and chronic disease, injury, environmental and global health, the public health system with its core functions and the 10 Essential Public Health Services, law, policy and ethics, and careers in the field.',
  'Every later course builds on this map of the field. It teaches the population perspective, asking what keeps whole communities healthy and how we would know, which is what separates public health from caring for one patient at a time.',
  'Explains the core functions and essential services of public health, describes a population\'s health with basic rates, distinguishes the levels of prevention, and analyzes a supplied public health problem by its determinants and possible interventions.',
  PHN,
  [('What public health is: populations, prevention and the public health approach', 'A history of public health: sanitation, vaccines and the great achievements', 'Contrast a supplied clinical case with the population view of the same problem.'),
   ('Measuring a population\'s health: counts, rates, life expectancy and burden of disease', 'Determinants of health: biology, behavior, environment, social and economic conditions, and health care', 'Compute and compare supplied crude rates and map the determinants of a supplied health problem.'),
   ('Prevention: primary, secondary and tertiary; high-risk and population strategies', 'Infectious disease control: transmission, vaccination and outbreak response', 'Classify supplied interventions by level of prevention and by strategy.'),
   ('Chronic disease, injury and mental health in populations', 'Environmental and occupational health', 'Week 7 midterm; analyze a supplied chronic disease problem and its prevention options.'),
   ('The public health system: agencies, core functions and the 10 Essential Public Health Services', 'Law, policy and ethics in public health', 'Map a supplied local problem to the essential services and the agencies responsible.'),
   ('Global health and health equity', 'Careers in public health and thinking like a public health professional', 'Write a one-page brief on a supplied public health problem for a community audience.')],
  'Write a public health problem profile for a fictional county: describe the burden of one supplied health problem with rates and trends from supplied data, map its determinants, identify who is most affected, propose two interventions at different levels of prevention with the evidence for each, name the agencies and partners involved, and finish with a one-page plain-language summary for residents.')

C('C8', 'Introduction to epidemiology', 'T', ['C7'], ['C1'],
  'Learn the basic science of public health: the epidemiologic approach and its history, measures of disease frequency (counts, proportions, rates, incidence and prevalence), mortality and age adjustment, descriptive epidemiology by person, place and time, public health surveillance, observational study designs (ecological, cross-sectional, case-control and cohort), experimental studies, measures of association (risk ratio, rate ratio, odds ratio, risk difference and attributable risk), a first look at bias and confounding, screening and diagnostic tests, causation, and the steps of an outbreak investigation.',
  'Epidemiology is how public health knows what it knows: who gets sick, where, when and why. Every MPH course and the CPH exam\'s data and disease prevention domains build on these measures and designs.',
  'Computes and interprets incidence, prevalence, rates, risk ratios and odds ratios from supplied data, matches a question to a study design, recognizes obvious bias and confounding, and reads a short epidemiologic report critically.',
  POE,
  [('The epidemiologic approach: history, uses and core vocabulary', 'Counts, ratios, proportions and rates', 'Compute and interpret supplied counts, ratios, proportions and rates.'),
   ('Incidence and prevalence', 'Mortality, years of life lost and age adjustment', 'Compute incidence, prevalence and age-adjusted rates for supplied populations.'),
   ('Descriptive epidemiology: person, place and time', 'Public health surveillance', 'Describe a supplied surveillance data set by person, place and time and draw an epidemic curve.'),
   ('Observational designs: ecological, cross-sectional, case-control and cohort studies', 'Experimental studies: randomized and community trials', 'Week 7 midterm; choose and justify designs for supplied research questions.'),
   ('Measures of association: risk ratio, rate ratio, odds ratio and risk difference', 'Attributable risk, and bias and confounding: a first look', 'Compute measures of association from supplied two-by-two tables and identify possible bias and confounding.'),
   ('Screening and diagnostic tests: sensitivity, specificity and predictive values', 'Causation and the steps of an outbreak investigation', 'Evaluate a supplied screening test and work a supplied outbreak to a likely source.')],
  'Investigate a fictional foodborne outbreak from a supplied line list: write a case definition, draw the epidemic curve, describe the cases by person and place, form hypotheses, analyze a supplied cohort of attendees with attack rates and risk ratios, identify the likely source, and write a two-page outbreak report with recommendations.')

C('C9', 'Health, behavior and society', 'T', ['C1'], ['H6'],
  'Study the social and behavioral sciences of public health: why people do what they do about their health, the social, economic and cultural conditions that shape health, the major theories of health behavior (the health belief model, the theory of planned behavior, social cognitive theory, the transtheoretical model, diffusion of innovations and the social-ecological model), social support and networks, stress and coping, socioeconomic position, discrimination, culture and stigma, behavioral economics and choice architecture, and how theory guides interventions.',
  'Many of the leading causes of death are tied to behavior and to the conditions people live in; interventions that ignore why people act as they do, or the structures around them, usually fail.',
  'Applies the main health behavior theories to a supplied problem, explains how social and economic conditions shape health, and chooses theory-based intervention strategies at more than one level of the social-ecological model.',
  TAAG,
  [('Behavior, society and health: why both matter', 'The social-ecological model', 'Map a supplied health behavior across the levels of the social-ecological model.'),
   ('The health belief model', 'The theory of planned behavior and the reasoned action approach', 'Analyze supplied survey items and interview quotes with the two models.'),
   ('Social cognitive theory and self-efficacy', 'The transtheoretical model and stages of change', 'Design theory-based messages for supplied people at different stages.'),
   ('Social support, social networks and social capital', 'Stress, coping and health', 'Week 7 midterm; analyze a supplied community case with network and stress concepts.'),
   ('Socioeconomic position, discrimination and health', 'Culture, stigma and health behavior', 'Explain a supplied health gap with socioeconomic, structural and cultural factors.'),
   ('Behavioral economics, defaults and choice architecture', 'Diffusion of innovations and community-level change', 'Choose and justify theory-based strategies for a supplied program at several levels.')],
  'Design a theory-based intervention for a supplied health behavior in a fictional community: describe the behavior and its determinants at each level of the social-ecological model, choose one individual-level and one community- or policy-level theory and justify them, write intervention components and messages that follow from the theories, and name the measures that would show whether the theories\' constructs changed.')

C('C10', 'Environmental and occupational health', 'T', ['C4', 'C8'], ['C3'],
  'Learn how the places where people live and work affect health: hazards and exposure pathways, toxicology and dose-response, exposure assessment and environmental epidemiology, risk assessment and risk management, outdoor and indoor air, water, sanitation and hygiene, food safety, chemical hazards such as lead and pesticides, climate change, heat and the built environment, occupational hazards and the hierarchy of controls, radiation and noise, environmental justice, and how agencies set and enforce standards.',
  'A large share of the global burden of disease comes from unsafe air, water, food, work and housing; controlling these exposures is among public health\'s oldest and most effective work, and environmental hazards are part of the CPH exam\'s disease and injury prevention domain.',
  'Explains exposure pathways, computes a simple dose and hazard quotient from supplied data, interprets dose-response and risk estimates, and recommends controls for a supplied environmental or workplace hazard.',
  PDTHE,
  [('Environmental health: hazards, exposure pathways and the burden of disease', 'Toxicology: dose, response and susceptibility', 'Trace exposure pathways and compute doses for supplied scenarios.'),
   ('Exposure assessment and environmental epidemiology', 'Risk assessment and risk management', 'Carry out a simplified risk assessment from supplied exposure and toxicity data.'),
   ('Air quality: outdoor and indoor air pollution', 'Water, sanitation and hygiene', 'Interpret supplied air-quality and drinking-water data against health-based guidelines.'),
   ('Food safety and foodborne disease', 'Chemical hazards: lead, pesticides and persistent pollutants', 'Week 7 midterm; analyze a supplied lead-exposure problem in a community.'),
   ('Climate change, heat and health; the built environment', 'Occupational health: hazards, surveillance and the hierarchy of controls', 'Recommend controls for supplied workplace hazards using the hierarchy of controls.'),
   ('Radiation, noise and emerging hazards', 'Environmental justice, regulation and standards', 'Write a short brief on a supplied environmental justice concern with the evidence and the regulatory options.')],
  'Write an environmental health assessment of a fictional neighborhood from supplied data (air monitoring, water testing, housing age, a nearby facility and heat-related emergency visits): identify the main hazards and exposure pathways, estimate risks with the methods of the course, weigh who is most exposed, and recommend actions for residents, the health department and regulators.')

C('C11', 'Global health', 'T', ['C1'], ['C8', 'C9'],
  'Study health across the world: how global health is measured (mortality, life expectancy, disability-adjusted life years and the Global Burden of Disease), the demographic and epidemiologic transitions, poverty, education, gender and conflict as determinants, maternal, newborn and child health, nutrition, HIV, tuberculosis, malaria and neglected tropical diseases, vaccines and eradication, noncommunicable diseases and injuries worldwide, health systems and universal health coverage, the institutions of global health (WHO, the International Health Regulations, funders and partnerships), humanitarian emergencies, One Health and the ethics of global health work.',
  'Disease does not respect borders, and many of the largest gains in human health have come from global efforts; public health professionals need to understand the global burden, its causes and the institutions that respond.',
  'Interprets global health indicators and burden-of-disease measures, explains the transitions shaping global health, and evaluates a supplied global health intervention for effectiveness, cost-effectiveness, equity and feasibility.',
  DCP3,
  [('What global health is: history, actors and goals', 'Measuring global health: mortality, life expectancy, DALYs and the Global Burden of Disease', 'Compute and compare supplied DALYs and life-expectancy measures.'),
   ('The demographic and epidemiologic transitions', 'Determinants of global health: poverty, education, gender and conflict', 'Explain supplied population pyramids and cause-of-death patterns with the transitions.'),
   ('Maternal, newborn and child health', 'Nutrition: undernutrition, micronutrients and the double burden', 'Interpret supplied maternal and child health indicators and choose interventions.'),
   ('HIV, tuberculosis and malaria', 'Neglected tropical diseases, vaccines and eradication', 'Week 7 midterm; evaluate a supplied disease-control program.'),
   ('Noncommunicable diseases and injuries worldwide', 'Health systems and universal health coverage', 'Compare supplied health system indicators across countries.'),
   ('Global health institutions: WHO, the International Health Regulations, funders and partnerships', 'Humanitarian emergencies, One Health and the ethics of global health work', 'Write a brief on a supplied cross-border health threat and the international response.')],
  'Prepare a country health profile for a fictional low- or middle-income country from supplied data: its burden of disease and trends, the stage of its transitions, its health system and financing, and its largest avoidable losses; then propose and defend two priority interventions with evidence on effectiveness, cost-effectiveness and equity, and a realistic plan for financing and delivery.',
  supplement=('WHO\'s annual World Health Statistics report gives current indicators for every country.', [list(WHS)]))

C('C12', 'Health systems and health policy', 'T', ['C1'], ['C9'],
  'Learn how health care and public health systems are organized, financed and governed: health system goals and performance, models of health systems around the world, how the United States finances care (private insurance, Medicare, Medicaid and the Affordable Care Act), providers and the delivery of care, cost, access and quality, the governmental public health system at federal, state, tribal and local levels, how health policy is made, the basics of policy analysis, and how systems change.',
  'Public health professionals work inside systems they did not design: knowing who pays, who decides and how policy is made is what turns evidence into action, and comparing health care, public health and regulatory systems is a core MPH competency.',
  'Compares health systems on access, cost, quality and equity, explains how the United States finances care and organizes public health, and traces a supplied policy through the policy process.',
  KFF,
  [('Health systems: goals, functions and performance', 'Models of health systems around the world', 'Compare supplied systems on coverage, spending and outcomes.'),
   ('Paying for care: insurance, risk pooling and the U.S. financing mix', 'Medicare, Medicaid and the Affordable Care Act', 'Trace how supplied people in different circumstances get coverage.'),
   ('Providers, hospitals and the delivery of care', 'Cost, access and quality', 'Interpret supplied quality and access measures for a health system.'),
   ('The governmental public health system: federal, state, tribal and local', 'Public health and health care: prevention, population health and integration', 'Week 7 midterm; map the agencies and partners for a supplied public health problem.'),
   ('How health policy is made: agenda setting, legislation, regulation and the courts', 'Interest groups, evidence and politics in health policy', 'Trace a supplied policy through each stage of the policy process.'),
   ('Policy analysis: criteria, options and trade-offs', 'Reform: what systems change and why', 'Write a short policy analysis of supplied options against stated criteria.')],
  'Write a policy brief for a fictional state legislator on a supplied health system problem (for example, rural hospital closures or gaps in coverage): describe the problem with supplied data, explain the system features behind it, analyze three policy options against effectiveness, cost, equity and feasibility, recommend one, and present the trade-offs honestly for readers who may disagree.')

C('C13', 'Research methods in public health', 'L', ['C7', 'C8'], ['C9'],
  'Learn to design and carry out public health research: research questions and hypotheses, research ethics and the IRB, measurement, reliability and validity, survey design and question wording, probability and nonprobability sampling, sample size, secondary data from public data sets and registries, qualitative methods (interviews, focus groups and observation) and qualitative analysis, mixed methods, community-engaged and participatory research, systematic reviews, data management, and writing a research proposal.',
  'Every program, policy and recommendation rests on data someone collected; knowing how good research is designed, and how it goes wrong, lets you produce trustworthy evidence and judge the evidence of others.',
  'Writes a researchable question with a matching design, builds and critiques a short questionnaire, chooses a sampling plan and sample size, codes supplied qualitative data, and writes a research proposal.',
  SSR,
  [('From problems to research questions and hypotheses', 'Research ethics: the Belmont Report, the Common Rule and the IRB', 'Write questions and hypotheses for supplied problems and identify the ethical issues in a supplied protocol.'),
   ('Measurement: concepts, indicators, reliability and validity', 'Survey design: questionnaires and question wording', 'Critique and rewrite a supplied questionnaire.'),
   ('Sampling: probability and nonprobability samples', 'Sample size and power', 'Choose sampling plans and compute sample sizes for supplied surveys.'),
   ('Secondary data: public data sets, registries and records', 'Qualitative methods: interviews, focus groups and observation', 'Week 7 midterm; write an interview guide for a supplied topic.'),
   ('Qualitative analysis: coding and themes', 'Mixed methods and community-engaged research', 'Code supplied interview excerpts and build themes.'),
   ('Systematic reviews and evidence synthesis', 'Data management and writing a research proposal', 'Write the methods section for a supplied study idea.')],
  'Write a complete research proposal for a fictional health department question (for example, why eligible families do not use a nutrition program): background, aims, design, sampling and sample size, measures including a short questionnaire, a qualitative component with an interview guide, an analysis plan, ethics and consent, community engagement, limitations and a timeline.')

# ---------------- the MPH core ----------------
C('M1', 'Biostatistics for public health', 'P', ['C7', 'C14'], ['C17'],
  'Learn the biostatistics of public health practice and research in Python, with a fresh, computer-generated problem in every practice session: describing data and distributions, probability with the binomial and Poisson distributions, sampling distributions and confidence intervals, hypothesis tests and their errors, comparing means with t-tests and analysis of variance, comparing proportions with chi-square and exact tests, confidence intervals for risk ratios and odds ratios, rates and person-time, correlation and linear regression, multiple regression and confounding, logistic regression, nonparametric methods, sample size and power, and the honest reporting of results.',
  'Biostatistics is half of the evidence base of public health: every surveillance report, trial and evaluation uses these methods, and the MPH competencies and the CPH exam\'s data domain require you to analyze data and interpret results correctly.',
  'Chooses, runs and interprets the right analysis for a supplied public health question in Python, reports estimates with confidence intervals, and explains what a p-value does and does not mean.',
  OIB,
  [('Data, variables and distributions in Python', 'Probability: the binomial and Poisson distributions', 'Describe supplied data in Python and compute binomial and Poisson probabilities.'),
   ('Sampling distributions and confidence intervals', 'Hypothesis tests, p-values and errors', 'Build confidence intervals and run tests for supplied samples in Python.'),
   ('Comparing means: t-tests and analysis of variance', 'Comparing proportions: contingency tables, chi-square and exact tests', 'Compare supplied groups on means and on proportions.'),
   ('Risk ratios, odds ratios and their confidence intervals', 'Rates, person-time and comparing rates', 'Week 7 midterm; analyze supplied cohort and case-control tables with confidence intervals.'),
   ('Correlation and simple linear regression', 'Multiple linear regression and confounding', 'Fit and interpret regression models for supplied data in Python.'),
   ('Logistic regression', 'Nonparametric methods, sample size, power and reporting', 'Fit a logistic regression to supplied data and compute the sample size for a planned study.')],
  'Analyze a supplied public health survey data set in Python: describe the sample, answer three supplied questions with the appropriate methods (a comparison of proportions with a risk ratio and its confidence interval, a regression with adjustment for a confounder, and a logistic regression), check assumptions, and write a short results section with tables, figure descriptions and an honest statement of limitations.')

C('M2', 'Epidemiologic methods', 'T', ['C8', 'M1'], ['C13'],
  'Master the methods of epidemiologic research at the MPH level: causal thinking and causal models, measures of occurrence with person-time, measures of association and impact, cohort studies, case-control studies and what their odds ratios estimate, cross-sectional and ecological studies, randomized trials, random error and precision, selection bias, information bias and misclassification, confounding and its control by restriction, matching, stratification with the Mantel-Haenszel method and regression, effect modification and interaction, screening, and the critical appraisal of studies.',
  'Epidemiologic methods are how public health turns data into defensible claims about cause; applying them is the first MPH foundational competency, and they run through the CPH exam\'s data and disease prevention domains.',
  'Designs a study to answer a supplied question, computes and interprets measures of association and impact with stratified analyses, identifies and where possible corrects bias and confounding, and appraises a published-style study critically.',
  POE,
  [('Causation in epidemiology: counterfactuals, causal pies and Hill\'s considerations', 'Measures of occurrence: risk, rate, person-time and prevalence', 'Compute measures of occurrence from supplied cohort data with person-time.'),
   ('Measures of association and impact: ratios, differences and attributable fractions', 'Cohort studies: design, follow-up and analysis', 'Analyze a supplied cohort study with risk and rate measures and attributable fractions.'),
   ('Case-control studies: choosing controls and what the odds ratio estimates', 'Cross-sectional, ecological and other designs', 'Choose controls for supplied case-control questions and interpret their odds ratios.'),
   ('Randomized trials in epidemiology', 'Random error: precision, confidence intervals and p-values', 'Week 7 midterm; appraise a supplied trial report.'),
   ('Selection bias and information bias', 'Confounding: identification and control by restriction, matching and stratification', 'Compute crude and Mantel-Haenszel adjusted estimates for supplied stratified data.'),
   ('Effect modification and interaction', 'Screening and the critical appraisal of epidemiologic studies', 'Assess effect modification in supplied data and appraise a supplied observational study.')],
  'Critically appraise and reanalyze a fictional cohort study from its supplied report and data tables: restate the question and design, recompute the main measures with confidence intervals, carry out a stratified analysis for a suspected confounder and an effect modifier, assess selection and information bias, judge whether the causal conclusion is warranted, and write a two-page structured critique with a recommendation for a better study.',
  supplement=('Use the STROBE checklist to appraise and to report observational studies.', [list(STROBE)]))

C('M3', 'Public health surveillance, data and informatics', 'P', ['C8', 'C14'], ['M1'],
  'Learn how public health collects, manages, analyzes and presents data for action, in Python and with the in-page data dashboards: surveillance systems and their attributes, notifiable disease reporting and case definitions, vital statistics, surveys and registries, syndromic, laboratory and wastewater surveillance, data quality and cleaning, record linkage and deduplication, standardized rates and small numbers, detecting aberrations and outbreaks, data visualization and dashboards, geographic information, privacy and data governance, and health information systems and interoperability.',
  'Data, analytics and informatics is one of the two largest domains of the CPH exam and the backbone of modern public health practice: a health department that cannot collect and read its data cannot act.',
  'Evaluates a supplied surveillance system against its attributes, cleans and links supplied records, computes standardized rates and detects aberrations in supplied surveillance data, and builds an honest dashboard view for a stated decision.',
  SURVEIL,
  [('Public health surveillance: purposes, types and attributes', 'Notifiable disease reporting and case definitions', 'Classify supplied reports by a case definition and evaluate a supplied surveillance system.'),
   ('Vital statistics, surveys and registries', 'Syndromic, laboratory and wastewater surveillance', 'Compare supplied data sources for a stated surveillance question.'),
   ('Data quality, cleaning and documentation in Python', 'Record linkage and deduplication', 'Clean and deduplicate a supplied line list in Python.'),
   ('Standardized rates and small numbers', 'Detecting aberrations and outbreaks in surveillance data', 'Week 7 midterm; compute standardized rates and flag aberrations in supplied surveillance series.'),
   ('Data visualization for public health', 'Dashboards and geographic information', 'Build a dashboard view for a supplied decision with the in-page dashboard and explain each choice.'),
   ('Privacy, data governance and data-sharing agreements', 'Health information systems, interoperability and informatics', 'Write a data-sharing plan for a supplied partnership.')],
  'Build a surveillance report for a fictional county from supplied weekly case reports, emergency department visits and population counts: clean and deduplicate the line list in Python, compute crude and age-standardized rates, detect unusual increases with a stated method, design a dashboard view for the health officer, and write a two-page report that states what the data can and cannot support, with a data-quality appendix.',
  supplement=('For charts and dashboards that read honestly, see Fundamentals of Data Visualization.', [list(WILKE)]))

C('M4', 'Infectious disease epidemiology and outbreak investigation', 'S', ['M2', 'C5'], ['M3'],
  'Learn to prevent and control infectious diseases in populations, with the in-page outbreak simulator and step-by-step outbreak case studies: the chain of infection and modes of transmission, natural history and the incubation, latent and infectious periods, the serial interval, the basic and effective reproduction numbers, herd immunity, vaccination programs and vaccine effectiveness, the steps of an outbreak investigation, field cohort and case-control studies, foodborne, waterborne, respiratory, sexually transmitted, bloodborne and vector-borne infections, health care-associated infections and antimicrobial resistance, contact tracing, isolation, quarantine and community mitigation, and emergency preparedness and response.',
  'Infectious diseases remain a leading threat to populations; investigating and controlling outbreaks is core work for health department epidemiologists, and infectious disease and emergency management are part of the CPH exam\'s disease and injury prevention domain.',
  'Works a supplied outbreak from verification to control measures, computes attack rates, vaccine effectiveness and herd immunity thresholds, uses the outbreak simulator to compare control strategies, and writes recommendations a health officer could act on.',
  FEM,
  [('The chain of infection and modes of transmission', 'Natural history: incubation and infectious periods and the serial interval', 'Estimate exposure windows and intervals from supplied case data.'),
   ('The reproduction number and epidemic growth', 'Herd immunity, vaccination programs and vaccine effectiveness', 'Explore the reproduction number in the outbreak simulator, and compute herd immunity thresholds and vaccine effectiveness from supplied data.'),
   ('The steps of an outbreak investigation: from verification to hypotheses', 'Analytic studies in the field: cohort and case-control studies', 'Work the first steps of a supplied outbreak case study.'),
   ('Foodborne and waterborne outbreaks', 'Respiratory infections, influenza and pandemics', 'Week 7 midterm; analyze a supplied foodborne outbreak with attack rates and odds ratios.'),
   ('Sexually transmitted, bloodborne and vector-borne infections', 'Health care-associated infections and antimicrobial resistance', 'Choose control measures for supplied outbreaks in different settings.'),
   ('Contact tracing, isolation, quarantine and community mitigation', 'Emergency preparedness and response', 'Compare control strategies for a supplied respiratory outbreak in the simulator and write recommendations.')],
  'Lead a full simulated outbreak investigation from supplied materials that unfold step by step: verify the outbreak and the diagnosis, write a case definition, find cases and draw the epidemic curve, generate hypotheses, analyze a supplied case-control study, identify the source, use the outbreak simulator to compare two control strategies, and write the final report and a press statement.')

C('M5', 'Chronic disease, injury and mental health: epidemiology and prevention', 'T', ['M2'], ['C9', 'C6'],
  'Study the conditions that cause most deaths and disability and how to prevent them: the burden of noncommunicable disease, the shared risk factors (tobacco, diet, physical activity and alcohol), cardiovascular disease, diabetes and obesity, cancer, screening programs and their benefits and harms, chronic respiratory disease and tobacco control, the policy toolkit, unintentional injury and the Haddon matrix, road traffic safety, violence prevention, mental health and substance use in populations, and public health approaches to overdose prevention and suicide prevention.',
  'Noncommunicable diseases and injuries account for most of the global burden of disease; their risk factors are common, preventable and unequally distributed, and their prevention is much of the CPH exam\'s disease and injury prevention domain.',
  'Describes the epidemiology and risk factors of the major chronic diseases and injuries, computes population attributable fractions from supplied data, evaluates a screening program, and recommends an evidence-based mix of individual and population interventions.',
  PHN,
  [('The burden of chronic disease and the epidemiologic transition', 'Shared risk factors: tobacco, diet, physical activity and alcohol', 'Compute population attributable fractions for supplied risk factors.'),
   ('Cardiovascular disease and its prevention', 'Diabetes and obesity', 'Compare high-risk and population strategies with supplied cardiovascular data.'),
   ('Cancer epidemiology and prevention', 'Screening programs: principles, benefits and harms', 'Evaluate a supplied screening program with lead time and overdiagnosis in mind.'),
   ('Chronic respiratory disease and tobacco control', 'The policy toolkit: taxes, smoke-free laws and marketing rules', 'Week 7 midterm; evaluate supplied tobacco-control data and policies.'),
   ('Unintentional injury: the Haddon matrix and road traffic safety', 'Violence prevention as a public health problem', 'Build a Haddon matrix for a supplied injury problem.'),
   ('Mental health and substance use in populations', 'Overdose prevention and suicide prevention: public health approaches', 'Recommend a population strategy for a supplied overdose or mental health problem.')],
  'Write a chronic disease and injury prevention plan for a fictional county from supplied data: rank the leading causes of death and disability, estimate population attributable fractions for the main risk factors, identify the groups most affected, choose a mix of three evidence-based interventions across individual, community and policy levels, and specify the indicators that will show progress.')

C('M6', 'Population health and health equity', 'T', ['C9', 'M2'], ['C12'],
  'Learn how health is distributed across populations and why it differs: the determinants of population health and models of their causes, measuring health differences with absolute and relative measures and indices, data for equity and data gaps, socioeconomic position, structural factors including racism, discrimination and segregation, place, neighborhoods and rural health, gender, disability and the life course, community needs and assets assessment, engaging communities in assessment and planning, and the policies and programs that reduce avoidable differences in health.',
  'Avoidable differences in health between groups are among the largest and most persistent problems in public health; measuring and addressing them is an MPH foundational competency, and health outcomes and population perspectives is a domain of the CPH exam.',
  'Measures differences in health with absolute and relative measures from supplied data, explains their causes with population health models, carries out a community needs and assets assessment, and evaluates whether a supplied policy or program narrows differences.',
  CSDH,
  [('Population health: what makes populations healthy', 'Determinants of health and models of their causes', 'Map the determinants of a supplied health outcome across levels.'),
   ('Measuring health differences: rates, ratios, differences and indices', 'Data for equity: stratification, small groups and data gaps', 'Compute absolute and relative measures of difference for supplied data.'),
   ('Socioeconomic position and health', 'Structural factors: racism, discrimination and segregation', 'Analyze a supplied difference in health with socioeconomic and structural explanations.'),
   ('Place, neighborhoods and rural health', 'Gender, disability and health across the life course', 'Week 7 midterm; analyze supplied neighborhood data.'),
   ('Community needs and assets assessment', 'Engaging communities in assessment and planning', 'Carry out a needs and assets assessment from supplied community data.'),
   ('Policies and programs that narrow differences in health', 'Evaluating the equity impact of policies and programs', 'Assess the equity impact of a supplied policy.')],
  'Write a health equity assessment for a fictional city on one supplied outcome (for example, preterm birth or asthma emergency visits): measure the differences between groups and places with absolute and relative measures, explain their causes with the frameworks of the course, report what residents said in supplied community input, and recommend and defend two actions with an assessment of the equity impact of each.')

C('M7', 'Program planning and evaluation', 'E', ['M2', 'C13'], ['C9', 'M6'],
  'Learn to plan, implement and evaluate public health programs: needs assessment and priority setting, logic models and theories of change, goals and SMART objectives, choosing and adapting evidence-based interventions, implementation planning, fidelity and implementation science, the CDC Program Evaluation Framework, formative, process, outcome and impact evaluation, evaluation designs and indicators, qualitative and mixed-methods evaluation, economic evaluation, and reporting and using findings.',
  'Program planning and evaluation is one of the larger CPH exam domains and the daily work of health departments and community organizations: good intentions become measurable results only when a program is planned and evaluated with care.',
  'Builds a logic model and SMART objectives for a supplied problem, chooses and adapts an evidence-based intervention, designs an evaluation with indicators and data sources, and interprets supplied evaluation results honestly.',
  PEF,
  [('From needs assessment to priorities', 'Logic models and theories of change', 'Build a logic model for a supplied program.'),
   ('Goals and SMART objectives', 'Choosing and adapting evidence-based interventions', 'Write SMART objectives and choose an intervention for a supplied problem.'),
   ('Implementation planning: work plans, timelines and resources', 'Implementation science: fidelity, adaptation and reach', 'Write an implementation plan and a fidelity checklist for a supplied program.'),
   ('The CDC Program Evaluation Framework', 'Formative and process evaluation', 'Week 7 midterm; design a process evaluation for a supplied program.'),
   ('Outcome and impact evaluation: designs and indicators', 'Qualitative and mixed-methods evaluation', 'Choose an evaluation design and indicators for supplied outcomes.'),
   ('Economic evaluation: cost, cost-effectiveness and return on investment', 'Reporting and using evaluation findings', 'Interpret supplied evaluation results and write recommendations.')],
  'Write a complete program plan and evaluation plan for a fictional health department program on a supplied problem: a needs assessment summary, logic model, SMART objectives, the evidence-based intervention and its adaptation, an implementation plan with a budget outline, and an evaluation plan with questions, design, indicators, data sources, analysis and a plan for sharing results with the community.',
  supplement=('The Community Tool Box has practical chapters on assessment, planning, intervention and evaluation.', [list(CTB)]))

C('M8', 'Leadership, management and budgeting in public health', 'E', ['C12'], ['M7'],
  'Learn to lead and manage public health organizations: leadership theories, styles and values, vision, mission and strategic planning, building and leading teams, motivation, performance standards and feedback, conflict, negotiation and mediation, leading change, building and monitoring budgets, grants, contracts and sustainability, quality improvement with Plan-Do-Study-Act cycles and other tools, performance management and accreditation, community health assessments and improvement plans, workforce development, ethical leadership and leading in a crisis.',
  'Leadership and program and resource management together make up almost a fifth of the CPH exam, and public health goals are reached through organizations that someone must lead, staff and finance.',
  'Builds and monitors a program budget, writes a section of a grant proposal, applies quality improvement tools to a supplied problem, plans and leads a change, and resolves a supplied team conflict with negotiation principles.',
  CTB,
  [('Leadership in public health: theories, styles and values', 'Vision, mission and strategic planning', 'Write a vision, mission and strategic priorities for a supplied health department.'),
   ('Building and leading teams', 'Motivation, performance standards and feedback', 'Write performance standards and feedback for a supplied team.'),
   ('Conflict, negotiation and mediation', 'Leading change in organizations', 'Plan a negotiation and a change process for supplied scenarios.'),
   ('Budgets: building, monitoring and variance analysis', 'Funding: grants, contracts and sustainability', 'Week 7 midterm; build a program budget and analyze supplied variances.'),
   ('Quality improvement: Plan-Do-Study-Act and other tools', 'Performance management and accreditation', 'Work a supplied quality improvement case with a fishbone diagram and a PDSA cycle.'),
   ('Community health assessment and improvement plans', 'Workforce development, ethics and leading in a crisis', 'Draft improvement plan objectives from a supplied community health assessment.')],
  'Write a management plan for launching a fictional health department program: the strategic rationale, an organizational chart and staffing plan, a twelve-month budget with justification, a grant proposal summary, a quality improvement plan with performance measures, a change management and communication plan for staff, and a risk register.',
  supplement=('NACCHO\'s MAPP 2.0 handbook describes how communities carry out health assessments and improvement plans.', [list(MAPP)]))

C('M9', 'Health policy, law and ethics', 'E', ['C12'], ['M6'],
  'Learn how law, policy and ethics shape public health, through policy case studies: the legal foundations of public health (police powers, federalism and the Constitution), individual rights and their limits, statutes, regulations, agencies and courts, emergency powers, isolation and quarantine, privacy law including HIPAA and its public health provisions, international health law and the International Health Regulations, the policy-making process, policy analysis with explicit criteria, advocacy and coalitions, health impact assessment and evaluating policies for health and equity, and public health ethics: frameworks, liberty and coercion, research and data ethics, and ethics in emergencies.',
  'Law and ethics and policy and advocacy are both CPH exam domains, and the policy-making process is a core MPH competency: many of public health\'s major achievements, from vaccination to seat belts, were secured through law and policy.',
  'Analyzes the legal authority and limits for a supplied public health action, applies a public health ethics framework to a supplied dilemma, analyzes policy options with explicit criteria, and writes advocacy material that stays accurate and respectful of disagreement.',
  PHLA,
  [('Law and public health: police powers, federalism and the Constitution', 'Individual rights and their limits: from Jacobson v. Massachusetts to today', 'Analyze the legal basis and limits of supplied public health actions.'),
   ('Statutes, regulations, agencies and courts', 'Emergency powers, isolation and quarantine', 'Trace the legal authority for a supplied emergency response.'),
   ('Privacy and data: HIPAA, public health exceptions and data ethics', 'International health law: the International Health Regulations and global governance', 'Decide what data may be shared in supplied scenarios.'),
   ('The policy-making process and windows of opportunity', 'Policy analysis: criteria, options and evidence', 'Week 7 midterm; analyze a supplied policy proposal with explicit criteria.'),
   ('Advocacy, coalitions and communicating with decision makers', 'Health impact assessment and evaluating policies for health and equity', 'Write a policy brief and a health impact assessment summary for a supplied proposal.'),
   ('Public health ethics: frameworks and principles', 'Ethical dilemmas: liberty, coercion, research and emergencies', 'Analyze a supplied ethical dilemma with two frameworks.')],
  'Write a policy and ethics portfolio on a supplied public health proposal (for example, a tax on sugar-sweetened beverages, a school vaccination requirement or a plan for spending opioid-settlement funds): the legal authority and constraints, a policy analysis of three options against stated criteria, a health impact and equity assessment, an ethics analysis with two frameworks that takes the strongest objections seriously, and a two-page brief for decision makers.',
  supplement=('The Nuffield Council\'s report sets out the stewardship model and the intervention ladder used in public health ethics.', [list(NUFF)]))

C('M10', 'Communication and community engagement', 'E', ['C9'], ['M7'],
  'Learn to communicate public health information and to work with communities and partners: audiences, purposes and channels, health literacy, numeracy and plain language, risk communication and uncertainty, crisis and emergency risk communication, social marketing and campaign design, media, social media and misinformation, culturally responsive and inclusive communication, presenting data and writing for decision makers, community engagement principles and models, coalitions and cross-sector partnerships, facilitation and group process, and evaluating communication and partnerships.',
  'Communication and community engagement and partnerships together make up more than a fifth of the CPH exam, and evidence changes nothing until the right people hear it, trust it and act on it together.',
  'Writes plain-language and risk messages for a supplied audience and checks them against the CDC Clear Communication Index, plans crisis communication for a supplied emergency, designs a social marketing campaign, and builds and evaluates a community partnership.',
  CERC,
  [('Communication for public health: audiences, purposes and channels', 'Health literacy, numeracy and plain language', 'Rewrite a supplied health notice in plain language and score it with the Clear Communication Index.'),
   ('Risk communication: hazard, outrage and uncertainty', 'Crisis and emergency risk communication', 'Write the first crisis messages for a supplied emergency.'),
   ('Social marketing and campaign design', 'Media, social media and misinformation', 'Write a campaign brief for a supplied behavior.'),
   ('Culturally responsive and inclusive communication', 'Presenting data and writing for decision makers', 'Week 7 midterm; write a one-page data brief for supplied findings.'),
   ('Community engagement: principles and models', 'Coalitions and cross-sector partnerships', 'Plan community engagement for a supplied initiative.'),
   ('Facilitation, consensus and group process', 'Evaluating communication and partnerships', 'Design an evaluation of a supplied coalition.')],
  'Plan communication and community engagement for a fictional health department initiative from supplied materials: an audience analysis, key messages tested against the Clear Communication Index, a crisis communication plan for a foreseeable problem, a social marketing campaign brief, a partnership map with roles, and an evaluation plan for both the communication and the partnership.',
  supplement=('Score your own materials with CDC\'s Clear Communication Index.', [list(CCI)]))

C('M13', 'Applied practice and integrative learning experience', 'E', ['M2', 'M7'], ['M8', 'M9', 'M10'],
  'Bring the MPH together in a simulated practicum and capstone: competencies, practice sites and learning agreements, professionalism, supervision and reflection, practice tasks for a fictional health department (a community health assessment, data products, a program evaluation, policy work and communication products), working with partners and community members, and an integrative learning experience that produces a high-quality written product drawing on several competencies, presented to stakeholders.',
  'Accredited MPH programs require an applied practice experience and an integrative learning experience; this course rehearses both with realistic products that show you can apply the competencies, not just describe them.',
  'Produces practice-ready public health products (an assessment summary, an analysis, a program or policy recommendation and communication materials) and an integrative capstone report that a practicum preceptor would accept with small changes.',
  MAPP,
  [('The practicum: competencies, sites and learning agreements', 'Professionalism, supervision and reflection in practice', 'Write a learning agreement for a supplied practicum site.'),
   ('Community health assessment in practice', 'Data products for a health department', 'Complete a supplied community health assessment task.'),
   ('Program evaluation in practice', 'Policy work in practice', 'Complete a supplied program evaluation task.'),
   ('Communication products: fact sheets, briefs and presentations', 'Working with partners and community members', 'Week 7 midterm; produce communication products for a supplied finding.'),
   ('The integrative learning experience: choosing and framing the project', 'Methods, analysis and synthesis across competencies', 'Write the plan for your integrative project.'),
   ('Writing the capstone report', 'Presenting to stakeholders and planning your career', 'Present your capstone findings in a supplied format.')],
  'Complete an integrative capstone for a fictional health department: frame a supplied public health problem, analyze supplied quantitative and qualitative data, recommend a program or policy response with an evaluation plan, and deliver a written report, an executive summary for decision makers and a plain-language community fact sheet, with a reflection that maps your work to the MPH foundational competencies.',
  supplement=('The Community Tool Box has practical chapters for each kind of practice task.', [list(CTB)]))

# ---------------- epidemiology doctoral preparation ----------------
C('E1', 'Advanced epidemiologic methods: design, bias and bias analysis', 'T', ['M2', 'M1'], ['C17'],
  'Master the methods that doctoral epidemiology builds on: effects as contrasts of potential outcomes and the relations among measures of effect, cohort designs with person-time and time-varying exposure, case-control sampling (cumulative, density and case-cohort sampling, nested case-control studies) and what each odds ratio estimates, matching and the analysis of matched data, selection bias as collider stratification, measurement error and misclassification, confounding and standardization, effect measure modification and interaction on additive and multiplicative scales, quantitative bias analysis (simple, multidimensional and probabilistic), and an introduction to mediation.',
  'Doctoral qualifying exams and published epidemiology assume this precision about what a design estimates and how bias works, and quantitative bias analysis is now expected in serious observational research.',
  'States precisely what a supplied design estimates, analyzes matched and stratified data, quantifies the effect of misclassification and unmeasured confounding with bias analysis, and distinguishes effect modification from interaction on both scales.',
  WHATIF,
  [('Effects as contrasts of potential outcomes; measures of effect and their relations', 'Cohort designs: open and closed cohorts, person-time and time-varying exposure', 'Compute risks, rates and their relations from supplied cohort data with time-varying exposure.'),
   ('Case-control sampling: cumulative, density and case-cohort designs', 'Nested case-control studies and what each odds ratio estimates', 'State what supplied case-control designs estimate and compute their odds ratios.'),
   ('Matching in cohort and case-control studies', 'Analyzing matched data: matched pairs and conditional methods', 'Analyze supplied matched-pair data with the matched odds ratio.'),
   ('Selection bias and collider stratification', 'Measurement error and misclassification', 'Week 7 midterm; correct supplied tables for misclassification.'),
   ('Confounding: definitions, identification and standardization', 'Effect measure modification and interaction on additive and multiplicative scales', 'Compute standardized estimates and measures of interaction for supplied data.'),
   ('Quantitative bias analysis: simple, multidimensional and probabilistic', 'An introduction to mediation', 'Run a bias analysis for unmeasured confounding on a supplied result.')],
  'Carry out a full quantitative bias analysis of a fictional published case-control study from its supplied tables: state precisely what the design estimates, recompute the main and stratified estimates, correct for exposure misclassification, selection bias and an unmeasured confounder with justified bias parameters (simple and probabilistic, in Python), and write a methods-style report on how much the conclusion depends on each bias.')

C('E2', 'Causal inference in epidemiology', 'P', ['E1', 'M12'], ['E3'],
  'Learn modern causal inference for epidemiology in Python: potential outcomes and the conditions for identification (exchangeability, positivity and consistency), causal diagrams and d-separation, confounding, selection and measurement bias as structures, adjustment sets and the backdoor criterion, standardization and the parametric g-formula, inverse probability weighting and marginal structural models, propensity scores and doubly robust estimation, time-varying treatments and treatment-confounder feedback, target trial emulation, instrumental variables, mediation analysis, and sensitivity analysis.',
  'Causal inference is the core methodological language of current epidemiologic research and of doctoral qualifying exams; many important questions in public health must be answered from observational data, and these methods are how that is done defensibly.',
  'Draws and analyzes a causal diagram to choose an adjustment set, estimates causal effects in Python by standardization, inverse probability weighting and a doubly robust method, designs a target trial emulation for a supplied question, and judges the assumptions behind each estimate.',
  WHATIF,
  [('Potential outcomes, causal effects and the randomized experiment', 'Identifiability: exchangeability, positivity and consistency', 'Compute causal effects from supplied potential-outcome tables and identify violated conditions.'),
   ('Causal diagrams and d-separation', 'Confounding, selection bias and measurement bias as structures', 'Analyze supplied causal diagrams and classify the biases they show.'),
   ('Adjustment sets and the backdoor criterion', 'Standardization and the parametric g-formula', 'Choose adjustment sets for supplied diagrams and estimate effects by standardization in Python.'),
   ('Inverse probability weighting and marginal structural models', 'Propensity scores and doubly robust estimation', 'Week 7 midterm; estimate a supplied effect by weighting and by a doubly robust method in Python.'),
   ('Time-varying treatments and treatment-confounder feedback', 'Target trial emulation', 'Specify the protocol of a target trial for a supplied observational question.'),
   ('Instrumental variables and mediation analysis', 'Sensitivity analysis and the limits of causal inference', 'Compute E-values and bounds for supplied results.')],
  'Answer a causal question from a supplied fictional cohort data set in Python: specify the target trial, draw the causal diagram and justify the adjustment set, estimate the effect by outcome regression with standardization, inverse probability weighting and a doubly robust estimator with bootstrap confidence intervals, check positivity and covariate balance, run a sensitivity analysis for unmeasured confounding, and write a report that states the assumptions in plain language.')

C('E4', 'Generalized linear models for health data', 'P', ['E3'], ['C17'],
  'Learn the regression models of epidemiology and biostatistics in Python: the generalized linear model and maximum likelihood, fitting by iteratively reweighted least squares, logistic regression and its interpretation, model building with confounding, interaction and nonlinearity, logistic regression for case-control data and conditional logistic regression for matched data, models for risk ratios and risk differences (log-binomial and modified Poisson), Poisson and negative binomial regression for counts and rates with offsets, ordinal and multinomial outcomes, goodness of fit, diagnostics, discrimination and calibration, generalized estimating equations for correlated data, and the reporting of regression results.',
  'These models are how epidemiologists estimate adjusted associations for binary, count and rate outcomes; doctoral coursework and qualifying exams assume you can fit, interpret and critique them.',
  'Chooses the right generalized linear model for a supplied outcome and design, fits it by maximum likelihood in Python, interprets coefficients as odds, risk or rate ratios with confidence intervals, checks fit and calibration, and handles matched and clustered data.',
  GLMN,
  [('The generalized linear model: random component, link and maximum likelihood', 'Fitting GLMs by iteratively reweighted least squares in Python', 'Fit a supplied GLM by iteratively reweighted least squares in Python.'),
   ('Logistic regression: odds ratios, coding and interpretation', 'Model building: confounding, interaction and nonlinearity', 'Fit and interpret logistic models with interaction for supplied data.'),
   ('Logistic regression for case-control data and conditional logistic regression', 'Risk ratios and risk differences: log-binomial and modified Poisson models', 'Estimate adjusted risk ratios for supplied cohort data.'),
   ('Poisson regression for counts and rates with offsets', 'Overdispersion and negative binomial models', 'Week 7 midterm; model supplied rate data with offsets and check for overdispersion.'),
   ('Ordinal and multinomial outcomes', 'Goodness of fit, diagnostics, discrimination and calibration', 'Assess fit, discrimination and calibration of a supplied model.'),
   ('Correlated data: generalized estimating equations', 'Reporting regression models', 'Fit a GEE to supplied clustered data and write a results paragraph.')],
  'Analyze a supplied fictional cohort study of a binary and a count outcome in Python: fit and compare logistic, log-binomial or modified Poisson, and Poisson or negative binomial models with person-time offsets, assess confounding and interaction, check fit and calibration, account for clustering by site with generalized estimating equations, and write a results section with a table of adjusted estimates and a paragraph on which model answers the question best and why.')

C('E5', 'Survival analysis', 'P', ['E4'], ['C17'],
  'Learn to analyze time-to-event data in Python: survival, hazard and cumulative hazard functions, censoring and truncation, life tables and the Kaplan-Meier estimator, confidence intervals and the log-rank test, parametric models (exponential and Weibull), piecewise exponential models and their link to Poisson regression, the Cox proportional hazards model and partial likelihood, interpreting hazard ratios and adjusted survival curves, checking proportional hazards, time-varying covariates and immortal time bias, competing risks and cumulative incidence, recurrent events, and the reporting of survival analyses.',
  'Cohort studies and trials in epidemiology usually ask how long until an event; survival methods are a standard part of doctoral training and of the published literature.',
  'Estimates and compares survival curves for supplied data in Python, fits and interprets Cox models with time-varying covariates, checks proportional hazards, and analyzes competing risks correctly.',
  SURV,
  [('Time-to-event data: survival, hazard and cumulative hazard', 'Censoring, truncation and person-time', 'Compute survival and hazard quantities from supplied follow-up data.'),
   ('Life tables and the Kaplan-Meier estimator', 'Confidence intervals and comparing curves: the log-rank test', 'Estimate and compare supplied survival curves in Python.'),
   ('Parametric models: exponential and Weibull', 'Piecewise exponential models and Poisson regression', 'Fit parametric survival models to supplied data.'),
   ('The Cox proportional hazards model and partial likelihood', 'Interpreting hazard ratios and adjusted survival curves', 'Week 7 midterm; fit and interpret a Cox model for supplied data.'),
   ('Checking proportional hazards', 'Time-varying covariates and immortal time bias', 'Set up supplied data with a time-varying exposure and avoid immortal time bias.'),
   ('Competing risks and cumulative incidence', 'Recurrent events and reporting survival analyses', 'Estimate cumulative incidence in the presence of a supplied competing risk.')],
  'Analyze a supplied fictional cohort with time-to-event outcomes in Python: describe follow-up and censoring, estimate and compare Kaplan-Meier curves, fit a Cox model with confounders and a time-varying exposure, check proportional hazards, analyze a competing risk with cumulative incidence, and write a results section with figures described in words and an honest limitations paragraph.')

C('E7', 'Infectious disease dynamics and modeling', 'P', ['M4', 'C15'], ['C16', 'E4'],
  'Learn mathematical and computational models of infectious disease transmission in Python and with the in-page outbreak simulator: why and how to model, the SIR model as differential equations and its numerical solution, the basic reproduction number and the final size relation, herd immunity and critical vaccination coverage, SEIR and SIS models, demography and waning immunity, endemic equilibria and oscillations, age structure and contact matrices, stochastic models and the probability of extinction, estimating growth rates, serial intervals and the time-varying reproduction number, fitting models to data, network and agent-based models, and modeling interventions, forecasts and their uncertainty.',
  'Models guide vaccination policy, outbreak response and pandemic planning, and doctoral training in infectious disease epidemiology expects you to build, fit and critique them.',
  'Builds and solves SIR-family models in Python, derives and estimates reproduction numbers from supplied data, models vaccination and other interventions with honest uncertainty, and critiques a supplied modeling study.',
  IMB,
  [('Why model: questions, assumptions and kinds of models', 'The SIR model as differential equations and its numerical solution', 'Solve a supplied SIR model numerically in Python and in the simulator.'),
   ('The basic reproduction number and the final size relation', 'Herd immunity and critical vaccination coverage', 'Compute reproduction numbers, final sizes and vaccination thresholds for supplied models.'),
   ('SEIR and SIS models, demography and waning immunity', 'Endemic equilibria and oscillations', 'Find the endemic equilibrium of a supplied model in Python.'),
   ('Heterogeneity: age structure and contact matrices', 'Stochastic models, extinction and early outbreaks', 'Week 7 midterm; simulate a supplied stochastic outbreak in Python and estimate the probability of a major outbreak.'),
   ('Estimating growth rates, serial intervals and the time-varying reproduction number', 'Fitting models to data', 'Estimate the growth rate and reproduction number from supplied incidence data.'),
   ('Network and agent-based models', 'Modeling interventions, forecasts and uncertainty', 'Compare intervention scenarios for a supplied outbreak with uncertainty ranges.')],
  'Model a fictional emerging respiratory outbreak from supplied case data in Python: estimate the growth rate and the reproduction number, build and calibrate an SEIR model, project the course of the outbreak with uncertainty, compare vaccination and distancing scenarios in code and in the simulator, and write a technical note for decision makers that is honest about assumptions and limits.')

C('E8', 'Clinical epidemiology: trials, screening and diagnostic research', 'T', ['M2', 'M1'], ['E1'],
  'Learn the epidemiology of prevention and clinical decisions: trial questions, populations and outcomes, randomization, allocation concealment and blinding, parallel, crossover, factorial, cluster and pragmatic designs, sample size for trials, intention-to-treat and per-protocol analysis and missing data, noninferiority and equivalence trials, interim analyses, data monitoring and trial ethics, reporting and appraising trials with CONSORT, diagnostic accuracy with sensitivity, specificity, likelihood ratios and ROC curves, prediction models and their validation, the evaluation of screening programs (lead-time, length and overdiagnosis biases), and systematic reviews, meta-analysis and the certainty of evidence.',
  'Trials and diagnostic studies produce the evidence behind vaccines, screening programs and clinical guidelines; epidemiologists design, analyze and appraise them, and qualifying exams test them.',
  'Designs a trial with a justified sample size and analysis plan, appraises a supplied trial and diagnostic study against reporting standards, computes and interprets diagnostic accuracy measures and ROC curves, and evaluates a screening program for the classic biases.',
  CONSORT,
  [('Randomized trials: questions, populations and outcomes', 'Randomization, allocation concealment and blinding', 'Design the randomization and blinding for supplied trial questions.'),
   ('Trial designs: parallel, crossover, factorial, cluster and pragmatic', 'Sample size for trials', 'Compute sample sizes for supplied trial designs, including a cluster trial.'),
   ('Analysis: intention-to-treat, per-protocol and missing data', 'Noninferiority and equivalence trials', 'Analyze and interpret supplied noninferiority results.'),
   ('Interim analyses, data monitoring and trial ethics', 'Reporting and appraising trials', 'Week 7 midterm; appraise a supplied trial report against CONSORT.'),
   ('Diagnostic accuracy: sensitivity, specificity, likelihood ratios and ROC curves', 'Prediction models: development and validation', 'Compute accuracy measures and an ROC curve for supplied data.'),
   ('Evaluating screening programs: lead-time, length and overdiagnosis biases', 'Systematic reviews, meta-analysis and the certainty of evidence', 'Pool supplied trial results and grade the certainty of the evidence.')],
  'Write a protocol for a fictional cluster-randomized trial of a supplied community intervention: rationale, design, randomization and blinding, outcomes, a sample size with the intracluster correlation, an analysis plan with superiority or noninferiority margins as appropriate, data monitoring and ethics, and a CONSORT-style flow diagram described in words, followed by a short appraisal of a supplied completed trial on the same question.',
  supplement=('The Cochrane Handbook explains how systematic reviews and meta-analyses of trials are done.', [list(COCH)]))

C('E9', 'Social and life-course epidemiology', 'T', ['M6', 'E1'], ['E6', 'E2'],
  'Study the social distribution of health and its causes with the methods of doctoral epidemiology: the questions and theories of social epidemiology (social production of disease, psychosocial, ecosocial and fundamental-cause theories), measuring socioeconomic position, discrimination and structural factors, neighborhoods and contextual effects with multilevel models, life-course models (critical periods, accumulation and pathways), intergenerational transmission, natural experiments and quasi-experimental evaluation of social policies, causal inference with social exposures, psychosocial pathways, and the ethics of research on social conditions.',
  'Social conditions are among the strongest predictors of health; social epidemiology asks rigorous causal questions about them, and its multilevel, life-course and quasi-experimental methods are central to current doctoral research.',
  'Measures social exposures validly, fits and interprets a multilevel model of a contextual effect, applies life-course models to supplied cohort data, and evaluates a supplied social policy with a quasi-experimental design while stating the causal assumptions.',
  CSDH,
  [('Social epidemiology: questions, history and theories of disease distribution', 'Fundamental causes and the social production of disease', 'Compare how supplied theories explain a supplied health gradient.'),
   ('Measuring socioeconomic position', 'Measuring discrimination and structural factors', 'Critique supplied measures of socioeconomic position and discrimination.'),
   ('Neighborhoods and contextual effects', 'Multilevel models for contextual questions', 'Fit and interpret a multilevel model for supplied neighborhood data.'),
   ('Life-course models: critical periods, accumulation and pathways', 'Intergenerational transmission and cohort studies', 'Week 7 midterm; test life-course models with supplied cohort data.'),
   ('Natural experiments and quasi-experimental evaluation of social policies', 'Causal inference with social exposures: consistency and well-defined interventions', 'Evaluate a supplied social policy with a difference-in-differences design.'),
   ('Psychosocial pathways: stress, allostatic load and health behaviors', 'Ethics, communities and translating social epidemiology into policy', 'Write a research question and design for a supplied social exposure.')],
  'Write a social epidemiology study proposal on a supplied question (for example, whether a minimum wage increase or a housing program improves health): the theory and causal diagram, the measures of social exposure, a quasi-experimental or multilevel design with its assumptions, a power or precision estimate, an analysis plan with code run on simulated data, and a discussion of ethics and community partnership.')

C('E10', 'Research apprenticeship and qualifying exams in epidemiology', 'E', ['E2', 'E4'], ['E5', 'E6', 'E8'],
  'Carry an epidemiologic research project from question to proposal defense and prepare for qualifying examinations: reading and synthesizing a literature, a precise causal question and its target trial, data sources and design, measurement, covariates and the causal diagram, power and precision, a statistical analysis plan with code rehearsed on simulated data, reproducible research and data management, ethics review and data use agreements, writing and defending the proposal, peer review and writing for publication, and integrative qualifying-exam practice.',
  'The research half of a doctorate is learned by doing; this apprenticeship rehearses each step on your own question with the standards that committees, journals and qualifying exams apply.',
  'Writes and defends a complete epidemiologic dissertation proposal with a rehearsed analysis plan, reviews a manuscript as a journal reviewer would, and answers integrative qualifying-exam questions under time.',
  STROBE,
  [('From interest to a precise question: reading and synthesizing a literature', 'Causal questions and the target trial', 'Write a literature synthesis and a target trial specification for your topic.'),
   ('Data sources and design choices', 'Measurement, covariates and the causal diagram', 'Choose the data and design for your question and draw its causal diagram.'),
   ('Power and precision', 'The statistical analysis plan', 'Write your analysis plan and justify the sample size in code.'),
   ('Simulating data and rehearsing the analysis', 'Reproducible research and data management', 'Week 7 midterm; simulate data for your design and run your planned analysis on it in Python.'),
   ('Ethics review, IRB and data use agreements', 'Writing and defending the proposal', 'Write the aims and approach of your proposal.'),
   ('Peer review and writing for publication', 'Qualifying examinations: integrative practice', 'Write a structured peer review of a supplied manuscript and answer a supplied qualifying-exam question.')],
  'Write and defend a dissertation-style proposal in epidemiology: specific aims, background and significance, the target trial and causal diagram, data and design, measures, power or precision, a statistical analysis plan with Python code run on simulated data, bias and sensitivity analyses, ethics and data management, and a timeline, followed by written answers to supplied committee questions.',
  supplement=('Causal Inference: What If is the reference for target trials and causal diagrams.', [list(WHATIF)]))

# ---------------- certification: the CPH exam ----------------
C('P1', 'CPH review I: data and analytics, disease and injury prevention, and program planning and evaluation', 'S', ['M1', 'M2', 'M7'], ['M3', 'M4', 'M5'],
  'Review three of the CPH exam\'s domains: Data, Analytics, and Informatics; Disease and Injury Prevention; and Program Planning and Evaluation, with how the exam is organized and scored, a study plan and error log, and timed practice in the exam\'s single-best-answer format, including scenario sets and calculation questions.',
  'These three domains make up about a third of the CPH exam and hold most of its calculation and methods questions; practicing them under time closes gaps before the exam.',
  'Answers exam-style questions in the three domains accurately under time, explains each answer and why each distractor is wrong, and keeps an error log that drives the next study session.',
  CPH,
  [('How the CPH exam works: eligibility, format, the ten domains and scoring', 'A study plan and the error log', 'Build a study plan from a supplied diagnostic result.'),
   ('Data and analytics: data sources, descriptive statistics and epidemiologic measures', 'Data and analytics: inference, surveillance data, visualization and informatics', 'Complete supplied timed sets on data, analytics and informatics.'),
   ('Disease and injury prevention: infectious disease and emergencies', 'Disease and injury prevention: chronic disease, environmental hazards, mental health, substance use and injury', 'Complete supplied timed sets on disease and injury prevention.'),
   ('Program planning: needs assessment, objectives and logic models', 'Program evaluation: designs, methods and using results', 'Week 7 midterm; complete a timed mixed set on the three domains.'),
   ('Scenario sets across the three domains', 'Calculation questions: rates, measures of association, screening and sample size', 'Complete supplied scenario and calculation sets.'),
   ('Mixed practice in the exam format', 'Error analysis and targeted review', 'Analyze your errors by domain and plan your next review cycle.')],
  'Final readiness check for the three domains: complete two supplied timed practice sets that mirror the domain weights, analyze every error by domain and type (knowledge gap, calculation slip or misreading), remediate the three weakest topics, and write a revised study plan.',
  supplement=CPH_SUPP)

C('P2', 'CPH review II: population health, community engagement, communication, policy, and law and ethics', 'S', ['M6', 'M9', 'M10'], ['M8'],
  'Review five of the CPH exam\'s domains: Health Outcomes and Population Perspectives; Community Engagement and Partnerships; Communication; Policy and Advocacy; and Law and Ethics, with timed practice in the exam\'s single-best-answer format, scenario sets, and legal and ethical scenarios.',
  'These five domains make up about half of the CPH exam, and their questions reward careful reading of practice scenarios as much as recall; timed practice teaches both.',
  'Answers exam-style questions in the five domains accurately under time, explains each answer and why each distractor is wrong, and keeps an error log that drives the next study session.',
  CPH,
  [('Health outcomes and population perspectives: assessment, values and gaps in services', 'Population perspectives in practice: engaging people from different backgrounds and applying public health principles', 'Complete supplied timed sets on health outcomes and population perspectives.'),
   ('Community engagement and partnerships: stakeholders, coalitions and the public health system', 'Partnership scenarios: collaboration, collective action and evaluating coalitions', 'Complete supplied timed sets on community engagement and partnerships.'),
   ('Communication: audiences, health literacy and culturally appropriate messages', 'Risk and crisis communication, media and translating data', 'Complete supplied timed sets on communication.'),
   ('Policy and advocacy: the policy process, analysis and implementation', 'Law and ethics: privacy, legal compliance, ethical analysis and international regulations', 'Week 7 midterm; complete a timed mixed set on the five domains.'),
   ('Scenario sets across the five domains', 'Legal and ethical scenarios', 'Complete supplied scenario sets.'),
   ('Mixed practice in the exam format', 'Error analysis and targeted review', 'Analyze your errors by domain and plan your next review cycle.')],
  'Final readiness check for the five domains: complete two supplied timed practice sets that mirror the domain weights, analyze every error by domain and type, remediate the three weakest topics, and write a one-page summary of the decision rules you will use on exam day (for example, protect privacy and follow the law first, then engage the community before acting).',
  supplement=CPH_SUPP)

C('P3', 'CPH review III: leadership and management, with full practice exams', 'S', ['M8', 'P1', 'P2'], ['M13'],
  'Review the CPH exam\'s Leadership and Program and Resource Management domains, then bring all ten domains together: pacing and strategy for a four-hour, 200-item exam, mixed review, full-length timed practice exams with their reviews, targeted review in the last two weeks, and a plan for test day and for recertification.',
  'Leadership and program and resource management are a fifth of the exam, and full-length timed practice across all ten domains is the last step before the real exam.',
  'Answers leadership and management questions accurately under time, completes full-length practice exams with a pacing plan, and has a test-day plan.',
  CPH,
  [('Leadership: change, teams, conflict and negotiation', 'Leadership: strategy, quality improvement and organizational performance', 'Complete supplied timed sets on leadership.'),
   ('Program and resource management: budgets, operations and funding', 'Program and resource management: contracts, sustainability, staffing and community health improvement plans', 'Complete supplied timed sets on program and resource management.'),
   ('Pacing and strategy for a four-hour, 200-item exam', 'Mixed review of all ten domains', 'Complete a supplied timed mixed set across all domains.'),
   ('Full-length practice exam I', 'Review of practice exam I', 'Week 7 midterm; take a supplied full-length practice exam under timed conditions.'),
   ('Full-length practice exam II', 'Review of practice exam II', 'Take a second supplied full-length practice exam and analyze it.'),
   ('The last two weeks: targeted review', 'Test day and recertification', 'Write your test-day plan.')],
  'Final readiness check: take a supplied full-length practice exam under timed conditions, analyze your errors across all ten domains, remediate the weakest areas, and write a test-day plan covering logistics, pacing, breaks and how you will handle difficult items.',
  supplement=CPH_SUPP)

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
