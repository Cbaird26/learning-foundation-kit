"""The Pharmacy Learning Foundation curriculum: kindergarten through a Doctor of Pharmacy (PharmD) of the kind the
Accreditation Council for Pharmacy Education (ACPE) accredits, to review for the NAPLEX and the pharmacy law exams
(the MPJE and the Uniform MPJE).
K-12 is shared with the Architecture Learning Foundation (math through calculus, the sciences, English, history and
Python); pre-pharmacy reuses the college sciences of the Medicine, Nursing, Neuroscience and Public Health schools, and
the PharmD reuses Medicine's immunology and general pathology: same lessons, renumbered.
Writes work/courses_raw.json (writer-facing) and work/meta.json (site-facing extras)."""
import json, copy

ROOT = '/home/claude/pharmacy'
KIT = '/home/claude/learning-foundation-kit/schools'
SRC = {s: {c['code']: c for c in json.load(open(f'{KIT}/{s}/work/courses_raw.json'))}
       for s in ('architecture', 'publichealth', 'neuro', 'med', 'nursing')}

STAGES = [
    ('K', 'Elementary school (K–5)', 'Numbers, reading and writing, science, the world around us and first programs, learned with a grown-up close by.'),
    ('J', 'Middle school (6–8)', 'Ratios to algebra, reading and writing, life, physical and earth science, history, and programming in Python.'),
    ('H', 'High school (9–12)', 'Algebra through calculus and statistics, biology, chemistry and physics, English and history, and Python for data and simulation.'),
    ('C', 'Pre-pharmacy', 'The college sciences a Doctor of Pharmacy program asks for: general and organic chemistry, biology, biochemistry, genetics, anatomy and physiology, microbiology, physics, statistics, and psychology and sociology for health care.'),
    ('D', 'PharmD: pharmacy practice and the pharmaceutical sciences', 'The foundations of a Doctor of Pharmacy (PharmD) of the kind the Accreditation Council for Pharmacy Education (ACPE) accredits: the profession and the patient care process, pharmaceutical calculations, physical pharmacy and dosage forms, compounding, immunology, pathology, pharmacology, medicinal chemistry, pharmacokinetics and pharmacogenomics, drug information and biostatistics, self-care, informatics in Python, law and ethics, and management, medication safety and pharmacoeconomics.'),
    ('T', 'PharmD: pharmacotherapy', 'Pharmacotherapy by body system, taught through patient cases: cardiovascular disease, kidney disease, fluids and nutrition, endocrine and reproductive health, respiratory and immunologic disorders, gastrointestinal and liver disease, infectious diseases, neurology and pain, psychiatry and addiction, oncology and hematology, and special populations.'),
    ('E', 'PharmD: advanced practice', 'Courses modeled on the final year\'s advanced pharmacy practice experiences, community and ambulatory care, and hospital and acute care, taught through realistic patient cases.'),
    ('P', 'Licensure review', 'Review for the NAPLEX (its five content domains, calculations and patient-profile scenarios, with full-length practice exams) and for the pharmacy law exams (the MPJE and the Uniform MPJE).'),
]
LEVEL = {'K': 'elementary', 'J': 'middle', 'H': 'high', 'C': 'college', 'D': 'graduate', 'T': 'graduate', 'E': 'graduate', 'P': 'professional'}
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


# ---------------- reused courses: (school, old code, new code, pharmacy reason) ----------------
REUSE = [
    ('architecture', 'K1', 'K1', 'Counting and number sense are where every dose, quantity and measurement begins.'),
    ('architecture', 'K2', 'K2', 'Place value, multiplication and fractions are the arithmetic of doses, tablets and quantities.'),
    ('architecture', 'K3', 'K3', 'Multi-digit operations, fractions and decimals complete the arithmetic that safe dosing depends on.'),
    ('architecture', 'K4', 'K4', 'Reading opens every label, leaflet and book.'),
    ('architecture', 'K5', 'K5', 'Clear reading and writing let you follow directions exactly, as every medicine label asks.'),
    ('architecture', 'K6', 'K6', 'Explaining your reasons in writing is the first step toward the notes pharmacists write.'),
    ('architecture', 'K7', 'K7', 'Living things, weather and materials are a first look at the living world that medicines act on.'),
    ('architecture', 'K8', 'K8', 'Life, matter and energy are the science beneath the body and the medicines that help it.'),
    ('architecture', 'K9', 'K9', 'Communities, maps and geography are a first look at how people stay healthy together.'),
    ('architecture', 'K10', 'K10', 'Instructions, patterns and algorithms are how pharmacists follow and design safe step-by-step procedures.'),
    ('architecture', 'K11', 'K11', 'First programs in Python start the computing pharmacists use for calculations and data.'),
    ('architecture', 'J1', 'J1', 'Ratios, rates and rational numbers are the language of concentrations and doses.'),
    ('architecture', 'J2', 'J2', 'Proportions, equations and probability prepare you for dose calculations and for judging risk.'),
    ('architecture', 'J3', 'J3', 'Pre-algebra, functions and geometry prepare you for formulas such as body surface area and infusion rates.'),
    ('architecture', 'J4', 'J4', 'Reading and writing well underlies every course, patient conversation and note that follows.'),
    ('architecture', 'J5', 'J5', 'Cells, body systems and heredity are the first look at the body that medicines act on.'),
    ('architecture', 'J6', 'J6', 'Matter, motion, energy and electricity are the physical science beneath solutions, pumps and devices.'),
    ('architecture', 'J7', 'J7', 'Earth and space science teaches how scientists observe, measure and reason from evidence.'),
    ('architecture', 'J8', 'J8', 'History and geography show how health, disease and medicine shaped communities.'),
    ('architecture', 'J9', 'J9', 'Variables, decisions, loops and functions in Python are the tools for dose calculators and data checks.'),
    ('architecture', 'H1', 'H1', 'Algebra and functions are the tools for every dosing formula and pharmacokinetic equation.'),
    ('architecture', 'H2', 'H2', 'Geometry builds the reasoning and spatial sense behind volumes, surface areas and dosage forms.'),
    ('architecture', 'H3', 'H3', 'Trigonometry and vectors complete the mathematics that precalculus and calculus build on.'),
    ('architecture', 'H4', 'H4', 'Precalculus brings exponential and logarithmic functions, the mathematics of drug elimination and pH.'),
    ('architecture', 'H5', 'H5', 'Calculus is the language of pharmacokinetics: rates of absorption and elimination and areas under curves.'),
    ('architecture', 'H6', 'H6', 'Statistics and probability prepare you to read clinical trials and judge evidence.'),
    ('architecture', 'H7', 'H7', 'Biology explains cells, organs and the living systems that medicines act on.'),
    ('architecture', 'H8', 'H8', 'Chemistry explains molecules, reactions, solutions, and acids and bases, the basis of every drug.'),
    ('architecture', 'H9', 'H9', 'Physics brings forces, energy, fluids and electricity, the physics of solutions, pumps and devices.'),
    ('architecture', 'H10', 'H10', 'Literature and composition build the reading and writing every pharmacist uses.'),
    ('architecture', 'H11', 'H11', 'Rhetoric, research and professional writing prepare you for drug information responses and patient education.'),
    ('architecture', 'H12', 'H12', 'U.S. history and government explain the laws and agencies that regulate medicines and pharmacy.'),
    ('architecture', 'H13', 'H13', 'World history and geography show how diseases, medicines and health systems differ around the world.'),
    ('architecture', 'H14', 'H14', 'Python for data, algorithms and simulations prepares you for pharmacokinetic models and pharmacy data.'),
    ('publichealth', 'C2', 'C1', 'Molecules and cells are the foundation of pharmacology, biochemistry and every drug target.'),
    ('publichealth', 'C3', 'C2', 'Evolution and physiology explain how the body works and how microbes come to resist drugs.'),
    ('publichealth', 'C4', 'C3', 'Atoms, bonding, stoichiometry and solutions are the chemistry of every dosage form and calculation.'),
    ('neuro', 'C4', 'C4', 'Equilibria, acids and bases, kinetics and thermodynamics are the basis of drug ionization, stability and pharmaceutics.'),
    ('med', 'C5', 'C5', 'The structure, bonding, stereochemistry and reactions of organic molecules are the language of medicinal chemistry.'),
    ('med', 'C6', 'C6', 'Functional-group reactions, synthesis and biomolecules prepare you for drug structures, metabolism and design.'),
    ('neuro', 'C5', 'C7', 'Mechanics, fluids and energy for the life sciences explain flow, pressure and the devices used in pharmacy practice.'),
    ('med', 'C9', 'C8', 'Enzymes, metabolism and macromolecules are where drugs act and how the body handles them.'),
    ('neuro', 'C7', 'C9', 'Genes, inheritance and molecular biology are the basis of pharmacogenomics and of biologic drugs.'),
    ('nursing', 'C4', 'C10', 'The anatomy and physiology of the body\'s systems are what pharmacotherapy aims to protect and restore.'),
    ('nursing', 'C5', 'C11', 'The cardiovascular, respiratory, renal, digestive, endocrine and reproductive systems are where most drugs act.'),
    ('publichealth', 'C5', 'C12', 'Microbes, infection and immunity prepare you for antimicrobial therapy and vaccines.'),
    ('publichealth', 'C7', 'C13', 'Statistics for the health sciences is the basis of drug information, clinical trials and evidence-based practice.'),
    ('nursing', 'C3', 'C14', 'Psychology and sociology explain behavior, adherence and the social conditions that shape health.'),
    ('med', 'M6', 'D4', 'Immunity, inflammation and hypersensitivity underlie vaccines, allergy, biologic drugs and transplantation.'),
    ('med', 'M8', 'D5', 'Cell injury, inflammation, repair, hemodynamic disorders and neoplasia are the disease processes that pharmacotherapy treats.'),
]
NEWCODE = {(s, old): new for s, old, new, _ in REUSE}
REQ_OVERRIDE = {  # reused courses whose source prerequisites are not in this school under the same codes
    'C1': (['H7', 'H8'], []),
    'C3': (['H8', 'H1'], []),
    'C7': (['H9', 'H4'], []),
    'C13': (['H1'], ['H6']),
    'C4': (['C3'], []),
    'C5': (['C4'], []),
    'C8': (['C6', 'C1'], []),
    'C9': (['C1'], ['C8']),
    'C10': (['C1'], ['C3']),
    'C11': (['C10'], ['C3']),
    'C14': (['H6'], ['H10']),
    'D4': (['C2', 'C8'], ['C12']),
    'D5': (['D4', 'C11'], []),
}
ELECTIVE = set()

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

