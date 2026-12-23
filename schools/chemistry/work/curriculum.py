"""The Chemistry and Biochemistry Learning Foundation curriculum: kindergarten through a bachelor's degree in chemistry
of the kind the American Chemical Society (ACS) approves, with the biochemistry and molecular biology that the
American Society for Biochemistry and Molecular Biology (ASBMB) looks for, to the first year of a PhD: review for the
placement exams, the first-year graduate courses, and the cumulative exams and research proposal that lead to candidacy.
K-12 is shared with the Architecture Learning Foundation (math through calculus, the sciences, English, history and
Python); the introductory college courses reuse the chemistry and biology of the Medicine, Neuroscience and Public
Health schools and the mathematics and physics of the Electrical and Computer Engineering school; two electives come
from the Mathematics school: same lessons, renumbered.
Writes work/courses_raw.json (writer-facing) and work/meta.json (site-facing extras)."""
import json, copy

ROOT = '/home/claude/chemistry'
KIT = '/home/claude/learning-foundation-kit/schools'
SRC = {s: {c['code']: c for c in json.load(open(f'{KIT}/{s}/work/courses_raw.json'))}
       for s in ('architecture', 'publichealth', 'neuro', 'med', 'ece', 'math')}

STAGES = [
    ('K', 'Elementary school (K–5)', 'Numbers, reading and writing, science, the world around us and first programs, learned with a grown-up close by.'),
    ('J', 'Middle school (6–8)', 'Ratios to algebra, reading and writing, life, physical and earth science, history, and programming in Python.'),
    ('H', 'High school (9–12)', 'Algebra through calculus and statistics, biology, chemistry and physics, English and history, and Python for data and simulation.'),
    ('C', 'College: the introductory courses', 'The first two years of a chemistry or biochemistry degree: general and organic chemistry, a first course in biochemistry, calculus through differential equations, linear algebra, statistics, calculus-based physics, biology and genetics, laboratory safety and practice, and scientific computing in Python.'),
    ('U', "Bachelor's degree: chemistry in depth", "The foundation and in-depth courses of a bachelor's degree of the kind the American Chemical Society (ACS) approves: analytical, inorganic and physical chemistry, instrumental analysis, structure determination, advanced organic and inorganic chemistry, polymers and nanomaterials, green chemistry, computational chemistry, the integrated laboratory taught on supplied data, and chemical information, communication and ethics."),
    ('B', "Bachelor's degree: biochemistry and molecular biology", 'The biochemistry and molecular biology of a degree built on the four core concepts of the American Society for Biochemistry and Molecular Biology (ASBMB): proteins and enzymes, metabolism, nucleic acids and the flow of information, molecular cell biology, biophysical chemistry, and biochemical methods.'),
    ('E', 'Electives', 'Optional mathematics that deepens the physical and computational courses: Fourier methods and partial differential equations, and numerical analysis.'),
    ('R', 'Graduate placement exam review', 'Review for the placement exams that entering PhD students sit in organic, inorganic, physical and analytical chemistry and in biochemistry, with timed practice sittings of the same length.'),
    ('G', 'PhD: first-year courses and the path to candidacy', 'First-year graduate courses in physical organic chemistry, synthesis, organometallic chemistry, quantum chemistry, statistical mechanics, advanced analytical chemistry, chemical biology and structural biology, and a research apprenticeship that practices the literature seminar, cumulative exams and the original research proposal.'),
]
LEVEL = {'K': 'elementary', 'J': 'middle', 'H': 'high', 'C': 'college', 'U': 'college', 'B': 'college', 'E': 'college', 'R': 'graduate', 'G': 'graduate'}
FINAL_MIN = {'elementary': 30, 'middle': 45, 'high': 60, 'college': 120, 'graduate': 150}
HOURS = {'elementary': '2–3', 'middle': '3–4', 'high': '4–6', 'college': '8–12', 'graduate': '10–14'}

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


# ---------------- reused courses: (school, old code, new code, chemistry reason) ----------------
REUSE = [
    ('architecture', 'K1', 'K1', 'Counting and number sense are where every measurement and every mole begins.'),
    ('architecture', 'K2', 'K2', 'Place value, multiplication and fractions are the arithmetic of amounts, ratios and recipes.'),
    ('architecture', 'K3', 'K3', 'Multi-digit operations, fractions and decimals are the arithmetic every calculation in chemistry rests on.'),
    ('architecture', 'K4', 'K4', 'Reading opens every label, book and set of instructions.'),
    ('architecture', 'K5', 'K5', 'Clear reading and writing let you follow a procedure exactly and record what you saw.'),
    ('architecture', 'K6', 'K6', 'Explaining your reasons in writing is the first step toward a laboratory report.'),
    ('architecture', 'K7', 'K7', 'Living things, weather and materials are a first look at the substances chemists study.'),
    ('architecture', 'K8', 'K8', 'Life, matter and energy are the first ideas of chemistry: what things are made of and how they change.'),
    ('architecture', 'K9', 'K9', 'Communities, maps and geography show where materials come from and how people use them.'),
    ('architecture', 'K10', 'K10', 'Instructions, patterns and algorithms are how chemists write and follow procedures.'),
    ('architecture', 'K11', 'K11', 'First programs in Python start the computing chemists use for calculations and data.'),
    ('architecture', 'J1', 'J1', 'Ratios, rates and rational numbers are the language of concentration and composition.'),
    ('architecture', 'J2', 'J2', 'Proportions, equations and probability prepare you for stoichiometry and for judging data.'),
    ('architecture', 'J3', 'J3', 'Pre-algebra, functions and geometry prepare you for formulas, graphs and the shapes of molecules.'),
    ('architecture', 'J4', 'J4', 'Reading and writing well underlies every course, report and paper that follows.'),
    ('architecture', 'J5', 'J5', 'Cells, body systems and heredity are the first look at the chemistry of life.'),
    ('architecture', 'J6', 'J6', 'Matter, motion, energy and electricity are the physical science chemistry is built on.'),
    ('architecture', 'J7', 'J7', 'Earth and space science shows chemistry at work in rocks, oceans, air and stars.'),
    ('architecture', 'J8', 'J8', 'History and geography show how materials, from bronze to fertilizer, shaped the world.'),
    ('architecture', 'J9', 'J9', 'Variables, decisions, loops and functions in Python are the tools for calculators and data analysis.'),
    ('architecture', 'H1', 'H1', 'Algebra and functions are the tools for every equation in chemistry.'),
    ('architecture', 'H2', 'H2', 'Geometry builds the spatial reasoning behind molecular shape, symmetry and crystals.'),
    ('architecture', 'H3', 'H3', 'Trigonometry and vectors describe waves, angles and the directions of bonds and forces.'),
    ('architecture', 'H4', 'H4', 'Precalculus brings exponential and logarithmic functions, the mathematics of pH, decay and rates.'),
    ('architecture', 'H5', 'H5', 'Calculus is the language of rates, of thermodynamics and of quantum mechanics.'),
    ('architecture', 'H6', 'H6', 'Statistics and probability prepare you to judge measurements and, later, to understand entropy.'),
    ('architecture', 'H7', 'H7', 'Biology explains cells and the living systems whose chemistry is biochemistry.'),
    ('architecture', 'H8', 'H8', 'Chemistry at this level introduces atoms, bonding, reactions, the mole, solutions, and acids and bases.'),
    ('architecture', 'H9', 'H9', 'Physics brings forces, energy, waves, light and electricity, which physical chemistry builds on.'),
    ('architecture', 'H10', 'H10', 'Literature and composition build the reading and writing every scientist uses.'),
    ('architecture', 'H11', 'H11', 'Rhetoric, research and professional writing prepare you for papers, proposals and talks.'),
    ('architecture', 'H12', 'H12', 'U.S. history and government explain the laws and agencies that regulate chemicals and fund science.'),
    ('architecture', 'H13', 'H13', 'World history and geography show how chemistry, industry and resources shaped nations.'),
    ('architecture', 'H14', 'H14', 'Python for data, algorithms and simulations prepares you for fitting data and simulating molecules.'),
    ('publichealth', 'C4', 'C1', 'Atoms, the mole, stoichiometry, gases, thermochemistry, bonding and solutions are the foundation of the whole degree.'),
    ('neuro', 'C4', 'C2', 'Kinetics, equilibrium, acids and bases, thermodynamics and electrochemistry are the quantitative core that analytical and physical chemistry deepen.'),
    ('ece', 'C1', 'C4', 'Integration techniques and series are needed for thermodynamics, kinetics and quantum mechanics.'),
    ('ece', 'C2', 'C5', 'Partial derivatives and multiple integrals are the mathematics of thermodynamics and of orbitals in three dimensions.'),
    ('ece', 'C3', 'C6', 'Vectors, matrices and eigenvalues are the language of quantum chemistry, symmetry and spectroscopy.'),
    ('ece', 'C4', 'C7', 'Differential equations describe reaction kinetics, diffusion and the Schrödinger equation.'),
    ('ece', 'C5', 'C8', 'Probability and inference underlie the treatment of measurements and all of statistical thermodynamics.'),
    ('ece', 'C6', 'C9', 'Mechanics, energy and momentum are the physics beneath kinetic theory, thermodynamics and molecular motion.'),
    ('ece', 'C7', 'C10', 'Electric and magnetic fields and potentials are the physics beneath bonding, electrochemistry and spectroscopy.'),
    ('publichealth', 'C2', 'C12', 'Molecules, cells, metabolism and gene expression in outline are the biology that biochemistry explains chemically.'),
    ('publichealth', 'C3', 'C13', 'Evolution and physiology supply the two ideas, evolution and homeostasis, that biochemistry is understood within.'),
    ('med', 'C5', 'C14', 'Structure, stereochemistry, mechanisms and the reactions of the main functional groups are the foundation of organic chemistry.'),
    ('med', 'C6', 'C15', 'Spectroscopy, aromatic and carbonyl chemistry and the organic chemistry of biomolecules complete the organic foundation.'),
    ('med', 'C9', 'C16', 'Proteins, enzymes and metabolism in one course are the biochemistry foundation every certified chemistry graduate has.'),
    ('neuro', 'C7', 'C17', 'Inheritance, gene expression and the tools of molecular biology prepare you for the molecular biology of the biochemistry courses.'),
    ('math', 'C20', 'E1', 'Fourier series and the heat, wave and Laplace equations are the mathematics of spectroscopy, diffusion and the Schrödinger equation.'),
    ('math', 'C17', 'E2', 'Root finding, integration, linear systems and differential equations done numerically are the methods inside every computational chemistry program.'),
]
NEWCODE = {(s, old): new for s, old, new, _ in REUSE}
REQ_OVERRIDE = {  # reused college courses: prerequisites restated in this school's codes
    'C1': (['H8', 'H1'], []),
    'C2': (['C1'], []),
    'C4': (['H5'], ['H4']),
    'C5': (['C4'], ['H3']),
    'C6': (['H4'], ['C4']),
    'C7': (['C4'], ['C6']),
    'C8': (['C4'], ['C5', 'H14']),
    'C9': (['H5'], ['H9', 'C4']),
    'C10': (['C9', 'C4'], ['C5']),
    'C12': (['H7', 'H8'], []),
    'C13': (['C12'], []),
    'C14': (['C2'], []),
    'C15': (['C14'], []),
    'C16': (['C15', 'C12'], []),
    'C17': (['C12'], []),
    'E1': (['C5', 'C6', 'C7'], []),
    'E2': (['C5', 'C6'], ['C7', 'H14']),
}
ELECTIVE = {'E1', 'E2'}
KEEP_LEVEL = set()   # reused courses whose own level must be kept whatever stage they are filed under

dropped = []
for s, old, new, why in REUSE:
    t = copy.deepcopy(SRC[s][old])
    t['code'] = new
    t['stage'] = new[0]
    if new not in KEEP_LEVEL:
        t['level'] = LEVEL[new[0]]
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

