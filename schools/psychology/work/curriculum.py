"""The Psychology Learning Foundation curriculum: kindergarten through a college degree in psychology and the doctoral
foundations of health service psychology to the EPPP, the licensing examination for psychologists, with research
methods and statistics strong enough for a research PhD. K-12 is shared with the Neuroscience Learning Foundation, and
so are seven courses of the degree (introductory neuroscience, cognitive psychology, statistics and experimental design,
sensation and perception, learning and memory, behavioral neuroscience, language and cognitive development) and two
graduate courses (research methods and reproducibility, computational cognitive modeling): same lessons, renumbered.
Writes work/courses_raw.json (writer-facing) and work/meta.json (site-facing extras)."""
import json, copy

ROOT = '/home/claude/psychology'
KIT = '/home/claude/learning-foundation-kit/schools'
SRC = {s: {c['code']: c for c in json.load(open(f'{KIT}/{s}/work/courses_raw.json'))} for s in ('neuro',)}

STAGES = [
    ('K', 'Elementary school (K–5)', 'Numbers, reading and writing, science, the world around us and first programs, learned with a grown-up close by.'),
    ('J', 'Middle school (6–8)', 'Ratios to algebra, reading and writing, life and physical science, history and first programs in Python.'),
    ('H', 'High school (9–12)', 'Algebra through calculus and statistics, biology and the other sciences, English and history, and Python for data.'),
    ('C', 'Psychology degree', 'The science of mind and behavior: introductory psychology, statistics and research methods with experiments you run yourself, the brain, cognition, perception, learning, development, social and personality psychology, psychological disorders, testing and the history of the field.'),
    ('G', 'Doctoral foundations', 'The graduate core of health service psychology and research: advanced statistics and psychometrics in Python, assessment and diagnosis, psychopathology, evidence-based treatment, the biological and social bases of behavior, ethics and law, supervision and consultation, clinical case conferences and a research apprenticeship.'),
    ('P', 'Licensure: the EPPP', 'Review for the Examination for Professional Practice in Psychology, organized by its content areas, with case-based questions and full practice exams.'),
]
LEVEL = {'K': 'elementary', 'J': 'middle', 'H': 'high', 'C': 'college', 'G': 'graduate', 'P': 'professional'}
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


# ---------------- reused courses from the Neuroscience Learning Foundation: old code -> new code, with a psychology reason ----------------
REUSE = [
    ('neuro', 'K1', 'K1', 'Counting and number sense are where every measurement of behavior begins.'),
    ('neuro', 'K2', 'K2', 'Place value, multiplication and fractions are the arithmetic behind every average and percentage.'),
    ('neuro', 'K3', 'K3', 'Multi-digit operations, fractions and decimals complete the arithmetic that statistics depends on.'),
    ('neuro', 'K4', 'K4', 'Reading opens every book, article and instruction.'),
    ('neuro', 'K5', 'K5', 'Clear reading and writing let you follow directions and explain what you observed.'),
    ('neuro', 'K6', 'K6', 'Explaining your reasons in writing is the first step toward clear research reports and case notes.'),
    ('neuro', 'K7', 'K7', 'Science teaches careful observation, the habit every psychologist relies on.'),
    ('neuro', 'K8', 'K8', 'Life, matter and energy build the habits of evidence and checking.'),
    ('neuro', 'K9', 'K9', 'Communities and how people live together are the first social science a child meets.'),
    ('neuro', 'K10', 'K10', 'Instructions, patterns and algorithms are the first steps toward running and analyzing experiments.'),
    ('neuro', 'K11', 'K11', 'First programs in Python start the path to analyzing data from your own experiments.'),
    ('neuro', 'J1', 'J1', 'Ratios, rates and rational numbers are the language of proportions, percentiles and probabilities.'),
    ('neuro', 'J2', 'J2', 'Proportions, equations and probability prepare you for sampling and chance.'),
    ('neuro', 'J3', 'J3', 'Pre-algebra and functions prepare you for the formulas of statistics.'),
    ('neuro', 'J4', 'J4', 'Reading and writing well underlies every report, case note and course that follows.'),
    ('neuro', 'J5', 'J5', 'Cells, body systems and heredity are the biology beneath behavior.'),
    ('neuro', 'J6', 'J6', 'Physical science builds the habit of measuring carefully and checking units.'),
    ('neuro', 'J7', 'J7', 'Earth and space science rounds out the science every educated person needs.'),
    ('neuro', 'J8', 'J8', 'History and geography show how cultures and societies shape the people psychology studies.'),
    ('neuro', 'J9', 'J9', 'Variables, decisions, loops and functions in Python are the tools for analyzing data.'),
    ('neuro', 'H1', 'H1', 'Algebra and functions are the tools for every formula and model in statistics.'),
    ('neuro', 'H2', 'H2', 'Geometry trains the careful, step-by-step reasoning that good arguments need.'),
    ('neuro', 'H3', 'H3', 'Trigonometry and vectors complete the precalculus path.'),
    ('neuro', 'H4', 'H4', 'Precalculus brings exponential and logarithmic functions, which appear in learning curves and psychophysics.'),
    ('neuro', 'H5', 'H5', 'Calculus is the language of rates of change and of the models behind statistics.'),
    ('neuro', 'H6', 'H6', 'Statistics and probability are the foundation of every psychology study and every test score.'),
    ('neuro', 'H7', 'H7', 'Biology explains the body and brain that behavior depends on.'),
    ('neuro', 'H8', 'H8', 'Chemistry explains the neurotransmitters and drugs that act on the brain.'),
    ('neuro', 'H9', 'H9', 'Physics explains the light and sound that the senses detect.'),
    ('neuro', 'H10', 'H10', 'Literature and composition build the reading and writing every psychologist uses.'),
    ('neuro', 'H11', 'H11', 'Rhetoric, research and professional writing prepare you for research papers and clinical reports.'),
    ('neuro', 'H12', 'H12', 'U.S. history and government explain the laws and institutions behind mental health care.'),
    ('neuro', 'H13', 'H13', 'World history and geography show the range of cultures that psychology must understand.'),
    ('neuro', 'H14', 'H14', 'Python for data, algorithms and simulations prepares you for statistics in code.'),
    ('neuro', 'C11', 'C4', 'Biological psychology begins with neurons, synapses, drugs and the systems of the brain.'),
    ('neuro', 'C14', 'C5', 'Cognitive psychology is one of the core content areas of the major and of the EPPP.'),
    ('neuro', 'C15', 'C6', 'Statistics and experimental design in Python take your analysis beyond hand calculation.'),
    ('neuro', 'C16', 'C11', 'Sensation, perception and signal detection theory are classic psychology and recur in assessment.'),
    ('neuro', 'C17', 'C12', 'Conditioning, reinforcement and memory are the science behind behavior therapy.'),
    ('neuro', 'C18', 'C13', 'Motivation, emotion, sleep and stress are the biological bases of behavior that clinicians meet every day.'),
    ('neuro', 'C20', 'C14', 'Language and cognitive development complete the developmental core of the major.'),
    ('neuro', 'P5', 'G3', 'Design, power, preregistration and the replication crisis are the research methods every doctoral student needs.'),
    ('neuro', 'C26', 'G16', 'Computational models of choice, learning and memory are the research frontier of cognitive and clinical science.'),
]
TITLE = {}
READY = {}
NEWCODE = {(s, old): new for s, old, new, _ in REUSE}
REQ_OVERRIDE = {  # reused courses whose source prerequisites are not in this school
    'C6': (['C2', 'H14'], ['C5']),
    'G16': (['C5', 'C6'], ['G1']),
}

dropped = []
for s, old, new, why in REUSE:
    t = copy.deepcopy(SRC[s][old])
    t['code'] = new
    t['title'] = TITLE.get(new, t['title'])
    t['stage'], t['level'] = new[0], LEVEL[new[0]]
    t['why'] = why
    t['reusedFrom'] = f'{s}:{old}'
    t['elective'] = new == 'G16'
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