# ---------------- free readings (each found online on Dec 20, 2026) ----------------
JCPP_PPCP = ('Joint Commission of Pharmacy Practitioners: The Pharmacists\' Patient Care Process (2025)', 'https://www.accp.com/docs/about/2025_Phamacists_Patient_Care_Process.pdf')
ACPE_PHARMD = ('ACPE: PharmD Program Accreditation (Standards 2025)', 'https://www.acpe-accredit.org/program/pharmd-program-accreditation/')
NAPLEX_OUTLINE = ('NABP: NAPLEX Content Outline (for exams from May 1, 2025)', 'https://nabp.pharmacy/wp-content/uploads/NAPLEX-Content-Outline.pdf')
NAPLEX_BULLETIN = ('NABP Candidate Application Bulletin: the NAPLEX', 'https://read.nxtbook.com/nabp/bulletin/naplex_mpje_bulletin/what_is_the_naplex.html')
UMPJE_OUTLINE = ('NABP: Uniform MPJE Content Outline', 'https://nabp.pharmacy/wp-content/uploads/Uniform-MPJE-Content-Outline.pdf')
MPJE_OUTLINE = ('NABP: MPJE Content Outline (for exams from March 1, 2027)', 'https://nabp.pharmacy/wp-content/uploads/MPJE-Content-Outline.pdf')
MPJE_BULLETIN = ('NABP Candidate Application Bulletin: the MPJE', 'https://read.nxtbook.com/nabp/bulletin/naplex_mpje_bulletin/what_is_the_mpje.html')
UMPJE_BULLETIN = ('NABP Candidate Application Bulletin: the UMPJE', 'https://read.nxtbook.com/nabp/bulletin/naplex_mpje_bulletin/what_is_the_umpje.html')
WISTECH_DOSAGE = ('WisTech Open: Nursing Dosage Calculations (open textbook)', 'https://wtcs.pressbooks.pub/nursingdosagecalculations/')
LT_PCHEM_BIO = ('LibreTexts: Physical Chemistry for the Biosciences', 'https://chem.libretexts.org/Bookshelves/Physical_and_Theoretical_Chemistry_Textbook_Maps/Physical_Chemistry_for_the_Biosciences_(LibreTexts)')
BOURNE_PK = ('David Bourne: Pharmacokinetics and Biopharmaceutics (free online course)', 'https://www.boomer.org/c/p4/')
LT_PRINC_PHARM = ('LibreTexts: Principles of Pharmacology (Rosow, Standaert and Strichartz)', 'https://med.libretexts.org/Bookshelves/Pharmacology/Principles_of_Pharmacology_(Rosow%2C_Standaert%2C_and_Strichartz)/01%3A_Chapters')
OPENSTAX_PHARM = ('OpenStax: Pharmacology for Nurses (open textbook)', 'https://openstax.org/books/pharmacology/pages/1-introduction')
LT_MEDCHEM = ('LibreTexts: Pharmaceutical Chemistry of Molecular Therapeutics (de Araujo, Saqib, Keillor and Gunning)', 'https://chem.libretexts.org/Bookshelves/Biological_Chemistry/Pharmaceutical_Chemistry_of_Molecular_Therapeutics_(de_Araujo_Saqib_Keillor_and_Gunning)')
LT_MEDCHEM_INTRO = ('LibreTexts: An Introduction to Medicinal Chemistry and Molecular Recognition (de Araujo et al.)', 'https://chem.libretexts.org/Bookshelves/Biological_Chemistry/An_Introduction_to_Medicinal_Chemistry_and_Molecular_Recognition_(de_Araujo_et_al.)')
FDA_OTC_LABEL = ('FDA: The Over-the-Counter Medicine Label', 'https://www.fda.gov/drugs/understanding-over-counter-medicines/over-counter-medicine-label')
NIH_ODS = ('NIH Office of Dietary Supplements: fact sheets', 'https://ods.od.nih.gov/factsheets/list-all/')
CDC_PINK = ('CDC: Epidemiology and Prevention of Vaccine-Preventable Diseases (the Pink Book)', 'https://www.cdc.gov/pinkbook/hcp/table-of-contents/')
FDA_COMPOUNDING = ('FDA: Compounding Laws and Policies', 'https://www.fda.gov/drugs/compounding/compounding-laws-and-policies')
NIOSH_HD = ('NIOSH List of Hazardous Drugs in Healthcare Settings, 2024', 'https://cdc.gov/niosh/publications/hcp/numbered/2025-103.html')
OPENINTRO_BIO = ('OpenIntro: Introductory Statistics for the Life and Biomedical Sciences (open textbook)', 'https://www.openintro.org/book/biostat')
CPIC = ('Clinical Pharmacogenetics Implementation Consortium (CPIC): guidelines', 'https://cpicpgx.org/guidelines/')
PY4E = ('Python for Everybody (free book)', 'https://www.py4e.com/book')
OPENFDA = ('openFDA: public drug data and APIs', 'https://open.fda.gov/')
DEA_MANUAL = ('DEA Diversion Control Division: Pharmacist\'s Manual', 'https://www.deadiversion.usdoj.gov/GDP/(DEA-DC-046R1)(EO-DEA154R1)_Pharmacist\'s_Manual_DEA.pdf')
CDC_CEA = ('CDC POLARIS: Cost-Effectiveness Analysis', 'https://www.cdc.gov/polaris/php/economics/cost-effectiveness.html')
AHRQ_PSNET = ('AHRQ Patient Safety Network (PSNet)', 'https://psnet.ahrq.gov/')
CDC_STEWARD = ('CDC: Core Elements of Hospital Antibiotic Stewardship Programs', 'https://www.cdc.gov/antibiotic-use/hcp/core-elements/hospital.html')
AHA_HBP = ('AHA: the 2025 AHA/ACC multisociety guideline for high blood pressure', 'https://professional.heart.org/en/science-news/2025-high-blood-pressure-guideline')
ACC_LIPID = ('ACC: the 2026 ACC/AHA multisociety guideline on dyslipidemia', 'https://www.acc.org/latest-in-cardiology/journal-scans/2026/03/13/15/20/acc-aha-release-new-clinical-guideline-for-managing-dyslipidemia')
ADA_SOC = ('American Diabetes Association: Standards of Care in Diabetes—2027', 'https://diabetesjournals.org/care/issue/50/Supplement_1')
GINA = ('Global Initiative for Asthma: 2026 GINA Strategy Report', 'https://ginasthma.org/2026-gina-strategy-report/')
GOLD = ('Global Initiative for Chronic Obstructive Lung Disease (GOLD): the current report', 'https://goldcopd.org/')
KDIGO_CKD = ('KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease', 'https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf')
HIV_GUIDE = ('Clinicalinfo.HIV.gov: federal HIV clinical guidelines', 'https://clinicalinfo.hiv.gov/en/guidelines')
CDC_STI = ('CDC: Sexually Transmitted Infections Treatment Guidelines, 2021', 'https://www.cdc.gov/mmwr/volumes/70/rr/rr7004a1.htm')
HCV_GUIDE = ('AASLD and IDSA: HCV Guidance', 'https://www.hcvguidelines.org/')
CDC_OPIOID = ('CDC Clinical Practice Guideline for Prescribing Opioids for Pain, 2022', 'https://www.cdc.gov/mmwr/volumes/71/rr/rr7103a1.htm')
SAMHSA_TIP63 = ('SAMHSA TIP 63: Medications for Opioid Use Disorder', 'https://www.samhsa.gov/resource/ebp/tip-63-medications-opioid-use-disorder')
NCI_PDQ = ('National Cancer Institute: PDQ cancer information summaries for health professionals', 'https://www.cancer.gov/publications/pdq/information-summaries')
LACTMED = ('NIH: Drugs and Lactation Database (LactMed)', 'https://www.ncbi.nlm.nih.gov/books/NBK501922/')
AGS_BEERS = ('AHRQ PSNet summary of the American Geriatrics Society 2023 Beers Criteria', 'https://psnet.ahrq.gov/issue/american-geriatrics-society-2023-updated-ags-beers-criteria-potentially-inappropriate')

def MERCK(name, slug):
    return (f'Merck Manual Professional Version: {name}', f'https://www.merckmanuals.com/professional/{slug}')

M_CV = MERCK('Cardiovascular Disorders', 'cardiovascular-disorders')
M_NEPH = MERCK('Nephrology', 'nephrology')
M_ENDO = MERCK('Endocrine and Metabolic Disorders', 'endocrine-and-metabolic-disorders')
M_PULM = MERCK('Pulmonary Disorders', 'pulmonary-disorders')
M_IMM = MERCK('Immunology and Allergic Disorders', 'immunology-allergic-disorders')
M_MSK = MERCK('Musculoskeletal and Connective Tissue Disorders', 'musculoskeletal-and-connective-tissue-disorders')
M_DERM = MERCK('Dermatologic Disorders', 'dermatologic-disorders')
M_GI = MERCK('Gastrointestinal Disorders', 'gastrointestinal-disorders')
M_HEP = MERCK('Hepatic and Biliary Disorders', 'hepatic-and-biliary-disorders')
M_ID = MERCK('Infectious Diseases', 'infectious-diseases')
M_NEURO = MERCK('Neurologic Disorders', 'neurologic-disorders')
M_PSYCH = MERCK('Psychiatric Disorders', 'psychiatric-disorders')
M_HEME = MERCK('Hematology', 'hematology')
M_ONC = MERCK('Oncology', 'oncology')
M_PEDS = MERCK('Pediatrics', 'pediatrics')
M_GERI = MERCK('Geriatrics', 'geriatrics')
M_OBGYN = MERCK('Gynecology and Obstetrics', 'gynecology-and-obstetrics')
M_CRIT = MERCK('Critical Care Medicine', 'critical-care-medicine')
M_POISON = MERCK('Injuries and Poisoning', 'injuries-poisoning')
M_CLINPHARM = MERCK('Clinical Pharmacology', 'clinical-pharmacology')
M_NUTR = MERCK('Nutritional Disorders', 'nutritional-disorders')

# ---------------- PharmD: practice and the pharmaceutical sciences (D) ----------------
C('D1', 'Introduction to pharmacy: the profession, health care and the path to licensure', 'E', ['C2', 'C4'], ['C14'],
  'What pharmacists do and where: community, health-system, ambulatory care, specialty, long-term care, industry and regulatory practice; a short history of pharmacy; the U.S. health care system and how medicines are paid for; drug development and FDA approval; the prescription and the medication-use process; the Pharmacists\' Patient Care Process; professionalism, the oath and ethical principles; communication and interprofessional teams; reliable drug information; medication safety; and the path to licensure (the PharmD, practice experiences, the NAPLEX and the law exams), residencies, board certification and lifelong learning.',
  'Every later course builds on a clear picture of the profession: its settings, its patient care process, its duties and the steps to a license. Starting here makes the sciences that follow purposeful.',
  'Describes pharmacists\' roles across practice settings, traces a drug from discovery to the patient, applies the Pharmacists\' Patient Care Process to a simple case, reasons through an ethical dilemma, finds reliable drug information, and plans the steps to licensure and a career.',
  JCPP_PPCP,
  [('What pharmacists do: practice settings, roles and scope of practice', 'A short history of pharmacy: from the apothecary to patient-centered care', 'Profile a pharmacy practice setting from a supplied description.'),
   ('The U.S. health care system: providers, payers, pharmacy benefit managers and how medicines are paid for', 'Drug development and regulation: discovery, clinical trials and FDA approval', 'Trace a supplied drug from discovery to the pharmacy shelf.'),
   ('The prescription and the medication-use process', "The Pharmacists' Patient Care Process: collect, assess, plan, implement and follow up", "Apply the Pharmacists' Patient Care Process to a supplied patient."),
   ('Professionalism, the oath and ethical principles', 'Communication and interprofessional teams', 'Week 7 midterm; analyze a supplied ethical dilemma.'),
   ('Drug information: labels, references and reliable sources', 'Medication safety and the culture of safety', 'Find and evaluate information for a supplied drug question.'),
   ('The path to licensure: the PharmD, practice experiences, the NAPLEX and the law exams', 'Careers, residencies, board certification and lifelong learning', 'Write a career and licensure plan.')],
  "Prepare a pharmacy practice portfolio: profiles of two practice settings, a supplied patient case worked through the Pharmacists' Patient Care Process, a drug information response with its sources, an analysis of an ethical dilemma, and a written plan for licensure and career development.",
  supplement=('ACPE\'s accreditation standards for the PharmD and NABP\'s description of the NAPLEX.', [list(ACPE_PHARMD), list(NAPLEX_BULLETIN)]))

C('D2', 'Pharmaceutical calculations', 'T', ['H1'], ['C3'],
  'The arithmetic of safe pharmacy practice: units and measurement, ratio and proportion and dimensional analysis, significant figures and rounding, interpreting prescriptions and days\' supply, doses by weight and body surface area, concentration (percentage strength, ratio strength, parts per million and mg/mL), density and specific gravity, dilution, concentration and stock solutions, alligation, reconstitution, intravenous flow and drip rates, milliequivalents, millimoles and milliosmoles, isotonicity by sodium chloride equivalents, and compounding and parenteral nutrition calculations.',
  'A misplaced decimal can kill. Pharmaceutical calculations are a NAPLEX content area of their own and the daily work of every pharmacist, and they reward exactness, checking and clear setup over speed.',
  'Sets up and solves dosing, concentration, dilution, alligation, reconstitution, infusion, electrolyte, isotonicity and parenteral nutrition problems by dimensional analysis, rounds correctly, checks every answer by a second method, and catches unreasonable results.',
  WISTECH_DOSAGE,
  [('Units and measurement: metric, household and conversions', 'Ratio, proportion and dimensional analysis, with rounding and significant figures', 'Convert a supplied set of prescription quantities.'),
   ("Interpreting prescriptions: abbreviations, quantities and days' supply", 'Doses by weight and body surface area', "Compute doses and days' supply for supplied prescriptions."),
   ('Concentration: percentage strength, ratio strength, parts per million and mg/mL', 'Density and specific gravity', 'Express supplied concentrations several ways.'),
   ('Dilution, concentration and stock solutions', 'Alligation', 'Week 7 midterm; prepare a supplied dilution by alligation.'),
   ('Reconstitution and intravenous infusions: flow rates and drip rates', 'Electrolytes: milliequivalents, millimoles and milliosmoles', 'Set up a supplied infusion and its electrolyte additive.'),
   ('Isotonicity: sodium chloride equivalents', 'Compounding and parenteral nutrition calculations', 'Calculate a supplied parenteral nutrition order.')],
  'Complete a calculations portfolio for twelve supplied prescriptions and orders (pediatric doses by weight, an infusion with a drip rate, a reconstituted antibiotic, an alligation, an isotonic eye drop, an electrolyte additive and a parenteral nutrition order among them), each worked by dimensional analysis, checked by a second method, and documented as a pharmacist would.',
  supplement=("NABP's NAPLEX content outline, whose foundational domain includes pharmaceutical calculations.", [list(NAPLEX_OUTLINE)]))