# ---------------- free readings (each found online on Dec 22, 2026) ----------------
PRUDENT = ('National Research Council: Prudent Practices in the Laboratory (2011), free at the NCBI Bookshelf', 'https://www.ncbi.nlm.nih.gov/books/NBK55878/')
WEISS = ('Charles J. Weiss: Scientific Computing for Chemists with Python (free online book)', 'https://weisscharlesj.github.io/SciCompforChemists/notebooks/introduction/intro.html')
LT_HARVEY = ('LibreTexts: Analytical Chemistry 2.1 (David Harvey)', 'https://chem.libretexts.org/Bookshelves/Analytical_Chemistry/Analytical_Chemistry_2.1_(Harvey)')
LT_INSTR = ('LibreTexts: Instrumental Analysis (David Harvey)', 'https://chem.libretexts.org/Bookshelves/Analytical_Chemistry/Instrumental_Analysis_(LibreTexts)')
LT_BARRON = ('LibreTexts: Physical Methods in Chemistry and Nano Science (Barron)', 'https://chem.libretexts.org/Bookshelves/Analytical_Chemistry/Physical_Methods_in_Chemistry_and_Nano_Science_(Barron)')
LT_INORG = ('LibreTexts: Inorganic Chemistry', 'https://chem.libretexts.org/Bookshelves/Inorganic_Chemistry/Inorganic_Chemistry_(LibreTexts)')
LT_INORG_SHELF = ('LibreTexts inorganic chemistry bookshelf: Organometallic Chemistry (Evans) and Introduction to Organometallic Chemistry (Ghosh and Balakrishna)', 'https://chem.libretexts.org/Bookshelves/Inorganic_Chemistry')
MIT_504 = ('MIT OpenCourseWare 5.04 Principles of Inorganic Chemistry II (Fall 2008, archived)', 'https://dspace.mit.edu/handle/1721.1/151194')
MIT_560 = ('MIT OpenCourseWare 5.60 Thermodynamics & Kinetics (Spring 2008)', 'https://ocw.mit.edu/courses/5-60-thermodynamics-kinetics-spring-2008/')
MIT_561 = ('MIT OpenCourseWare 5.61 Physical Chemistry (Fall 2017)', 'https://ocw.mit.edu/courses/5-61-physical-chemistry-fall-2017/')
MIT_562 = ('MIT OpenCourseWare 5.62 Physical Chemistry II (Spring 2008)', 'https://ocw.mit.edu/courses/5-62-physical-chemistry-ii-spring-2008/')
MIT_572 = ('MIT OpenCourseWare 5.72 Statistical Mechanics (Spring 2012)', 'https://ocw.mit.edu/courses/5-72-statistical-mechanics-spring-2012/')
MIT_573 = ('MIT OpenCourseWare 5.73 Quantum Mechanics I (Fall 2018)', 'https://ocw.mit.edu/courses/chemistry/5-73-quantum-mechanics-i-fall-2018/syllabus/')
LT_SIMONS_QMIC = ('LibreTexts: Quantum Mechanics in Chemistry (Simons and Nichols)', 'https://chem.libretexts.org/Bookshelves/Physical_and_Theoretical_Chemistry_Textbook_Maps/Quantum_Mechanics__in_Chemistry_(Simons_and_Nichols)')
LT_SIMONS_ATC = ('LibreTexts: Advanced Theoretical Chemistry (Jack Simons)', 'https://chem.libretexts.org/Bookshelves/Physical_and_Theoretical_Chemistry_Textbook_Maps/Advanced_Theoretical_Chemistry_(Simons)')
LT_TDQMS = ('LibreTexts: Time-Dependent Quantum Mechanics and Spectroscopy, 2025 edition (Tokmakoff)', 'https://chem.libretexts.org/Bookshelves/Physical_and_Theoretical_Chemistry_Textbook_Maps/Time-Dependent_Quantum_Mechanics_and_Spectroscopy_2025e_(Tokmakoff)')
REICH = ("Hans Reich's collection of organic chemistry data (ACS Division of Organic Chemistry)", 'https://organicchemistrydata.org/hansreich/')
REICH_NMR = ("Hans Reich's collection: NMR spectroscopy data (ACS Division of Organic Chemistry)", 'https://organicchemistrydata.org/hansreich/resources/nmr/')
REUSCH_SPEC = ("William Reusch's Virtual Textbook of Organic Chemistry: Spectroscopy (ACS Division of Organic Chemistry)", 'https://organicchemistrydata.org/reusch/virtualtext/spectroscopy/')
SCHALLER = ('Chris Schaller: Structure & Reactivity in Organic, Biological and Inorganic Chemistry (free online text)', 'https://employees.csbsju.edu/cschaller/srobi.htm')
SCHALLER_POLY = ('Chris Schaller: Polymer Chemistry, in Structure & Reactivity (free online text)', 'https://employees.csbsju.edu/cschaller/Advanced/Polymers/Polyindex.htm')
MIT_543 = ('MIT OpenCourseWare 5.43 Advanced Organic Chemistry (Spring 2007)', 'https://ocw.mit.edu/courses/5-43-advanced-organic-chemistry-spring-2007/')
MYERS = ('Andrew Myers research group, Harvard: Chemistry 215 handouts, Advanced Organic Chemistry: Synthesis of Complex Molecules', 'https://myers.faculty.chemistry.harvard.edu/pages/chemistry-215-handouts')
ACS_GREEN = ('American Chemical Society: 12 Principles of Green Chemistry', 'https://www.acs.org/green-chemistry-sustainability/principles/12-principles-of-green-chemistry.html')
EPA_GREEN = ('US EPA: Basics of Green Chemistry', 'https://www.epa.gov/greenchemistry/basics-green-chemistry')
MIT_5301 = ('MIT OpenCourseWare 5.301 Chemistry Laboratory Techniques (January 2012), with the Digital Lab Techniques Manual videos', 'https://ocw.mit.edu/courses/5-301-chemistry-laboratory-techniques-january-iap-2012/')
OBAS = ('National Academies: On Being a Scientist: A Guide to Responsible Conduct in Research, third edition (2009)', 'https://www.nationalacademies.org/read/12192')
LT_FOB = ('LibreTexts: Fundamentals of Biochemistry (Jakubowski and Flatt)', 'https://bio.libretexts.org/Bookshelves/Biochemistry/Fundamentals_of_Biochemistry_(Jakubowski_and_Flatt)')
MIT_507 = ('MIT OpenCourseWare 5.07SC Biological Chemistry I (Fall 2013)', 'https://ocw.mit.edu/courses/5-07sc-biological-chemistry-i-fall-2013/')
MIT_508 = ('MIT OpenCourseWare 5.08J Biological Chemistry II (Spring 2016)', 'https://ocw.mit.edu/courses/5-08j-biological-chemistry-ii-spring-2016/')
BERGTROM = ('LibreTexts: Basic Cell and Molecular Biology (Bergtrom)', 'https://bio.libretexts.org/Bookshelves/Cell_and_Molecular_Biology/Basic_Cell_and_Molecular_Biology_(Bergtrom)')
LT_BPC = ('LibreTexts: Concepts in Biophysical Chemistry (Tokmakoff)', 'https://chem.libretexts.org/Bookshelves/Biological_Chemistry/Concepts_in_Biophysical_Chemistry_(Tokmakoff)')
PDB101 = ('RCSB Protein Data Bank, PDB-101: Guide to Understanding PDB Data', 'https://pdb101.rcsb.org/learn/guide-to-understanding-pdb-data/')
ACS_EXAMS = ('ACS Exams Institute: the list of examinations', 'https://uwm.edu/acs-exams/instructors/assessment-materials/exams/')
ASBMB_CORE = ('ASBMB: Characteristics of an accredited program, with the four core concepts', 'https://asbmb.org/education/accreditation/characteristics')

# ---------------- C: the two new introductory courses ----------------
C('C3', 'Laboratory safety and the practice of chemistry', 'L', ['C1'], ['C2'],
  'Working safely and measuring well: recognizing hazards, assessing and minimizing risk and preparing for emergencies (RAMP), the Globally Harmonized System, labels and safety data sheets, toxicity, flammability, reactivity and incompatible chemicals, protective equipment, fume hoods and other controls, storage and waste, the laboratory notebook, glassware, balances and volumetric measurement, significant figures, uncertainty and its propagation, calibration, solutions and dilutions, the core techniques (heating, filtering, extracting, distilling, recrystallizing and titrating), and writing a hazard assessment and a laboratory report.',
  'Chemistry is an experimental science, and the ACS guidelines treat safety as a skill built from the first course on. This school has no laboratory, so this course teaches what can be learned without one: how to judge a hazard, plan an experiment, measure, and record.',
  'Reads a label and a safety data sheet and writes a hazard assessment for a supplied procedure, chooses controls and protective equipment, sorts supplied chemicals and wastes into compatible groups, keeps a notebook another chemist could follow, reports results with correct significant figures and propagated uncertainty, and plans the preparation of a solution.',
  PRUDENT,
  [('A culture of safety: RAMP and learning from incidents', 'Hazard communication: pictograms, labels and safety data sheets', 'Read a supplied label and safety data sheet and list the hazards.'),
   ('Toxicity, exposure and dose: routes, limits and chronic hazards', 'Flammable, reactive and incompatible chemicals; compressed gases and cryogens', 'Sort supplied chemicals into compatible storage groups.'),
   ('Minimizing risk: the hierarchy of controls, fume hoods and protective equipment', 'Emergencies, spills, fires and first aid; waste and its disposal', 'Write a hazard assessment for a supplied procedure.'),
   ('The laboratory notebook, honest records and reports', 'Measurement: balances, volumetric glassware, significant figures and uncertainty', 'Week 7 midterm; propagate uncertainty through a supplied calculation.'),
   ('Solutions, dilutions and standards; calibration and blanks', 'Heating, cooling, filtering and drying; melting points', 'Plan the preparation of a supplied standard solution.'),
   ('Separating and purifying: extraction, distillation, recrystallization and chromatography', 'Titration, pH measurement, and planning an experiment from hazard assessment to waste', 'Plan a supplied experiment from hazard assessment to waste.')],
  'Prepare a complete pre-laboratory package for a supplied preparation of a simple compound: a hazard assessment using RAMP built from supplied safety data sheet extracts, the controls and protective equipment, a reagent table with amounts and the limiting reagent, a step-by-step plan with each measurement and its uncertainty, a waste plan, and a notebook page laid out for the work; then analyze a supplied set of results and report the yield and purity with their uncertainty.')

C('C11', 'Scientific computing for chemistry in Python', 'P', ['H14', 'C2'], ['C4', 'C8'],
  "Python as a chemist uses it, written so every program runs in the page: numbers, units and significant figures in code, chemical formulas, molar masses and composition from text, lists, dictionaries and functions for chemical data, reading and cleaning data, the statistics of measurements, linear and nonlinear least-squares fitting (calibration lines, rate laws, Arrhenius plots and binding curves), propagation of uncertainty and simulation of error, solving equilibrium, charge-balance and mass-balance equations numerically, integrating rate equations, matrices for balancing equations and for mixtures, random walks and Monte Carlo methods, molecules as data (line notations and graphs), and tested, reproducible programs.",
  'Chemists now fit, simulate and automate as a matter of course, and the ACS guidelines expect computational skill. This course turns the Python of the high-school line into a working tool for every quantitative course that follows.',
  'Writes and tests Python that parses formulas, fits calibration and kinetic data with uncertainties, solves equilibrium problems numerically, integrates a reaction mechanism, simulates measurement error, and analyzes molecules written in line notation; explains what each result means and how far to trust it.',
  WEISS,
  [('Numbers, units, significant figures and rounding in code', 'Strings and parsing: chemical formulas, molar mass and percent composition', 'Write a function that returns the molar mass of a supplied formula.'),
   ('Lists, dictionaries and functions: the periodic table as data', 'Reading, cleaning and summarizing a supplied data set', 'Clean supplied titration data and summarize it.'),
   ('Statistics of measurements: mean, standard deviation, confidence intervals and outliers', 'Linear least squares: calibration lines, residuals and the uncertainty of a prediction', 'Fit a supplied calibration line and report an unknown with its uncertainty.'),
   ('Linearized and nonlinear fitting: rate laws, Arrhenius plots and binding curves', 'Propagation of uncertainty and Monte Carlo simulation of error', 'Week 7 midterm; fit a supplied kinetic run.'),
   ("Solving equations numerically: equilibrium, charge and mass balance, bisection and Newton's method", 'Integrating rate equations: Euler and Runge–Kutta methods for mechanisms', 'Simulate a supplied consecutive reaction.'),
   ("Matrices: balancing equations, mixtures by Beer's law and linear systems", 'Molecules as data: line notation, graphs, rings and unsaturation; tests and reproducible work', 'Write and test a function that analyzes supplied molecules.')],
  'Build a small, tested chemistry toolkit in Python and use it on supplied data: parse formulas and compute molar masses, fit a calibration line and report an unknown with a confidence interval, fit a kinetic run to find the order and the rate constant, simulate a two-step mechanism numerically and compare it with the data, and write a short report that says what each result means and how far it can be trusted.')

# ---------------- U: chemistry in depth ----------------
C('U1', 'Analytical chemistry: quantitative analysis', 'T', ['C2'], ['C3', 'C8'],
  'The science of chemical measurement: the analytical process, sampling and sample preparation, statistics for analytical data (confidence intervals, significance tests and outliers), calibration, standard addition and internal standards, detection limits, figures of merit and method validation, activity and the systematic treatment of equilibrium, acid–base equilibria and titrations, buffers and polyprotic systems, complexation and EDTA titrations, precipitation, gravimetry and solubility, redox equilibria and titrations, potentiometry and ion-selective electrodes, and a first look at spectrophotometry and separations.',
  'Every claim in chemistry rests on a measurement, and analytical chemistry is the discipline of making one that can be trusted. It is one of the five foundation areas of an ACS-approved degree and the subject of one of the placement exams.',
  'Designs a sampling and calibration plan, treats replicate data statistically and reports a result with its confidence interval, solves equilibrium problems systematically with activity where it matters, computes and reads titration curves of four kinds, and judges whether a method is fit for its purpose.',
  LT_HARVEY,
  [('The analytical process: problems, methods, samples and figures of merit', 'Statistics I: errors, distributions, confidence intervals and propagation of uncertainty', 'Report supplied replicate data with a confidence interval.'),
   ('Statistics II: significance tests, outliers and comparing methods', 'Calibration: external standards, standard addition, internal standards and detection limits', 'Find an unknown from supplied standard-addition data.'),
   ('Sampling and sample preparation', 'Equilibrium done properly: activity, ionic strength and the systematic treatment', 'Solve a supplied solubility problem with activity coefficients.'),
   ('Acid–base equilibria: weak acids and bases, buffers and polyprotic systems', 'Acid–base titrations: curves, indicators and end points', 'Week 7 midterm; compute points on a supplied titration curve.'),
   ('Complexation equilibria and EDTA titrations', 'Precipitation, gravimetric analysis and precipitation titrations', 'Analyze supplied water-hardness titration data.'),
   ('Redox equilibria, the Nernst equation and redox titrations', 'Potentiometry and ion-selective electrodes; a first look at spectrophotometry and separations', 'Evaluate a supplied potentiometric method.')],
  'Validate an analytical method from supplied data: a calibration set, replicates of a control sample, a spiked sample and a comparison with a reference method. Report linearity, precision, accuracy, the detection limit and the uncertainty of a result, test whether the two methods differ, and write a one-page statement of whether the method is fit for a stated purpose.')

C('U2', 'Inorganic chemistry: structure, bonding and periodicity', 'T', ['C2'], ['C14'],
  'The chemistry of all the elements: atomic structure, effective nuclear charge and periodic trends, bonding models (Lewis structures, VSEPR, valence bond theory, and molecular orbital theory for diatomic and simple polyatomic molecules), molecular symmetry and point groups, the solid state (packing, ionic structures, lattice energy and the Born–Haber cycle, and band theory), acid–base and donor–acceptor chemistry (Brønsted, Lewis and hard–soft ideas), redox chemistry with Latimer, Frost and Pourbaix diagrams, the descriptive chemistry of the main groups, and coordination chemistry: structure, isomerism, nomenclature, crystal field and ligand field theory, magnetism and color.',
  'Inorganic chemistry covers most of the periodic table, from catalysts and batteries to the metal ions in enzymes. It is one of the five foundation areas of an ACS-approved degree and the subject of one of the placement exams.',
  'Predicts structures, bonding and trends from position in the periodic table, builds molecular orbital diagrams for small molecules, assigns point groups, computes lattice energies and densities, reads redox diagrams, and names, draws and counts d electrons and unpaired spins for coordination compounds.',
  LT_INORG,
  [('Atomic structure, orbitals, shielding and periodic trends', 'Simple bonding: Lewis structures, formal charge, VSEPR and polarity', 'Rationalize supplied trends in ionization energy and radius.'),
   ('Molecular symmetry: operations, elements and point groups', 'Molecular orbital theory: diatomic molecules and bond order', 'Assign point groups to supplied molecules.'),
   ('Molecular orbitals of polyatomic molecules and frontier orbitals', 'The solid state: close packing, unit cells and ionic structures', 'Compute the density of a supplied crystal from its unit cell.'),
   ('Lattice energy, the Born–Haber cycle and band theory', 'Acids and bases: Brønsted trends, Lewis acids and the hard–soft principle', 'Week 7 midterm; build a Born–Haber cycle from supplied data.'),
   ('Redox chemistry: potentials and Latimer, Frost and Pourbaix diagrams', 'Descriptive chemistry of the main-group elements', 'Predict disproportionation from a supplied Latimer diagram.'),
   ('Coordination compounds: ligands, geometry, isomerism and nomenclature', 'Crystal field and ligand field theory: splitting, spin, magnetism and color', 'Predict the spin state and magnetic moment of supplied complexes.')],
  'Write a report on one element of the d block: its electron configuration and periodic trends, its common oxidation states with a Latimer or Frost diagram built from supplied potentials, one solid-state structure with a density calculation, and three coordination compounds with their geometries, isomers, d-electron counts, crystal field splitting, predicted magnetic moments, and colors explained.')