# ---------------- free readings (each found online on Dec 8, 2026) ----------------
PSY = ('OpenStax Psychology 2e (free)', 'https://openstax.org/books/psychology-2e/pages/preface')
LIFE = ('OpenStax Lifespan Development (free)', 'https://openstax.org/books/lifespan-development/pages/preface')
METH = ('Research Methods in Psychology, 4th edition, by Jhangiani, Chiang, Cuttler and Leighton (free open textbook)', 'https://kpu.pressbooks.pub/psychmethods4e/')
LSP = ('Learning Statistics with Python by Ethan Weed (free online book)', 'https://ethanweed.github.io/pythonbook/landingpage')
IMS = ('Introduction to Modern Statistics, 2nd edition, from OpenIntro (free)', 'https://openintro.org/book/ims')
ROS = ('Regression and Other Stories by Gelman, Hill and Vehtari (free PDF from the authors\' site)', 'https://avehtari.github.io/ROS-Examples')
SOC = ('Principles of Social Psychology, 1st International H5P Edition, by Jhangiani and Tarry (free open textbook)', 'https://opentextbc.ca/socialpsychology')
NOBA = ('Introduction to Psychology: The Full Noba Collection (free modules)', 'https://open.umn.edu/opentextbooks/textbooks/introduction-to-psychology-the-full-noba-collection')
DIS = ('Fundamentals of Psychological Disorders, 3rd edition, by Bridley and Daffin (free open textbook)', 'https://opentext.wsu.edu/fundamentalsofpsychologicaldisorders')
STD = ('Standards for Educational and Psychological Testing (AERA, APA and NCME, 2014; free open-access edition)', 'https://www.testingstandards.net/open-access-files.html')
HIST = ('Classics in the History of Psychology, York University (free primary sources)', 'https://psychclassics.yorku.ca/')
ICD = ('WHO, Clinical descriptions and diagnostic requirements for ICD-11 mental, behavioural and neurodevelopmental disorders (free)', 'https://www.who.int/publications/i/item/9789240077263')
TX = ('Society of Clinical Psychology (APA Division 12): Psychological Treatments (free summaries of research-supported treatments)', 'https://div12.org/psychological-treatments/treatments/')
CPG = ('APA professional practice guidelines and clinical practice guidelines (free)', 'https://www.apa.org/practice/guidelines')
MEDS = ('National Institute of Mental Health: Mental Health Medications (free)', 'https://www.nimh.nih.gov/health/topics/mental-health-medications')
MC = ('APA Multicultural Guidelines: An Ecological Approach to Context, Identity, and Intersectionality (2017; free)', 'https://www.apa.org/about/policy/multicultural-guidelines')
ETHC = ('APA Ethical Principles of Psychologists and Code of Conduct (2002, amended 2010 and 2016; free)', 'https://www.apa.org/ethics/code')
EPPP = ('ASPPB: the EPPP content areas, the integrated EPPP and the candidate handbook (free)', 'https://asppb.net/?p=235')

# ---------------- the psychology degree ----------------
C('C1', 'Introduction to psychology', 'T', [], ['H6', 'H7'],
  'Survey the science of mind and behavior: how psychologists know what they know, the brain and the senses, consciousness, learning, memory and thinking, development, motivation and emotion, personality and social behavior, psychological disorders and their treatment, and health and stress.',
  'Every course in the degree builds on this map of the field, and the habits it teaches (asking for evidence, separating claims from data) are what make psychology a science rather than common sense.',
  'Explains the main findings and methods of each area of psychology, evaluates a claim about behavior by the quality of its evidence, and connects ideas across areas.',
  PSY,
  [('Psychology as a science: history, perspectives and careers', 'How psychologists study behavior: observation, correlation and experiments', 'Classify supplied studies by method and say what each can and cannot show.'),
   ('The brain, the nervous system and behavior', 'Sensation, perception and states of consciousness', 'Explain a supplied perceptual illusion and a sleep study in terms of the processes involved.'),
   ('Learning: conditioning and observational learning', 'Memory and thinking: encoding, retrieval, problem solving and intelligence', 'Design a short study plan that uses retrieval practice and spacing, and explain why it works.'),
   ('Development across the lifespan', 'Motivation, emotion, stress and health', 'Week 7 midterm; analyze a supplied case of chronic stress with the stress models of the course.'),
   ('Personality and social psychology', 'Psychological disorders: definition, classification and causes', 'Explain a supplied social situation with three social psychological effects, citing the evidence for each.'),
   ('Treatment: therapies and their evidence', 'Psychology in daily life: thinking like a scientist about claims', 'Evaluate three supplied popular claims about the mind against the evidence.')],
  'Write an evidence review of one popular claim about the mind (for example, that people are "left-brained" or "right-brained", that venting reduces anger or that multitasking saves time): state the claim, find what the research in the course says, judge the quality of the evidence, and write a one-page plain-language verdict with an honest statement of what is still uncertain.')

C('C2', 'Statistics for the behavioral sciences', 'T', ['H6'], ['H14'],
  'Learn the statistics of psychological research by hand and with a calculator, with a fresh, computer-generated problem in every practice session: describing data, z-scores and the normal distribution, sampling distributions, confidence intervals, hypothesis testing, t-tests, correlation and regression, chi-square tests, analysis of variance, and effect sizes and power.',
  'You cannot read a psychology article, design a study or interpret a test score without these tools, and the EPPP and every graduate program assume them.',
  'Chooses and computes the right descriptive statistic and test for a design, states a result with its effect size and confidence interval, and explains what a p-value does and does not mean.',
  IMS,
  [('Describing data: center, spread and shape', 'z-scores, percentiles and the normal distribution', 'Describe a supplied set of scores and convert raw scores to z-scores and percentiles.'),
   ('Sampling distributions and the standard error', 'Confidence intervals for a mean', 'Build and interpret confidence intervals for supplied samples.'),
   ('The logic of hypothesis testing: errors, alpha and p-values', 'One-sample and paired-samples t-tests', 'Test supplied hypotheses with one-sample and paired t-tests and report each result in APA style.'),
   ('Independent-samples t-tests', 'Correlation', 'Week 7 midterm; analyze a supplied two-group study and a supplied correlational study.'),
   ('Simple linear regression and prediction', 'Chi-square tests for frequencies', 'Fit and interpret a regression line and test a supplied contingency table.'),
   ('One-way analysis of variance', 'Effect sizes, power and choosing the right test', 'Run a one-way ANOVA on supplied data, compute the effect sizes, and choose the test for each of a set of supplied designs.')],
  'Analyze a complete small study: for a supplied data set from a fictional experiment and survey, describe the variables, choose and run the appropriate tests by hand or calculator, report every result in APA style with an effect size and a confidence interval, and write a short results section with a figure description and an honest limitations paragraph.')

C('C3', 'Research methods in psychology', 'L', ['C1', 'C2'], ['H14'],
  'Learn to design, run, analyze and report psychological research: measurement and its reliability and validity, surveys, observation, correlational and experimental designs, within- and between-subjects experiments, factorial designs, quasi-experiments and single-case designs, research ethics, and APA-style reporting, using classic experiments you run on yourself in the page (reaction time, the Stroop effect, visual search, memory) and analyze.',
  'Every claim in psychology rests on a method; knowing how studies are built, and how they fail, is what lets you trust, criticize or produce the evidence that the rest of the field depends on.',
  'Designs a study that answers a specific question, identifies threats to validity in a supplied study, runs a simple experiment and analyzes its data, and writes an APA-style report.',
  METH,
  [('The science of psychology: theories, hypotheses and research questions', 'Research ethics: the Belmont principles, the APA Code and the IRB', 'Write a research question and hypothesis for a supplied topic and identify the ethical issues in a supplied protocol.'),
   ('Measurement: operational definitions, reliability and validity', 'Survey research: questionnaires, sampling and response bias', 'Critique a supplied questionnaire and propose better items and a better sample.'),
   ('Correlational research and its limits', 'Experiments: manipulation, control and internal validity', 'Run the simple reaction time experiment on yourself and describe your data.'),
   ('Between- and within-subjects designs: counterbalancing and order effects', 'Factorial designs and interactions', 'Week 7 midterm; run the Stroop experiment, analyze your congruent and incongruent trials, and interpret the effect.'),
   ('Quasi-experiments, single-case designs and observational research', 'External validity, replication and open science', 'Run the visual search experiment, plot your search slopes, and judge how far your result generalizes.'),
   ('Analyzing and presenting data: figures, tables and APA style', 'Writing an APA-style research report', 'Write the method and results sections for one of your experiments.')],
  'Run and report your own experiment: choose one of the in-page experiments (or a variation you justify), state a hypothesis, collect your data, analyze it with the statistics of the course, and write a complete APA-style report (title page, abstract, introduction, method, results with a figure, discussion and references) with an honest discussion of what one participant can and cannot show.')