C('D3', 'Physical pharmacy and dosage forms', 'T', ['C4', 'H5'], ['C6', 'D2'],
  'The physical chemistry behind medicines and the dosage forms built on it: solutions and colligative properties, solubility and dissolution (the Noyes–Whitney equation), ionization, pKa and pH (the Henderson–Hasselbalch equation), buffers and buffer capacity, partitioning and lipophilicity, reaction kinetics, stability, shelf life and the Arrhenius equation, interfacial phenomena and surfactants, disperse systems (suspensions, emulsions and colloids), powders, tablets and capsules, modified-release products, liquid, semisolid and transdermal dosage forms, and parenteral, ophthalmic and inhaled dosage forms.',
  'Whether a drug dissolves, stays stable, reaches its site and can be given comfortably depends on its physical chemistry and its dosage form. Pharmacists choose, prepare, store and counsel on dosage forms every day.',
  'Predicts how pH, particle size and formulation change dissolution and absorption, designs a buffer, estimates shelf life from stability data, chooses a surfactant blend for an emulsion, and recommends and explains dosage forms for particular patients.',
  LT_PCHEM_BIO,
  [('States of matter, solutions and colligative properties', 'Solubility, dissolution and the Noyes–Whitney equation', "Predict how supplied changes alter a drug's dissolution rate."),
   ('Ionization, pKa and pH: the Henderson–Hasselbalch equation', 'Buffers, buffer capacity and partitioning', 'Design a buffer for a supplied drug solution.'),
   ('Reaction kinetics: rate orders and half-life', 'Stability, shelf life and the Arrhenius equation', "Estimate a supplied product's shelf life."),
   ('Interfacial phenomena and surfactants', 'Disperse systems: suspensions, emulsions and colloids', 'Week 7 midterm; choose a surfactant blend for a supplied emulsion.'),
   ('Powders, tablets and capsules: excipients, manufacture and quality tests', 'Modified-release dosage forms', 'Compare supplied immediate-release and extended-release products.'),
   ('Liquid, semisolid and transdermal dosage forms', 'Parenteral, ophthalmic and inhaled dosage forms', 'Recommend a dosage form for a supplied patient and drug.')],
  'Write a formulation report for a supplied drug: its physicochemical properties (pKa, solubility, partition coefficient and stability), a dosage form chosen and justified, a buffer or vehicle designed with calculations, a shelf-life estimate from supplied stability data, and the quality tests and counseling points that follow from the design.',
  supplement=("The biopharmaceutics chapters of David Bourne's free online course.", [list(BOURNE_PK)]))

C('D6', 'Principles of pharmacology', 'T', ['C11', 'C8'], ['C9'],
  'How drugs act: drug targets (receptors, enzymes, ion channels and transporters), dose–response relationships, potency, efficacy and the therapeutic index, agonists, antagonists and signal transduction, absorption, distribution, metabolism and excretion in outline, autonomic pharmacology (cholinergic and adrenergic drugs), autacoids (histamine, serotonin and eicosanoids), nonsteroidal anti-inflammatory drugs and acetaminophen, drug interactions, adverse drug reactions and principles of toxicology, variation in drug response, and how new drugs are studied.',
  'Pharmacology explains why a drug works, why it causes harm and why patients differ. It is the base of every pharmacotherapy course and of the NAPLEX\'s pharmaceutical science.',
  'Interprets dose–response data, predicts the effects of autonomic drugs and autacoid modulators from their mechanisms, explains drug interactions and adverse reactions by mechanism, and identifies patient factors that change a drug\'s response.',
  LT_PRINC_PHARM,
  [('Drug targets: receptors, enzymes, ion channels and transporters', 'Dose–response: potency, efficacy and the therapeutic index', 'Compare supplied dose–response curves.'),
   ('Agonists, antagonists and signal transduction', 'Absorption, distribution, metabolism and excretion in outline', "Predict a supplied drug's behavior from its properties."),
   ('The autonomic nervous system: cholinergic drugs', 'The autonomic nervous system: adrenergic drugs', 'Predict the effects of supplied autonomic drugs.'),
   ('Autacoids: histamine, serotonin and eicosanoids', 'Anti-inflammatory and analgesic drugs: NSAIDs and acetaminophen', "Week 7 midterm; explain a supplied NSAID's benefits and risks by mechanism."),
   ('Drug interactions: pharmacokinetic and pharmacodynamic', 'Adverse drug reactions, drug allergy and principles of toxicology', 'Assess supplied interaction and adverse-reaction reports.'),
   ('Variation in drug response: age, disease, sex and genetics', 'How new drugs are studied: from target to clinical trials', "Explain a supplied drug's label from mechanism to monitoring.")],
  'Prepare a pharmacology monograph for a supplied drug: its target and mechanism, its dose–response data interpreted, its pharmacokinetics in outline, its major interactions and adverse reactions explained by mechanism, and the patient factors that change its response, with the label as your reference.',
  supplement=('OpenStax\'s open pharmacology textbook, organized by drug class.', [list(OPENSTAX_PHARM)]))

C('D7', 'Medicinal chemistry', 'T', ['C6', 'D6'], ['C8'],
  'The chemistry of drug action: functional groups and the properties they give a drug, acids, bases and ionization at physiologic pH, stereochemistry, drug–receptor binding and structure–activity relationships, lipophilicity, solubility and drug-likeness, phase I metabolism (cytochrome P450 oxidations, reductions and hydrolysis), phase II conjugation, enzyme induction and inhibition and toxic metabolites, prodrugs and lead optimization, and the medicinal chemistry of antibacterials, cardiovascular drugs and central nervous system drugs.',
  'A drug\'s structure decides how it binds, how it is absorbed and metabolized, how long it lasts and what it interacts with. Medicinal chemistry lets a pharmacist reason about drugs they have never seen before.',
  'Predicts ionization, solubility and lipophilicity from structure, explains structure–activity relationships within a drug class, predicts phase I and II metabolites and the interactions that follow, and compares drugs in a class by structure, potency, duration and adverse effects.',
  LT_MEDCHEM,
  [('Functional groups and the properties they give a drug', 'Acids, bases and ionization: pKa at physiologic pH', 'Rank supplied drugs by ionization at a given pH.'),
   ('Stereochemistry and drug action', 'Drug–receptor binding forces and structure–activity relationships', 'Explain a supplied structure–activity series.'),
   ('Lipophilicity, solubility and drug-likeness', 'Phase I metabolism: cytochrome P450 oxidation, reduction and hydrolysis', 'Predict the phase I metabolites of a supplied drug.'),
   ('Phase II metabolism: conjugation reactions', 'Enzyme induction and inhibition, and toxic metabolites', 'Week 7 midterm; predict a supplied interaction from metabolism.'),
   ('Prodrugs, bioisosteres and lead optimization', 'Medicinal chemistry of antibacterials: beta-lactams, sulfonamides and fluoroquinolones', "Explain a supplied antibiotic's spectrum and stability from its structure."),
   ('Medicinal chemistry of cardiovascular drugs: beta blockers, ACE inhibitors and statins', 'Medicinal chemistry of CNS drugs: opioids and benzodiazepines', 'Compare supplied drugs in one class by structure and properties.')],
  "Write a structure-based review of a supplied drug class: the functional groups and their roles, ionization at physiologic pH, structure–activity relationships, metabolism with the enzymes involved and any toxic metabolites, prodrug strategies, and how structure explains the class members' differences in potency, duration, interactions and adverse effects.",
  supplement=('A second open medicinal chemistry text from LibreTexts.', [list(LT_MEDCHEM_INTRO)]))

C('D8', 'Self-care and nonprescription therapy', 'X', ['D6'], ['D9'],
  'Helping people treat themselves safely: the self-care process (assess, decide, counsel and refer), nonprescription drug regulation, the Drug Facts label and prescription-to-nonprescription switches, pain and fever, cough, cold and allergy, heartburn, nausea, constipation, diarrhea and other digestive complaints, skin (acne, dermatitis, fungal infections and sun protection), eyes, ears and mouth, vaginal infections, contraception and emergency contraception, tobacco cessation, sleep and weight management, dietary supplements and natural products, home tests and monitoring devices, and when to refer.',
  'Pharmacists are the most accessible health professionals, and most of their conversations are about self-care. Choosing the right product, or recognizing when a symptom needs a doctor, protects patients every day.',
  'Triages self-care requests, recognizes red flags that need referral, chooses a product and dose for the patient in front of them (children, pregnancy, older adults and people taking prescriptions included), counsels clearly, and evaluates supplement questions against the evidence.',
  FDA_OTC_LABEL,
  [('The self-care process: assess, decide, counsel and refer', 'Nonprescription regulation: monographs, the Drug Facts label and switches', 'Triage a supplied self-care request.'),
   ('Pain and fever', 'Cough, cold and allergy', 'Recommend therapy for a supplied pain or allergy case.'),
   ('Heartburn, nausea and constipation', 'Diarrhea, hemorrhoids and other digestive complaints', 'Recommend therapy for a supplied digestive complaint.'),
   ('Skin: acne, dermatitis, fungal infections and sun protection', 'Eyes, ears and mouth', 'Week 7 midterm; resolve a supplied skin-care case.'),
   ("Women's health: vaginal infections, contraception and emergency contraception", 'Tobacco cessation, sleep and weight management', 'Build a quit plan for a supplied smoker.'),
   ('Dietary supplements and natural products: regulation, evidence and interactions', 'Home tests, monitoring devices and when to refer', 'Evaluate a supplied supplement question.')],
  'Run a self-care consultation clinic on paper: for eight supplied requests (a child, a pregnant patient and an older adult taking several prescriptions among them), document the assessment, the decision to treat or refer, the product and dose chosen with reasons, the counseling points and the follow-up, citing the label and the evidence for each.',
  supplement=("The NIH Office of Dietary Supplements' fact sheets.", [list(NIH_ODS)]))

C('D9', 'The patient care process: assessment, communication, immunization and medication management', 'X', ['D6'], ['C11', 'D8'],
  "The core clinical skills: the Pharmacists' Patient Care Process, medication histories and reconciliation, patient interviews, motivational interviewing and health literacy, cultural humility, physical assessment and vital signs, laboratory data (chemistry, hematology, liver and kidney tests), finding and prioritizing drug therapy problems, documentation in SOAP notes and care plans, vaccines (how they work, schedules, screening, administration, storage and handling, and reporting), comprehensive medication reviews and action plans, point-of-care testing, and transitions of care.",
  'Every pharmacotherapy course assumes these skills: taking a good history, reading labs, finding the problems that matter most, writing them up and talking with patients. Pharmacists are also among the country\'s most active immunizers.',
  'Reconciles a medication list, conducts and documents a patient interview, interprets common laboratory panels, prioritizes drug therapy problems in a SOAP note, screens a patient for vaccines and plans their administration, and completes a comprehensive medication review with a patient-friendly action plan.',
  CDC_PINK,
  [("The Pharmacists' Patient Care Process", 'Medication histories and reconciliation', 'Reconcile a supplied medication list.'),
   ('Patient interviews, motivational interviewing and health literacy', 'Cultural humility and communication across differences', 'Plan a supplied adherence conversation.'),
   ('Physical assessment and vital signs', 'Laboratory data: chemistry, hematology, liver and kidney tests', 'Interpret a supplied laboratory panel.'),
   ('Drug therapy problems: finding and prioritizing them', 'Documentation: SOAP notes and care plans', 'Week 7 midterm; write a SOAP note for a supplied patient.'),
   ('Vaccines: how they work, schedules and screening', 'Giving vaccines: technique, storage and handling, and reporting', 'Screen a supplied patient and choose the vaccines due.'),
   ('Medication therapy management: comprehensive reviews and action plans', 'Point-of-care testing and transitions of care', 'Complete a comprehensive medication review for a supplied patient.')],
  'Complete a comprehensive medication review for a supplied patient with several chronic conditions: a reconciled medication list, a prioritized list of drug therapy problems with the laboratory data interpreted, a SOAP note, an immunization assessment with the vaccines due and why, a patient-friendly medication action plan, and a follow-up plan.',
  supplement=("The Joint Commission of Pharmacy Practitioners' 2025 Pharmacists' Patient Care Process.", [list(JCPP_PPCP)]))