C('U3', 'Physical chemistry I: thermodynamics and equilibrium', 'T', ['C2', 'C5', 'C9'], ['C7'],
  'The energetics of matter: gases (ideal and real, and equations of state), the first law (work, heat, internal energy and enthalpy, heat capacities and thermochemistry), the second and third laws (entropy, the Carnot cycle and absolute entropies), the Gibbs and Helmholtz energies, the fundamental equations and Maxwell relations, the chemical potential, phase equilibria of pure substances (the Clapeyron and Clausius–Clapeyron equations), mixtures (partial molar quantities, ideal and nonideal solutions, activity, colligative properties and phase diagrams), chemical equilibrium and its response to temperature and pressure, and electrochemical cells.',
  'Thermodynamics tells a chemist which changes are possible and how far they go. With quantum mechanics and kinetics it makes up physical chemistry, one of the five foundation areas of an ACS-approved degree and, for many students, the hardest of the placement exams.',
  'Computes work, heat and the changes in internal energy, enthalpy, entropy and Gibbs energy for physical and chemical processes, derives and uses Maxwell relations, reads and builds phase diagrams, treats mixtures with chemical potentials and activities, and finds equilibrium constants and cell potentials and their dependence on temperature.',
  MIT_560,
  [('Gases: the ideal gas, real gases, equations of state and the critical point', 'The first law: work, heat, internal energy and state functions', 'Compute work and heat for supplied expansions.'),
   ('Enthalpy, heat capacities and thermochemistry', 'The second law: entropy, the Carnot cycle and spontaneous change', 'Compute a reaction enthalpy at a new temperature from supplied data.'),
   ('Entropy calculations and the third law', 'Gibbs and Helmholtz energies, the fundamental equations and Maxwell relations', 'Derive and use a Maxwell relation for a supplied gas.'),
   ('The chemical potential and phase equilibria of pure substances', 'Mixtures: partial molar quantities and ideal solutions', 'Week 7 midterm; estimate a vapor pressure with the Clausius–Clapeyron equation.'),
   ('Nonideal solutions, activity and colligative properties', 'Phase diagrams of mixtures: distillation, eutectics and the phase rule', 'Read compositions and amounts from a supplied phase diagram.'),
   ('Chemical equilibrium: the equilibrium constant and its dependence on temperature and pressure', 'Electrochemistry: cells, the Nernst equation and the thermodynamics of ions', 'Find an equilibrium constant from supplied cell data.')],
  'Carry out a complete thermodynamic analysis of one industrial or biological reaction from supplied tabulated data: the standard enthalpy, entropy and Gibbs energy at 298 K and at the operating temperature using heat capacities, the equilibrium constant and composition at two temperatures and pressures, the effect of nonideality in outline, and a recommendation of operating conditions with the reasoning set out.')

C('U4', 'Physical chemistry II: quantum chemistry and spectroscopy', 'T', ['C2', 'C5', 'C6', 'C10'], ['C7'],
  'The quantum theory of atoms and molecules: the failures of classical physics, wave–particle duality, the Schrödinger equation, operators, eigenvalues and expectation values, the postulates, the particle in a box, tunneling, the harmonic oscillator, the rigid rotor and angular momentum, the hydrogen atom, spin and the Pauli principle, many-electron atoms and term symbols, the variational method and perturbation theory, the Born–Oppenheimer approximation, molecular orbital theory of diatomic molecules, Hückel theory of conjugated molecules, and rotational, vibrational, electronic and magnetic resonance spectroscopy with their selection rules.',
  'Bonding, spectra and reactivity are all quantum mechanics. This course gives the theory every later course leans on, and it is the quantum third of the physical chemistry placement exam.',
  'Solves the model systems and uses them to estimate energies, wavelengths and probabilities, works with operators and commutators, uses the variational method and first-order perturbation theory, builds molecular orbital and Hückel descriptions, and extracts bond lengths, force constants and energy levels from supplied spectra.',
  MIT_561,
  [('Why quantum mechanics: blackbody radiation, the photoelectric effect, spectra and matter waves', 'The Schrödinger equation, wavefunctions, operators and the postulates', 'Compute de Broglie wavelengths and photon energies for supplied cases.'),
   ('The particle in a box in one, two and three dimensions; tunneling', 'The harmonic oscillator and vibrational spectroscopy', 'Estimate the absorption wavelength of a supplied conjugated dye with the box model.'),
   ('Angular momentum and the rigid rotor: rotational spectroscopy', 'The hydrogen atom: orbitals, energies and radial distributions', 'Find a bond length from a supplied rotational spectrum.'),
   ('Spin, the Pauli principle, many-electron atoms and term symbols', 'Approximation methods: the variational principle and perturbation theory', 'Week 7 midterm; apply the variational method to a supplied trial function.'),
   ('The Born–Oppenheimer approximation and molecular orbitals of diatomic molecules', 'Hückel theory and the electronic structure of conjugated molecules', 'Solve the Hückel problem for a supplied molecule.'),
   ('Vibrational–rotational and electronic spectroscopy: selection rules and the Franck–Condon principle', 'Magnetic resonance: nuclear spin, chemical shift and coupling', 'Extract a force constant and an anharmonicity from a supplied spectrum.')],
  'Analyze one diatomic molecule completely from supplied spectroscopic data: its rotational constant and bond length, its fundamental frequency, force constant and anharmonicity, the populations of its levels at room temperature, a molecular orbital diagram with bond order, and a comparison of each result with the harmonic-oscillator and rigid-rotor predictions; check the numbers with Python.')

C('U5', 'Physical chemistry III: statistical thermodynamics, kinetics and dynamics', 'T', ['U3', 'U4'], ['C8', 'C7'],
  'From molecules to bulk behavior and rates: the Boltzmann distribution, partition functions (translational, rotational, vibrational and electronic), the statistical basis of internal energy, entropy and equilibrium constants, heat capacities of gases and solids, the kinetic theory of gases, collisions and transport (diffusion, viscosity and thermal conductivity), rate laws, integrated rate laws and how rates are measured, mechanisms, the steady-state and pre-equilibrium approximations, chain, enzyme, surface and photochemical reactions, the temperature dependence of rates, collision theory, transition-state theory, potential energy surfaces, and reactions in solution including diffusion control and electron transfer.',
  'Statistical mechanics connects the quantum levels of a molecule to the thermodynamics of a mole, and kinetics says how fast change happens. Together with the first two courses this completes the physical chemistry of the degree and of the placement exam.',
  'Computes partition functions and thermodynamic properties from molecular data, predicts equilibrium constants statistically, uses kinetic theory for collision rates and transport, determines rate laws and rate constants from data, derives rate laws from mechanisms, and applies collision and transition-state theory to activation parameters.',
  MIT_562,
  [('The Boltzmann distribution and the molecular partition function', 'Translational, rotational, vibrational and electronic partition functions', 'Compute level populations for a supplied molecule.'),
   ('Thermodynamic functions from partition functions: energy, entropy and heat capacity', 'Statistical equilibrium constants; heat capacities of solids', 'Compute a molar entropy from supplied molecular constants.'),
   ('The kinetic theory of gases: speeds, collisions and the mean free path', 'Transport: diffusion, viscosity and thermal conductivity', 'Compute collision frequencies for a supplied gas.'),
   ('Rate laws, integrated rate laws and how rates are measured', 'Mechanisms: elementary steps, the steady-state and pre-equilibrium approximations', 'Week 7 midterm; determine a rate law from supplied initial-rate data.'),
   ('Complex reactions: chains, enzyme and surface catalysis, and photochemistry', 'Temperature dependence: Arrhenius behavior and collision theory', 'Derive the rate law of a supplied mechanism.'),
   ('Transition-state theory, the Eyring equation and potential energy surfaces', 'Reactions in solution: diffusion control, ionic strength and electron transfer', 'Find activation parameters from supplied rate constants.')],
  'Take one gas-phase reaction from molecular data to a rate: compute the partition functions of the reactants from supplied constants, the statistical equilibrium constant, the collision frequency, and a transition-state-theory rate constant with a supplied barrier; then fit supplied rate constants at several temperatures for Arrhenius and Eyring parameters and compare theory with experiment.')

C('U6', 'Instrumental analysis', 'T', ['U1'], ['U4', 'C10'],
  "How modern instruments measure: signals, noise and the enhancement of signal-to-noise ratio, the components of optical instruments, molecular absorption and luminescence spectroscopy, infrared and Raman spectroscopy, atomic absorption, emission and inductively coupled plasma methods, nuclear magnetic resonance as an analytical tool, mass spectrometry (ion sources, mass analyzers, resolution, isotope patterns and tandem methods), separation theory (plate theory, the van Deemter equation and resolution), gas and liquid chromatography and their detectors, capillary electrophoresis, hyphenated methods, electroanalytical methods (potentiometry, voltammetry and coulometry), surface and thermal analysis, and choosing and validating a method.",
  'Almost every measurement in a modern laboratory is made by an instrument, and a chemist who knows how the signal arises knows when to believe it. This is the in-depth course of the analytical area and half of the analytical placement exam.',
  "Explains how each major instrument produces its signal, calculates signal-to-noise ratios, detection limits, resolution and plate numbers, quantifies with Beer's law, internal standards and isotope dilution, reads chromatograms, mass spectra and voltammograms, and chooses a method for a stated analytical problem.",
  LT_INSTR,
  [('Signals and noise: sources of noise, the signal-to-noise ratio and its enhancement', "Optical instruments: sources, wavelength selectors, detectors and Beer's law in practice", 'Compute the gain in signal-to-noise ratio from supplied signal averaging.'),
   ('Ultraviolet–visible absorption and molecular luminescence', 'Infrared and Raman spectroscopy', 'Quantify a supplied two-component mixture by absorbance.'),
   ('Atomic spectroscopy: flame and furnace absorption, emission and plasma methods', 'Nuclear magnetic resonance as a quantitative tool', 'Choose an atomic method for supplied trace-metal problems.'),
   ('Mass spectrometry I: ion sources and mass analyzers', 'Mass spectrometry II: resolution, isotope patterns, tandem methods and quantitation', 'Week 7 midterm; interpret a supplied isotope pattern.'),
   ('Separation theory: retention, plates, the van Deemter equation and resolution', 'Gas and liquid chromatography: columns, detectors and hyphenated methods', 'Optimize a supplied separation for resolution.'),
   ('Capillary electrophoresis and electroanalytical methods: potentiometry, voltammetry and coulometry', 'Surface and thermal analysis; choosing and validating a method', 'Choose and justify a method for a supplied problem.')],
  "Design a complete instrumental method for a supplied problem, such as a trace contaminant in drinking water or an active ingredient in a tablet: choose the technique and justify it against two alternatives, specify the sample preparation, calibration and internal standard, predict the resolution and detection limit from supplied instrument data, analyze a supplied data set, and state the result with its uncertainty and the method's limits.")

C('U7', 'Structure determination by spectroscopy', 'M', ['C15'], ['U6'],
  'Deducing the structure of an organic compound from its spectra: molecular formulas, the index of hydrogen deficiency and the nitrogen rule, mass spectrometry (the molecular ion, isotope patterns, accurate masses and fragmentation), infrared spectroscopy of functional groups, proton NMR (chemical shift, integration, spin–spin splitting, coupling constants, exchange and diastereotopic protons), carbon-13 NMR and DEPT, two-dimensional NMR (COSY, HSQC, HMBC and NOESY), ultraviolet–visible spectra of conjugated systems, stereochemistry from coupling constants and the nuclear Overhauser effect, and a systematic strategy for combining all the data.',
  'Chemists identify what they have made by its spectra, every day. Reading spectra fluently is expected in the organic placement exam, in every research group that makes molecules, and in the laboratory work of any chemistry degree.',
  'Derives a molecular formula and its unsaturation from mass spectral data, assigns functional groups from infrared spectra, assigns every signal of proton and carbon spectra to atoms of a structure, uses two-dimensional correlations to connect fragments, and proposes and defends the structure of an unknown from a supplied set of spectra.',
  REICH_NMR,
  [('The strategy of structure determination: formulas, hydrogen deficiency and the nitrogen rule', 'Mass spectrometry: the molecular ion, isotope patterns and accurate masses', 'Derive molecular formulas from supplied mass data.'),
   ('Fragmentation in mass spectrometry', 'Infrared spectroscopy: the functional group region and the fingerprint region', 'Assign the functional groups in supplied infrared spectra.'),
   ('Proton NMR I: chemical shift, shielding and integration', 'Proton NMR II: spin–spin splitting and coupling constants', 'Predict the proton spectrum of supplied compounds.'),
   ('Proton NMR III: complex splitting, exchange and diastereotopic protons', 'Carbon-13 NMR and DEPT', 'Week 7 midterm; assign every signal in a supplied pair of spectra.'),
   ('Two-dimensional NMR: COSY and HSQC', 'Long-range and through-space correlations: HMBC and NOESY', 'Connect supplied fragments using correlation tables.'),
   ('Stereochemistry and conformation from coupling constants and the nuclear Overhauser effect; ultraviolet–visible spectra', 'Solving unknowns: combining all the data systematically', 'Solve a supplied unknown and defend the structure.')],
  'Solve five supplied unknowns of rising difficulty, each from mass, infrared, proton and carbon NMR data (the last two with two-dimensional correlations): for each, give the molecular formula and unsaturation, the structure, an assignment of every signal to an atom, and a paragraph ruling out the closest alternative structure.',
  supplement=("For worked spectra and the reasoning behind them, William Reusch's Virtual Textbook has a full section on spectroscopy.", [list(REUSCH_SPEC)]))