C('C7', 'Developmental psychology: the lifespan', 'T', ['C1'], ['C5'],
  'Study human development from conception to the end of life: research designs for studying change, genes and environment, prenatal development and birth, physical, cognitive and social development in infancy and childhood, attachment and parenting, adolescence, emerging and middle adulthood, late adulthood and aging, and death and dying.',
  'Growth and lifespan development is a content area of the EPPP, and every clinician, teacher and researcher works with people at some point on this path.',
  'Describes the major developmental changes at each stage of life, evaluates the evidence for the main theories (Piaget, Vygotsky, Erikson, attachment theory), and identifies the right design for a developmental question.',
  LIFE,
  [('Studying development: cross-sectional, longitudinal and sequential designs', 'Heredity, environment and epigenetics', 'Choose the design for supplied developmental questions and explain the trade-offs.'),
   ('Prenatal development, birth and the newborn', 'Infancy: physical and cognitive development', 'Explain a supplied set of infant milestones and the methods used to study infant cognition.'),
   ('Attachment, temperament and early emotional development', 'Early childhood: cognition, language and play', 'Classify supplied Strange Situation observations by attachment pattern and explain the evidence behind the classification.'),
   ('Middle childhood: school, peers and self-concept', 'Adolescence: puberty, identity and risk', 'Week 7 midterm; analyze a supplied adolescent case for the developmental tasks involved.'),
   ('Emerging and early adulthood: relationships, work and identity', 'Middle adulthood: cognition, health and generativity', 'Compare supplied cross-sectional and longitudinal findings on adult intelligence and explain the difference.'),
   ('Late adulthood: aging, cognition and well-being', 'Death, dying and bereavement', 'Write a short evidence summary on successful aging for a supplied community audience.')],
  'Write a developmental case study of a fictional person followed from birth to age 70 through supplied snapshots: for each stage, describe the physical, cognitive and socioemotional development you would expect, compare it with the snapshot, and explain the differences with the theories and evidence of the course, ending with what a longitudinal study of such a person could and could not tell you.')

C('C8', 'Social psychology', 'T', ['C1'], ['C2'],
  'Study how people think about, influence and relate to one another: the self, social cognition and attribution, attitudes and persuasion, conformity, compliance and obedience, group processes, prejudice and discrimination, aggression, helping, attraction and close relationships, and culture, with attention to which classic findings have replicated.',
  'Social and cultural bases of behavior is a content area of the EPPP, and social psychology explains much of what happens in therapy rooms, classrooms, workplaces and juries.',
  'Explains social behavior with the main theories and findings of the field, evaluates a social psychological claim by its replication record, and designs a simple social psychology study.',
  SOC,
  [('The self: self-concept, self-esteem and self-presentation', 'Social cognition: schemas, heuristics and attribution', 'Identify the attribution errors and heuristics in supplied scenarios.'),
   ('Attitudes and behavior: cognitive dissonance and self-perception', 'Persuasion: routes, sources and messages', 'Analyze a supplied public health campaign with the elaboration likelihood model.'),
   ('Conformity and social norms', 'Compliance and obedience: Milgram and its replications', 'Explain a supplied workplace scenario with the research on conformity and obedience, and the ethics of that research.'),
   ('Group processes: social facilitation, loafing and groupthink', 'Prejudice, stereotypes and discrimination', 'Week 7 midterm; propose an evidence-based intervention to reduce intergroup conflict in a supplied setting.'),
   ('Aggression', 'Helping and prosocial behavior', 'Evaluate the evidence on a supplied claim about media and aggression.'),
   ('Attraction and close relationships', 'Culture and the replication of social psychology', 'Judge which of a set of supplied classic findings have held up and why.')],
  'Design a social psychology field study: choose a question about everyday social behavior (for example, how a request is worded and how often people help), review what the course says about it, write a preregistration (hypothesis, design, measures, sample size with a power argument, analysis plan and ethical safeguards), and explain how you would know whether your result replicated.')

C('C9', 'Personality psychology', 'T', ['C1'], ['C2'],
  'Study what makes people different and consistent: the trait approach and the Big Five, the measurement of personality, heritability and stability across life, the psychodynamic, humanistic, behavioral and social-cognitive traditions, motives and goals, the self and identity, and personality and culture, health and work.',
  'Personality theory and assessment run through clinical work and the EPPP, and the debates of this field (traits or situations, nature or nurture) are lessons in how psychology weighs evidence.',
  'Describes a person with the Big Five and other trait models, compares the major theoretical traditions on the same case, and evaluates a personality measure by its reliability and validity.',
  NOBA,
  [('What personality is and how it is studied', 'The trait approach and the Big Five', 'Describe two supplied fictional people in Big Five terms and justify each rating from the evidence.'),
   ('Measuring personality: self-report, observers and behavior', 'Heritability, development and stability of personality', 'Evaluate a supplied personality questionnaire by its reliability and validity evidence.'),
   ('The person–situation debate and interactionism', 'Psychodynamic approaches: Freud and his successors', 'Explain a supplied pattern of behavior with trait and situational accounts and say what evidence would decide between them.'),
   ('Humanistic and existential approaches', 'Behavioral and social-cognitive approaches', 'Week 7 midterm; compare four traditions on one supplied case.'),
   ('Motives, goals and the self', 'Personality and culture', 'Analyze supplied cross-cultural personality findings and the problem of measurement equivalence.'),
   ('Personality, health and work', 'Personality disorders and the dimensional view', 'Compare the categorical and dimensional views of a supplied personality pattern.')],
  'Write a personality case analysis of a fictional person from supplied material (a life history, scores on a Big Five inventory and two interviews): describe the person in trait terms, interpret the same material from a psychodynamic, a humanistic and a social-cognitive point of view, and judge which account the evidence supports best, with the limits of each.')

C('C10', 'Abnormal psychology', 'S', ['C1'], ['C4', 'C7'],
  'Study psychological disorders as science: what makes behavior abnormal, classification in the DSM-5-TR and ICD-11, assessment, and the symptoms, causes and evidence-based treatments of anxiety, obsessive-compulsive, trauma-related, depressive, bipolar, psychotic, eating, substance use, neurodevelopmental, neurocognitive and personality disorders, through case vignettes.',
  'Assessment and diagnosis, and treatment, are the two largest clinical content areas of the EPPP, and this course is where every future clinician first learns to recognize a disorder and think about its causes.',
  'Recognizes the main disorders from a case description, explains them with biological, psychological and social models, and names the treatments with the strongest evidence for each.',
  DIS,
  [('Defining abnormality, stigma and the history of treatment', 'Classification and diagnosis: the DSM-5-TR and ICD-11', 'Explain why a supplied behavior would or would not be considered a disorder, and the limits of the classification systems.'),
   ('Models of psychopathology: biological, psychological, social and diathesis-stress', 'Clinical assessment: interviews, observation and tests', 'Apply three models to a supplied case vignette.'),
   ('Anxiety disorders', 'Obsessive-compulsive and trauma- and stressor-related disorders', 'Identify the disorders suggested by supplied case vignettes and the evidence-based treatment for each.'),
   ('Depressive disorders and suicide prevention', 'Bipolar disorders', 'Week 7 midterm; analyze a supplied mood disorder case, including how a clinician assesses risk and plans for safety.'),
   ('Schizophrenia spectrum and other psychotic disorders', 'Eating, sleep and substance use disorders', 'Distinguish the disorders in supplied case vignettes and explain the differential diagnosis.'),
   ('Neurodevelopmental and neurocognitive disorders', 'Personality disorders and the future of classification', 'Compare categorical and dimensional descriptions of a supplied personality case.')],
  'Prepare a case conceptualization of a fictional client from a supplied intake record: list the symptoms and their duration, propose the most likely diagnosis and the alternatives you ruled out, explain the case with a biopsychosocial model, and recommend evidence-based treatments with the research that supports them, writing as a student clinician who will discuss the case with a supervisor.')