C('D10', 'Biopharmaceutics and pharmacokinetics', 'T', ['D2', 'H5'], ['D3', 'D6'],
  'The quantitative behavior of drugs in the body: absorption, distribution, metabolism and excretion as rates, the one-compartment model after an intravenous bolus (elimination rate constant, half-life and volume of distribution), clearance (renal and hepatic, extraction ratio and protein binding), area under the curve, continuous and intermittent infusions, multiple dosing and accumulation, oral absorption, bioavailability and bioequivalence, the Biopharmaceutics Classification System, dosage regimen design, nonlinear (Michaelis–Menten) elimination, two-compartment distribution, and pharmacodynamic models linking concentration to effect.',
  'Pharmacokinetics turns a dose into a concentration over time and tells you how to design a regimen that works. It is the foundation of clinical dosing and a large part of the NAPLEX\'s pharmaceutical science.',
  'Estimates half-life, volume, clearance, bioavailability and absorption rate from concentration data, designs bolus, infusion and oral regimens that reach target concentrations, predicts accumulation and steady state, handles nonlinear elimination, and simulates regimens in Python.',
  BOURNE_PK,
  [('Absorption, distribution, metabolism and excretion as rates', 'The one-compartment model: intravenous bolus, half-life and volume of distribution', 'Estimate k, half-life and volume from supplied concentrations.'),
   ('Clearance: renal and hepatic, extraction ratio and protein binding', 'Area under the curve and its uses', 'Compute clearance and AUC from supplied data.'),
   ('Continuous intravenous infusion: steady state and loading doses', 'Intermittent infusions and multiple dosing: accumulation', 'Design an infusion regimen for a supplied drug.'),
   ('Oral absorption: rate, extent and bioavailability', 'Bioequivalence and the Biopharmaceutics Classification System', 'Week 7 midterm; evaluate a supplied bioequivalence study.'),
   ('Dosage regimen design: dose, interval and target concentrations', 'Nonlinear kinetics: Michaelis–Menten elimination', 'Design a regimen for a supplied drug with nonlinear kinetics.'),
   ('Two-compartment models and distribution', 'Pharmacodynamics: Emax models and linking concentration to effect', 'Fit a supplied concentration–effect data set.')],
  'Characterize a drug from a supplied pharmacokinetic study: estimate its half-life, volume, clearance, bioavailability and absorption rate from intravenous and oral data; design an intravenous and an oral regimen that reach a stated target; simulate the concentration–time profiles in Python; and explain how kidney impairment would change the regimen.')

C('D11', 'Compounding: nonsterile, sterile and hazardous drugs', 'L', ['D2', 'D3'], ['D6'],
  "Preparing medicines safely to standards: why and when pharmacists compound and the federal law that governs it (sections 503A and 503B), the compounding area, equipment and the balance's minimum weighable quantity, nonsterile techniques and dosage forms (solutions, suspensions, ointments, creams, capsules, suppositories and troches), beyond-use dates and stability, sterile compounding categories and beyond-use dates, hand hygiene, garbing and aseptic technique, primary and secondary engineering controls and environmental monitoring, intravenous admixtures and parenteral nutrition, hazardous drugs (identification, containment and protective equipment), and quality assurance, records, labeling and recalls.",
  'When no commercial product fits a patient, a pharmacist makes one, and a contaminated or miscalculated preparation can harm many people at once. Compounding to recognized standards is a core skill and a NAPLEX content area.',
  "Writes master formulation and compounding records with correct calculations and technique, determines a balance's minimum weighable quantity, assigns and justifies beyond-use dates, plans aseptic preparation in the right engineering controls, and specifies the containment and protective measures a hazardous drug requires.",
  FDA_COMPOUNDING,
  [('Why and when pharmacists compound: law, standards and patient need', "The compounding area, equipment and the balance's minimum weighable quantity", 'Determine the minimum weighable quantity for a supplied balance.'),
   ('Nonsterile techniques: trituration, levigation and geometric dilution', 'Nonsterile dosage forms: solutions, suspensions, ointments and creams', 'Write a compounding record for a supplied suspension.'),
   ('Capsules, suppositories and troches: calculations and technique', 'Beyond-use dates, stability and quality for nonsterile preparations', 'Assign beyond-use dates to supplied preparations.'),
   ('Sterile compounding: categories and beyond-use dates', 'Personnel: hand hygiene, garbing and aseptic technique', 'Week 7 midterm; choose the category and beyond-use date for a supplied sterile preparation.'),
   ('Facilities: primary and secondary engineering controls and environmental monitoring', 'Intravenous admixtures and parenteral nutrition compounding', 'Plan the preparation of a supplied intravenous admixture.'),
   ('Hazardous drugs: identification, containment and protective equipment', 'Quality assurance: records, testing, labeling and recalls', 'Write a hazardous-drug handling procedure for a supplied drug.')],
  'Prepare a compounding dossier for three supplied prescriptions (a nonsterile oral suspension, a topical cream and a sterile intravenous preparation): master formulation records with calculations, technique, equipment and quality checks; beyond-use dates assigned with their justification; labels; and, for one hazardous drug, the containment and protective measures required.',
  supplement=("NIOSH's list of hazardous drugs in health care settings.", [list(NIOSH_HD)]))

C('D12', 'Drug information, biostatistics and literature evaluation', 'T', ['C13'], ['D6'],
  'Answering clinical questions with evidence: drug information resources and a systematic approach to questions, study designs (experimental and observational), bias, confounding and validity, describing data, hypothesis testing, p values and confidence intervals, type I and II errors, power and sample size, choosing statistical tests, measures of effect (relative risk, odds ratio, hazard ratio, absolute and relative risk reduction and number needed to treat), diagnostic test statistics, noninferiority trials, subgroup analyses and survival curves, systematic reviews and meta-analyses, grading evidence, and pharmacoepidemiology and pharmacovigilance.',
  'Pharmacists are asked every day what the evidence says. Reading a trial critically, computing what its results mean for a patient and answering a question with the right sources are tested on the NAPLEX and used for a whole career.',
  'Answers drug information questions systematically from appropriate sources, identifies a study\'s design, biases and threats to validity, computes and interprets effect measures, confidence intervals and diagnostic statistics, evaluates noninferiority and observational studies, and writes a critique that ends in a practical recommendation.',
  OPENINTRO_BIO,
  [('Drug information resources and a systematic approach to questions', 'Study designs: experimental and observational', 'Answer a supplied drug information request.'),
   ('Bias, confounding and validity', 'Describing data: types of data, central tendency and variability', 'Identify the biases in a supplied study.'),
   ('Hypothesis testing, p values and confidence intervals', 'Errors, power and sample size', 'Interpret supplied trial results.'),
   ('Choosing statistical tests', 'Measures of effect: relative risk, odds ratio, hazard ratio and number needed to treat', 'Week 7 midterm; compute and interpret effect measures from a supplied trial.'),
   ('Diagnostic tests: sensitivity, specificity, predictive values and likelihood ratios', 'Noninferiority trials, subgroup analyses and survival curves', 'Evaluate a supplied noninferiority trial.'),
   ('Systematic reviews, meta-analyses and grading the evidence', 'Pharmacoepidemiology and pharmacovigilance', 'Write a journal club critique of a supplied trial.')],
  'Write a formulary review of a supplied new drug: a structured search for information, a critical appraisal of its two pivotal trials (design, bias, statistics, and effect sizes with numbers needed to treat and confidence intervals), a comparison with existing therapy, a safety review from supplied adverse-event data, and a recommendation with the strength of its evidence.')

C('D13', 'Clinical pharmacokinetics, therapeutic drug monitoring and pharmacogenomics', 'T', ['D10'], ['D9'],
  'Individualizing doses: estimating kidney function (creatinine clearance, estimated GFR and the choice of body weight), dosing in kidney disease and dialysis, in liver disease, in obesity and in children and older adults, sampling and interpreting drug levels, aminoglycosides (extended-interval and conventional dosing, individualized from levels), vancomycin (AUC-guided dosing, Bayesian methods and toxicity), phenytoin and other antiseizure drugs (nonlinear kinetics and protein binding), digoxin, lithium and immunosuppressants, and pharmacogenomics (genotypes, phenotypes and CPIC guidelines; clopidogrel, codeine, warfarin, thiopurines and HLA tests).',
  'The same dose can be too much for one patient and too little for another. Clinical pharmacokinetics and pharmacogenomics are where pharmacists most directly individualize therapy, and hospitals rely on pharmacists to run these services.',
  'Estimates kidney function and adjusts doses for it, individualizes aminoglycoside and vancomycin regimens from levels and AUC targets, corrects and interprets phenytoin levels, manages digoxin, lithium and immunosuppressant levels, and turns a pharmacogenomic report into a dosing recommendation.',
  BOURNE_PK,
  [('Estimating kidney function: creatinine clearance, eGFR and body weight', 'Dosing in kidney disease and dialysis', 'Adjust supplied regimens for kidney function.'),
   ('Dosing in liver disease, obesity, children and older adults', 'Sampling and interpreting drug levels', 'Interpret supplied drug levels.'),
   ('Aminoglycosides: extended-interval and conventional dosing', 'Aminoglycosides: individualizing from levels', 'Individualize a supplied aminoglycoside regimen.'),
   ('Vancomycin: AUC-guided dosing', 'Vancomycin: levels, Bayesian methods and toxicity', "Week 7 midterm; dose a supplied patient's vancomycin to an AUC target."),
   ('Phenytoin and other antiseizure drugs: nonlinear kinetics and protein binding', 'Digoxin, lithium and immunosuppressants', 'Correct and interpret a supplied phenytoin level.'),
   ('Pharmacogenomics: genotypes, phenotypes and CPIC guidelines', 'Pharmacogenomics in practice: clopidogrel, codeine, warfarin, thiopurines and HLA tests', 'Interpret a supplied pharmacogenomic report.')],
  'Run a pharmacokinetics consult service for four supplied patients (an aminoglycoside, vancomycin to an AUC target, phenytoin with a low albumin, and a pharmacogenomic report): calculations shown and checked in Python, a dosing recommendation and monitoring plan for each, and a consult note a prescriber could act on.',
  supplement=("The Clinical Pharmacogenetics Implementation Consortium's guidelines, free, for weeks 11 and 12.", [list(CPIC)]))

C('D14', 'Pharmacy informatics and data analysis in Python', 'P', ['H14', 'D12'], ['D10'],
  'Computing for pharmacists: Python for pharmacy calculations and dose checks, medication records as data, drug identifiers (NDC formats, RxNorm and drug databases), reading and cleaning prescription data, clinical decision support (interaction and dose-range checking) and alert fatigue, simulating pharmacokinetics, adherence measures (proportion of days covered), pharmacovigilance data and disproportionality analysis, statistics and visualization for pharmacy data, e-prescribing and health data standards in outline, and privacy, security, software validation and the responsible use of AI.',
  'Pharmacy runs on data: prescriptions, claims, drug databases and electronic records. Pharmacists who can compute, check and analyze data themselves build safer systems and answer questions others cannot.',
  'Writes and tests Python functions for dose checks and calculations, normalizes drug identifiers, cleans prescription data, builds a small rule-based interaction and dose-range checker, computes adherence, simulates pharmacokinetics, screens adverse-event data for signals, and states the limits and validation needs of clinical software.',
  PY4E,
  [('Python for pharmacy: calculations, functions and checks', 'Medication records as data: lists, dictionaries and tables', 'Write a function that checks supplied doses against a range.'),
   ('Drug identifiers: NDC formats, RxNorm and drug databases', 'Reading and cleaning prescription data', 'Clean a supplied prescription data file.'),
   ('Clinical decision support: interaction and dose-range checking', 'Alert fatigue and designing useful alerts', 'Build a small interaction checker for supplied rules.'),
   ('Simulating pharmacokinetics in Python', 'Adherence measures: proportion of days covered', 'Week 7 midterm; compute adherence for supplied fill histories.'),
   ('Pharmacovigilance data: disproportionality analysis', 'Statistics and visualization for pharmacy data', 'Screen a supplied adverse-event table for signals.'),
   ('E-prescribing and health data standards in outline', 'Privacy, security, validation and the responsible use of AI', 'Write a validation plan for a supplied dosing tool.')],
  'Build and test a medication-safety toolkit in Python for a supplied pharmacy data set: NDC normalization, a dose-range and interaction checker with documented rules, adherence (proportion of days covered) for each patient, a pharmacokinetic simulation for one drug, and a short report with tables, test results and the limitations of the tools.',
  supplement=("openFDA's public drug data, which the course's data sets imitate.", [list(OPENFDA)]))