C('U8', 'Advanced organic chemistry: structure, mechanism and synthesis', 'M', ['C15'], ['U3', 'U7'],
  'Organic chemistry at the level that follows the introductory year: bonding, molecular orbitals and frontier orbital reasoning, conformational analysis and stereoelectronic effects, stereochemistry and its analysis (topicity, prochirality and stereoselectivity), acidity and basicity across solvents, the kinetics and thermodynamics of organic reactions (energy diagrams, the Hammond postulate, and kinetic and thermodynamic control), reactive intermediates (carbocations, carbanions, radicals and carbenes), substitution, elimination and addition revisited mechanistically, carbonyl and enolate chemistry with stereocontrol, aromaticity and aromatic substitution, pericyclic reactions, radical and photochemical reactions, a first look at transition-metal-catalyzed coupling, and the retrosynthetic planning of multistep syntheses.',
  'An in-depth course in organic chemistry turns a list of reactions into a way of reasoning about any reaction. It prepares for the organic placement exam, which expects mechanism and stereochemistry beyond the introductory year, and for graduate courses in physical organic chemistry and synthesis.',
  'Analyzes conformation and stereochemistry, predicts relative acidity and reactivity from structure, draws complete curved-arrow mechanisms including stereochemical outcomes, uses frontier orbitals and the Woodward–Hoffmann rules for pericyclic reactions, and plans a multistep synthesis by retrosynthetic analysis.',
  SCHALLER,
  [('Bonding, molecular orbitals and frontier orbital reasoning', 'Conformational analysis and stereoelectronic effects', 'Analyze the conformations of supplied substituted cyclohexanes.'),
   ('Stereochemistry: chirality, topicity, prochirality and descriptors', 'Acids and bases: structure, solvent and the pKa scale', 'Rank supplied compounds by acidity and justify the order.'),
   ('Energy surfaces, kinetics, the Hammond postulate, and kinetic versus thermodynamic control', 'Reactive intermediates: carbocations, carbanions, radicals and carbenes', 'Read a supplied energy diagram and predict the product ratio.'),
   ('Substitution and elimination revisited: mechanism, stereochemistry and competition', 'Additions to alkenes and alkynes: selectivity and stereochemistry', 'Week 7 midterm; write full mechanisms for supplied reactions.'),
   ('Carbonyl chemistry: addition, enolates, and the aldol and related reactions with stereocontrol', 'Aromaticity and aromatic substitution: electrophilic, nucleophilic and directed', 'Predict the stereochemical outcome of supplied enolate reactions.'),
   ('Pericyclic reactions: cycloadditions, electrocyclic reactions and sigmatropic rearrangements', 'Radicals, photochemistry, cross-coupling in outline, and retrosynthetic analysis', 'Plan a retrosynthesis of a supplied target.')],
  'Write a mechanistic and synthetic dossier on one supplied target molecule of moderate complexity: a retrosynthetic analysis with two alternative disconnections, a forward synthesis of six to ten steps with reagents, a full curved-arrow mechanism for the three key steps including stereochemistry, an energy diagram for one selectivity-determining step, and the spectroscopic data you would expect for the product.',
  supplement=("Hans Reich's collection, kept online by the ACS Division of Organic Chemistry, holds the tables an advanced course uses daily: pKa values, A-values, named rules and effects.", [list(REICH)]))

C('U9', 'Advanced inorganic chemistry: symmetry, bonding and reactivity', 'T', ['U2'], ['U4', 'C15'],
  'Inorganic chemistry in depth: group theory and character tables, symmetry-adapted orbitals and molecular orbital diagrams of polyatomic molecules and complexes, vibrational spectroscopy and symmetry, ligand field theory with σ and π bonding, electronic spectra (terms, Tanabe–Sugano diagrams and charge transfer), magnetism, the reaction mechanisms of coordination compounds (substitution, the trans effect and electron transfer), organometallic chemistry (the 18-electron rule, ligand types, oxidative addition, reductive elimination, insertion and catalytic cycles), bioinorganic chemistry (oxygen carriers, electron transfer and metalloenzymes), and solid-state and materials chemistry (defects, semiconductors, zeolites and metal–organic frameworks).',
  'Symmetry and molecular orbital theory explain the colors, magnetism and reactivity that the first inorganic course could only describe. This is the in-depth course of the inorganic area, and its topics make up much of the inorganic placement exam.',
  'Uses character tables to find the symmetries of orbitals and vibrations and to predict infrared and Raman activity, builds molecular orbital diagrams of complexes, interprets electronic spectra and magnetic data, counts electrons and assigns the elementary steps of organometallic cycles, and explains the roles of metals in proteins and materials.',
  MIT_504,
  [('Group theory: symmetry operations, groups and character tables', 'Representations: reducing them and finding the symmetries of orbitals', 'Reduce a supplied representation.'),
   ('Symmetry-adapted orbitals and molecular orbital diagrams of polyatomic molecules', 'Vibrational spectroscopy and symmetry: infrared and Raman activity', 'Predict the number of infrared-active carbonyl stretches for supplied complexes.'),
   ('Ligand field theory: σ donors, π donors and π acceptors', 'Electronic spectra: terms, selection rules, Tanabe–Sugano diagrams and charge transfer', 'Estimate the ligand field splitting from a supplied spectrum.'),
   ('Magnetism and the Jahn–Teller effect', 'Mechanisms in coordination chemistry: substitution, the trans effect and electron transfer', 'Week 7 midterm; plan a synthesis using the trans effect.'),
   ('Organometallic compounds: the 18-electron rule and ligand types', 'Organometallic reactions and catalytic cycles', 'Count electrons and assign the steps of a supplied catalytic cycle.'),
   ('Bioinorganic chemistry: oxygen transport, electron transfer and metalloenzymes', 'Solid-state and materials chemistry: defects, semiconductors and porous solids', 'Explain the function of a supplied metalloprotein site.')],
  'Analyze one octahedral or square-planar complex completely: its point group, a molecular orbital diagram built with symmetry-adapted ligand orbitals, the predicted infrared-active and Raman-active stretches, an interpretation of supplied electronic absorption and magnetic data, and a proposed mechanism for one substitution reaction with the evidence that would test it.',
  supplement=('The LibreTexts inorganic text carries on from the first course through coordination and organometallic chemistry.', [list(LT_INORG)]))

C('U10', 'Polymers, supramolecular chemistry and nanomaterials', 'T', ['C15', 'U3'], ['U2', 'U5'],
  'Large systems, as the ACS guidelines require: polymer structure and nomenclature, molar mass averages and dispersity, step-growth and chain-growth polymerization with their kinetics, living and controlled polymerization, copolymers, polymer conformation and solution thermodynamics, characterization (size-exclusion chromatography, light scattering, viscometry and thermal analysis), the glass transition, crystallinity and mechanical properties, biological macromolecules as polymers, noncovalent interactions and the thermodynamics of binding, host–guest chemistry, self-assembly (micelles, bilayers, liquid crystals and frameworks), nanoparticles and quantum dots (synthesis, size-dependent properties and characterization), surfaces and colloids, and the life cycle of plastics.',
  'Most materials people touch are polymers, assemblies or nanostructures, and the ACS guidelines require every certified graduate to study the preparation, characterization and physical properties of at least two kinds of such systems.',
  'Computes molar mass averages, degrees of polymerization and copolymer compositions, predicts how mechanism controls chain length and architecture, interprets characterization data for polymers and nanoparticles, analyzes binding and self-assembly thermodynamically, and relates structure to the properties of a material.',
  SCHALLER_POLY,
  [('Polymers: structure, nomenclature, architecture and molar mass averages', 'Step-growth polymerization: the Carothers equation and kinetics', 'Compute molar mass averages and dispersity from supplied data.'),
   ('Chain-growth polymerization: radical kinetics and chain transfer', 'Ionic, coordination, and living or controlled polymerization', 'Predict the degree of polymerization for supplied conditions.'),
   ('Copolymers: reactivity ratios, composition and architecture', 'Chains in solution: conformation, Flory–Huggins theory and solubility', 'Compute a copolymer composition from supplied reactivity ratios.'),
   ('Characterizing polymers: size-exclusion chromatography, light scattering, viscometry and thermal analysis', 'Solid polymers: the glass transition, crystallinity and mechanical behavior', 'Week 7 midterm; interpret a supplied thermal analysis trace.'),
   ('Noncovalent interactions, binding constants and host–guest chemistry', 'Self-assembly: micelles, bilayers, liquid crystals and framework materials', 'Find a binding constant from supplied titration data.'),
   ('Nanomaterials: synthesis, size-dependent properties and characterization', 'Surfaces and colloids; biological macromolecules as materials; plastics and their life cycle', 'Estimate a nanoparticle size from supplied optical or diffraction data.')],
  'Write a materials dossier on one polymer and one nanomaterial or supramolecular system: for the polymer, the monomer, the polymerization mechanism and its kinetics, the molar mass distribution computed from supplied data, the characterization you would run, the properties its structure explains, and its end of life; for the second system, how it is made or assembled, the thermodynamics of its assembly or the origin of its size-dependent property, and how it is characterized.',
  supplement=('For how polymers and nanomaterials are characterized, see the open text on physical methods.', [list(LT_BARRON)]))

C('U11', 'Green chemistry and sustainable chemical processes', 'T', ['C15'], ['U1', 'U3'],
  'Designing chemistry that prevents harm: the Twelve Principles of Green Chemistry, hazard and risk and how toxicity is assessed, mass-based metrics (atom economy, the E-factor, reaction mass efficiency and process mass intensity), safer solvents and solvent selection guides, catalysis (homogeneous, heterogeneous and enzymatic), energy efficiency and alternative activation, renewable feedstocks and biobased chemicals, designing safer chemicals and designing for degradation, real-time analysis and inherent safety, life-cycle thinking and life-cycle assessment in outline, systems thinking and planetary boundaries, the chemistry of energy and carbon, and case studies of redesigned industrial processes.',
  'The 2023 ACS guidelines make a working knowledge of the Twelve Principles of Green Chemistry a critical requirement of an approved degree, with systems thinking alongside it. A chemist who can measure the waste and hazard of a process can also reduce them.',
  'Applies the twelve principles to a real synthesis, computes atom economy, E-factor and process mass intensity and compares routes with them, chooses a safer solvent with a selection guide, weighs hazard against exposure, sketches the life cycle of a product, and proposes and defends a greener redesign.',
  ACS_GREEN,
  [('Why green chemistry: hazard, risk and the Twelve Principles', 'Measuring waste: atom economy and the E-factor', 'Compute the atom economy of supplied reactions.'),
   ('Reaction mass efficiency and process mass intensity', 'Toxicity and hazard assessment: reading the data', 'Compare two supplied routes by process mass intensity.'),
   ('Safer solvents and auxiliaries: selection guides and solvent-free methods', 'Catalysis I: homogeneous and heterogeneous catalysts', 'Choose a replacement solvent for a supplied procedure.'),
   ('Catalysis II: enzymes and biocatalysis', 'Energy efficiency: alternative activation, flow chemistry and process intensification', 'Week 7 midterm; compute turnover number and turnover frequency from supplied data.'),
   ('Renewable feedstocks and biobased chemicals', 'Designing safer chemicals and designing for degradation', 'Assess a supplied biobased route against its fossil route.'),
   ('Life-cycle thinking, systems thinking and planetary boundaries', 'Real-time analysis, inherent safety, and case studies of redesigned processes', 'Sketch the life cycle of a supplied product and find its hot spots.')],
  'Redesign a supplied multistep synthesis: compute the atom economy, E-factor and process mass intensity of the original route from the supplied quantities, identify its three worst hazards and wastes, propose changes to solvents, reagents, catalysts or steps with precedent you can cite, recompute the metrics for your route, and set out what a life-cycle assessment would need to show before your claim could be believed.',
  supplement=("The Environmental Protection Agency's short introduction covers the same principles from the regulator's side.", [list(EPA_GREEN)]))

C('U12', 'Computational chemistry and molecular modeling', 'P', ['C11', 'U4'], ['U5', 'C6'],
  'Computing molecules: potential energy surfaces, molecular mechanics and force fields, energy minimization and conformational search, Hückel and extended Hückel theory in code, the Hartree–Fock method (basis sets, the self-consistent field and what it leaves out), electron correlation in outline, density functional theory and how to choose a functional and a basis set, computed properties (geometries, vibrational frequencies, thermochemistry and spectra), molecular dynamics (integrators, thermostats and analysis), Monte Carlo methods, free energy and solvation in outline, cheminformatics (line notations, descriptors, similarity and a first structure–property model), machine learning in chemistry and its limits, and how to report a calculation so it can be reproduced.',
  'Calculation now sits beside experiment in almost every area of chemistry, and the ACS guidelines expect graduates to have used it. Writing the small versions of the main methods yourself is the surest way to know what the large programs are doing and when not to trust them.',
  'Writes working Python for a force-field minimization, a Hückel calculation, a small self-consistent-field problem, a molecular dynamics run and a Monte Carlo simulation, chooses and justifies a level of theory for a stated question, judges whether a computed number can be trusted, and reports a calculation reproducibly.',
  LT_SIMONS_ATC,
  [('Potential energy surfaces: minima, saddle points and coordinates', 'Molecular mechanics: force fields and their terms', 'Compute the strain energy of a supplied conformer with a simple force field.'),
   ('Energy minimization and conformational search', 'Hückel theory in code: matrices, eigenvalues, charges and bond orders', 'Write a Hückel program and apply it to supplied molecules.'),
   ('The Hartree–Fock method: orbitals, basis sets and the self-consistent field', 'Electron correlation and the hierarchy of wavefunction methods', 'Run a minimal self-consistent-field loop on a supplied two-electron problem.'),
   ('Density functional theory: the idea, functionals and practical choices', 'Computed properties: geometries, frequencies, thermochemistry and spectra', 'Week 7 midterm; choose a level of theory for supplied questions and justify it.'),
   ('Molecular dynamics: integrators, ensembles, thermostats and analysis', 'Monte Carlo methods, free energies and solvation models', 'Simulate a supplied Lennard-Jones system and compute its radial distribution function.'),
   ('Cheminformatics: line notations, descriptors, similarity and structure–property models', 'Machine learning in chemistry, validation and reproducible reporting', 'Build and validate a small structure–property model from supplied data.')],
  'Carry out and report a small computational study in Python: a Hückel treatment of a supplied family of conjugated molecules compared with supplied absorption data, a molecular dynamics or Monte Carlo simulation of a simple fluid with its structure and energy analyzed, and a structure–property model built and validated on a supplied data set; state for each the approximations made, the checks done and how far the numbers can be trusted.')