C('C15', 'Psychological testing and measurement', 'T', ['C2'], ['C3'],
  'Learn how psychological tests are built, scored and judged: scales and norms, standard scores, reliability and the standard error of measurement, validity evidence, item analysis, test fairness and bias, and the main kinds of tests (intelligence, achievement, aptitude, personality, interest and neuropsychological), under the Standards for Educational and Psychological Testing.',
  'Every diagnosis, admission decision and research measure depends on a test score; knowing what a score means and how far to trust it is essential for clinicians, researchers and the EPPP.',
  'Converts and interprets standard scores and percentiles, computes reliability coefficients and confidence bands around a score, and evaluates a test for a purpose from its reliability, validity and fairness evidence.',
  STD,
  [('What tests are and how they are used', 'Scales, norms and standard scores', 'Convert supplied raw scores to z-scores, T-scores, standard scores and percentiles and interpret each.'),
   ('Correlation and regression for testing', 'Reliability: classical test theory and its coefficients', 'Compute and interpret supplied test-retest, internal consistency and inter-rater reliability coefficients.'),
   ('The standard error of measurement and confidence bands', 'Validity: content, response processes, internal structure and relations with other variables', 'Build confidence bands around supplied scores and evaluate a supplied validity study.'),
   ('Criterion-related validity, decision accuracy and base rates', 'Item analysis: difficulty and discrimination', 'Week 7 midterm; compute sensitivity, specificity and predictive values for a supplied screening test at two base rates.'),
   ('Fairness, bias and testing people from diverse groups', 'Intelligence and achievement tests', 'Evaluate a supplied test for use with a population it was not normed on.'),
   ('Personality, interest and neuropsychological tests', 'Ethics and law in testing: test security, feedback and accommodations', 'Write a short test review of a supplied fictional test.')],
  'Write a full test review of a fictional test from a supplied technical manual (purpose, norms, reliability data, validity studies and fairness analyses): compute the standard error of measurement and confidence bands, judge the evidence for each intended use under the Standards, and recommend for which uses and populations the test is and is not appropriate.')

C('C16', 'History and systems of psychology', 'W', ['C1'], ['C5', 'C8'],
  'Trace psychology from its philosophical roots to the present: the mind-body problem and empiricism, physiology and psychophysics, Wundt and the founding of experimental psychology, structuralism and functionalism, psychoanalysis, behaviorism, Gestalt psychology, humanistic psychology, the cognitive revolution, the rise of clinical and applied psychology, and the field\'s current debates, read in the original sources.',
  'History and systems is part of the discipline-specific knowledge of doctoral programs, and it explains why the field asks the questions it does and keeps returning to the same debates.',
  'Places a theory or finding in its historical context, compares the major systems on their assumptions and methods, and reads a primary source critically.',
  HIST,
  [('Philosophical roots: rationalism, empiricism and the mind-body problem', 'Physiology, psychophysics and the new science', 'Summarize a supplied primary source and place it in its tradition.'),
   ('Wundt, Titchener and structuralism', 'William James and functionalism', 'Compare structuralism and functionalism on a supplied research question.'),
   ('Freud and psychoanalysis', 'Behaviorism: Watson, Pavlov and Skinner', 'Contrast the psychoanalytic and behaviorist accounts of a supplied phobia.'),
   ('Gestalt psychology and the study of perception', 'Humanistic psychology and the third force', 'Week 7 midterm; write a short analysis of a supplied Gestalt demonstration.'),
   ('The cognitive revolution', 'Applied psychology: testing, clinical psychology and the professions', 'Explain how the cognitive revolution changed a supplied research area.'),
   ('Psychology, race and exclusion: an honest history', 'Psychology today: neuroscience, culture and the replication crisis', 'Write a short essay on a supplied current debate and its historical roots.')],
  'Write a historical essay on one enduring question (for example, nature and nurture, or the study of consciousness): trace how three systems of psychology answered it, quote and interpret a primary source from each, and argue how the history explains the way the question is studied today.')

# ---------------- doctoral foundations ----------------
C('G1', 'Advanced statistics I: the general linear model', 'P', ['C2', 'C6'], ['H5'],
  'Master the general linear model in Python: multiple regression, categorical predictors and coding, interactions and moderation, mediation, the analysis of variance and covariance as regression, repeated measures, assumptions and diagnostics, robust and nonparametric alternatives, and the honest reporting of models, on psychological data sets.',
  'Almost every analysis in a psychology dissertation is a linear model; doctoral programs and journals expect you to build, check and explain one.',
  'Specifies, fits and diagnoses regression and ANOVA models in code, interprets coefficients, interactions and effect sizes, and reports a model with its assumptions and limitations.',
  ROS,
  [('Simple regression revisited and least squares in code', 'Multiple regression: partial effects and multicollinearity', 'Fit and interpret a multiple regression on a supplied data set in Python.'),
   ('Categorical predictors: dummy and effect coding', 'ANOVA and ANCOVA as regression', 'Reproduce a supplied one-way ANOVA as a regression model and add a covariate.'),
   ('Interactions and moderation', 'Mediation: logic, estimation and its limits', 'Test and plot a supplied moderation hypothesis and critique a supplied mediation claim.'),
   ('Factorial and repeated-measures designs', 'Assumptions, diagnostics and influential cases', 'Week 7 midterm; diagnose a supplied model and decide what to do about each problem.'),
   ('Transformations, robust and nonparametric methods', 'Logistic regression for binary outcomes', 'Fit a logistic regression to a supplied clinical outcome and interpret odds ratios.'),
   ('Multiple comparisons, power for linear models and simulation', 'Reporting models honestly', 'Write the results section for a supplied analysis with all the elements a reviewer expects.')],
  'Analyze a supplied clinical trial data set in Python: state the hypotheses, fit the primary model and the planned secondary models, check assumptions, handle the problems you find, estimate effect sizes with confidence intervals, and write a results section with a figure, followed by a reviewer-style critique of your own analysis.')

C('G2', 'Advanced statistics II: multilevel, latent-variable and meta-analytic methods', 'P', ['G1'], [],
  'Learn the advanced methods of current psychological research in Python: multilevel models for nested and longitudinal data, growth curves, missing data and multiple imputation, exploratory and confirmatory factor analysis, structural equation models in outline, Bayesian estimation, and meta-analysis with heterogeneity and publication bias.',
  'Longitudinal studies, clinics nested in sites, latent constructs and research syntheses are the norm in doctoral research and in the evidence base that clinical decisions rest on.',
  'Chooses the right advanced method for a research question, fits and interprets simple versions of each in code, and reads such analyses in the literature critically.',
  ROS,
  [('Nested data and why ordinary regression fails', 'Random intercepts and random slopes', 'Fit and interpret a random-intercept model for supplied students nested in classrooms.'),
   ('Longitudinal data and growth curves', 'Missing data: mechanisms and multiple imputation', 'Model supplied repeated measures of symptoms over time and handle the missing waves.'),
   ('Exploratory factor analysis', 'Confirmatory factor analysis and fit', 'Run an exploratory factor analysis on supplied questionnaire items and judge the solution.'),
   ('Structural equation models in outline', 'Measurement invariance across groups', 'Week 7 midterm; interpret a supplied structural equation model and its fit.'),
   ('Bayesian estimation: priors, posteriors and credible intervals', 'Meta-analysis: effect sizes, fixed and random effects', 'Combine supplied study results in a random-effects meta-analysis.'),
   ('Heterogeneity, moderators and publication bias', 'Choosing and reporting advanced analyses', 'Assess heterogeneity and publication bias in a supplied meta-analysis.')],
  'Conduct a small meta-analysis in Python: from a supplied set of fictional studies of a psychotherapy, extract the effect sizes, fit fixed- and random-effects models, quantify heterogeneity, test a moderator, examine publication bias with a funnel plot and a regression test, and write a structured report with an honest statement of what the evidence supports.')