C('D15', 'Pharmacy law and ethics', 'E', ['D1'], ['C14'],
  'Federal pharmacy law and the uniform principles of state law: sources of law, regulators and the boards of pharmacy, the Federal Food, Drug, and Cosmetic Act and its amendments, drug approval, labeling, adulteration, misbranding and recalls, generic substitution, biosimilars and the Orange and Purple Books, the Controlled Substances Act (schedules, registration, ordering, records, prescriptions, partial fills, transfers, theft, loss and disposal), prescription drug monitoring programs, pseudoephedrine sales, buprenorphine treatment and telemedicine prescribing, dispensing law (labeling, packaging, counseling and drug utilization review), privacy (HIPAA), compounding law and the drug supply chain, liability, malpractice, licensure and discipline, and ethics in pharmacy practice.',
  'Pharmacists are legally accountable for every prescription they fill. Knowing the law protects patients and the pharmacist, and passing a law exam is required for every license.',
  'Determines whether prescriptions, including controlled-substance prescriptions, are legally valid and how they may be filled, transferred and recorded, applies federal rules on labeling, packaging, counseling, privacy, compounding and the supply chain, notes where state law varies, and reasons through ethical dilemmas with recognized principles.',
  DEA_MANUAL,
  [('Sources of law, regulators and the boards of pharmacy', 'The Federal Food, Drug, and Cosmetic Act and its amendments', 'Map a supplied situation to the laws and agencies involved.'),
   ('Drug approval, labeling, adulteration, misbranding and recalls', 'Generic substitution, biosimilars, the Orange Book and the Purple Book', 'Decide supplied substitution questions.'),
   ('Controlled substances: schedules, registration, ordering and records', 'Controlled-substance prescriptions: validity, schedule II rules, partial fills and transfers', 'Check supplied controlled-substance prescriptions.'),
   ('Theft, loss, disposal and prescription drug monitoring programs', 'Pseudoephedrine, buprenorphine treatment and telemedicine prescribing', 'Week 7 midterm; resolve a supplied controlled-substance case.'),
   ('Dispensing law: labeling, packaging, counseling and drug utilization review', 'Privacy, compounding law and the drug supply chain', 'Write a dispensing compliance checklist.'),
   ('Liability, malpractice, licensure and discipline', 'Ethics in pharmacy practice: principles and cases', 'Analyze a supplied ethics case.')],
  'Prepare a compliance audit for a supplied community pharmacy: controlled-substance records and a biennial inventory checked against supplied data, ten prescriptions reviewed for legal validity, a dispensing and counseling procedure under federal law with notes on where state law varies, a privacy review, and an analysis of one ethical dilemma.',
  supplement=("NABP's Uniform MPJE content outline, which lists the uniform principles of state law and the federal law that the law exams test.", [list(UMPJE_OUTLINE)]))

C('D16', 'Pharmacy management, medication safety and pharmacoeconomics', 'E', ['D1'], ['D12'],
  'Running pharmacies well and safely: management and leadership, hiring, scheduling and teams, financial statements, margins and break-even analysis, purchasing, inventory and turnover, how pharmacies are paid (pharmacy benefit managers, price benchmarks and public programs), formularies and pharmacy and therapeutics committees, medication errors and high-alert medications, safety systems (root cause analysis, failure mode and effects analysis and just culture), quality measures, accreditation and value-based care, new services (business plans, billing and technology), and pharmacoeconomics (cost-minimization, cost-effectiveness, cost-utility, decision analysis, sensitivity analysis and budget impact).',
  'Pharmacies are businesses and safety systems at once. Pharmacists lead teams, manage budgets and inventory, decide what goes on a formulary and design the systems that prevent errors, all of which the NAPLEX\'s management domain covers.',
  "Reads a pharmacy's financial statements and computes margins, turnover and break-even points, explains reimbursement and formulary decisions, performs a root cause analysis and a failure mode and effects analysis, builds a business case for a new service, and computes and interprets an incremental cost-effectiveness ratio.",
  AHRQ_PSNET,
  [('Management and leadership in pharmacy', 'People: hiring, scheduling, performance and teams', 'Build a staffing plan for a supplied pharmacy.'),
   ('Financial statements, margins and break-even analysis', 'Purchasing, inventory and turnover', "Analyze a supplied pharmacy's financial statements."),
   ('How pharmacies are paid: pharmacy benefit managers, benchmarks and public programs', 'Formularies and pharmacy and therapeutics committees', 'Evaluate a supplied reimbursement and formulary decision.'),
   ('Medication errors: types, causes and high-alert medications', 'Safety systems: root cause analysis, failure mode and effects analysis, and just culture', 'Week 7 midterm; perform a root cause analysis of a supplied error.'),
   ('Quality measures, accreditation and value-based care', 'New services: business plans, billing and technology', 'Write a business case for a supplied service.'),
   ('Pharmacoeconomics: cost-minimization, cost-effectiveness and cost-utility', 'Decision analysis, sensitivity analysis and budget impact', 'Compute an incremental cost-effectiveness ratio for supplied options.')],
  'Prepare a business and safety plan for a supplied pharmacy service (an anticoagulation or diabetes clinic, for example): a needs analysis, staffing and workflow, a budget with break-even and reimbursement assumptions, a failure mode and effects analysis of the workflow, quality measures, and a cost-effectiveness comparison with usual care.',
  supplement=("CDC's tutorial on cost-effectiveness analysis.", [list(CDC_CEA)]))

# ---------------- PharmD: pharmacotherapy (T) ----------------
T_WHY = 'Pharmacotherapy is the heart of the PharmD and 40 percent of the NAPLEX. Working through realistic patient cases, with guidelines, monitoring and counseling, builds the judgment pharmacists use at every patient\'s side.'

C('T1', 'Pharmacotherapy: hypertension, dyslipidemia and ischemic heart disease', 'X', ['D6', 'D9'], ['D7'],
  'Cardiovascular risk and its management: the pathophysiology of hypertension, antihypertensive drug classes, treatment goals, first-line choices and combinations, hypertension in chronic kidney disease, diabetes, pregnancy, resistant hypertension and severe elevations, lipids, atherosclerosis and risk estimation, statins and nonstatin therapies, triglycerides, stable ischemic heart disease and secondary prevention, acute coronary syndromes, and antiplatelet therapy and long-term care after an acute coronary syndrome.',
  T_WHY,
  "Assesses cardiovascular risk, builds and adjusts hypertension and lipid regimens to guideline goals, manages stable angina, recommends early and discharge therapy after an acute coronary syndrome, and monitors and counsels patients on each drug's benefits and risks.",
  M_CV,
  [('Cardiovascular risk and the pathophysiology of hypertension', 'Antihypertensive drug classes: diuretics, ACE inhibitors, ARBs and calcium channel blockers', "Assess a supplied patient's cardiovascular risk."),
   ('Treating hypertension: goals, first-line choices and combinations', 'Hypertension in chronic kidney disease, diabetes and pregnancy, resistant hypertension and severe elevations', 'Build a treatment plan for a supplied patient with hypertension.'),
   ('Lipids, atherosclerosis and risk estimation', 'Statins: intensity, safety and monitoring', 'Choose a statin regimen for a supplied patient.'),
   ('Nonstatin therapies: ezetimibe, PCSK9 inhibitors, bempedoic acid and others', 'Triglycerides and lipids in special populations', 'Week 7 midterm; manage a supplied patient with uncontrolled LDL cholesterol.'),
   ('Stable ischemic heart disease: angina and secondary prevention', 'Acute coronary syndromes: early management', 'Manage a supplied patient with stable angina.'),
   ('After an acute coronary syndrome: antiplatelet therapy and long-term care', 'Integrated cardiovascular cases', 'Write a discharge plan for a supplied patient after an acute coronary syndrome.')],
  'Manage a supplied patient through a year of cardiovascular care: an initial risk assessment, hypertension and lipid plans with goals and monitoring, an admission for an acute coronary syndrome with its discharge regimen, adherence and counseling plans, and follow-up adjustments, each decision justified from current guidelines.',
  supplement=('The current U.S. guidelines on high blood pressure and on dyslipidemia.', [list(AHA_HBP), list(ACC_LIPID)]))

C('T2', 'Pharmacotherapy: heart failure, arrhythmias, anticoagulation and stroke', 'X', ['T1'], ['D13'],
  'Heart failure (classification, the foundational therapies for reduced ejection fraction, titration and diuretics, acute decompensation and preserved ejection fraction), arrhythmias and antiarrhythmic drugs, atrial fibrillation (rate, rhythm and stroke prevention), venous thromboembolism (prevention and treatment), warfarin, direct oral anticoagulants, heparins and reversal agents, and stroke (acute treatment and secondary prevention).',
  T_WHY,
  'Builds and titrates guideline-directed therapy for heart failure, chooses rate or rhythm strategies and stroke prevention in atrial fibrillation, selects, doses and monitors anticoagulants for venous thromboembolism, manages warfarin by INR, reverses anticoagulation when needed, and plans secondary stroke prevention.',
  M_CV,
  [('Heart failure: pathophysiology and classification', 'Heart failure with reduced ejection fraction: the foundational drug classes', 'Classify a supplied patient with heart failure.'),
   ('Optimizing heart failure therapy: titration, diuretics and monitoring', 'Acute decompensated heart failure and heart failure with preserved ejection fraction', 'Build a titration plan for a supplied patient.'),
   ('Arrhythmias: mechanisms and antiarrhythmic drugs', 'Atrial fibrillation: rate, rhythm and stroke prevention', 'Choose a strategy for a supplied patient with atrial fibrillation.'),
   ('Venous thromboembolism: risk and prevention', 'Treating venous thromboembolism', 'Week 7 midterm; select anticoagulation for a supplied patient with venous thromboembolism.'),
   ('Warfarin: dosing, INR monitoring and interactions', 'Direct oral anticoagulants, heparins and reversal agents', 'Adjust a supplied warfarin regimen.'),
   ('Stroke: acute treatment and secondary prevention', 'Integrated heart failure and anticoagulation cases', 'Manage a supplied patient after an ischemic stroke.')],
  'Manage a supplied patient with heart failure and atrial fibrillation over six months: guideline-directed heart failure therapy with a titration schedule and monitoring, a stroke-prevention decision with the anticoagulant chosen and dosed, an interacting new drug handled safely, and a plan for a bleeding event, with counseling and follow-up at each step.')

C('T3', 'Pharmacotherapy: kidney disease, fluids, electrolytes, acid–base and nutrition support', 'X', ['D9', 'D13'], ['D2'],
  'Acute kidney injury and drug-induced kidney injury, chronic kidney disease and its progression, anemia, mineral and bone disorder and hyperkalemia in chronic kidney disease, dialysis and drug dosing, fluids (maintenance, replacement and resuscitation), sodium and water disorders, potassium, magnesium, calcium and phosphate disorders, acid–base disorders, enteral nutrition, parenteral nutrition (design and monitoring), and refeeding syndrome and other complications of nutrition support.',
  T_WHY,
  'Recognizes and prevents drug-induced kidney injury, manages the complications of chronic kidney disease, doses drugs in dialysis, writes fluid plans, corrects electrolyte and acid–base disorders safely, and designs and monitors enteral and parenteral nutrition.',
  M_NEPH,
  [('Acute kidney injury: causes, prevention and drug-induced kidney injury', 'Chronic kidney disease: staging and slowing progression', "Assess a supplied patient's kidney injury."),
   ('Complications of chronic kidney disease: anemia, mineral and bone disorder, and hyperkalemia', 'Dialysis and drug dosing', "Manage a supplied patient's complications of chronic kidney disease."),
   ('Fluids: maintenance, replacement and resuscitation', 'Sodium and water disorders', 'Write a fluid plan for a supplied patient.'),
   ('Potassium, magnesium, calcium and phosphate disorders', 'Acid–base disorders', 'Week 7 midterm; correct a supplied electrolyte disorder.'),
   ('Enteral nutrition', 'Parenteral nutrition: design and monitoring', 'Design a parenteral nutrition order for a supplied patient.'),
   ('Refeeding syndrome and other complications of nutrition support', 'Integrated kidney and nutrition cases', 'Monitor a supplied patient receiving parenteral nutrition.')],
  'Manage a supplied hospitalized patient with acute kidney injury on chronic kidney disease who cannot eat: medication doses adjusted for kidney function and dialysis, an electrolyte and acid–base plan, a parenteral nutrition order calculated in full with its monitoring, and a transition plan to enteral feeding and discharge.',
  supplement=("KDIGO's 2024 guideline on chronic kidney disease.", [list(KDIGO_CKD)]))