C('U13', 'Integrated laboratory: synthesis, measurement and data analysis', 'L', ['C3', 'C15', 'U1'], ['U6', 'U3', 'U7'],
  'The thinking of the advanced laboratory, taught on supplied data: planning a synthesis (stoichiometry, limiting reagents, scale and yield), setting up, monitoring and working up a reaction, purification (extraction, recrystallization, distillation and chromatography) and judging purity, characterizing a product by melting point, spectra and chromatography, air- and moisture-sensitive technique in outline, physical measurements (calorimetry, vapor pressure, kinetics by spectrophotometry, conductivity and electrochemical cells), instrumental measurements (calibration, internal standards, and quantitative spectroscopy and chromatography), error analysis and curve fitting, experimental design, troubleshooting a failed experiment, and writing a report in the form of a journal article.',
  'An ACS-certified degree includes at least 350 hours of laboratory work beyond general chemistry. This school cannot supply a laboratory, and says so; what this course can teach is everything around the hands: planning, judging data, finding what went wrong and reporting it.',
  'Plans a synthesis and its purification with quantities and hazards, judges purity and identity from supplied characterization data, analyzes supplied physical and instrumental measurements with proper error analysis, diagnoses a failed experiment from its record, and writes a report in journal form.',
  MIT_5301,
  [('Planning a synthesis: stoichiometry, scale, limiting reagent and yield', 'Running a reaction: setup, monitoring by thin-layer chromatography, and workup', 'Complete a reagent table and plan for a supplied preparation.'),
   ('Purification: extraction, recrystallization and distillation', 'Chromatography as a preparative and an analytical tool', 'Choose a purification for supplied crude mixtures and justify it.'),
   ('Characterization: melting point, spectra and purity', 'Sensitive and hazardous work: inert atmosphere, dry solvents and scale-up', 'Decide whether a supplied product is pure and is what it should be.'),
   ('Physical measurements I: calorimetry and vapor pressure', 'Physical measurements II: kinetics by spectrophotometry, conductivity and cells', 'Week 7 midterm; analyze supplied calorimetry data with uncertainty.'),
   ('Instrumental measurements: calibration, internal standards and quantitation', 'Error analysis, least-squares fitting and experimental design', 'Fit supplied kinetic data and report the rate constant with its uncertainty.'),
   ('Troubleshooting: when the yield is low, the spectrum is wrong or the fit is poor', 'Writing a report in journal form: abstract, experimental section, results and discussion', 'Diagnose a supplied failed experiment from its notebook record.')],
  'Write a full laboratory report in journal form from a supplied notebook record of a two-step synthesis with a kinetic or thermodynamic measurement on the product: a hazard assessment, a reagent table and yields, the purification and the evidence of purity and identity from the supplied spectra and chromatograms, the analysis of the physical measurement with propagated uncertainty and a fit, a discussion of what limited the result, and an experimental section another chemist could follow.')

C('U14', 'Chemical information, scientific communication and research ethics', 'W', ['C15'], ['U1'],
  'The professional skills the ACS guidelines ask of every chemist: the structure of the chemical literature (primary, secondary and tertiary sources, journals, patents and preprints), searching by substance, structure and topic in free databases, evaluating a source and reading a paper critically, managing references and data, writing the parts of a paper, figures and tables that tell the truth, abstracts, posters and talks, peer review, authorship and credit, plagiarism and proper citation, data integrity and the manipulation of images and data, reproducibility, safety and environmental responsibility as ethics, working in teams, and writing for the public.',
  'Results that cannot be found, understood or trusted are lost. The ACS guidelines name literature skills, communication, teamwork and ethics as competencies of an approved degree, and every graduate program expects them on the first day.',
  'Finds and evaluates the literature on a chemical question, reads a research article critically and summarizes it accurately, writes an abstract, an experimental section and a short review with correct citation, designs an honest figure, gives constructive peer review, and reasons through cases in research ethics.',
  OBAS,
  [('The chemical literature: journals, reviews, patents, preprints and reference works', 'Searching: substances, structures, reactions and topics in free databases', 'Find and document the literature on a supplied compound.'),
   ('Reading a paper: structure, claims, evidence and supporting information', 'Evaluating sources and managing references and data', 'Summarize a supplied article and assess its main claim.'),
   ('Writing I: sentences, paragraphs and the experimental section', 'Writing II: introductions, results, discussion and abstracts', 'Write an abstract and an experimental paragraph from supplied results.'),
   ('Figures, tables and schemes that tell the truth', 'Talks and posters: speaking to scientists and to the public', 'Week 7 midterm; redesign a supplied misleading figure.'),
   ('Peer review, authorship and credit', 'Research misconduct, data integrity and reproducibility', 'Write a referee report on a supplied short manuscript.'),
   ('Responsibility: safety, the environment, dual use and working with others', 'Writing a review of the literature, and a proposal in outline', 'Work through supplied ethics cases and defend a course of action.')],
  'Write a short review article of about two thousand words on a chemical topic of your choice, built on at least ten primary sources you found and evaluated yourself: an abstract, a structured body with one figure or scheme of your own design, an assessment of where the evidence is strong and where it is weak, correct citations, and a cover note explaining how you searched and why you trusted each key source.')

# ---------------- B: biochemistry and molecular biology ----------------
C('B1', 'Proteins and enzymes: structure, function and catalysis', 'T', ['C16'], ['U3', 'C12'],
  'How macromolecular structure determines function: amino acids and their ionization, the peptide bond and backbone conformation, secondary, tertiary and quaternary structure, the forces that stabilize proteins, folding, misfolding and stability, methods for determining and predicting structure, binding and allostery with hemoglobin as the model, enzyme kinetics (the Michaelis–Menten equation, the steady state and the pre-steady state), inhibition (competitive, uncompetitive, mixed and irreversible), catalytic strategies and transition-state stabilization, the mechanisms of well-studied enzymes (proteases, lysozyme and kinases), coenzymes and cofactors, regulation (allostery, covalent modification and proteolysis), membrane proteins and transport, and protein engineering and design.',
  'That macromolecular structure determines function and regulation is one of the four core concepts of the American Society for Biochemistry and Molecular Biology, and enzymes are where chemistry and biology meet most directly. This course carries the first course in biochemistry to the depth a major needs.',
  'Computes charge and isoelectric point, analyzes protein structure at every level, treats binding and cooperativity quantitatively, determines kinetic constants and the type of inhibition from data, writes chemically sound enzyme mechanisms, and explains how proteins are regulated.',
  LT_FOB,
  [('Amino acids: structure, stereochemistry, ionization and the isoelectric point', 'The peptide bond, backbone conformation and secondary structure', 'Compute the charge of a supplied peptide across pH.'),
   ('Tertiary and quaternary structure, and the forces that hold proteins together', 'Protein folding, stability and misfolding', 'Analyze supplied denaturation data for the free energy of folding.'),
   ('Determining and predicting structure: crystallography, NMR, cryo-electron microscopy and computed models', 'Binding: ligands, dissociation constants, and oxygen binding by myoglobin', 'Find a dissociation constant from supplied binding data.'),
   ('Cooperativity and allostery: hemoglobin, the Hill equation, and the concerted and sequential models', 'Enzyme kinetics: the Michaelis–Menten equation and its meaning', 'Week 7 midterm; determine kinetic constants from supplied rate data.'),
   ('Enzyme inhibition and how it is diagnosed; pre-steady-state kinetics', 'Catalytic strategies: acid–base, covalent and metal-ion catalysis, and transition-state stabilization', 'Identify the type of inhibition in supplied data and find the inhibition constant.'),
   ('Enzyme mechanisms in detail: serine proteases, lysozyme and kinases; coenzymes', 'Regulation of enzymes, membrane proteins and transport, and protein engineering', 'Write the mechanism of a supplied enzyme and explain a supplied mutant.')],
  'Write a structure–function report on one well-studied enzyme from supplied data: its fold and active site described from its Protein Data Bank entry, a chemically complete mechanism, kinetic constants and an inhibition constant determined from supplied rate data with fits, the predicted effect of three active-site mutations with reasons, and how the enzyme is regulated in the cell.')

C('B2', 'Metabolism and bioenergetics', 'T', ['C16'], ['B1', 'U3'],
  'How energy is required by and transformed in living systems: the thermodynamics of metabolism (free energy, coupling, ATP and group transfer, and redox potentials), the logic and regulation of pathways, glycolysis, gluconeogenesis and the pentose phosphate pathway, glycogen metabolism, the citric acid cycle, electron transport, the proton-motive force and oxidative phosphorylation, photosynthesis (the light reactions and carbon fixation), fatty acid oxidation and synthesis, lipid and cholesterol biosynthesis, amino acid catabolism and the urea cycle, nitrogen fixation and amino acid biosynthesis, nucleotide metabolism, hormonal control and the integration of metabolism across tissues, and metabolic control analysis and flux.',
  'That energy is required by and transformed in biological systems is one of the four core concepts of the American Society for Biochemistry and Molecular Biology. Knowing the pathways as chemistry, with their energetics and control, is the heart of biochemistry and of the biochemistry placement exam.',
  'Computes free energy changes under cellular conditions and ATP yields, writes the chemical mechanism of key steps, traces labeled atoms through pathways, explains how each pathway is regulated and how pathways are coordinated in the fed, fasted and exercising states, and analyzes flux and control quantitatively.',
  MIT_507,
  [('Bioenergetics: free energy, coupled reactions, ATP and group transfer', 'Biological oxidation and reduction: redox potentials and electron carriers', 'Compute the free energy of supplied reactions under cellular conditions.'),
   ('Glycolysis: the chemistry and energetics of each step', 'Regulation of glycolysis, fermentation, gluconeogenesis and the pentose phosphate pathway', 'Trace a supplied labeled carbon through glycolysis.'),
   ('Glycogen metabolism and its hormonal control', 'Pyruvate dehydrogenase and the citric acid cycle', 'Account for the ATP yield of a supplied substrate.'),
   ('Electron transport and the proton-motive force', 'ATP synthase, oxidative phosphorylation and its control', 'Week 7 midterm; compute the proton-motive force from supplied data.'),
   ('Photosynthesis: the light reactions and carbon fixation', 'Fatty acid oxidation and synthesis; lipid and cholesterol biosynthesis', 'Compare the energy yield of a supplied fatty acid with that of glucose.'),
   ('Nitrogen metabolism: amino acid catabolism, the urea cycle, nitrogen fixation and nucleotides', 'Integration: hormones, tissues, the fed and fasted states, and metabolic control analysis', 'Predict the metabolic response to a supplied physiological state.')],
  'Follow one nutrient from meal to carbon dioxide and ATP in a report: the pathway map with every intermediate, the chemical mechanism of four steps of different types, the free energy of each step under supplied cellular concentrations with the control points identified, an ATP balance sheet, the fate of a supplied isotopic label, and how the flux changes in the fasted state and in one supplied enzyme deficiency.',
  supplement=('Unit II of Fundamentals of Biochemistry covers bioenergetics and metabolism as a free text.', [list(LT_FOB)]))

C('B3', 'Nucleic acids and molecular biology: information storage and flow', 'T', ['C16', 'C17'], ['B1'],
  'How information is stored, copied, read and regulated: the chemistry and structure of nucleic acids (base pairing, stacking, helices, supercoiling and melting), chromatin and the organization of genomes, DNA replication with its enzymology and fidelity, DNA damage, repair and recombination, transcription and its regulation in bacteria and eukaryotes, RNA processing, splicing and noncoding RNA, the genetic code, translation, protein targeting and turnover, gene regulation by chromatin, epigenetic marks and small RNAs, the methods of molecular biology (cloning, the polymerase chain reaction, sequencing, genome editing and expression analysis), genomics and bioinformatics in outline, and synthetic biology.',
  'That information storage and flow are dynamic and interactive is one of the four core concepts of the American Society for Biochemistry and Molecular Biology, and the tools of molecular biology are used in every biochemistry laboratory.',
  'Predicts the stability and structure of nucleic acids, explains each step of replication, transcription and translation at the level of mechanism and energetics, analyzes regulatory circuits, designs a cloning, amplification or editing experiment and interprets its results, and reads sequence and expression data.',
  BERGTROM,
  [('Nucleotides and nucleic acid structure: pairing, stacking and helices', 'DNA topology, melting and hybridization', 'Estimate the melting temperature and the linking number for supplied DNA.'),
   ('Chromatin and the organization of genomes', 'DNA replication: polymerases, the replisome and fidelity', 'Compute error rates and replication times from supplied data.'),
   ('DNA damage, repair and recombination', 'Transcription in bacteria: RNA polymerase, promoters and operons', 'Predict the behavior of supplied operon mutants.'),
   ('Transcription in eukaryotes and its regulation', 'RNA processing: capping, splicing, editing and noncoding RNA', 'Week 7 midterm; interpret a supplied gene-expression experiment.'),
   ('The genetic code and translation: ribosomes, fidelity and regulation', 'Protein targeting, modification and turnover; chromatin, epigenetics and small RNAs', 'Translate and analyze supplied sequences and mutations.'),
   ('Methods I: cloning, the polymerase chain reaction and sequencing', 'Methods II: genome editing, expression analysis, genomics and synthetic biology', 'Design primers and a cloning strategy for a supplied gene.')],
  'Design a complete molecular biology experiment on paper for a supplied gene: amplify it and clone it into a supplied vector with primers you design and justify, plan how to verify the construct by digestion and sequencing, design a genome-editing strategy to disrupt the gene, predict the results of each step including the gel patterns, and analyze a supplied set of expression data from the edited cells.')

C('B4', 'Molecular cell biology: membranes, signaling and regulation', 'T', ['C16', 'C12'], ['C17', 'B1'],
  'The cell as a chemical system: lipids and the structure and dynamics of membranes, membrane transport, pumps and channels and the energetics of gradients, compartments and protein sorting, vesicle traffic, the cytoskeleton and molecular motors, cell signaling (receptors, G proteins, second messengers, kinase cascades and their quantitative behavior), the cell cycle and its checkpoints, programmed cell death, cell junctions and the extracellular matrix, the molecular basis of cancer, homeostasis and feedback, evolution at the molecular level, and the experimental methods of cell biology (microscopy, fractionation, fluorescent reporters and quantitative imaging).',
  'Biochemistry happens in cells, and the American Society for Biochemistry and Molecular Biology asks that its core concepts be understood within the ideas of homeostasis and evolution. This course supplies the cellular setting that enzymes, pathways and genes work in.',
  'Computes membrane potentials and the energetics of transport, explains how proteins reach their compartments, analyzes signaling pathways quantitatively including amplification and feedback, explains the control of the cell cycle and its failure in cancer, and interprets experiments in cell biology from supplied data.',
  BERGTROM,
  [('Membranes: lipids, bilayers, fluidity and membrane proteins', 'Transport: diffusion, channels, carriers, pumps and the energetics of gradients', 'Compute the free energy of transport for supplied gradients.'),
   ('Membrane potential and electrical signaling', 'Compartments and protein sorting: the nucleus, mitochondria and the secretory pathway', 'Compute a membrane potential from supplied ion concentrations.'),
   ('Vesicle traffic, endocytosis and degradation', 'The cytoskeleton and molecular motors', 'Analyze supplied pulse–chase data.'),
   ('Signaling I: receptors, G proteins and second messengers', 'Signaling II: kinases, cascades, amplification and feedback', 'Week 7 midterm; analyze a supplied dose–response experiment.'),
   ('The cell cycle, checkpoints and programmed cell death', 'Cell junctions, the extracellular matrix and tissues', 'Predict the effect of supplied cell-cycle mutants.'),
   ('Cancer as a disease of regulation; homeostasis and molecular evolution', 'Methods: microscopy, fractionation, fluorescent reporters and quantitative imaging', 'Interpret a supplied fluorescence experiment.')],
  'Write a pathway report on one signaling pathway from receptor to response: its components and the chemistry of each step, a quantitative treatment of amplification and of one feedback loop using supplied rate and binding data, how the signal is switched off, what goes wrong in one supplied disease mutation, and the experiments, with their expected results, that established the pathway.')