C('G4', 'Psychometrics and test construction', 'P', ['C15', 'G1'], ['G2'],
  'Build and evaluate psychological measures in Python: construct definition and item writing, classical item analysis, reliability coefficients including alpha and omega, generalizability theory in outline, validity arguments, factor structure, item response theory (Rasch and two-parameter models), differential item functioning, norming and score reporting.',
  'Every questionnaire in a study and every test in a clinic was built this way; doctoral students build measures, and clinicians must judge them.',
  'Writes and analyzes items, estimates reliability and its uncertainty, builds a validity argument, and fits and interprets item response models in code.',
  STD,
  [('Constructs, test specifications and item writing', 'Classical item analysis in code', 'Write items for a supplied construct and analyze supplied pilot responses.'),
   ('Reliability: alpha, omega and their assumptions', 'Generalizability theory in outline', 'Estimate and compare reliability coefficients for a supplied scale.'),
   ('Validity as an argument', 'Factor structure and dimensionality', 'Write a validity argument for a supplied intended use.'),
   ('Item response theory: the Rasch model', 'Two-parameter models and test information', 'Week 7 midterm; fit and interpret a Rasch model for supplied responses.'),
   ('Differential item functioning and fairness', 'Norms, scaling and score reporting', 'Screen supplied items for differential functioning between two groups.'),
   ('Short forms, adaptive testing and computerized administration', 'Measurement in clinical practice and research', 'Evaluate a supplied short form against its full-length parent test.')],
  'Develop a short scale for a supplied construct: write the specification and items, analyze supplied pilot data from a fictional sample in Python (item analysis, reliability with confidence intervals, factor structure, a Rasch analysis and a check for differential item functioning), revise the scale, and write a technical report with a validity argument for one intended use.')

C('G5', 'Assessment I: cognitive, intellectual and neuropsychological assessment', 'S', ['C15'], ['C4', 'C5'],
  'Learn to assess cognitive abilities: theories of intelligence, the structure of modern intelligence and achievement batteries, administration and standardized conditions, interpreting index scores and discrepancies, learning disabilities, intellectual disability, giftedness, memory and executive function, neuropsychological screening, performance validity, and writing reports, through case vignettes with invented score profiles.',
  'Assessment and diagnosis is the largest clinical content area of the EPPP, and cognitive assessment is a core competency of health service psychologists in schools, clinics and hospitals.',
  'Interprets a cognitive score profile with confidence intervals and base rates, integrates scores with history and observations, and writes a clear, cautious assessment report.',
  STD,
  [('Theories and structure of intelligence: g, CHC and beyond', 'The assessment process: referral question, history and observation', 'Turn a supplied vague referral into answerable assessment questions.'),
   ('Standardized administration, scoring and norms', 'Interpreting index scores, confidence intervals and discrepancies', 'Interpret a supplied invented intelligence test profile at the composite and index levels.'),
   ('Achievement testing and specific learning disabilities', 'Intellectual disability and adaptive behavior', 'Evaluate a supplied school referral against the criteria for a specific learning disability.'),
   ('Memory and executive function assessment', 'Neuropsychological screening and brain injury', 'Week 7 midterm; interpret a supplied invented memory and executive function profile.'),
   ('Performance validity and effort', 'Assessing older adults and neurocognitive disorders', 'Judge the validity of a supplied profile with failed performance validity indicators.'),
   ('Culture, language and fairness in cognitive assessment', 'Writing the report and giving feedback', 'Write the summary and recommendations of a report for a supplied case.')],
  'Write a complete cognitive assessment report for a fictional referral from supplied materials (the referral question, history, behavioral observations and an invented score profile): answer the referral question, interpret the scores with their confidence intervals and base rates, consider alternative explanations including culture, language and effort, and give specific, evidence-based recommendations, followed by a plan for the feedback session.')

C('G6', 'Assessment II: personality assessment, clinical interviewing and diagnosis', 'S', ['C10', 'C15'], ['C9'],
  'Learn to assess personality and psychopathology: the clinical interview and mental status examination, structured diagnostic interviews, broadband self-report inventories and their validity scales, symptom measures, performance-based methods, risk assessment for suicide and violence, diagnosis with the DSM-5-TR and ICD-11, case formulation and integrated reports, through case vignettes with invented results.',
  'Clinical interviewing, diagnosis and risk assessment are daily work for clinicians and a large share of the EPPP.',
  'Conducts a diagnostic interview on paper, interprets invented inventory profiles with their validity scales, reaches a reasoned differential diagnosis, and documents a risk assessment and safety plan.',
  ICD,
  [('The clinical interview: structure, rapport and history', 'The mental status examination', 'Write a mental status examination from a supplied interview transcript.'),
   ('Structured and semi-structured diagnostic interviews', 'Diagnosis with the DSM-5-TR and ICD-11: criteria and differential diagnosis', 'Reach a differential diagnosis for a supplied case and justify each rule-out.'),
   ('Broadband self-report inventories and validity scales', 'Symptom measures and measurement-based care', 'Interpret a supplied invented inventory profile, starting with the validity scales.'),
   ('Assessing suicide risk and planning for safety', 'Assessing the risk of violence', 'Week 7 midterm; document a risk assessment and a collaborative safety plan for a supplied case.'),
   ('Performance-based and observational methods', 'Assessment across cultures and with interpreters', 'Evaluate the cultural factors that bear on a supplied assessment.'),
   ('Case formulation', 'The integrated report and feedback', 'Write an integrated formulation from supplied multi-method data.')],
  'Write an integrated psychological assessment for a fictional adult client from supplied materials (an intake interview, a mental status examination, an invented inventory profile with validity scales, symptom measures and collateral information): reach a diagnosis with the differential diagnosis, document a risk assessment and a safety plan, write a case formulation, and give treatment recommendations with their evidence.')

C('G7', 'Adult psychopathology', 'S', ['C10'], ['G6', 'C13'],
  'Study adult psychological disorders at the depth clinicians need: epidemiology, course and comorbidity; the cognitive, behavioral, biological and social mechanisms of anxiety, obsessive-compulsive, trauma-related, depressive, bipolar, psychotic, substance use, eating, sleep, somatic symptom, dissociative and personality disorders; transdiagnostic and dimensional approaches; and the evidence linking mechanisms to treatment, through case vignettes.',
  'Diagnosis and treatment planning rest on knowing how each disorder develops, presents and changes; this is core discipline knowledge for health service psychologists and for the EPPP.',
  'Explains the mechanisms and course of the major adult disorders, distinguishes disorders that present alike, and connects a case formulation to the treatment evidence.',
  DIS,
  [('Epidemiology, comorbidity and course', 'Transdiagnostic and dimensional models (HiTOP and RDoC)', 'Compare categorical, transdiagnostic and dimensional descriptions of a supplied case.'),
   ('Anxiety disorders: mechanisms and maintenance', 'Obsessive-compulsive and related disorders', 'Formulate a supplied anxiety case with a maintenance model.'),
   ('Trauma, PTSD and dissociation', 'Depressive disorders: course, recurrence and mechanisms', 'Distinguish the trauma-related and mood presentations in supplied cases.'),
   ('Bipolar disorders', 'Psychosis and schizophrenia spectrum disorders', 'Week 7 midterm; analyze a supplied first-episode psychosis case and its differential diagnosis.'),
   ('Substance use and addictive disorders', 'Eating, sleep and somatic symptom disorders', 'Assess a supplied substance use case with stages of change and the evidence on treatment.'),
   ('Personality disorders', 'Suicide and self-harm: epidemiology, theories and prevention', 'Apply current theories of suicide to a supplied case formulation, with a prevention plan.')],
  'Write a grand-rounds case presentation for a fictional adult client with comorbid conditions from supplied records: present the history and symptoms, defend a diagnosis and differential diagnosis, explain the onset and maintenance with the mechanisms of the course, and link the formulation to a treatment plan grounded in the research.')