C('T4', 'Pharmacotherapy: diabetes, endocrine disorders and reproductive health', 'X', ['D9'], ['T1'],
  'Diabetes (diagnosis, goals and pathophysiology, metformin, SGLT2 inhibitors, GLP-1 receptor agonists and other agents, choosing therapy by comorbidity, weight and cost, insulin regimens and adjustment, type 1 diabetes, hypoglycemia and diabetes technology, diabetes in the hospital and complications), thyroid disorders, adrenal and pituitary disorders, osteoporosis, obesity pharmacotherapy, contraception, and menopause, testosterone therapy and other reproductive health topics.',
  T_WHY,
  'Sets individualized diabetes goals, chooses and adjusts noninsulin and insulin therapy, prevents and treats hypoglycemia, manages thyroid and adrenal disorders, selects osteoporosis and obesity pharmacotherapy, and helps patients choose and use contraception and menopausal therapy safely.',
  M_ENDO,
  [('Diabetes: diagnosis, goals and pathophysiology', 'Metformin, SGLT2 inhibitors and GLP-1 receptor agonists', 'Set goals for a supplied patient with type 2 diabetes.'),
   ('Choosing therapy in type 2 diabetes: comorbidities, weight and cost', 'Insulin: types, regimens and dose adjustment', 'Start and titrate insulin for a supplied patient.'),
   ('Type 1 diabetes, hypoglycemia and diabetes technology', 'Diabetes in the hospital and diabetes complications', "Manage a supplied patient's risk of hypoglycemia."),
   ('Thyroid disorders', 'Adrenal and pituitary disorders', 'Week 7 midterm; adjust levothyroxine for a supplied patient.'),
   ('Osteoporosis', 'Obesity pharmacotherapy', 'Choose osteoporosis therapy for a supplied patient.'),
   ('Contraception', 'Menopause, testosterone therapy and other reproductive health topics', 'Select contraception for a supplied patient.')],
  'Manage a supplied patient with type 2 diabetes, obesity, hypothyroidism and osteoporosis over a year: goals, a noninsulin regimen chosen by comorbidity, the start and titration of insulin, hypoglycemia education, thyroid and bone therapy with monitoring, and counseling at each visit, each decision justified from current guidelines.',
  supplement=("The American Diabetes Association's current Standards of Care.", [list(ADA_SOC)]))

C('T5', 'Pharmacotherapy: respiratory, immunologic, rheumatologic and skin disorders', 'X', ['D9'], ['D4'],
  'Asthma (control, stepwise treatment and inhaler technique), chronic obstructive pulmonary disease (assessment, maintenance therapy and exacerbations), allergic disease (rhinitis, urticaria and anaphylaxis), biologic therapies (mechanisms, monitoring and infection risk), rheumatoid arthritis, gout and osteoarthritis, systemic lupus erythematosus and other autoimmune diseases, solid organ transplantation and immunosuppression, and skin disorders (psoriasis, atopic dermatitis and acne).',
  T_WHY,
  'Steps asthma and COPD therapy up and down by control and risk, teaches inhaler technique, manages exacerbations and anaphylaxis, builds DMARD and gout regimens, monitors biologic and immunosuppressive therapy, and treats common chronic skin disorders.',
  M_PULM,
  [('Asthma: pathophysiology, diagnosis and control', 'Asthma treatment by step, and inhaler technique', 'Adjust asthma therapy for a supplied patient.'),
   ('COPD: assessment and maintenance therapy', 'Exacerbations of asthma and COPD', 'Choose maintenance therapy for a supplied patient with COPD.'),
   ('Allergic disease: rhinitis, urticaria and anaphylaxis', 'Biologic therapies: mechanisms, monitoring and infection risk', 'Plan anaphylaxis care for a supplied patient.'),
   ('Rheumatoid arthritis', 'Gout and osteoarthritis', 'Week 7 midterm; build a DMARD plan for a supplied patient.'),
   ('Systemic lupus erythematosus and other autoimmune diseases', 'Solid organ transplantation: immunosuppression and monitoring', "Monitor a supplied transplant recipient's immunosuppression."),
   ('Skin disorders: psoriasis, atopic dermatitis and acne', 'Integrated respiratory and immunologic cases', 'Choose therapy for a supplied patient with psoriasis.')],
  'Manage two supplied patients over a year, one with asthma and COPD overlap and one with rheumatoid arthritis starting a biologic: therapy chosen and adjusted by control and risk, inhaler and injection technique teaching, screening and monitoring for infection and toxicity, a plan for an exacerbation or flare, and counseling at each visit, justified from current guidelines.',
  supplement=('The current GINA asthma strategy and GOLD COPD report.', [list(GINA), list(GOLD)]))

C('T6', 'Pharmacotherapy: gastrointestinal and liver disorders', 'X', ['D9'], ['D8'],
  'Gastroesophageal reflux and dyspepsia, peptic ulcer disease and Helicobacter pylori, nausea and vomiting, constipation, diarrhea and irritable bowel syndrome, inflammatory bowel disease (ulcerative colitis and Crohn disease), cirrhosis and its complications, drug-induced liver injury and dosing in liver disease, pancreatitis and gallstone disease, upper gastrointestinal bleeding and stress ulcer prophylaxis, and metabolic dysfunction-associated steatotic liver disease and other liver diseases.',
  T_WHY,
  'Chooses acid suppression and Helicobacter pylori regimens, manages nausea, constipation, diarrhea and irritable bowel syndrome, builds therapy for inflammatory bowel disease, manages the complications of cirrhosis, recognizes drug-induced liver injury, and adjusts doses for liver disease.',
  M_GI,
  [('Gastroesophageal reflux and dyspepsia', 'Peptic ulcer disease and Helicobacter pylori', 'Choose a Helicobacter pylori regimen for a supplied patient.'),
   ('Nausea and vomiting: postoperative, pregnancy and chemotherapy-related', 'Constipation, diarrhea and irritable bowel syndrome', 'Manage a supplied patient with irritable bowel syndrome.'),
   ('Inflammatory bowel disease: ulcerative colitis', 'Inflammatory bowel disease: Crohn disease', 'Build a maintenance plan for a supplied patient with ulcerative colitis.'),
   ('Cirrhosis and its complications', 'Drug-induced liver injury and dosing in liver disease', 'Week 7 midterm; manage a supplied patient with ascites and encephalopathy.'),
   ('Pancreatitis and gallstone disease', 'Upper gastrointestinal bleeding and stress ulcer prophylaxis', 'Decide whether a supplied inpatient needs stress ulcer prophylaxis.'),
   ('Steatotic liver disease and other liver diseases', 'Integrated gastrointestinal cases', 'Manage a supplied patient with steatotic liver disease.')],
  'Manage a supplied patient with cirrhosis and inflammatory bowel disease through a hospital admission for variceal bleeding and the year that follows: acute therapy, prevention of complications, liver-adjusted dosing of every medication, an inflammatory bowel disease maintenance plan compatible with the liver disease, and counseling, justified from current guidelines.',
  supplement=("The Merck Manual's hepatic and biliary section.", [list(M_HEP)]))

C('T7', 'Pharmacotherapy: infectious diseases I, antibacterials and bacterial infections', 'X', ['C12', 'D6'], ['D7', 'D13'],
  'Principles of antimicrobial therapy and stewardship, antibacterial classes (beta-lactams, glycopeptides, aminoglycosides, macrolides, tetracyclines, fluoroquinolones and others), resistance and susceptibility testing, respiratory infections, urinary tract infections, skin and soft tissue infections, intra-abdominal infections and Clostridioides difficile, sepsis and bloodstream infections, central nervous system infections and endocarditis, bone and joint infections, and surgical prophylaxis.',
  T_WHY,
  'Chooses empiric and definitive antibacterial therapy from the likely pathogens, site, patient factors and local susceptibility, doses it for the patient, interprets cultures and antibiograms, de-escalates and sets durations as stewardship requires, and monitors for efficacy and toxicity.',
  M_ID,
  [('Principles of antimicrobial therapy: choosing, dosing and stewardship', 'Antibacterial classes I: beta-lactams', 'Choose a beta-lactam for a supplied infection and patient.'),
   ('Antibacterial classes II: glycopeptides, aminoglycosides, macrolides, tetracyclines, fluoroquinolones and others', 'Resistance and susceptibility testing', 'Interpret a supplied culture and antibiogram.'),
   ('Respiratory infections: pneumonia, pharyngitis, otitis and sinusitis', 'Urinary tract infections', 'Treat a supplied patient with community-acquired pneumonia.'),
   ('Skin and soft tissue infections', 'Intra-abdominal infections and Clostridioides difficile', 'Week 7 midterm; manage a supplied patient with Clostridioides difficile infection.'),
   ('Sepsis and bloodstream infections', 'Central nervous system infections and endocarditis', 'Choose empiric therapy for a supplied patient with sepsis.'),
   ('Bone and joint infections and surgical prophylaxis', 'Integrated infectious disease cases with stewardship', 'De-escalate therapy for a supplied patient after cultures return.')],
  'Follow a supplied patient with a hospital-acquired infection from admission to discharge: empiric therapy chosen and dosed, cultures and susceptibilities interpreted, de-escalation and duration decided, adverse effects monitored, and the transition to oral therapy planned, with a stewardship note that justifies each decision.',
  supplement=("IDSA's practice guidelines and CDC's core elements of hospital antibiotic stewardship.", [['IDSA: practice guidelines', 'https://www.idsociety.org/practice-guideline/practice-guidelines/'], list(CDC_STEWARD)]))

C('T8', 'Pharmacotherapy: infectious diseases II, HIV, viral hepatitis, fungal, mycobacterial and sexually transmitted infections', 'X', ['T7'], ['D13'],
  'HIV (virology, testing and antiretroviral classes, starting therapy, resistance, interactions and switching, and prevention with PrEP and PEP), hepatitis B and C, tuberculosis (latent and active), sexually transmitted infections, fungal infections (superficial and invasive), infections in immunocompromised hosts, influenza, COVID-19 and other viral infections, and travel medicine and parasitic infections.',
  T_WHY,
  'Chooses and monitors antiretroviral regimens and HIV prevention, manages drug interactions with antiretrovirals, selects treatment for hepatitis B and C, tuberculosis and sexually transmitted infections, treats fungal infections, and advises on antivirals and travel medicine.',
  M_ID,
  [('HIV: virology, testing and antiretroviral classes', 'Starting antiretroviral therapy', 'Choose an initial regimen for a supplied patient with HIV.'),
   ('Managing antiretroviral therapy: resistance, interactions and switching', 'HIV prevention: PrEP and PEP', 'Resolve a supplied antiretroviral drug interaction.'),
   ('Hepatitis B', 'Hepatitis C', 'Choose treatment for a supplied patient with hepatitis C.'),
   ('Tuberculosis: latent and active', 'Sexually transmitted infections', 'Week 7 midterm; treat a supplied patient with latent tuberculosis.'),
   ('Fungal infections: superficial and invasive', 'Infections in immunocompromised hosts', 'Choose antifungal therapy for a supplied patient.'),
   ('Influenza, COVID-19 and other viral infections', 'Travel medicine, parasitic infections and integrated cases', 'Prepare travel advice for a supplied patient.')],
  'Manage a supplied patient newly diagnosed with HIV and hepatitis B over a year: an initial antiretroviral regimen active against both, interaction checks with the patient\'s other medications, monitoring and adherence support, prevention of opportunistic infections, a plan for latent tuberculosis, and partner prevention, justified from current federal guidelines.',
  supplement=('The federal HIV guidelines, the AASLD–IDSA HCV guidance and CDC\'s STI treatment guidelines.', [list(HIV_GUIDE), list(HCV_GUIDE), list(CDC_STI)]))

C('T9', 'Pharmacotherapy: neurology and pain', 'X', ['D6', 'D9'], ['D13'],
  'Pain assessment and nonopioid analgesics, opioid pharmacology and equianalgesic conversion, opioid safety (tapering, naloxone and stewardship), neuropathic pain, migraine and other headache disorders, epilepsy (classification, antiseizure medications, special populations and status epilepticus), Parkinson disease, multiple sclerosis, Alzheimer disease and other dementias, and other neurologic disorders in outline.',
  T_WHY,
  'Builds multimodal pain plans, converts and tapers opioids safely with naloxone, treats neuropathic pain and migraine, chooses and monitors antiseizure medications (in pregnancy and older adults too), and manages Parkinson disease, multiple sclerosis and dementia therapy.',
  M_NEURO,
  [('Pain assessment and nonopioid analgesics', 'Opioid pharmacology and equianalgesic conversion', 'Convert a supplied opioid regimen.'),
   ('Opioid safety: tapering, naloxone and stewardship', 'Neuropathic pain', 'Plan an opioid taper for a supplied patient.'),
   ('Migraine and other headache disorders', 'Epilepsy: classification and antiseizure medications', 'Choose acute and preventive migraine therapy for a supplied patient.'),
   ('Epilepsy: special populations and status epilepticus', 'Parkinson disease', 'Week 7 midterm; choose an antiseizure medication for a supplied patient planning pregnancy.'),
   ('Multiple sclerosis', 'Alzheimer disease and other dementias', "Evaluate a supplied patient's dementia medications."),
   ('Other neurologic disorders in outline', 'Integrated neurology and pain cases', 'Manage a supplied patient with Parkinson disease and chronic pain.')],
  'Manage a supplied patient with epilepsy, migraine and chronic low back pain over a year: an antiseizure regimen chosen with interactions and pregnancy plans in mind, migraine prevention, a multimodal pain plan that reduces opioid risk with naloxone co-prescribed, and monitoring and counseling at each visit.',
  supplement=("CDC's 2022 guideline on prescribing opioids for pain.", [list(CDC_OPIOID)]))