C('B5', 'Biophysical chemistry', 'T', ['C16', 'U3'], ['U4', 'U5'],
  "Physical chemistry applied to the molecules of life: water, hydrophobicity and solvation, the thermodynamics of folding and binding (calorimetry, van 't Hoff analysis and heat capacity changes), linked equilibria and cooperativity, the statistical thermodynamics of macromolecules (helix–coil transitions and chain models), electrostatics in solution and at membranes, diffusion, sedimentation, electrophoresis and hydrodynamics, the kinetics of folding, binding and conformational change, single-molecule behavior and molecular machines, absorption, circular dichroism and fluorescence spectroscopy including energy transfer, magnetic resonance and scattering in outline, and the physical basis of structure determination.",
  'The fourth core concept of the American Society for Biochemistry and Molecular Biology is that discovery requires objective measurement and quantitative analysis. Biophysical chemistry is where the physical chemistry of the degree is put to work on proteins and nucleic acids.',
  'Extracts thermodynamic and kinetic parameters of folding and binding from calorimetric, spectroscopic and hydrodynamic data, models cooperative transitions statistically, computes diffusion and sedimentation behavior, and uses fluorescence and circular dichroism data to draw structural conclusions.',
  LT_BPC,
  [('Water, solvation and the hydrophobic effect', 'Thermodynamics of folding: stability curves, denaturation and heat capacity', 'Fit supplied thermal denaturation data for the enthalpy and the melting temperature.'),
   ("Thermodynamics of binding: isothermal titration calorimetry and van 't Hoff analysis", 'Linked equilibria, cooperativity and allostery', 'Analyze supplied calorimetry data for a binding reaction.'),
   ('Statistical thermodynamics of macromolecules: helix–coil transitions and chain models', 'Electrostatics: screening, pKa shifts and membranes', 'Compute a helix–coil transition from a supplied model.'),
   ('Diffusion, friction and random walks', 'Sedimentation, electrophoresis and hydrodynamic size', 'Week 7 midterm; find a molar mass from supplied sedimentation data.'),
   ('Kinetics of folding, binding and conformational change; relaxation methods', 'Single molecules and molecular machines', 'Fit supplied relaxation data for rate constants.'),
   ('Absorption, circular dichroism and fluorescence, including energy transfer', 'Magnetic resonance, scattering and the physical basis of structure determination', 'Find a distance from supplied energy-transfer data.')],
  'Characterize one protein–ligand system from supplied biophysical data: the stability of the protein from thermal and chemical denaturation, the affinity, stoichiometry, enthalpy and entropy of binding from calorimetry, the kinetics of binding from relaxation data, a distance change on binding from energy transfer, and a physical explanation that ties the numbers together.')

C('B6', 'Biochemical methods and data analysis', 'L', ['C16', 'C3'], ['U1', 'C8', 'B1'],
  'How biochemists find things out, taught on supplied data: buffers and solutions, pipetting and its errors, spectrophotometry and assays for protein and nucleic acid, breaking cells and fractionating them, protein purification (precipitation and ion-exchange, size-exclusion and affinity chromatography) with purification tables, electrophoresis and blotting, enzyme assays and kinetic analysis, immunochemical methods, mass spectrometry and proteomics, expressing and purifying recombinant proteins, nucleic acid methods (isolation, amplification, quantitative PCR and sequencing), structural methods in outline, experimental design, controls, replication and statistics, keeping records, and reporting.',
  'Discovery requires objective measurement, quantitative analysis and clear communication: that is the fourth core concept of the American Society for Biochemistry and Molecular Biology, which also asks for at least 400 hours of hands-on work. This school has no laboratory, and says so; this course teaches the design and the analysis on supplied data.',
  'Designs buffers and assays, completes a purification table and judges a purification, estimates molecular mass and purity from gels and chromatograms, analyzes enzyme assays and quantitative PCR data with proper controls and statistics, interprets mass spectra of peptides, and writes a methods section another laboratory could follow.',
  LT_FOB,
  [('Solutions, buffers and pipetting: making what the protocol says', 'Spectrophotometry and assays for protein and nucleic acid', 'Design a buffer and compute a protein concentration from supplied assay data.'),
   ('Breaking cells and fractionating them: centrifugation and precipitation', 'Chromatography of proteins: ion exchange, size exclusion and affinity', 'Complete a supplied purification table.'),
   ('Electrophoresis and blotting: size, charge, purity and identity', 'Enzyme assays: initial rates, controls and kinetic analysis', 'Estimate molecular masses from a supplied gel.'),
   ('Antibodies as tools: immunoassays and immunoprecipitation', 'Mass spectrometry and proteomics', 'Week 7 midterm; identify a peptide from supplied mass data.'),
   ('Recombinant proteins: expression, tags and purification strategy', 'Nucleic acid methods: isolation, amplification, quantitative PCR and sequencing', 'Analyze supplied quantitative PCR data.'),
   ('Experimental design: controls, replication, blinding and statistics', 'Records, reproducibility and writing the methods section', 'Critique the design of a supplied experiment and redesign it.')],
  'Write the full record of a protein purification and characterization from supplied data: the expression and purification strategy with its rationale, a completed purification table with yield and fold purification, the interpretation of the gel and the chromatogram, the molar mass and purity, kinetic constants from supplied assay data with a fit and its uncertainty, a mass-spectrometric confirmation of identity, and a methods section another laboratory could follow.')

# ---------------- R: placement exam review ----------------
C('R1', 'Placement exam review: organic and inorganic chemistry', 'R', ['U8', 'U9'], ['U7'],
  "A review of the organic and inorganic chemistry of a bachelor's degree, arranged as the placement exams that entering graduate students sit are arranged. Organic chemistry: structure, bonding and nomenclature, stereochemistry and conformation, acids and bases, substitution and elimination, additions, carbonyl chemistry, aromatic chemistry, radicals and pericyclic reactions, spectroscopy, and synthesis. Inorganic chemistry: atomic structure and periodicity, bonding and molecular orbital theory, symmetry, the solid state, acids, bases and redox chemistry, main-group chemistry, coordination chemistry, and organometallic and bioinorganic chemistry. With timed mixed sets, an error log and full-length practice sittings.",
  'Most chemistry PhD programs give placement exams in the main areas during orientation, often using examinations from the ACS Exams Institute, and the results decide which first-year courses a student must take. No national admission test in chemistry remains, so these are the exams that matter.',
  'Answers mixed, timed multiple-choice questions across organic and inorganic chemistry at a comfortable passing pace, finds weak topics from an error log and repairs them from the courses they came from, and completes full-length practice sittings in both areas.',
  ACS_EXAMS,
  [('Organic structure, bonding, nomenclature and functional groups', 'Stereochemistry, conformation, and acids and bases', 'Sit a timed set on structure and stereochemistry and log every error.'),
   ('Substitution, elimination, and the chemistry of alkenes and alkynes', 'Alcohols, ethers, epoxides, radicals and pericyclic reactions', 'Sit a timed set on mechanisms and log every error.'),
   ('Carbonyl chemistry: additions, substitutions and enolates', 'Aromatic chemistry, amines and heterocycles', 'Sit a timed set on carbonyl and aromatic chemistry.'),
   ('Spectroscopy and structure determination', 'Synthesis: planning routes and choosing reagents', 'Week 7 midterm; sit a half-length organic practice exam.'),
   ('Atomic structure, periodicity, bonding, molecular orbitals and symmetry', 'The solid state, acids and bases, redox and main-group chemistry', 'Sit a timed set on the foundations of inorganic chemistry.'),
   ('Coordination chemistry: structure, bonding, spectra, magnetism and reactions', 'Organometallic and bioinorganic chemistry; full-length sittings and final repair', 'Sit a full-length practice exam in each area.')],
  'Run your own placement review: sit a diagnostic set in each area, build an error log that names the topic and the cause of every miss, write a two-week repair plan that sends each weak topic back to the course it came from, carry it out, then sit a full-length timed practice exam in organic chemistry (70 questions in 110 minutes) and in inorganic chemistry (60 questions in 110 minutes) and report the change topic by topic.')

C('R2', 'Placement exam review: physical and analytical chemistry', 'R', ['U5', 'U6'], [],
  "A review of the physical and analytical chemistry of a bachelor's degree, arranged as the placement exams are arranged. Physical chemistry: gases and the laws of thermodynamics, free energy, phase and chemical equilibria, solutions and electrochemistry; the postulates and model systems of quantum mechanics, atoms, molecules and spectroscopy; statistical thermodynamics; and kinetics and dynamics. Analytical chemistry: statistics, calibration and sampling, equilibria and titrations, electroanalytical methods, spectroscopy, separations and mass spectrometry. With timed mixed sets, an error log and full-length practice sittings.",
  'Physical and analytical chemistry are two of the areas in which entering PhD students are examined, and for many they are the two that most need review, because the mathematics fades fastest. Passing them frees a first year for graduate courses and research.',
  'Answers mixed, timed multiple-choice questions across physical and analytical chemistry at a comfortable passing pace, sets up and finishes multi-step calculations without notes, finds weak topics from an error log and repairs them, and completes full-length practice sittings in both areas.',
  ACS_EXAMS,
  [('Gases and the first law', 'The second law, entropy and free energy', 'Sit a timed set on thermodynamics and log every error.'),
   ('Phase equilibria, solutions and chemical equilibrium', 'Electrochemistry and solutions of ions', 'Sit a timed set on equilibria and log every error.'),
   ('Quantum mechanics: the postulates and the model systems', 'Atoms, molecules and bonding', 'Sit a timed set on quantum chemistry.'),
   ('Spectroscopy and statistical thermodynamics', 'Kinetics and reaction dynamics', 'Week 7 midterm; sit a half-length physical chemistry practice exam.'),
   ('Analytical statistics, calibration and sampling', 'Equilibria and titrations', 'Sit a timed set on measurement and equilibria.'),
   ('Electroanalytical methods and spectroscopy', 'Separations and mass spectrometry; full-length sittings and final repair', 'Sit a full-length practice exam in each area.')],
  'Run your own placement review: sit a diagnostic set in each area, build an error log that names the topic and the cause of every miss, write a two-week repair plan that sends each weak topic back to the course it came from, carry it out, then sit a full-length timed practice exam in physical chemistry (55 questions in 110 minutes) and in analytical chemistry (50 questions in 110 minutes) and report the change topic by topic.')

C('R3', 'Placement exam review: biochemistry and molecular biology', 'R', ['B1', 'B2', 'B3'], ['B4'],
  "A review of the biochemistry and molecular biology of a bachelor's degree, arranged around the four core concepts of the American Society for Biochemistry and Molecular Biology and the usual contents of a biochemistry placement exam: water, amino acids and protein structure, protein function and methods, enzyme kinetics, inhibition, mechanism and regulation, carbohydrate metabolism, the citric acid cycle and oxidative phosphorylation, lipids, membranes and lipid metabolism, nitrogen metabolism and the integration of metabolism, nucleic acid structure, replication and repair, transcription, RNA processing and translation, the regulation of gene expression, and the methods of molecular biology. With timed mixed sets, free-response practice, an error log and full-length practice sittings.",
  'Biochemistry is the fifth area of an ACS-approved degree and of the placement exams, and it is the home subject of anyone entering a biochemistry or chemical biology program, where the first weeks assume all of it.',
  'Answers mixed, timed multiple-choice questions across biochemistry and molecular biology at a comfortable passing pace, writes short free-response answers that reason from the core concepts, finds weak topics from an error log and repairs them, and completes a full-length practice sitting.',
  ASBMB_CORE,
  [('Water, amino acids and protein structure', 'Protein function: binding, hemoglobin and the methods of protein chemistry', 'Sit a timed set on protein structure and log every error.'),
   ('Enzyme kinetics and inhibition', 'Enzyme mechanisms and regulation', 'Sit a timed set on enzymes and log every error.'),
   ('Carbohydrates, glycolysis, gluconeogenesis and the pentose phosphate pathway', 'The citric acid cycle and oxidative phosphorylation', 'Sit a timed set on carbohydrate and energy metabolism.'),
   ('Lipids, membranes and lipid metabolism', 'Nitrogen metabolism and the integration of metabolism', 'Week 7 midterm; sit a half-length biochemistry practice exam.'),
   ('Nucleic acid structure, replication and repair', 'Transcription, RNA processing and translation', 'Sit a timed set on information flow.'),
   ('The regulation of gene expression and the methods of molecular biology', 'Free-response practice on the four core concepts; a full-length sitting and final repair', 'Sit a full-length practice exam and a one-hour free-response set.')],
  'Run your own placement review: sit a diagnostic set, build an error log that names the topic and the cause of every miss, write a two-week repair plan that sends each weak topic back to the course it came from, carry it out, then sit a full-length timed practice exam in biochemistry (60 questions in 120 minutes) and write a one-hour set of twelve free-response answers on the four core concepts, marking them against the supplied model answers and reporting the change topic by topic.')

# ---------------- G: first-year graduate courses and the path to candidacy ----------------
C('G1', 'Physical organic chemistry', 'M', ['U8'], ['U5', 'U4'],
  'How organic reactions really work, and how chemists find out: models of structure and bonding and their limits, strain, steric and stereoelectronic effects, noncovalent interactions, the thermodynamics of reactions and group additivity, solvent effects, acid–base chemistry and acidity functions, kinetics and rate laws for mechanisms, transition-state theory and activation parameters, linear free energy relationships (Hammett, Taft, Brønsted and Swain–Scott), kinetic isotope effects, the Curtin–Hammett principle, reactive intermediates and their detection, catalysis (general and specific acid–base, nucleophilic and organocatalysis), pericyclic reactions and orbital symmetry, photochemistry and electron transfer, and how computation supports mechanism.',
  'A mechanism is a hypothesis, and physical organic chemistry is the set of experiments that test it. This is a standard first-year course for graduate students in organic chemistry and the background for cumulative exams on mechanism.',
  'Proposes mechanisms and designs the experiments that distinguish them, derives rate laws, extracts and interprets activation parameters, reaction constants and isotope effects, applies the Curtin–Hammett principle and the orbital symmetry rules, and reads the primary literature of mechanism critically.',
  MIT_543,
  [('Models of bonding: valence bond and molecular orbital theory in the service of mechanism', 'Strain, sterics, and conformational and stereoelectronic effects', 'Estimate strain energies from supplied thermochemical data.'),
   ('Noncovalent interactions and solvent effects', 'Acidity and basicity: gas phase, solution and acidity functions', 'Explain supplied acidity orders in two solvents.'),
   ('Kinetics for mechanism: rate laws, reaction orders and steady-state analysis', 'Transition-state theory, activation parameters and the Hammond postulate', 'Derive a rate law and find activation parameters from supplied data.'),
   ('Linear free energy relationships: Hammett, Taft and Brønsted correlations', 'Kinetic isotope effects: primary, secondary and solvent', 'Week 7 midterm; build a Hammett plot from supplied rate constants and interpret it.'),
   ('The Curtin–Hammett principle and selectivity; reactive intermediates and how they are detected', 'Catalysis: acid–base, nucleophilic and organocatalysis', 'Interpret supplied isotope-effect and trapping experiments.'),
   ('Pericyclic reactions and orbital symmetry in depth', 'Photochemistry, electron transfer, and computation as mechanistic evidence', 'Predict the outcome of supplied thermal and photochemical pericyclic reactions.')],
  'Write a mechanistic study of one supplied reaction: two or more plausible mechanisms drawn in full, the rate law each predicts, and an analysis of supplied kinetic data, substituent effects, isotope effects and activation parameters that decides between them; then design two further experiments, state what each mechanism predicts for them, and say what remains uncertain.',
  supplement=("Hans Reich's collection, kept online by the ACS Division of Organic Chemistry, holds the data this course uses constantly: pKa values in water and DMSO, A-values, and named rules and effects.", [list(REICH)]))