C('G8', 'Child and adolescent psychopathology', 'S', ['C7', 'C10'], ['G7'],
  'Study the disorders of childhood and adolescence in their developmental context: developmental psychopathology, attention-deficit/hyperactivity disorder, autism spectrum disorder, intellectual and learning disorders, oppositional and conduct problems, childhood anxiety and depression, trauma and maltreatment, eating disorders, self-harm and suicide in youth, and working with families and schools, through case vignettes.',
  'Many disorders begin in childhood; growth and lifespan development and assessment of children are tested on the EPPP and are central to child, school and family practice.',
  'Distinguishes typical from atypical development, recognizes the main childhood disorders and their developmental courses, and plans an assessment and evidence-based intervention with the family and school.',
  DIS,
  [('Developmental psychopathology: risk, resilience and pathways', 'Assessing children: multiple informants and developmental norms', 'Reconcile supplied parent, teacher and child reports in a case.'),
   ('Attention-deficit/hyperactivity disorder', 'Autism spectrum disorder', 'Evaluate a supplied referral for ADHD against the criteria and other explanations.'),
   ('Intellectual and specific learning disorders', 'Oppositional defiant and conduct disorders', 'Plan a parent-management intervention for a supplied conduct case.'),
   ('Anxiety disorders in childhood', 'Depression, bipolar disorder and suicide risk in youth', 'Week 7 midterm; formulate a supplied adolescent depression case, including the risk assessment.'),
   ('Trauma, maltreatment and the duty to report', 'Eating disorders and self-harm in adolescence', 'Decide the reporting and safety obligations in a supplied case.'),
   ('Working with families, schools and systems', 'Evidence-based treatments for youth', 'Match supplied youth cases to the treatments with the strongest evidence.')],
  'Write a child assessment and treatment plan for a fictional 9-year-old referred by school from supplied records (parent and teacher rating scales, a developmental history, school records and an invented testing summary): reconcile the informants, reach a diagnosis and differential diagnosis, address any safety or reporting obligations, and plan family- and school-based treatment with its evidence.')

C('G9', 'Evidence-based interventions I: behavioral and cognitive-behavioral therapies', 'S', ['C10', 'C12'], ['G7'],
  'Learn the behavioral and cognitive-behavioral therapies and their evidence: the therapeutic relationship, case formulation, behavioral activation, exposure and response prevention, cognitive restructuring, problem solving, skills training, dialectical behavior therapy, acceptance and commitment therapy, treatments for trauma, insomnia and substance use, and measurement-based care, through case vignettes and session transcripts.',
  'Treatment, intervention and prevention is a major content area of the EPPP, and cognitive-behavioral treatments have the broadest research support for many common disorders.',
  'Builds a cognitive-behavioral formulation, chooses and sequences interventions for a case, recognizes good and poor technique in a transcript, and tracks progress with measures.',
  TX,
  [('Evidence-based practice: research, expertise and client values', 'The therapeutic alliance and common factors', 'Identify alliance ruptures and repairs in a supplied session transcript.'),
   ('Behavioral assessment and functional analysis', 'Behavioral activation for depression', 'Write a functional analysis and an activation plan for a supplied case.'),
   ('Exposure therapy for anxiety and OCD', 'Cognitive restructuring', 'Design an exposure hierarchy for a supplied case and critique a supplied cognitive restructuring exchange.'),
   ('Trauma-focused treatments: prolonged exposure and cognitive processing therapy', 'Dialectical behavior therapy', 'Week 7 midterm; plan the first phase of treatment for a supplied trauma case.'),
   ('Acceptance and commitment therapy and mindfulness-based treatments', 'Treatments for insomnia and substance use', 'Choose between treatments for supplied cases with the evidence for each.'),
   ('Measurement-based care and progress monitoring', 'Adapting treatment for culture and context', 'Interpret a supplied progress graph and decide how to adjust treatment.')],
  'Write a complete treatment plan for a fictional client from a supplied intake record: a cognitive-behavioral case formulation, measurable goals, a session-by-session outline for the first eight sessions with the interventions and their evidence, the measures you will track, cultural adaptations, and how you will decide whether treatment is working.')

C('G10', 'Evidence-based interventions II: psychodynamic, humanistic, family, group and prevention approaches', 'S', ['G9'], ['C9'],
  'Learn the other major families of psychological treatment and their evidence: short-term psychodynamic therapy, interpersonal psychotherapy, emotion-focused and person-centered therapy, motivational interviewing, couple and family therapy, group therapy, treatment for children through parents, integration and the common factors, prevention and community interventions, and digital and stepped care, through case vignettes and session transcripts.',
  'Clinicians must choose among treatments and integrate them; the EPPP tests the theories, techniques and evidence of all the major approaches, as well as prevention.',
  'Compares the major treatment approaches on their theory, techniques and evidence, recognizes them in a transcript, and chooses or combines approaches for a case.',
  TX,
  [('Short-term psychodynamic therapy', 'Interpersonal psychotherapy', 'Identify the psychodynamic and interpersonal techniques in supplied transcripts.'),
   ('Person-centered and emotion-focused therapies', 'Motivational interviewing', 'Rewrite supplied therapist responses in a motivational interviewing style.'),
   ('Couple therapy', 'Family systems and family therapy', 'Draw and interpret a supplied family\'s interaction pattern from a systems point of view.'),
   ('Group therapy: factors, stages and leadership', 'Parent training and treatments delivered through caregivers', 'Week 7 midterm; plan a group for a supplied population.'),
   ('Prevention: universal, selective and indicated', 'Community and public mental health', 'Design a prevention program for a supplied community and its evaluation.'),
   ('Integration, common factors and treatment choice', 'Digital interventions and stepped care', 'Choose and justify a treatment for each of a set of supplied cases.')],
  'Write a comparative treatment analysis for a fictional client from supplied material: formulate the case from a psychodynamic, an interpersonal, a person-centered and a family systems point of view, compare what each would do in the first sessions with a short sample exchange, weigh the evidence for each with this client, and recommend an approach or an integration with your reasons.')

C('G11', 'Biological bases of behavior and psychopharmacology', 'T', ['C4', 'C13'], ['H8'],
  'Study the biological foundations that clinicians and researchers must know: neuroanatomy and neurotransmitter systems in behavior, genetics and epigenetics of psychological traits, the endocrine and immune systems and stress, sleep, the neuroscience of emotion and reward, brain injury and neurocognitive disorders, and psychopharmacology (pharmacokinetics, drug classes, mechanisms, effects and side effects, and collaboration with prescribers).',
  'Biological bases of behavior is a content area of the EPPP, and psychologists work alongside prescribers and must understand how medications and biology bear on their clients.',
  'Explains behavior and disorders at the level of brain systems, genes and hormones, describes the action, uses and risks of the major psychotropic drug classes, and communicates with a prescriber about a shared client.',
  MEDS,
  [('Functional neuroanatomy for psychologists', 'Neurotransmitter systems and behavior', 'Link supplied symptoms to the brain systems most involved.'),
   ('Behavioral genetics and epigenetics', 'The endocrine and immune systems, stress and health', 'Interpret supplied twin and adoption findings for a psychological trait.'),
   ('The neuroscience of emotion, reward and addiction', 'Sleep and circadian rhythms in health and disorder', 'Explain a supplied addiction case at the level of reward systems.'),
   ('Brain injury, epilepsy and neurocognitive disorders', 'Principles of psychopharmacology: pharmacokinetics and pharmacodynamics', 'Week 7 midterm; explain a supplied change in a client after a brain injury.'),
   ('Antidepressants and anxiolytics', 'Antipsychotics and mood stabilizers', 'Identify the medication effects and side effects in supplied client reports.'),
   ('Stimulants, substances and medications for addiction', 'Collaborating with prescribers and integrated care', 'Write a consultation note to a prescriber about a supplied shared client.')],
  'Write a biopsychosocial consultation for a fictional client with depression, insomnia and alcohol use who is starting a medication: explain the relevant biology, the medication\'s mechanism, expected effects, side effects and interactions in plain terms, how the biology and medication bear on the psychological treatment, and a note to the prescriber, staying within a psychologist\'s scope of practice.')