C('T10', 'Pharmacotherapy: psychiatry and substance use disorders', 'X', ['D6', 'D9'], ['D13'],
  'Depression (assessment, antidepressants, switching and treatment resistance), anxiety disorders, PTSD and obsessive–compulsive disorder, bipolar disorder, schizophrenia (antipsychotics, adverse effects, long-acting injectables and clozapine), ADHD, insomnia and other sleep disorders, opioid use disorder (buprenorphine, methadone and naltrexone), alcohol use disorder and other substance use disorders, and agitation, delirium and serotonin syndrome.',
  T_WHY,
  'Chooses, starts, switches and monitors antidepressants, anxiolytics, mood stabilizers and antipsychotics, manages their adverse effects and interactions, treats ADHD and insomnia, starts and supports medications for opioid and alcohol use disorders, and recognizes psychiatric and toxic emergencies.',
  M_PSYCH,
  [('Depression: assessment and antidepressants', 'Treating depression: choosing, switching and treatment resistance', 'Choose an antidepressant for a supplied patient.'),
   ('Anxiety disorders, PTSD and obsessive–compulsive disorder', 'Bipolar disorder', 'Monitor a supplied patient taking lithium.'),
   ('Schizophrenia: antipsychotics and their adverse effects', 'Schizophrenia: long-acting injectables, clozapine and monitoring', 'Manage metabolic risk in a supplied patient taking an antipsychotic.'),
   ('ADHD', 'Insomnia and other sleep disorders', 'Week 7 midterm; choose ADHD therapy for a supplied patient.'),
   ('Opioid use disorder: buprenorphine, methadone and naltrexone', 'Alcohol use disorder and other substance use disorders', 'Plan a buprenorphine start for a supplied patient.'),
   ('Agitation, delirium and serotonin syndrome', 'Integrated psychiatry and addiction cases', 'Recognize and manage a supplied case of serotonin syndrome.')],
  'Manage a supplied patient with bipolar disorder, opioid use disorder and insomnia over a year: a mood stabilizer chosen and monitored, buprenorphine started and supported, sleep treated without dangerous combinations, interactions checked, overdose prevention with naloxone, and counseling at each visit, justified from current guidelines.',
  supplement=("SAMHSA's TIP 63 on medications for opioid use disorder.", [list(SAMHSA_TIP63)]))

C('T11', 'Pharmacotherapy: oncology, hematology and supportive care', 'X', ['D6', 'D9'], ['D11'],
  'Anemias (iron deficiency, vitamin B12 and folate deficiency, and anemia of chronic kidney disease), sickle cell disease and other hematologic disorders, cancer biology and the principles of chemotherapy, targeted therapy and immunotherapy, breast, prostate, lung and colorectal cancers, leukemias and lymphomas in outline, chemotherapy dosing, safety and hazardous drugs, and supportive care (nausea and vomiting, neutropenia, mucositis, tumor lysis, and pain and symptom management).',
  T_WHY,
  'Diagnoses and treats anemias, supports patients with sickle cell disease, explains how chemotherapy, targeted therapy and immunotherapy work and what they cause, verifies chemotherapy doses and orders, manages oral anticancer therapy, and prevents and treats chemotherapy-induced nausea, neutropenia and other toxicities.',
  M_ONC,
  [('Anemias: iron deficiency, vitamin B12 and folate, and anemia of chronic kidney disease', 'Sickle cell disease and other hematologic disorders', 'Treat a supplied patient with iron deficiency anemia.'),
   ('Cancer biology and the principles of chemotherapy', 'Targeted therapy and immunotherapy', "Explain a supplied regimen's mechanisms and toxicities."),
   ('Breast cancer', 'Prostate cancer', 'Counsel a supplied patient starting oral endocrine therapy.'),
   ('Lung cancer', 'Colorectal cancer', "Week 7 midterm; verify a supplied chemotherapy order."),
   ('Leukemias and lymphomas in outline', 'Chemotherapy dosing, safety and hazardous drugs', "Calculate and check a supplied patient's chemotherapy doses."),
   ('Supportive care: nausea and vomiting, neutropenia, mucositis and tumor lysis', 'Pain and symptom management in cancer, and integrated oncology cases', 'Plan antiemetic prophylaxis for a supplied regimen.')],
  'Follow a supplied patient through a course of chemotherapy and immunotherapy for a solid tumor: the order verified with doses calculated from body surface area and kidney function, antiemetic and growth-factor plans, management of an immune-related adverse event, safe handling at home, and counseling at each cycle, justified from current guidelines.',
  supplement=("NCI's PDQ summaries and the Merck Manual's hematology section.", [list(NCI_PDQ), list(M_HEME)]))

C('T12', 'Pharmacotherapy: special populations, critical care and toxicology', 'X', ['D9', 'D13'], ['T2', 'T7'],
  'Pediatric pharmacotherapy (development, dosing and dosage forms, and common conditions), older adults (aging, polypharmacy, the Beers Criteria, deprescribing and falls), pregnancy (drug safety and common conditions) and lactation, critical care (sedation, analgesia and delirium, shock, vasopressors and stress ulcer prophylaxis), toxicology (the poisoned patient, decontamination, antidotes, and acetaminophen, salicylate, opioid and other poisonings), and emergency preparedness and medical countermeasures.',
  T_WHY,
  'Doses and chooses dosage forms for children, deprescribes for older adults using the Beers Criteria, weighs drug use in pregnancy and lactation, manages sedation, analgesia, delirium and vasopressors in critical care, and recognizes poisonings and chooses and doses antidotes.',
  M_CRIT,
  [('Pediatric pharmacotherapy: development, dosing and dosage forms', 'Common pediatric conditions', 'Dose and choose a dosage form for a supplied child.'),
   ('Older adults: aging, polypharmacy and the Beers Criteria', 'Deprescribing and falls', "Deprescribe for a supplied older adult."),
   ('Pregnancy: drug safety and common conditions', 'Lactation and drug transfer into milk', 'Advise a supplied pregnant patient about her medications.'),
   ('Critical care: sedation, analgesia and delirium', 'Shock, vasopressors and stress ulcer prophylaxis', 'Week 7 midterm; manage sedation and delirium for a supplied ICU patient.'),
   ('Toxicology: the poisoned patient and decontamination', 'Antidotes and common poisonings: acetaminophen, salicylates, opioids and others', 'Manage a supplied acetaminophen overdose.'),
   ('Emergency preparedness and medical countermeasures', 'Integrated special-population cases', 'Plan the medications for a supplied emergency scenario.')],
  'Prepare medication plans for four supplied patients (a hospitalized infant, a frail older adult taking twelve medications, a breastfeeding parent with a new prescription, and a poisoned patient in intensive care): doses and dosage forms, deprescribing decisions, safety in lactation, sedation and antidote orders, and monitoring, each justified from current references.',
  supplement=('The Beers Criteria, LactMed and the Merck Manual sections on pediatrics, geriatrics and poisoning.', [list(AGS_BEERS), list(LACTMED), list(M_PEDS), list(M_POISON)]))

# ---------------- PharmD: advanced practice (E) ----------------
C('E1', 'Community and ambulatory care practice', 'X', ['T1', 'T4', 'D8', 'D15'], ['D16'],
  "A course modeled on the community and ambulatory care advanced practice experiences: the community pharmacy workflow from intake to counseling, prescription problems (errors, interactions, forgeries and red flags), self-care and immunization encounters, chronic disease visits for hypertension and diabetes, anticoagulation and asthma clinics, collaborative practice and pharmacist prescribing, test-and-treat services, opioid safety (prescription drug monitoring programs, naloxone and red flags), specialty pharmacy, adherence and access, transitions of care in the community, and documentation, billing and quality measures.",
  'The final year of a PharmD puts students in community and ambulatory care practices. Working through the cases those settings bring, at the pace of real practice, ties the whole curriculum together.',
  'Verifies and counsels on prescriptions safely, resolves prescription problems and red flags, runs self-care, immunization and chronic disease encounters, follows collaborative practice protocols, documents and bills for services, and hands patients off safely between settings.',
  JCPP_PPCP,
  [('The community pharmacy workflow: intake, verification and counseling', 'Prescription problems: errors, interactions, forgeries and red flags', 'Resolve the problems in a supplied set of prescriptions.'),
   ('Self-care and immunization encounters', 'Chronic disease visits: hypertension and diabetes', 'Document a supplied chronic disease visit.'),
   ('Anticoagulation and asthma clinics', 'Collaborative practice and pharmacist prescribing', 'Follow a supplied protocol to adjust therapy.'),
   ('Test-and-treat services', 'Opioid safety: prescription drug monitoring programs, naloxone and red flags', 'Week 7 midterm; decide a supplied controlled-substance prescription.'),
   ('Specialty pharmacy, adherence and access', 'Transitions of care in the community', 'Plan follow-up for a supplied patient just discharged.'),
   ('Documentation, billing and quality measures', 'Integrated community and ambulatory care cases', 'Write a supplied clinic note and its billing summary.')],
  'Complete a simulated week in a community pharmacy with an ambulatory care clinic: thirty supplied prescriptions verified with problems resolved, five self-care and immunization encounters, three chronic disease visits documented in SOAP notes under a collaborative practice protocol, one controlled-substance decision, and a quality-measure report, each justified from current guidelines and law.',
  supplement=("CDC's Pink Book for the vaccine encounters.", [list(CDC_PINK)]))

C('E2', 'Hospital and acute care practice', 'X', ['T2', 'T3', 'T7'], ['D11', 'D13', 'T12'],
  'A course modeled on the hospital and inpatient advanced practice experiences: order verification and the inpatient medication-use system, formularies, protocols and therapeutic interchange, pharmacokinetic and anticoagulation services, antimicrobial stewardship rounds, internal medicine rounds from admission to discharge, kidney dosing and drug-induced problems in the hospital, sterile compounding and parenteral nutrition, emergency response and code medications, critical care rounds, medication safety technology and error reporting, and discharge counseling and transitions of care.',
  'Hospital practice compresses pharmacotherapy, pharmacokinetics, compounding and safety into fast decisions for very sick patients. Working through inpatient cases at the pace of rounds prepares you for the hospital and acute care experiences and for practice.',
  'Verifies inpatient orders safely, runs pharmacokinetic and anticoagulation consults, makes stewardship recommendations, presents patients on rounds with prioritized problems and plans, responds to emergencies with the right drugs and doses, reports and prevents errors, and discharges patients with reconciled medications and counseling.',
  CDC_STEWARD,
  [('Order verification and the inpatient medication-use system', 'Formularies, protocols and therapeutic interchange', 'Verify a supplied set of inpatient orders.'),
   ('Pharmacokinetic and anticoagulation services', 'Antimicrobial stewardship rounds', 'Write a supplied pharmacokinetic consult note.'),
   ('Internal medicine rounds: from admission to discharge', 'Kidney dosing and drug-induced problems in the hospital', 'Present a supplied patient on rounds.'),
   ('Sterile compounding and parenteral nutrition in the hospital', 'Emergency response: code and rapid-response medications', 'Week 7 midterm; prepare the drugs and doses for a supplied emergency.'),
   ('Critical care rounds', 'Medication safety technology and error reporting', 'Report and analyze a supplied medication error.'),
   ('Discharge counseling and transitions of care', 'Integrated hospital cases', 'Prepare a supplied discharge medication plan.')],
  'Follow three supplied inpatients for a week each (an internal medicine patient, an intensive care patient and a surgical patient): daily problem lists and pharmacotherapy plans, one pharmacokinetic and one anticoagulation consult, stewardship recommendations, a parenteral nutrition order, an error report with its analysis, and reconciled discharge plans with counseling.',
  supplement=("AHRQ's Patient Safety Network.", [list(AHRQ_PSNET)]))

# ---------------- licensure review (P) ----------------
NAPLEX_SUP = ("NABP's candidate bulletin for the NAPLEX: its format, time and rules.", [list(NAPLEX_BULLETIN)])