C('G2', 'Organic synthesis: strategy and modern methods', 'M', ['U8'], ['U7', 'G1'],
  'Planning and carrying out the synthesis of complex molecules: retrosynthetic analysis and strategic disconnections, functional group interconversion and chemoselectivity, protecting groups, oxidation and reduction with selectivity, carbon–carbon bond formation (enolates, the aldol reaction, olefination, organometallic additions and conjugate addition), stereocontrol (by substrate, auxiliary, reagent and catalyst, including asymmetric catalysis), transition-metal-catalyzed cross-coupling and C–H functionalization, olefin metathesis, pericyclic and radical reactions in synthesis, ring formation and macrocyclization, the synthesis of heterocycles, peptides and oligonucleotides in outline, the analysis of classic and modern total syntheses, and the efficiency and greenness of a route.',
  'Making a molecule nobody has made before is the central craft of organic chemistry and the daily work of many graduate students. This is a standard first-year course, and synthesis problems are a staple of cumulative exams.',
  'Analyzes a complex target retrosynthetically, proposes routes with reagents and conditions, predicts chemo-, regio- and stereoselectivity, chooses protecting groups and the order of steps, evaluates routes by step count, convergence and mass efficiency, and reads a total synthesis critically.',
  MYERS,
  [('Retrosynthetic analysis: synthons, disconnections and strategy', 'Functional group interconversion, chemoselectivity and protecting groups', 'Disconnect supplied targets and name the synthons.'),
   ('Oxidation: alcohols, alkenes and selective methods', 'Reduction: hydrides, hydrogenation and dissolving metals', 'Choose reagents for supplied selective transformations.'),
   ('Enolates: alkylation, and the aldol and related reactions with stereocontrol', 'Olefination, and additions of organometallic reagents to carbonyls', 'Predict the stereochemistry of supplied aldol reactions.'),
   ('Asymmetric synthesis: auxiliaries, reagents and catalysts', 'Cross-coupling: palladium-catalyzed bond formation and its mechanism', 'Week 7 midterm; plan a supplied synthesis with one asymmetric step.'),
   ('Olefin metathesis, C–H functionalization and photoredox methods', 'Pericyclic and radical reactions in synthesis; ring formation', 'Choose a ring-forming strategy for supplied targets.'),
   ('Heterocycles, peptides and oligonucleotides: synthesis in outline', 'Reading total syntheses: convergence, step economy and mass efficiency', 'Compare two supplied routes to one target.')],
  'Design a synthesis of one supplied target of real complexity: a retrosynthetic analysis with the strategic bonds and at least two competing strategies, a forward route of ten to fifteen steps with reagents, conditions and the expected selectivity of each step justified by precedent, the protecting-group plan, an assessment of step count, convergence and process mass intensity, and a comparison with one published synthesis that you found.')

C('G3', 'Organometallic chemistry and catalysis', 'T', ['U9'], ['U8', 'G1'],
  'Metal–carbon chemistry and how it makes catalysts: electron counting and oxidation states, the bonding of ligands (carbonyls, phosphines, hydrides, alkyls, alkenes, carbenes and π systems), structure and fluxionality, spectroscopic characterization, the elementary reactions (ligand substitution, oxidative addition, reductive elimination, migratory insertion, β-hydride elimination and attack on coordinated ligands), catalytic cycles and their kinetics, hydrogenation and hydroformylation, cross-coupling, olefin metathesis and polymerization, C–H activation, asymmetric catalysis, the activation of small molecules (dihydrogen, dinitrogen, carbon dioxide and oxygen), heterogeneous catalysis and electrocatalysis in outline, and how mechanisms of catalysis are established.',
  'Homogeneous catalysis makes medicines, plastics and fuels, and it joins inorganic and organic chemistry in one subject. This is a standard first-year course for graduate students in inorganic and organic chemistry alike.',
  'Counts electrons and assigns oxidation states, predicts the structure and spectra of organometallic compounds, identifies the elementary steps of a catalytic cycle and its turnover-limiting step from kinetic data, proposes a catalyst and a cycle for a stated transformation, and evaluates the evidence for a published mechanism.',
  LT_INORG_SHELF,
  [('Electron counting, oxidation states and the 18-electron rule', 'Ligands I: carbonyls and phosphines, and their electronic and steric parameters', 'Count electrons for supplied complexes.'),
   ('Ligands II: hydrides, alkyls, alkenes, carbenes and π-bound rings', 'Structure, fluxionality and spectroscopic characterization', 'Assign supplied infrared and NMR data to structures.'),
   ('Ligand substitution: mechanisms and kinetics', 'Oxidative addition and reductive elimination', 'Deduce a substitution mechanism from supplied rate data.'),
   ('Migratory insertion, β-hydride elimination and attack on coordinated ligands', 'Catalytic cycles: kinetics, resting states and turnover', 'Week 7 midterm; assign every step of a supplied cycle and count electrons throughout.'),
   ('Hydrogenation, hydroformylation and asymmetric catalysis', 'Cross-coupling, metathesis and polymerization', 'Derive the rate law of a supplied catalytic cycle.'),
   ('C–H activation and the activation of small molecules', 'Heterogeneous catalysis, electrocatalysis, and how mechanisms are established', 'Evaluate the evidence for a supplied proposed mechanism.')],
  'Write a critical analysis of one homogeneous catalytic process: the catalyst and its electron count at each stage, the full cycle with every elementary step named, the kinetic and spectroscopic evidence for the mechanism from supplied data, the rate law the cycle predicts and its turnover-limiting step, how changes of ligand would alter rate and selectivity, and one unanswered question with an experiment that would address it.')

C('G4', 'Quantum chemistry and molecular spectroscopy', 'T', ['U4', 'C6'], ['U12', 'C7', 'E1'],
  'Graduate quantum mechanics for chemists: states, operators and Dirac notation, matrix mechanics, the harmonic oscillator by operators, angular momentum and its coupling, perturbation theory (time-independent, degenerate and time-dependent), the variational method and linear variation, many-electron wavefunctions, Slater determinants and the Hartree–Fock equations, electron correlation and density functional theory in outline, molecular symmetry in quantum mechanics, the interaction of light with matter, selection rules and line shapes, the rotational, vibrational and electronic spectroscopy of molecules, the density matrix and relaxation, magnetic resonance, and an introduction to nonlinear and time-resolved spectroscopy.',
  'Graduate work in physical, theoretical and much of inorganic and analytical chemistry assumes quantum mechanics in matrix form and the theory of spectroscopy that rests on it. This is the first-year course that supplies both.',
  'Works in Dirac notation and in matrices, couples angular momenta, applies perturbation theory and variational methods to realistic problems, derives selection rules from symmetry and transition moments, and analyzes molecular spectra and time-dependent phenomena quantitatively.',
  LT_SIMONS_QMIC,
  [('States, operators and Dirac notation; matrix mechanics', 'The harmonic oscillator with ladder operators', 'Compute matrix elements for a supplied oscillator problem.'),
   ('Angular momentum: operators, eigenstates and spin', 'Coupling of angular momenta and term symbols', 'Couple supplied angular momenta and find the terms.'),
   ('Time-independent perturbation theory, including the degenerate case', 'The variational method and the linear variation (secular) problem', 'Apply second-order perturbation theory to a supplied problem.'),
   ('Many-electron atoms and molecules: Slater determinants and Hartree–Fock theory', 'Electron correlation and density functional theory', 'Week 7 midterm; solve a supplied two-by-two secular problem and interpret it.'),
   ('Time-dependent perturbation theory, the interaction of light with matter, and selection rules', 'Rotational, vibrational and electronic spectra of polyatomic molecules', 'Derive the selection rules for a supplied transition by symmetry.'),
   ('The density matrix, relaxation and line shapes', 'Magnetic resonance, and an introduction to nonlinear and time-resolved spectroscopy', 'Compute the time evolution of a supplied two-level system.')],
  'Treat one small molecule or model system from first principles to spectrum: set up its Hamiltonian in a suitable basis, solve it by linear variation or perturbation theory in Python, determine the symmetries of its states and the allowed transitions, predict its spectrum with intensities, compare with supplied experimental data, and describe its time evolution after a short pulse.',
  supplement=('Two free companions: the MIT graduate course in quantum mechanics for chemists, and a text on time-dependent quantum mechanics and spectroscopy.', [list(MIT_573), list(LT_TDQMS)]))

C('G5', 'Statistical mechanics and chemical dynamics', 'T', ['U5'], ['C8', 'C7', 'G4'],
  'The molecular theory of matter and change at the graduate level: ensembles (microcanonical, canonical and grand canonical) and their connection to thermodynamics, fluctuations, ideal quantum and classical gases, molecular partition functions revisited, interacting systems (the virial expansion, distribution functions and liquids), lattice models, the Ising model and phase transitions, mean-field theory, computer simulation (Monte Carlo and molecular dynamics), Brownian motion and the Langevin and diffusion equations, time correlation functions and linear response, the theory of reaction rates (transition-state theory and its corrections, Kramers theory and unimolecular reactions), electron transfer and Marcus theory, and reaction dynamics from scattering to solution.',
  'Statistical mechanics is the language in which liquids, materials, biomolecules and reaction rates are understood and simulated. This is the first-year course behind graduate work in physical, theoretical and biophysical chemistry.',
  'Chooses and uses the right ensemble, computes the thermodynamic properties and fluctuations of model systems, treats nonideal gases and simple liquids, solves lattice models in mean field, writes and analyzes a small simulation, and applies rate theories, including Marcus theory, to data.',
  MIT_572,
  [('Ensembles and the foundations: microcanonical and canonical', 'The grand canonical ensemble and fluctuations', 'Compute the energy fluctuations of a supplied system.'),
   ('Ideal gases: classical, Bose and Fermi statistics', 'Molecular partition functions and chemical equilibrium revisited', 'Compute a thermodynamic property of a supplied quantum gas.'),
   ('Interacting gases: the virial expansion and intermolecular potentials', 'Liquids: distribution functions and structure', 'Compute a second virial coefficient for a supplied potential.'),
   ('Lattice models, the Ising model and mean-field theory', 'Phase transitions and critical behavior', 'Week 7 midterm; solve a supplied lattice model in mean field.'),
   ('Simulation: Monte Carlo and molecular dynamics', 'Brownian motion, the Langevin equation, diffusion and time correlation functions', 'Write and analyze a Monte Carlo simulation of a supplied model.'),
   ('Rate theory: transition-state theory, Kramers theory and unimolecular reactions', 'Electron transfer, Marcus theory and reaction dynamics', 'Fit supplied electron-transfer rates to Marcus theory.')],
  'Study one model system by theory and by simulation: write a Monte Carlo simulation of a two-dimensional lattice model in Python, compute its energy, heat capacity and order parameter across temperature, compare with the mean-field prediction and explain the differences, then treat a supplied set of rate constants with transition-state theory and Marcus theory and report the parameters with their uncertainty.')

C('G6', 'Advanced analytical chemistry: separations, mass spectrometry and electrochemistry', 'T', ['U6'], ['C8', 'U5'],
  'Analytical science at research depth: the theory of separations (band broadening, kinetic performance, peak capacity and multidimensional separations), modern liquid and gas chromatography, electrophoretic and microfluidic separations, mass spectrometry (ionization mechanisms, analyzers from quadrupoles to Orbitraps, resolution and mass accuracy, fragmentation, quantitation, and proteomics and metabolomics workflows), electrochemistry (the electrode–solution interface, mass transport, electrode kinetics and the Butler–Volmer equation, cyclic voltammetry, microelectrodes, impedance and sensors), advanced spectroscopic and imaging methods, chemometrics (experimental design, multivariate calibration and principal component analysis), and the validation, uncertainty and quality assurance of measurements.',
  'Research in every area of chemistry and biology depends on measurements at the edge of what instruments can do. This first-year course gives the theory behind the three workhorses of the modern analytical laboratory and the statistics to defend a result.',
  'Optimizes a separation from theory, chooses and interprets mass spectrometric experiments including accurate-mass and tandem data, analyzes voltammograms for mechanism and kinetics, applies multivariate methods to analytical data, and builds an uncertainty budget for a method.',
  LT_BARRON,
  [('Separation theory: band broadening, kinetic performance and peak capacity', 'Modern liquid chromatography: phases, gradients and method development', 'Predict the effect of supplied column changes on resolution.'),
   ('Gas chromatography, multidimensional separations and sample preparation', 'Electrophoretic and microfluidic separations', 'Compute the peak capacity of supplied one- and two-dimensional separations.'),
   ('Mass spectrometry I: ionization and mass analyzers', 'Mass spectrometry II: resolution, mass accuracy and elemental composition', 'Assign elemental compositions from supplied accurate masses.'),
   ('Mass spectrometry III: fragmentation, tandem methods and quantitation', 'Proteomics and metabolomics workflows', 'Week 7 midterm; sequence a peptide from supplied tandem mass data.'),
   ('Electrochemistry I: the interface, mass transport and electrode kinetics', 'Electrochemistry II: cyclic voltammetry, microelectrodes, impedance and sensors', 'Extract a diffusion coefficient and judge reversibility from supplied voltammograms.'),
   ('Chemometrics: experimental design, multivariate calibration and principal components', 'Validation, uncertainty budgets and quality assurance', 'Build an uncertainty budget for a supplied method.')],
  'Develop and defend an analytical method for a supplied research problem using supplied data: a separation optimized from theory, a mass-spectrometric identification with accurate-mass and tandem evidence, a quantitation with an isotope-labeled internal standard, a principal component analysis of a supplied sample set, and an uncertainty budget and validation summary of the kind a journal or a regulator would ask for.',
  supplement=("David Harvey's two open texts remain the reference for the fundamentals this course builds on.", [list(LT_HARVEY), list(LT_INSTR)]))