C('G12', 'Social and cultural bases of behavior and multicultural practice', 'W', ['C8'], ['G9'],
  'Study the social and cultural bases of behavior that clinicians and researchers apply: social cognition and influence in clinical settings, culture, identity and intersectionality, acculturation, racism and minority stress, gender and sexuality, socioeconomic status, religion and spirituality, disability, and culturally responsive assessment, treatment and research, under the APA Multicultural Guidelines.',
  'Social and cultural bases of behavior is a content area of the EPPP, and individual and cultural diversity is a profession-wide competency that shapes every assessment, treatment and study.',
  'Applies social and cultural research to clinical and research situations, analyzes how identity and context bear on a case, and adapts assessment and treatment in culturally responsive ways.',
  MC,
  [('Social cognition and influence in clinical settings', 'Culture: definitions, frameworks and the ecological model', 'Analyze a supplied clinical interaction for social influence and attribution.'),
   ('Identity, intersectionality and context', 'Acculturation and immigration', 'Map the identities and contexts relevant to a supplied case.'),
   ('Racism, discrimination and minority stress', 'Gender, sexual orientation and gender identity', 'Explain a supplied client\'s distress with the minority stress model.'),
   ('Socioeconomic status, poverty and health', 'Religion and spirituality', 'Week 7 midterm; analyze a supplied case where economic hardship and faith bear on treatment.'),
   ('Disability and accessibility', 'Culturally responsive assessment', 'Identify the cultural threats to validity in a supplied assessment.'),
   ('Culturally adapted treatments and the evidence', 'Diversity in research: samples, measures and generalization', 'Critique the sample and measures of a supplied study for generalizability.')],
  'Write a cultural formulation for a fictional client from supplied material, using the dimensions of the course (identity, cultural explanations of distress, stressors and supports, the client-clinician relationship), explain how it changes the assessment and treatment plan, and reflect on how your own background could shape your work with this client.')

C('G13', 'Ethics, law and professional practice in psychology', 'E', ['C10'], ['G6'],
  'Learn the ethics and law of psychological practice and research: the APA Ethical Principles of Psychologists and Code of Conduct, ethical decision making, competence, informed consent, confidentiality and its limits, the duty to warn and protect, mandated reporting, multiple relationships and boundaries, assessment and record keeping, research ethics, licensure and regulation, telepsychology, and malpractice, through case vignettes.',
  'Ethical, legal and professional issues is one of the two largest content areas of the EPPP, and ethical judgment protects clients, the public and the psychologist every day.',
  'Identifies the ethical standards and legal duties that apply to a situation, works through a structured decision-making process, and chooses and documents a defensible course of action.',
  ETHC,
  [('The APA Ethics Code: principles and standards', 'Ethical decision-making models', 'Apply a decision-making model to a supplied dilemma.'),
   ('Competence and its boundaries', 'Informed consent in therapy, assessment and research', 'Write an informed consent statement for a supplied service.'),
   ('Confidentiality, privacy and HIPAA', 'The duty to warn and protect and mandated reporting', 'Decide the confidentiality obligations in supplied cases and how to document them.'),
   ('Multiple relationships and boundaries', 'Assessment ethics, records and test security', 'Week 7 midterm; analyze supplied boundary dilemmas, including in small communities.'),
   ('Research ethics and scientific integrity', 'Licensure, regulation, complaints and malpractice', 'Identify the violations in a supplied research protocol and the remedies.'),
   ('Telepsychology, technology and interjurisdictional practice', 'Psychologists in forensic, organizational and public roles', 'Plan the safeguards for a supplied telepsychology practice across state lines.')],
  'Write an ethics consultation on a fictional complex case from supplied material (a therapist facing a client\'s threat toward another person, a request for records from a court and a possible multiple relationship): identify every ethical standard and legal duty involved, apply a decision-making model, compare the options, choose a course of action, and write the documentation, noting where the law of your own jurisdiction must be checked.')

C('G14', 'Supervision, consultation and interprofessional practice', 'E', ['G9'], ['G13'],
  'Learn the professional roles beyond direct treatment: models and ethics of clinical supervision, giving and receiving feedback, evaluation and remediation of trainees, consultation models (client-centered, consultee-centered, organizational and program), interprofessional collaboration in integrated care, program evaluation, and leadership and advocacy, under the APA supervision guidelines.',
  'Supervision and consultation are profession-wide competencies and a content area of the EPPP, and most psychologists soon supervise, consult and lead teams.',
  'Plans and conducts a supervision session, gives competency-based feedback, chooses a consultation model for a request, and collaborates effectively within an interprofessional team.',
  CPG,
  [('Models of clinical supervision', 'The supervisory relationship and alliance', 'Analyze a supplied supervision transcript for the model in use and the state of the alliance.'),
   ('Competency-based supervision and feedback', 'Evaluation, gatekeeping and remediation', 'Write competency-based feedback for a supplied trainee.'),
   ('Ethics and diversity in supervision', 'Consultation models and processes', 'Decide the responsibilities in a supplied supervision dilemma.'),
   ('School and organizational consultation', 'Interprofessional collaboration and integrated care', 'Week 7 midterm; plan a consultation for a supplied school request.'),
   ('Program evaluation: logic models and outcomes', 'Leadership, management and quality improvement', 'Build a logic model and evaluation plan for a supplied program.'),
   ('Advocacy and public policy', 'Self-care, burnout and professional development', 'Write a short advocacy brief on a supplied mental health policy question.')],
  'Prepare a supervision and consultation portfolio for a fictional clinic: a supervision agreement, a plan and sample feedback for a struggling trainee described in supplied evaluations, a consultation plan for a supplied request from a primary care team, and a logic model with an evaluation plan for one of the clinic\'s programs.')

C('G15', 'Integrative case conference: formulation, risk and treatment planning', 'S', ['G6', 'G9'], ['G7', 'G8', 'G13'],
  'Bring the clinical curriculum together in unfolding case conferences: intake and triage, diagnosis and formulation, risk assessment and crisis response, treatment planning and selection, managing ruptures and stuck treatment, ethics and law in practice, cultural factors, coordination with other professionals, and termination, across adult, child, couple and older adult cases presented as simulations with exhibits that change as the case unfolds.',
  'Real clinical work requires assessment, diagnosis, treatment, ethics and culture at once; this course rehearses that integration, which the integrated EPPP tests with scenario-based items.',
  'Works an unfolding case from intake to termination, making and defending the key decisions about diagnosis, risk, treatment, ethics and coordination at each stage.',
  CPG,
  [('Intake, triage and the first session', 'Formulation and diagnosis under uncertainty', 'Work a supplied intake case through triage and an initial formulation.'),
   ('Risk assessment and crisis intervention', 'Treatment planning and selection', 'Decide the level of care and the safety plan in a supplied unfolding crisis case.'),
   ('When treatment stalls: ruptures and nonresponse', 'Ethics and law in the case conference', 'Analyze a supplied stalled treatment with progress data and decide what to change.'),
   ('Couples and families in the case conference', 'Children and schools in the case conference', 'Week 7 midterm; work a supplied family case through formulation and plan.'),
   ('Older adults and medical comorbidity', 'Coordinating care with other professionals', 'Write coordination notes for a supplied older adult with medical illness.'),
   ('Termination and relapse prevention', 'Presenting a case', 'Present a supplied completed case with its outcome and lessons.')],
  'Present a complete fictional case at a mock case conference from supplied records that unfold over a course of treatment: intake, formulation and diagnosis, risk assessment and safety planning, the treatment plan and its evidence, a mid-treatment problem and how you addressed it, the ethical and cultural issues, coordination with other professionals, and the outcome and termination, written as a case presentation with the questions you would bring to the conference.')