C('P1', 'NAPLEX review I: foundational knowledge and the medication-use process', 'R', ['D2', 'D10', 'D11'], ['D12'],
  "Review of the NAPLEX's first two content domains, Foundational Knowledge for Pharmacy Practice and the Medication Use Process, together half of the scored questions: pharmacology, pharmacokinetics and pharmaceutics, compounding, pharmaceutical calculations (with fill-in-the-blank answers), drug development, research design, biostatistics and literature evaluation, prescription and order interpretation, therapeutic substitution, immunization services, and medication handling, storage, stability and disposal, with timed sets, patient-profile scenarios and error analysis.",
  'The NAPLEX\'s foundational and medication-use domains reward exact recall and fast, accurate calculation. Timed practice in the exam\'s own formats, followed by honest error analysis, is the surest preparation.',
  "Answers questions on the NAPLEX's first two domains accurately at the exam's pace, solves calculations without unit or rounding errors, works patient-profile scenarios efficiently, and keeps an error log that shows each weak area repaired.",
  NAPLEX_OUTLINE,
  [('How the NAPLEX works, and a study plan', 'Pharmaceutical science: pharmacology, pharmacokinetics and pharmaceutics', 'Build a study plan from a supplied diagnostic result.'),
   ('Pharmaceutical calculations I: concentrations, dilutions and doses', 'Pharmaceutical calculations II: infusions, electrolytes, isotonicity and nutrition', 'Complete supplied timed calculation sets.'),
   ('Compounding: nonsterile and sterile', 'Drug development, research design, biostatistics and literature', 'Complete supplied timed sets on compounding and evidence.'),
   ('Prescriptions and orders: interpretation and therapeutic substitution', 'Immunization services, and medication handling, storage, stability and disposal', 'Week 7 midterm; complete a timed mixed set and analyze your errors.'),
   ('Timed practice: foundational knowledge', 'Timed practice: the medication-use process', 'Complete supplied timed sets and update your error log.'),
   ('Practice exam on the first two domains', 'Error analysis and targeted review', 'Take a timed practice exam and analyze it.')],
  'Final readiness check: take a timed practice exam of 100 questions on the NAPLEX\'s first two domains (calculations entered as numbers), analyze every error by content area, and repair the weakest area with a written plan.',
  supplement=NAPLEX_SUP)

C('P2', 'NAPLEX review II: person-centered assessment and treatment planning', 'R', ['T2', 'T4', 'T7', 'T10'], ['T12', 'E2'],
  "Review of the NAPLEX's largest domain, Person-Centered Assessment and Treatment Planning (40 percent of the scored questions), through patient-profile scenarios across every therapeutic area: medication, allergy and reconciliation histories, health assessments and screenings, medication-related problems (appropriateness, interactions, errors, adverse reactions, toxicology and adherence), therapeutic monitoring and plan evaluation, patient education, nonprescription products and supplements, and devices and self-monitoring tests, with timed sets, case studies and a full-length practice exam.",
  'Most NAPLEX questions present a patient profile and ask what to do. Working many realistic scenarios under time, across every therapeutic area, builds the speed and judgment the exam rewards.',
  "Reads patient profiles quickly and finds what matters, answers treatment-planning questions accurately across every therapeutic area at the exam's pace, and scores at a comfortable passing level on full-length timed practice.",
  NAPLEX_OUTLINE,
  [('Patient profiles: how the NAPLEX presents a patient', 'Cardiovascular review I: hypertension, lipids and ischemic heart disease', 'Complete a supplied timed set of cardiovascular scenarios.'),
   ('Cardiovascular review II: heart failure, arrhythmias and anticoagulation', 'Endocrine review: diabetes, thyroid and bone', 'Complete supplied timed sets and update your error log.'),
   ('Infectious disease review I: antibacterials', 'Infectious disease review II: HIV, hepatitis, fungi and vaccines', 'Complete supplied timed infectious disease sets.'),
   ('Neurology, pain and psychiatry review', 'Respiratory, gastrointestinal and kidney review', 'Week 7 midterm; complete a timed mixed set of scenarios and analyze your errors.'),
   ('Oncology, hematology and immunology review', 'Special populations, toxicology and self-care review', 'Complete supplied timed sets and update your error log.'),
   ('Full-length practice exam', 'Review and targeted remediation', 'Take a full-length timed practice exam and analyze it.')],
  'Final readiness check: take a full-length practice exam (225 questions in six hours, most built on patient profiles) under exam conditions, analyze every error by domain and therapeutic area, and repair the two weakest areas with a written plan.',
  supplement=NAPLEX_SUP)

C('P3', 'NAPLEX review III: professional practice, management and full-length practice exams', 'R', ['D15', 'D16'], ['P1', 'P2'],
  "Review of the NAPLEX's last two domains, Professional Practice and Pharmacy Management and Leadership (adverse event and error reporting, public health and risk prevention, social determinants of health, ethics, pharmacy operations, inventory and supply, quality improvement, and mentorship and precepting), then integrated practice across all five domains: mixed timed sets, calculation speed drills, scenario sets, two full-length practice exams with review, and a plan for the last weeks and test day.",
  'The last weeks before the NAPLEX are about stamina, pacing and closing gaps. Full-length practice under exam conditions, with every error analyzed, shows what remains and builds the confidence to finish strong.',
  "Answers questions in every NAPLEX domain accurately at the exam's pace, sustains concentration through full-length practice exams, uses an error log to repair weak areas, and has a written plan for test day.",
  NAPLEX_BULLETIN,
  [('Professional practice: error reporting, public health and ethics', 'Pharmacy management and leadership: operations, inventory and quality', 'Complete supplied timed sets on the last two domains.'),
   ('Timed practice across all five domains', 'Calculation speed drills', 'Complete supplied mixed timed sets.'),
   ('Full-length practice exam I', 'Review of practice exam I', 'Take a full-length practice exam under timed conditions and analyze it.'),
   ('Targeted remediation by domain', 'Scenario sets built on patient profiles', 'Week 7 midterm; complete a timed mixed set and analyze your errors.'),
   ('Full-length practice exam II', 'Review of practice exam II', 'Take a second full-length practice exam and analyze it.'),
   ('Final targeted review', 'The last two weeks and test day', 'Write your test-day plan.')],
  'Final readiness check: take a second full-length practice exam (225 questions in six hours) under exam conditions, compare it with the first by domain, remediate the weakest domain, and write a test-day plan.',
  supplement=("NABP's NAPLEX content outline.", [list(NAPLEX_OUTLINE)]))

C('P4', 'Pharmacy law review: federal law and the uniform principles tested on the MPJE and UMPJE', 'R', ['D15'], ['P3'],
  "Review for the pharmacy law exams: how the state-specific MPJE and the Uniform MPJE work, then the four domains of their content outlines: pharmacy and pharmacist practice (scope of practice, personnel, adulteration, misbranding, recalls and the drug supply chain, federal compounding and hazardous-drug standards, and privacy), the medication-use process (prescriptions and orders, including controlled substances, dispensing, labeling, drug utilization review, refills and partial fills, packaging, counseling, transfers, prescription drug monitoring programs, recalls and returns, product selection, and administration), regulatory authority and legal obligations (FDA, DEA, HHS and the boards, controlled-substance inventory, records, ordering, registration, theft, loss and disposal, and liability), and pharmacy operations (licenses, registrations, technology, record keeping, access, storage and security), with timed sets and practice exams.",
  'Every pharmacist must pass a law exam. Federal law and the principles most states share are the core of both law exams, and learning them well leaves only your own state\'s rules to add.',
  "Answers law questions accurately at the exam's pace across all four domains, applies federal controlled-substance rules exactly, recognizes where state law may be stricter, and has a plan for studying the law of the state where they seek a license.",
  UMPJE_OUTLINE,
  [('How the MPJE and UMPJE work, and a study plan', 'Pharmacy and pharmacist practice: scope, personnel and collaborative practice', 'Build a study plan from a supplied diagnostic result.'),
   ('Adulteration, misbranding, recalls and the drug supply chain', 'Federal standards for compounding and hazardous drugs, and patient privacy', 'Complete supplied timed sets on practice and products.'),
   ('Prescriptions and orders, including controlled substances', 'Dispensing: labeling, drug utilization review, refills, partial fills, packaging and counseling', 'Complete supplied timed sets on prescriptions and dispensing.'),
   ('Dispensing: transfers, monitoring programs, recalls, returns and product selection', 'Administering medications and reporting adverse events', 'Week 7 midterm; complete a timed mixed set and analyze your errors.'),
   ('Regulatory authorities: FDA, DEA, HHS and the boards', 'Controlled substances: inventory, records, ordering, registration, theft, loss and disposal', 'Complete supplied timed sets on regulation and controlled substances.'),
   ('Liability, and pharmacy operations: licenses, technology, storage and security', 'Practice exam, and studying your own state\'s law', 'Take a timed practice exam and plan your state-law study.')],
  'Final readiness check: take a timed practice exam of 120 questions in two and a half hours on federal law and the uniform principles of state law, analyze every error by domain, and write a plan for studying the statutes and board rules of the state where you will seek a license.',
  supplement=("NABP's MPJE content outline and candidate bulletins for the MPJE and UMPJE, and the DEA Pharmacist's Manual.", [list(MPJE_OUTLINE), list(MPJE_BULLETIN), list(UMPJE_BULLETIN), list(DEA_MANUAL)]))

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
# A reading that does not cover the whole syllabus says so here, under the link on the course page: a learner who
# opens a source expecting the week's topic and does not find it loses trust in every other link on the site. Where no
# free source covers a part of a course, the honest answer is that the lessons carry it, which they do.
READING_NOTE = {
    'D1': "A short document rather than a textbook, which the course returns to every week. The profession, the health "
          "system and the path to licensure are taught in the lessons, each of which names a free source for its own "
          "topic; NABP and a state board of pharmacy are where anything about licensure is looked up, because it "
          "changes.",
    'D2': "This covers the ground pharmacy shares with nursing: units and conversions, oral medications, and "
          "intravenous flow and drip rates. It does not cover percent and ratio strength, dilution of a stock, "
          "alligation, density and specific gravity, body surface area, milliequivalents and milliosmoles, "
          "isotonicity, prescriptions and days' supply, or parenteral nutrition, and no free textbook of "
          "pharmaceutical calculations covers them either, so they are taught in full in the lessons; each one names "
          "the free chemistry chapter that carries the underlying idea where there is one.",
    'D3': "This covers the physical chemistry of the first six weeks: colligative properties, dissolution, ionization, "
          "buffers, partitioning, reaction order and the Arrhenius relationship. No free textbook covers the "
          "formulation half, so surfactants, disperse systems, powders and tablets, modified release, semisolid and "
          "transdermal products and the sterile and inhaled dosage forms are taught in full in the lessons, with the "
          "FDA's own guidance pages for dissolution testing, the biopharmaceutics classification system and the "
          "definitions of modified release.",
    'D8': "Reading a label is the foundation this course is built on. The conditions, the triage decisions and the "
          "recommendations are taught in the lessons, which name a free source for each week.",
    'D9': "The Pink Book covers the immunization weeks. Assessment, communication and medication management are taught "
          "in the lessons, with the Pharmacists' Patient Care Process as the frame the whole course uses. Vaccine "
          "schedules change, so every schedule rule a problem needs is stated in the problem itself.",
    'D11': "This is what sections 503A and 503B allow. The USP compounding chapters are the standards a pharmacy "
           "actually works to and are not free to read, so every limit, beyond-use date and action level a problem "
           "needs is stated in the problem itself as the value to use, and the course teaches the practice.",
    'D13': "This course covers the clinical pharmacokinetics of weeks 1 to 10. The CPIC guidelines, which are "
           "free, cover the pharmacogenomics of weeks 11 and 12; a CPIC guideline is a primary source and is read as "
           "one, by finding the gene and drug pair the lesson names and reading what it recommends and how strong it "
           "says the evidence is.",
    'D15': "The manual is reissued from time to time, so check the edition on the page rather than relying on a saved "
           "copy. State law is the half of pharmacy law that no federal source covers, and your own board of pharmacy "
           "publishes it.",
    'E1': "One short document, the frame every week of this course uses. The practice itself is taught in the lessons, "
          "which name a free CDC, AHRQ or professional-body page week by week.",
    'E2': "This covers the stewardship weeks. The rest of acute care practice is taught in the lessons, which name a "
          "free source for each week.",
    'P1': "An outline is a map of what is tested, not study material: the content is in the courses this review draws "
          "on, and each week names them. Check nabp.pharmacy for the outline in force for the examination you are "
          "sitting, because it changes.",
    'P2': "An outline is a map of what is tested, not study material: the content is in the courses this review draws "
          "on, and each week names them. Check nabp.pharmacy for the outline in force for the examination you are "
          "sitting, because it changes.",
    'P3': "The bulletin publishes the rules of the examination and nothing about its content: that is in the courses "
          "this review draws on, and each week names them. Check nabp.pharmacy for the current bulletin, because it "
          "changes.",
    'P4': "An outline is a map and not study material, and state law is the half of this examination that no national "
          "source covers. Every rule a problem turns on is stated in the problem itself as the value to use, and the "
          "course says where to look the real one up: your own board of pharmacy.",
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