C('G7', 'Chemical biology and enzyme mechanisms', 'T', ['B1', 'U8'], ['B3', 'G1'],
  'Chemistry as a tool for biology and biology as a source of chemistry: enzyme mechanism in depth (transition-state theory for enzymes, isotope effects, pre-steady-state methods and mechanism-based inhibitors), the chemistry of cofactors (pyridoxal phosphate, thiamine, flavins, nicotinamides, radicals and metals), the biosynthesis of natural products (polyketides, nonribosomal peptides and terpenes), protein synthesis, folding and degradation as chemistry, bioorthogonal reactions and chemical probes, activity-based profiling, unnatural amino acids and protein engineering, directed evolution, nucleic acid chemistry and therapeutics, chemical genetics and the discovery of small-molecule drugs, targeted protein degradation, and glycans and lipids as chemical signals.',
  'Chemical biology is where many chemistry and biochemistry graduate students now work, using the reasoning of organic chemistry on the molecules of the cell. This first-year course joins the enzymology of the biochemistry track to the mechanism of the organic one.',
  'Writes and tests detailed mechanisms for enzymes and cofactors, interprets isotope-effect and pre-steady-state data, predicts the product of a biosynthetic assembly line, designs a chemical probe or a bioorthogonal labeling experiment, and evaluates a drug-discovery campaign from target to lead.',
  MIT_508,
  [('Enzymes as catalysts: transition states, binding energy and what limits rate', 'Tools of mechanism: isotope effects, pre-steady-state kinetics and trapping', 'Interpret supplied burst-phase and isotope-effect data.'),
   ('Cofactors I: nicotinamides, flavins and redox chemistry', 'Cofactors II: pyridoxal phosphate, thiamine and carbanion chemistry', 'Write the mechanism of a supplied cofactor-dependent reaction.'),
   ('Radical enzymes and metal cofactors', 'Mechanism-based inhibitors and covalent drugs', 'Explain how a supplied inactivator works from kinetic data.'),
   ('Assembly-line biosynthesis: polyketides and nonribosomal peptides', 'Terpenes and other natural product pathways', 'Week 7 midterm; predict the product of a supplied assembly line.'),
   ('Bioorthogonal chemistry, chemical probes and activity-based profiling', 'Engineering proteins: unnatural amino acids and directed evolution', 'Design a labeling experiment for a supplied protein.'),
   ('Nucleic acid chemistry and therapeutics; glycans and lipids as signals', 'Small-molecule discovery: screening, chemical genetics and targeted protein degradation', 'Evaluate a supplied screening campaign and choose a lead.')],
  'Write a research-style analysis of one enzyme or pathway of chemical interest: its detailed mechanism with the evidence for each step from supplied kinetic, isotopic and structural data, the role of its cofactor, a mechanism-based inhibitor or chemical probe that you design with its rationale, and a plan, with controls and expected results, for using that probe to answer one biological question.')

C('G8', 'Structural biology and macromolecular biophysics', 'T', ['B5'], ['B1', 'U4'],
  'How the structures of macromolecules are determined and what they mean: symmetry and crystals, diffraction, the phase problem and its solutions, refinement and validation (resolution, R factors and geometry), cryo-electron microscopy (image formation, single-particle reconstruction, resolution and tomography), structure determination and dynamics by NMR, small-angle scattering and other solution methods, mass spectrometry for structure (cross-linking and hydrogen exchange), computational structure prediction and how to judge a predicted model, molecular dynamics of macromolecules, the energetics of folding and recognition, conformational change, allostery and molecular machines, the structures of membrane proteins and of protein–nucleic acid complexes, and structure-based drug design.',
  'A structure is a model built from data, and a biochemist must be able to tell a sound one from a doubtful one, the more so now that predicted models are everywhere. This is a standard first-year course in biochemistry, biophysics and chemical biology programs.',
  'Reads a structure paper and a Protein Data Bank entry critically, judges a model by its validation statistics, explains each step of a crystallographic and of a cryo-electron microscopy structure determination with the governing equations, interprets NMR, scattering and exchange data, assesses a predicted model, and relates structure to mechanism.',
  PDB101,
  [("Crystals, symmetry and diffraction: Bragg's law and the reciprocal lattice", 'Structure factors, electron density and the phase problem', 'Compute diffraction angles and resolution for a supplied crystal.'),
   ('Solving phases, building models, refinement and validation', 'Reading a Protein Data Bank entry: resolution, R factors, B factors and geometry', 'Judge the quality of supplied structure statistics.'),
   ('Cryo-electron microscopy: image formation and single-particle reconstruction', 'Resolution, validation and tomography', 'Estimate what a supplied data set can resolve.'),
   ('NMR of macromolecules: assignments, restraints and structure calculation', 'Dynamics by NMR, hydrogen exchange and mass spectrometry', 'Week 7 midterm; interpret supplied exchange and relaxation data.'),
   ('Solution scattering and integrative methods', 'Predicted structures and simulation: what to trust and how to check', 'Find a radius of gyration from supplied scattering data and assess a predicted model.'),
   ('Recognition, allostery and molecular machines', 'Membrane proteins, nucleic acid complexes and structure-based drug design', 'Explain a supplied mechanism from its structures.')],
  'Write a critical structural report on one macromolecule with structures determined by at least two methods: what each method measured, the quality of each model judged from its supplied validation statistics, what the structures agree on and where they differ, how a predicted model compares, the mechanism the structures support, and one experiment that would test it.',
  supplement=('For the physical chemistry beneath these methods, see the open notes on biophysical chemistry.', [list(LT_BPC)]))

C('G9', 'Research apprenticeship: the literature, cumulative exams, the research proposal and candidacy', 'E', ['U14'], ['R1', 'R2', 'R3'],
  'The first two years of a chemistry or biochemistry PhD as a set of skills: choosing a research group and an advisor, safety and culture in the research laboratory, reading the current literature and keeping up with it, the literature seminar, cumulative examinations and how to prepare for them, finding a research question, designing experiments with controls, keeping records and managing data, analyzing and presenting results, the original research proposal (significance, specific aims, approach, pitfalls and alternatives), the oral candidacy examination, fellowships and funding, authorship, mentoring and teaching, the responsible conduct of research, and planning the thesis and a career.',
  'Coursework ends early in a PhD; what remains is research, and programs test readiness for it with cumulative exams, a literature seminar and an original research proposal defended orally. These are skills that can be practiced before arriving.',
  'Reads and presents a current paper, answers cumulative-exam-style questions on the recent literature, writes an original research proposal with specific aims and defends it against questions, plans experiments with controls and a data management plan, and reasons through cases in the responsible conduct of research.',
  OBAS,
  [('The shape of a PhD: milestones, advisors and choosing a group', 'Safety and culture in the research laboratory', 'Compare supplied program requirements and plan a first year.'),
   ('Reading the current literature: strategy, speed and skepticism', "The literature seminar: presenting someone else's work", 'Prepare a seminar outline on a supplied paper.'),
   ('Cumulative examinations: what they test and how to prepare', 'Finding a research question: gaps, feasibility and significance', 'Answer a supplied set of cumulative-exam-style questions.'),
   ('Designing experiments: hypotheses, controls and alternatives', 'Records, data management and reproducibility', 'Week 7 midterm; critique the design of a supplied study.'),
   ('The original research proposal: specific aims and significance', 'The approach: methods, expected results, pitfalls and alternatives', 'Write the specific aims page of your proposal.'),
   ('The oral examination: defending a proposal and thinking on your feet', 'Funding, authorship, mentoring, teaching and the responsible conduct of research', 'Answer supplied oral-examination questions on your own proposal in writing.')],
  'Write an original research proposal of about ten pages on a question outside the work of any group you know: a specific aims page, the background and significance from literature you found yourself, an approach for each aim with methods, expected results, controls, pitfalls and alternatives, a timeline, and the safety and ethical considerations; then write answers to ten oral-examination questions that a committee would ask about it.')

# ---------------- order: by stage, then by number ----------------
ORDER = {k: i for i, (k, _, _) in enumerate(STAGES)}
COURSES.sort(key=lambda c: (ORDER[c['code'][0]], int(c['code'][1:])))

# ---------------- notes on the readings ----------------
READING_NOTE = {
    'C3': "Prudent Practices is the standard American reference and is written for working laboratories; read the chapters each week names. It describes practice in the United States: where you work, your institution's chemical hygiene plan and the law of your country govern. Nothing in this course replaces training given in a real laboratory.",
    'C11': "The book teaches with Jupyter notebooks and libraries such as NumPy and pandas. This course teaches the same ideas in plain Python with the school's own chem module, so that every program runs in the page; read the book for the chemistry and for where to go next.",
    'U3': "These are lecture notes and video lectures, not a textbook; MIT's course treats thermodynamics first and kinetics after, and this course uses the thermodynamics. The lessons here are self-contained.",
    'U4': 'These are lecture notes, video lectures, problem sets and exams from a full course in quantum chemistry. The lessons here are self-contained; use the notes for a second explanation and the problem sets for more practice.',
    'U5': "These are lecture notes for the statistical mechanics, kinetic theory and dynamics of this course. Kinetics from the experimental side is also in the second half of MIT's 5.60, the reading of Physical chemistry I.",
    'U7': "This is a working chemist's reference, not a textbook: tables of chemical shifts and coupling constants and notes on reading spectra. Each lesson teaches its topic in full and says which table to consult.",
    'U8': 'This free text teaches reactivity across organic, biological and inorganic chemistry by mechanism. Read the parts on reactivity that each week names; the lessons carry the course.',
    'U9': "This course's notes and problem sets cover weeks 1 to 8 (group theory, bonding, spectra and magnetism). It is archived, so the site may look dated. Organometallic, bioinorganic and materials chemistry are taught in the lessons, with the LibreTexts inorganic text as a free companion.",
    'U10': 'These pages cover polymers: weeks 1 to 8. Supramolecular chemistry and nanomaterials are taught in the lessons, which name a free source for each week.',
    'U11': 'One page from the American Chemical Society that states the twelve principles and the mass-based metrics: the frame the whole course uses. The lessons teach the methods and name a free source for each week.',
    'U12': 'This text gives the theory behind electronic structure, statistical mechanics and dynamics. It does not teach programming; the lessons supply every program, written to run in the page.',
    'U13': 'This course publishes its laboratory manual and points to short videos of each technique. Watching a technique is not doing it: nothing here replaces supervised hours in a laboratory, which a real degree requires.',
    'U14': 'A short book of cases and principles on the responsible conduct of research, which covers weeks 9 to 12. Searching, reading and writing are taught in the lessons, which name a free database or guide each week.',
    'B2': "These are video lectures, lecture storyboards, and problem sets with solutions from a full course in metabolism, which begins with the protein chemistry that this school's Proteins and enzymes course covers.",
    'B3': 'An open textbook of cell and molecular biology built around the experiments behind what we know. This course uses its chapters on DNA, replication, transcription, translation, gene regulation and DNA technologies.',
    'B4': 'The same open textbook as the molecular biology course; this course uses its chapters on membranes, transport, the cytoskeleton, signaling, the cell cycle and the methods of cell biology.',
    'B5': 'These notes cover the physical chemistry of water, macromolecules, binding, diffusion and molecular machines at an advanced level. The lessons are self-contained and say which sections go further.',
    'B6': 'This course uses the chapters on methods, above all chapter 3 on amino acids, peptides and proteins with its section on protein purification. The lessons teach the design and the analysis on supplied data; nothing here replaces supervised work at the bench.',
    'R1': 'A list of examinations is a map, not study material: it shows which examinations exist and how long they are. The examinations themselves are secure and are sold only to instructors, so the practice sittings in this school copy only their length and timing and use its own questions. The content is in the courses this review draws on, and each week names them. Ask the department you are joining which examinations it gives.',
    'R2': 'A list of examinations is a map, not study material: it shows which examinations exist and how long they are. The examinations themselves are secure and are sold only to instructors, so the practice sittings in this school copy only their length and timing and use its own questions. The content is in the courses this review draws on, and each week names them. Ask the department you are joining which examinations it gives.',
    'R3': 'This page states the four core concepts that the whole review is arranged around; it is a map, not study material. The content is in the courses this review draws on, and each week names them. Ask the department you are joining which examination it gives.',
    'G1': 'Lecture handouts and practice exams from an advanced course in mechanism; handouts are posted for the first half only. The lessons are self-contained, and the primary literature each week names is the real reading of this course.',
    'G2': 'These handouts summarize the main reactions of modern synthesis from the primary literature, with the original references. They are dense: read the handout a week names after its lesson, not before.',
    'G3': 'A bookshelf, not one book: open the two organometallic texts named and read the chapters that each week names. The lessons carry the course.',
    'G4': 'A free graduate text in quantum mechanics and electronic structure for chemists. The spectroscopy of weeks 9 to 12 goes beyond it; the second supplement covers that ground.',
    'G5': 'Lecture notes from a graduate course. The lessons are self-contained; use the notes for a second derivation of each result.',
    'G6': 'An open text that covers a wide range of physical methods at the level of a research user. Each week names the chapters that go with it, and the primary literature is the real reading of this course.',
    'G7': 'Video lectures and readings from an advanced course organized as case studies of biochemical machines, each built on primary papers. The lessons are self-contained and name the papers.',
    'G8': 'This guide explains what is in a structure file and how to judge it, which is the practical half of the course. The physics of each method is taught in the lessons.',
    'G9': 'A short book of cases and principles on the responsible conduct of research, used in weeks 11 and 12. The rest of the course is practice: reading, presenting, proposing and defending, with a free source named each week.',
}

for c in COURSES:
    if c['code'] in READING_NOTE:
        c['readingNote'] = READING_NOTE[c['code']]

json.dump(COURSES, open(f'{ROOT}/work/courses_raw.json', 'w'), indent=1, ensure_ascii=False)
json.dump({'stages': [{'key': k, 'name': n, 'blurb': b} for k, n, b in STAGES], 'hours': HOURS, 'finalMin': FINAL_MIN},
          open(f'{ROOT}/work/meta.json', 'w'), indent=1, ensure_ascii=False)
from collections import Counter
print(len(COURSES), 'courses;', sum(1 for c in COURSES if c.get('reusedFrom')), 'reused;', dict(Counter(c['stage'] for c in COURSES)),
      dict(Counter(c['profile'] for c in COURSES if not c.get('reusedFrom'))))
print('dropped prerequisites (not in this school):', dropped)
codes = {c['code'] for c in COURSES}
bad = [(c['code'], r) for c in COURSES for r in (c['req'] or []) + (c['soft'] or []) if r not in codes]
print('prerequisites that name no course:', bad)
order = [c['code'] for c in COURSES]
late = [(c['code'], r) for c in COURSES for r in (c['req'] or []) if order.index(r) > order.index(c['code'])]
print('required courses that come later on the path:', late)