C('G17', 'Research apprenticeship: from question to dissertation', 'E', ['G1', 'G3'], ['G2', 'G4'],
  'Carry a research project from question to defense in the style of a doctoral program: reading and synthesizing a literature, a precise question and hypotheses, choosing a design and measures, power analysis, preregistration, ethics review, data management and analysis plans, writing a proposal, presenting and defending, writing for publication, peer review, and preparing for comprehensive examinations.',
  'The research half of a doctorate is learned by doing; this apprenticeship rehearses each step on your own project with the standards that committees and journals apply.',
  'Writes a complete dissertation-style proposal with a preregistered analysis plan, defends it, and reviews another proposal as a journal reviewer would.',
  METH,
  [('From interest to question: reading and synthesizing a literature', 'Theory, hypotheses and the logic of a study', 'Write a literature synthesis and two testable hypotheses for your topic.'),
   ('Design and measurement choices', 'Power analysis and sample size', 'Choose the design and measures for your study and justify the sample size with a power analysis in code.'),
   ('Preregistration and the analysis plan', 'Ethics review and informed consent', 'Write the preregistration and the consent form for your study.'),
   ('Data management and reproducible analysis', 'Writing the proposal: introduction and method', 'Week 7 midterm; write the introduction and method of your proposal.'),
   ('Simulating data and rehearsing the analysis', 'Presenting and defending a proposal', 'Simulate data for your design and run your planned analysis on it in code.'),
   ('Writing for publication and peer review', 'Comprehensive examinations and the next steps', 'Write a structured peer review of a supplied manuscript.')],
  'Write and defend a dissertation-style proposal: a literature review, question and hypotheses, design, measures, power analysis, preregistered analysis plan with code run on simulated data, ethics and consent materials, and a timeline, followed by written answers to a supplied set of committee questions.')

# ---------------- licensure: the EPPP ----------------
C('P1', 'EPPP review I: biological, cognitive-affective and social-cultural bases, and lifespan development', 'S', ['G11', 'G12'], ['C5', 'C7', 'C12', 'C13'],
  'Review the scientific foundations of the EPPP: biological bases of behavior, cognitive-affective bases of behavior (learning, memory, emotion and motivation), social and cultural bases of behavior, and growth and lifespan development, with how the EPPP is organized and scored, timed practice in the exam\'s formats and scenario-based items.',
  'These four content areas make up nearly half of the current knowledge examination and run through the integrated EPPP\'s domains; reviewing them under time is how candidates close their gaps.',
  'Answers exam-style questions across the four foundation areas accurately under time, explains each answer, and keeps an error log that drives the next study session.',
  EPPP,
  [('How the EPPP works: the current examinations, the integrated EPPP and scoring', 'A study plan and the error log', 'Build a study plan from a supplied diagnostic result.'),
   ('Biological bases: brain, genetics and neurotransmitters', 'Biological bases: psychopharmacology and health', 'Complete supplied timed sets on the biological bases.'),
   ('Cognitive-affective bases: learning and memory', 'Cognitive-affective bases: emotion, motivation and cognition', 'Complete supplied timed sets on the cognitive-affective bases.'),
   ('Social bases: social cognition, influence and groups', 'Cultural bases: culture, identity and diversity', 'Week 7 midterm; complete a timed mixed set on the four areas so far.'),
   ('Lifespan development: childhood and adolescence', 'Lifespan development: adulthood and aging', 'Complete supplied timed sets on lifespan development.'),
   ('Mixed practice in the exam\'s formats', 'Error analysis and targeted review', 'Analyze your errors by content area and plan your next review cycle.')],
  'Final readiness check for the foundation areas: complete two supplied timed practice sets that mirror the content areas, analyze every error by area and type (knowledge gap, misreading, overthinking), remediate the three weakest topics, and write a revised study plan.',
  supplement=('Read the current EPPP content areas, the integrated EPPP announcement and the candidate handbook from ASPPB; requirements are set by each jurisdiction\'s licensing board.', [list(EPPP)]))

C('P2', 'EPPP review II: assessment, diagnosis, intervention, prevention and supervision', 'S', ['G6', 'G9', 'G10'], ['G5', 'G7', 'G8', 'G14', 'G15'],
  'Review the clinical content of the EPPP: assessment and diagnosis (psychometrics, test interpretation, interviewing, classification and differential diagnosis) and treatment, intervention, prevention and supervision (theories and techniques of the major therapies, the evidence base, prevention, consultation and supervision), with case-based and scenario items like those of the integrated EPPP.',
  'Assessment and diagnosis and treatment, intervention, prevention and supervision together make up nearly a third of the current knowledge examination, and they are the heart of the integrated EPPP\'s assessment, intervention and supervision domains.',
  'Answers clinical exam-style questions and multi-step case scenarios accurately under time, and explains why each distractor is wrong.',
  EPPP,
  [('Psychometrics for the exam: scores, reliability and validity', 'Test interpretation: cognitive and personality measures', 'Complete supplied timed sets on psychometrics and test interpretation.'),
   ('Interviewing, mental status and risk assessment', 'Diagnosis and differential diagnosis', 'Complete supplied case-based sets on diagnosis.'),
   ('Behavioral and cognitive-behavioral treatments', 'Psychodynamic, humanistic, systemic and group treatments', 'Complete supplied timed sets on treatment approaches.'),
   ('Treatment evidence, matching and outcome research', 'Prevention, crisis intervention and community approaches', 'Week 7 midterm; complete a timed mixed clinical set.'),
   ('Consultation and supervision', 'Special populations: children, older adults and health psychology', 'Complete supplied scenario sets on consultation, supervision and special populations.'),
   ('Mixed clinical practice in the exam\'s formats', 'Error analysis and targeted review', 'Analyze your errors by content area and plan your next review cycle.')],
  'Final readiness check for the clinical areas: complete two supplied timed practice sets with case scenarios, analyze every error by area and type, remediate the three weakest topics, and write a one-page summary of the decision rules you will use on exam day (for example, safety first, then assessment before treatment).',
  supplement=('Read the current EPPP content areas, the integrated EPPP announcement and the candidate handbook from ASPPB; requirements are set by each jurisdiction\'s licensing board.', [list(EPPP)]))

C('P3', 'EPPP review III: research, statistics, ethics and professional practice, with full practice exams', 'S', ['G1', 'G13'], ['P1', 'P2', 'G3'],
  'Review research methods and statistics and ethical, legal and professional issues for the EPPP, practice the integrated EPPP\'s scenario-based, extended multiple-choice and multimedia-style items, and take full-length timed practice exams with a test-day plan.',
  'Ethical, legal and professional issues is one of the two largest content areas of the current knowledge examination, ethical and professional practice is a fifth of the integrated EPPP, and full-length timed practice is the last step before the real exam.',
  'Answers research, statistics and ethics questions accurately under time, handles every item format of the integrated EPPP, and completes full-length practice exams with a plan for test day.',
  EPPP,
  [('Research design and validity for the exam', 'Statistics for the exam: tests, effect sizes and errors', 'Complete supplied timed sets on research and statistics.'),
   ('The Ethics Code for the exam: principles and standards', 'Confidentiality, duty to protect, reporting and records', 'Complete supplied timed ethics sets with legal scenarios.'),
   ('Multiple relationships, competence and supervision ethics', 'Licensure, regulation and professional practice', 'Complete supplied scenario sets on professional practice.'),
   ('Item formats of the integrated EPPP: scenarios and extended multiple choice', 'Pacing, flagging and managing a five-hour exam', 'Week 7 midterm; complete a timed mixed set in the integrated formats.'),
   ('Full-length practice exam I', 'Full-length practice exam II', 'Take two supplied full-length practice exams under timed conditions.'),
   ('Final error analysis and the last two weeks', 'Test day: logistics, rest and mindset', 'Write your test-day plan.')],
  'Final readiness check: take a supplied full-length practice exam under timed conditions, analyze your errors across all content areas, remediate the weakest areas, and write a test-day plan covering logistics, pacing, breaks and how you will handle difficult items.',
  supplement=('Read the current EPPP content areas, the integrated EPPP announcement and the candidate handbook from ASPPB; requirements are set by each jurisdiction\'s licensing board.', [list(EPPP)]))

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
