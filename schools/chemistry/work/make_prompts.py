"""Write one writer prompt per new Pharmacy course into /home/claude/chemistry/work/prompts/<CODE>.txt."""
import json, os
ROOT = '/home/claude/chemistry'
cat = {c['code']: c for c in json.load(open(f'{ROOT}/work/courses_raw.json'))}
os.makedirs(f'{ROOT}/work/prompts', exist_ok=True)

LEVEL = {
 'T': ("Technical course (T profile): a concrete situation first (a prescription, a preparation, a level, a balance), then the concept and "
       "its formula or principle, then a worked example, then a check or a limitation. Units stated everywhere and the method named where more "
       "than one exists. At least eight of the twelve lessons have a num or table item, and most lessons have several; mc, ms, matrix, cloze "
       "and self items carry the conceptual work. Every protocol value, target concentration, reference range and conversion factor a "
       "calculation needs is given in the prompt as the value to use for the problem."),
 'L': ("Laboratory and skills course (L profile): procedure and judgment together. The steps in order, the calculations that go with them, the "
       "equipment and its limits, the quality checks, and what goes wrong and how it is caught. Records a learner completes as table items; "
       "order items for procedures with one defensible sequence; self items for records, labels and procedures with model answers and rubrics. "
       "At least eight lessons have a num or table item. Do not state a standard's table as a fact: give the values the problem uses."),
 'X': ("Clinical pharmacotherapy course (X profile): built around patients. A short clinical scenario, then what the disease does, what the "
       "drugs do, how to choose, what to monitor and what to teach, organized around what the pharmacist assesses, recommends, documents and "
       "follows up. Name the guideline a recommendation follows and its year, and say plainly where guidelines differ or the evidence is weak. "
       "At least eight of the twelve lessons have a @case (a patient record in exhibit tabs) whose items carry ppcp: steps and move through the "
       "care process in order; most lessons also have a matrix, highlight or cloze item beside their mc, ms and num items."),
 'E': ("Professional practice course (E profile): situations analyzed. Roles, law, regulation, documents, money and procedures described "
       "accurately in principle and without quotation, with federal law separated clearly from what varies by state. self items with model "
       "answers and rubrics for analyzes, notes and plans; mc, ms, matrix, order and highlight items on concepts, procedures and documents; num "
       "and table items where the work is numerical (margins, turnover, break-even, reimbursement, cost-effectiveness, adherence). At least four "
       "lessons have a @case (a patient or a pharmacy)."),
 'P': ("Programming course (P profile): every lesson has at least two code items among its practice and quiz items, usually three, each teaching "
       "a real pharmacy computation with fair, complete tests that compare floats with a tolerance. Beside them, num, table and self items on "
       "interpretation and on the limits of what the code computes. The pharmacy module is used as the brief describes."),
 'R': ("Licensure review course (R profile): written as an experienced pharmacist coaching a candidate. The content of the domain, how to "
       "recognize what an item is asking, the arithmetic to practice, the common traps, and how to reason through an unfamiliar item. Items are "
       "exam-style, original and realistic, with full rationales. At least eight lessons have a @case built as a patient profile, and at least "
       "six have a num or table item. Never reproduce or paraphrase NABP items, practice exam questions or commercial review questions; the exam "
       "facts are exactly the ones the brief lists."),
}

FAULTS = ("Two tests to apply to every practice and quiz item before you keep it, because reviews of the courses written so far have found "
          "the same two faults in every one of them. FIRST: could a learner answer this by searching the article for a sentence that matches? If so it tests recognition, not the idea, and it is a defect however new its numbers are. An item has to apply the idea to facts the lesson does not contain: a new patient, a new product, a conclusion to judge, a decision to make. SECOND: does the item supply its data and test only judgment? Items are shown one at a time in practice sessions and exams, with no article beside them, so every number the item turns on must be in the prompt itself or in the record of the case it belongs to: every value, target, reference range, conversion factor, threshold, dose band and the point values of any score. A learner cannot be expected to recall a number. What they can be expected to recall is the professional judgment the lesson teaches, so an item may turn on whether a therapy is recommended, which agent suits a patient, or what to monitor, as long as the article teaches it and it is knowledge a pharmacist carries rather than trivia. The line is: supply the data, test the judgment. \"The threshold described in this lesson\" is not available to a learner sitting an exam; \"what this guideline recommends for this patient\" is fair, and an edition year, a journal name or a guideline's internal numbering is never the answer to an item. "
          "The other faults reviews find most often (avoid them too): practice or quiz items that reuse the numbers, patient or situation of "
          "a worked example, the article or a common-mistakes bullet; quiz items whose answer a practice item already gives; reading lines that "
          "name chapters or sections that may not exist (name the topic when unsure); learner-facing text that mentions \"the brief\" (learners "
          "never see it: state the fact); a specific dose, target concentration, dosing interval, reference range or conversion factor that a "
          "learner is expected to recall rather than being given in the prompt or the record; a guideline recommendation stated without its "
          "source and year where it could have changed; quotations from a label, a guideline, a monograph or a statute; statements about the "
          "NAPLEX, the MPJE, the UMPJE, ACPE or licensure beyond the brief's facts; a brand name used alone or where the generic name belongs; a "
          "dollar sign for money written without its backslash (always \\$); unit slips (milligrams for micrograms, pounds for kilograms, a "
          "percent read as mg/mL, a rate per minute used where the dose is per hour); \"U\" for units, \"IU\" or \"\u00b5g\" in a dose, \"cc\" for "
          "mL, a trailing zero in a dose or a missing leading zero; a level reported without the time it was drawn; a dose not adjusted for "
          "kidney or liver function where it must be; a case whose record does not contain what its items need, or whose medications, weights, "
          "ages and laboratory values do not agree across exhibits; stigmatizing or non-person-first language; a sentence that reads as advice "
          "for a real patient; content that would help someone obtain a controlled substance outside a lawful prescription, forge a prescription "
          "or misuse a medicine; a contested question answered for the learner; numeric mc distractors that are not real errors or that round to "
          "the same value as the answer; a drop-down sentence whose grammar gives the answer away; a table blank whose tolerance does not cover "
          "rounding carried from row to row; position references to choices in hints and solutions; British spellings.")

NOTES = {
 # ---------------- the PharmD: practice and the pharmaceutical sciences ----------------
 'D1': ('E', "Course note: E profile; the profession in twelve weeks as the JSON lists them. Practice settings and roles described as they really "
              "differ (community, health-system, ambulatory care, specialty, long-term care, industry, regulatory); a short history of pharmacy "
              "told through how the pharmacist's work changed; the U.S. health care system and how medicines are paid for, in principle and "
              "without current figures; drug development and FDA approval (the phases, what each answers); the prescription and the "
              "medication-use process; the Pharmacists' Patient Care Process applied to cases in several lessons; professionalism and ethics "
              "through recognized principles with situations as self items; communication and interprofessional teams; drug information sources "
              "ranked by what each is good for; medication safety as a systems idea; and the path to licensure exactly as the brief's facts "
              "allow. Keep the arithmetic light: this is the orientation course."),
 'D2': ('T', "Course note: T profile; pharmaceutical calculations in twelve weeks as the JSON lists them. This course carries more numerical work "
              "than any other: most practice items are num or table items, every one set up by dimensional analysis with the units shown "
              "cancelling, and every answer checked a second way in the solution. Cover units and conversions, ratio and proportion, "
              "prescriptions and days of supply, doses by weight and body surface area (Mosteller), percent, ratio and ppm strengths, density and "
              "specific gravity, dilution and stock solutions (C1V1 = C2V2), alligation, reconstitution and infusion and drip rates, "
              "milliequivalents, millimoles and milliosmoles, isotonicity by sodium chloride equivalents, and compounding and parenteral "
              "nutrition arithmetic. Fresh generated problems already exist for this course, so write your own items in the same conventions and "
              "do not duplicate their situations. Teach the error-prevention rules (a leading zero, no trailing zero, units written out, "
              "micrograms as mcg) where the arithmetic meets them."),
 'D3': ('T', "Course note: T profile; physical pharmacy and dosage forms in twelve weeks as the JSON lists them. Solutions and colligative "
              "properties, solubility and dissolution (Noyes-Whitney), ionization and pH (Henderson-Hasselbalch), buffers and buffer capacity, "
              "partitioning, reaction kinetics, stability, shelf life and the Arrhenius and Q10 approaches, surfactants and HLB, disperse systems, "
              "powders, tablets and capsules, modified-release products, liquid, semisolid and transdermal forms, and parenteral, ophthalmic and "
              "inhaled forms. Keep the physical chemistry tied to what a pharmacist does with it: why a drug precipitates in a line, why a "
              "suspension must be shaken, why a cream separates, why an injection stings. num and table items on ionization, buffers, shelf life "
              "and dissolution; matrix and cloze items on dosage forms."),
 'D6': ('T', "Course note: T profile; principles of pharmacology in twelve weeks as the JSON lists them. Drug targets, dose-response (potency, "
              "efficacy, therapeutic index), agonists and antagonists and signal transduction, ADME in outline, autonomic pharmacology "
              "(cholinergic then adrenergic), autacoids, NSAIDs and acetaminophen, drug interactions by mechanism, adverse reactions, drug "
              "allergy and toxicology principles, variation in response, and how new drugs are studied. Reason from mechanism to effect "
              "throughout: an item should be answerable by someone who understands the receptor and the pathway, not only by someone who has "
              "memorized a list. num items on dose-response and on simple interaction arithmetic; matrix items on class to mechanism or effect."),
 'D7': ('T', "Course note: T profile; medicinal chemistry in twelve weeks as the JSON lists them. Functional groups and the properties they give, "
              "acids, bases and ionization at physiologic pH, stereochemistry, binding forces and structure-activity relationships, "
              "lipophilicity and drug-likeness, phase I metabolism (the cytochrome P450 reactions), phase II conjugation, induction, inhibition "
              "and toxic metabolites, prodrugs and lead optimization, then the chemistry of antibacterials, cardiovascular drugs and CNS drugs. "
              "Describe structures in words and in simple textual formulas rather than as images; name the functional group and what it does. "
              "num items on ionization and lipophilicity; matrix items on structure to property; cloze and ms items on metabolism."),
 'D8': ('X', "Course note: X profile but self-care rather than inpatient care: the self-care process (assess, decide, counsel, refer), "
              "nonprescription regulation and the Drug Facts label, then pain and fever, cough, cold and allergy, digestive complaints, skin, "
              "eyes, ears and mouth, women's health and contraception, tobacco cessation, sleep and weight, dietary supplements, and home tests, "
              "ending with when to refer. Red flags that need referral are the spine of the course and appear in every lesson. Cases are short "
              "community-pharmacy encounters (a parent with a feverish child, an older adult with heartburn and three prescriptions, a pregnant "
              "patient with a cold) rather than hospital records; at least eight lessons have one. Counseling in self items with model answers."),
 'D9': ('X', "Course note: X profile; the patient care process in twelve weeks as the JSON lists them. The Pharmacists' Patient Care Process, "
              "medication histories and reconciliation, interviews and motivational interviewing, health literacy and cultural humility, "
              "physical assessment and vital signs, laboratory data (give a reference range beside every value), finding and prioritizing drug "
              "therapy problems, SOAP notes and care plans, vaccines (how they work, schedules, screening, administration, storage and handling, "
              "reporting), comprehensive medication reviews, point-of-care testing and transitions of care. This is the course the "
              "pharmacotherapy courses assume, so the formats of a medication list, a SOAP note and a care plan must be exactly as they are used "
              "later. At least eight lessons have a @case with ppcp: steps."),
 'D10': ('T', "Course note: T profile; biopharmaceutics and pharmacokinetics in twelve weeks as the JSON lists them. ADME as rates, the "
               "one-compartment bolus (k, half-life, volume), clearance and extraction, AUC, continuous and intermittent infusions, multiple "
               "dosing and accumulation, oral absorption and bioavailability, bioequivalence and the Biopharmaceutics Classification System, "
               "regimen design, nonlinear (Michaelis-Menten) elimination, two-compartment distribution and pharmacodynamic models. Derive each "
               "formula once and then use it; state in every problem whether a concentration is a peak, a trough or a random level and when it "
               "was drawn. A code item where a short simulation illuminates the idea. The example lesson (D13 week 4) covers interpreting two "
               "levels, so use new patients, drugs and numbers for anything that overlaps."),
 'D11': ('L', "Course note: L profile; compounding in twelve weeks as the JSON lists them. Why and when pharmacists compound and the federal law "
               "that governs it (sections 503A and 503B in principle), the compounding area and equipment, the balance and its minimum weighable "
               "quantity, nonsterile technique and dosage forms, capsules, suppositories and troches (including the displacement method), "
               "beyond-use dates and stability, sterile compounding categories, personnel and aseptic technique, engineering controls and "
               "environmental monitoring, admixtures and parenteral nutrition, hazardous drugs, and quality assurance, records and recalls. "
               "Master formulation and compounding records as table items; order items for garbing and for aseptic manipulations. Do not state a "
               "USP chapter's beyond-use dating table as a fact: give the values the problem uses and say they are the problem's values."),
 'D12': ('T', "Course note: T profile; drug information and biostatistics in twelve weeks as the JSON lists them. Resources and a systematic "
               "approach to a question, study designs, bias, confounding and validity, describing data, hypothesis testing and confidence "
               "intervals, errors, power and sample size, choosing a test, measures of effect (relative risk, odds ratio, hazard ratio, absolute "
               "risk reduction, number needed to treat), diagnostic test statistics, noninferiority trials, subgroups and survival curves, "
               "systematic reviews and meta-analysis, grading evidence, and pharmacoepidemiology and pharmacovigilance. Every statistical idea is "
               "taught on an invented trial whose numbers the learner computes: num and table items on effect measures and test statistics, "
               "highlight items on an invented abstract or methods paragraph, self items for a journal club critique with a model answer. Always "
               "quote a number needed to treat with the trial's length and outcome."),
 'D13': ('T', "Course note: T profile; clinical pharmacokinetics, therapeutic drug monitoring and pharmacogenomics in twelve weeks as the JSON "
               "lists them. L04.txt already exists (sampling and interpreting drug levels): keep it and write the other eleven lessons so that "
               "they fit around it, using new patients and numbers. Estimating kidney function and dosing in kidney disease and dialysis, dosing "
               "in liver disease, obesity, children and older adults, aminoglycosides (extended-interval and conventional, then individualizing "
               "from levels), vancomycin (AUC-guided dosing, then levels, Bayesian methods and toxicity), phenytoin and the antiseizure drugs "
               "(nonlinear kinetics and the Sheiner-Tozer adjustment), digoxin, lithium and immunosuppressants, then pharmacogenomics (genotype "
               "to phenotype, CPIC's recommendations in principle, clopidogrel, codeine, warfarin, thiopurines and HLA tests). Say which weight "
               "and which estimate every problem uses. Fresh generated problems exist for this course: write your own items in the same "
               "conventions without duplicating their situations."),
 'D14': ('P', "Course note: P profile; pharmacy informatics and data analysis in Python in twelve weeks as the JSON lists them. Python for "
               "calculations and dose checks, medication records as data, drug identifiers (NDC formats and RxNorm in principle), reading and "
               "cleaning prescription data, clinical decision support and alert fatigue, simulating pharmacokinetics, adherence measures "
               "(proportion of days covered, with the shifting rule), pharmacovigilance data and disproportionality, statistics and "
               "visualization, e-prescribing and standards in outline, and privacy, security, validation and the responsible use of AI. Keep "
               "every data set small and typed into the starter or written with write_file. Say in each lesson what the code cannot decide: a "
               "dose-range checker does not know the indication, an adherence measure does not know whether the patient took the medicine."),
 'D15': ('E', "Course note: E profile; pharmacy law and ethics in twelve weeks as the JSON lists them. Sources of law and the boards; the Federal "
               "Food, Drug, and Cosmetic Act and its amendments; approval, labeling, adulteration, misbranding and recalls; substitution, "
               "biosimilars and the Orange and Purple Books; the Controlled Substances Act (schedules, registration, ordering with the 222 form "
               "and its electronic equivalent, records, inventories); controlled-substance prescriptions (validity, schedule II rules, partial "
               "fills, transfers, emergency supplies); theft, loss, disposal and prescription drug monitoring programs; pseudoephedrine, "
               "buprenorphine and telemedicine prescribing; dispensing law (labeling, packaging, counseling, drug utilization review); privacy; "
               "compounding law and the drug supply chain; liability and discipline; and ethics. Federal law is stated as federal law, and "
               "anything that varies is marked as varying by state with a pointer to the board. Paraphrase every statute; quote none."),
 'D16': ('E', "Course note: E profile; management, medication safety and pharmacoeconomics in twelve weeks as the JSON lists them. Management and "
               "leadership, people and teams, financial statements and break-even, purchasing, inventory and turnover, how pharmacies are paid "
               "(pharmacy benefit managers, benchmarks and public programs, in principle and without current figures), formularies and P&T "
               "committees, medication errors and high-alert medications, safety systems (root cause analysis, failure mode and effects analysis, "
               "just culture), quality measures and value-based care, new services and business plans, then pharmacoeconomics "
               "(cost-minimization, cost-effectiveness, cost-utility, decision and sensitivity analysis, budget impact). num and table items on "
               "the money and the measures; an error analyzed in a case in several lessons; self items for a business case and for a root cause "
               "analysis, with rubrics that reward honest systems thinking rather than blame."),
 # ---------------- the PharmD: pharmacotherapy ----------------
 'T1': ('X', "Course note: X profile; cardiovascular pharmacotherapy I in twelve weeks as the JSON lists them. Risk and the pathophysiology of "
              "hypertension, the antihypertensive classes, treatment goals and first-line choices and combinations, hypertension in chronic "
              "kidney disease, diabetes and pregnancy and resistant hypertension and severe elevations, lipids and risk estimation, statins, "
              "nonstatin therapies, triglycerides, stable ischemic heart disease, acute coronary syndromes and the care that follows one. Name "
              "the guideline behind each recommendation with its year. Blood pressure and lipid values in records come with their units and the "
              "goal the problem uses. At least eight lessons have a @case with ppcp: steps."),
 'T2': ('X', "Course note: X profile; cardiovascular pharmacotherapy II in twelve weeks as the JSON lists them. Heart failure (classification, the "
              "foundational therapies for reduced ejection fraction, titration and diuretics, acute decompensation, preserved ejection "
              "fraction), arrhythmias and the antiarrhythmics, atrial fibrillation (rate, rhythm and stroke prevention), venous thromboembolism "
              "prevention and treatment, warfarin and INR management, the direct oral anticoagulants, heparins and reversal agents, and stroke. "
              "Anticoagulation runs through the second half: every dose in a record states the indication, the kidney function and the weight it "
              "depends on. num items on INR-guided dose adjustment and on weight-based dosing; matrix items on which anticoagulant fits which "
              "situation."),
 'T3': ('X', "Course note: X profile; kidney disease, fluids, electrolytes, acid-base and nutrition support in twelve weeks as the JSON lists "
              "them. Acute kidney injury and drug-induced injury, chronic kidney disease and slowing it, the complications (anemia, mineral and "
              "bone disorder, hyperkalemia), dialysis and drug dosing, fluids, sodium and water disorders, potassium, magnesium, calcium and "
              "phosphate, acid-base disorders, enteral nutrition, parenteral nutrition and its complications. This is the most numerical of the "
              "pharmacotherapy courses: parenteral nutrition orders and electrolyte corrections as table items, with every laboratory value "
              "carrying its reference range. State the rate limits a correction must respect as the problem's values."),
 'T4': ('X', "Course note: X profile; diabetes, endocrine and reproductive health in twelve weeks as the JSON lists them. Diabetes (diagnosis and "
              "goals, metformin, SGLT2 inhibitors and GLP-1 receptor agonists, choosing by comorbidity, weight and cost, insulin regimens and "
              "titration, type 1 diabetes, hypoglycemia and technology, diabetes in hospital, complications), thyroid, adrenal and pituitary "
              "disorders, osteoporosis, obesity pharmacotherapy, contraception, and menopause and testosterone therapy. Insulin arithmetic "
              "(total daily dose, correction factors, carbohydrate ratios) in num and table items, with the rule the problem uses stated. "
              "Contraception taught with effectiveness and contraindications and without steering the patient's choice."),
 'T5': ('X', "Course note: X profile; respiratory, immunologic, rheumatologic and skin disorders in twelve weeks as the JSON lists them. Asthma "
              "(control and the stepwise approach, inhaler technique), COPD (assessment and maintenance therapy), exacerbations, allergic disease "
              "and anaphylaxis, biologics (mechanism, screening and infection risk), rheumatoid arthritis, gout and osteoarthritis, lupus and "
              "other autoimmune disease, transplantation and immunosuppression, and psoriasis, atopic dermatitis and acne. Inhaler technique and "
              "device choice are taught concretely, as a counseling sequence (an order item fits). Name the current strategy report or guideline "
              "for asthma and COPD with its year."),
 'T6': ('X', "Course note: X profile; gastrointestinal and liver disorders in twelve weeks as the JSON lists them. Reflux and dyspepsia, peptic "
              "ulcer disease and Helicobacter pylori, nausea and vomiting, constipation, diarrhea and irritable bowel syndrome, inflammatory "
              "bowel disease (colitis then Crohn disease), cirrhosis and its complications, drug-induced liver injury and dosing in liver "
              "disease, pancreatitis and gallstones, upper gastrointestinal bleeding and stress ulcer prophylaxis, and steatotic liver disease. "
              "Liver-adjusted dosing is a thread: where a dose changes with liver function, the record gives the values the problem uses."),
 'T7': ('X', "Course note: X profile; infectious diseases I in twelve weeks as the JSON lists them. Principles of antimicrobial therapy and "
              "stewardship, the antibacterial classes, resistance and susceptibility testing, respiratory infections, urinary tract infections, "
              "skin and soft tissue infections, intra-abdominal infection and Clostridioides difficile, sepsis and bloodstream infection, central "
              "nervous system infection and endocarditis, bone and joint infection, and surgical prophylaxis. Every case gives the culture and "
              "susceptibility report it needs, and the empiric choice is defended from the likely pathogens, the site, the patient and the stated "
              "local susceptibilities. De-escalation and duration appear in most lessons. Vancomycin dosing belongs to D13: here use other drugs "
              "and other patients."),
 'T8': ('X', "Course note: X profile; infectious diseases II in twelve weeks as the JSON lists them. HIV (virology and testing, the antiretroviral "
              "classes, starting therapy, resistance, interactions and switching, prevention with PrEP and PEP), hepatitis B, hepatitis C, "
              "tuberculosis (latent and active), sexually transmitted infections, fungal infections, infections in immunocompromised hosts, "
              "influenza, COVID-19 and other viral infections, and travel medicine and parasitic infections. Interactions with antiretrovirals "
              "and with rifamycins are a thread. Name the federal guideline behind an HIV or hepatitis recommendation with its year, and treat "
              "every patient in a case without stigma."),
 'T9': ('X', "Course note: X profile; neurology and pain in twelve weeks as the JSON lists them. Pain assessment and nonopioid analgesics, opioid "
              "pharmacology and equianalgesic conversion, opioid safety (tapering, naloxone, stewardship), neuropathic pain, migraine, epilepsy "
              "(classification and the antiseizure medicines, then special populations and status epilepticus), Parkinson disease, multiple "
              "sclerosis, Alzheimer disease and other dementias, and other neurologic disorders in outline. Opioid conversions are num items with "
              "the equianalgesic table given in the prompt as the problem's table and the cross-tolerance reduction stated; never present a "
              "conversion as a rule to apply from memory. Naloxone co-prescribing appears where the risk does."),
 'T10': ('X', "Course note: X profile; psychiatry and substance use disorders in twelve weeks as the JSON lists them. Depression (assessment and "
               "the antidepressants, then choosing, switching and treatment resistance), anxiety disorders, PTSD and obsessive-compulsive "
               "disorder, bipolar disorder, schizophrenia (the antipsychotics and their adverse effects, then long-acting injectables, clozapine "
               "and monitoring), ADHD, insomnia, opioid use disorder, alcohol and other substance use disorders, and agitation, delirium and "
               "serotonin syndrome. Person-first language throughout, and recovery treated as the expected outcome. Every lesson that touches "
               "suicide risk says once that in the United States a person can call or text 988. Monitoring (lithium, clozapine, metabolic "
               "parameters, QT) in table items with the values the problem uses."),
 'T11': ('X', "Course note: X profile; oncology, hematology and supportive care in twelve weeks as the JSON lists them. The anemias, sickle cell "
               "disease and other hematologic disorders, cancer biology and chemotherapy principles, targeted therapy and immunotherapy, breast, "
               "prostate, lung and colorectal cancer, leukemias and lymphomas in outline, chemotherapy dosing and safety and hazardous drugs, and "
               "supportive care (nausea and vomiting, neutropenia, mucositis, tumor lysis, pain and symptoms). Dose verification is the practical "
               "spine: body surface area doses, carboplatin-style target-AUC dosing with the formula given in the prompt, dose rounding rules "
               "stated as the problem's rules, and a check of an order against the protocol as a table item. Immune-related adverse events get "
               "their own treatment."),
 'T12': ('X', "Course note: X profile; special populations, critical care and toxicology in twelve weeks as the JSON lists them. Pediatric "
               "pharmacotherapy (development, dosing and dosage forms, then common conditions), older adults (aging, polypharmacy, the Beers "
               "Criteria in principle, deprescribing and falls), pregnancy and lactation, critical care (sedation, analgesia and delirium, then "
               "shock, vasopressors and stress ulcer prophylaxis), toxicology (the poisoned patient and decontamination, then antidotes and the "
               "common poisonings), and emergency preparedness. Say once in the toxicology lessons that in the United States a person can call "
               "Poison Control at 1-800-222-1222. Pediatric dosing and vasopressor rate arithmetic in num and table items. Deprescribing taught "
               "as a reasoned process, not a list."),
 # ---------------- advanced practice ----------------
 'E1': ('X', "Course note: X profile; community and ambulatory care practice in twelve weeks as the JSON lists them, written as a simulated "
              "practice rather than a lecture. The workflow from intake to counseling, prescription problems and red flags, self-care and "
              "immunization encounters, chronic disease visits, anticoagulation and asthma clinics, collaborative practice and pharmacist "
              "prescribing, test-and-treat services, opioid safety, specialty pharmacy, adherence and access, transitions of care, and "
              "documentation, billing and quality measures. Most lessons are built on a short encounter or a set of prescriptions to verify; at "
              "least eight have a @case. Documentation (a SOAP note, a protocol-driven adjustment, a billing summary) as self and table items. "
              "Collaborative practice is always under a stated protocol, with the limits of the pharmacist's authority made clear."),
 'E2': ('X', "Course note: X profile; hospital and acute care practice in twelve weeks as the JSON lists them, written as a simulated practice. "
              "Order verification and the inpatient medication-use system, formularies and therapeutic interchange, pharmacokinetic and "
              "anticoagulation consults, stewardship rounds, internal medicine rounds from admission to discharge, kidney dosing and "
              "drug-induced problems, sterile compounding and parenteral nutrition in the hospital, emergency response and code medicines, "
              "critical care rounds, safety technology and error reporting, and discharge counseling and transitions of care. At least eight "
              "lessons have a @case following one inpatient across a day or a stay, with ppcp: steps. Consult notes as self items with model "
              "answers; order verification as matrix items (appropriate, inappropriate, needs clarification) and highlight items on an invented "
              "order set."),
 # ---------------- licensure review ----------------
 'P1': ('R', "Course note: R profile; NAPLEX review I (the foundational knowledge and medication-use domains, together half the scored questions) "
              "in twelve weeks as the JSON lists them. Week 1 gives the exam's structure exactly as the brief's facts allow and builds a study "
              "plan from a supplied diagnostic result. Then the pharmaceutical sciences, calculations in two lessons, compounding, drug "
              "development and evidence, prescriptions and substitution, immunization and medication handling, two lessons of timed practice, and "
              "a practice exam with its review. Calculations are answered as numbers, as the exam asks, with the rounding stated. Fresh generated "
              "problems exist for this course: write your own items in the same conventions without duplicating their situations. Weeks 11 and 12 "
              "describe how to sit a timed set of 100 questions and review it by content area."),
 'P2': ('R', "Course note: R profile; NAPLEX review II (person-centered assessment and treatment planning, the largest domain) in twelve weeks as "
              "the JSON lists them. Week 1 teaches how the exam presents a patient profile and how to read one quickly. Then cardiovascular in "
              "two lessons, endocrine, infectious disease in two lessons, neurology, pain and psychiatry, respiratory, gastrointestinal and "
              "kidney, oncology, hematology and immunology, special populations, toxicology and self-care, and a full-length practice exam with "
              "its review. Almost every lesson is built on patient profiles: at least eight have a @case, and the items ask what the profile "
              "supports. Keep the therapeutic content consistent with the T courses and use new patients."),
 'P3': ('R', "Course note: R profile; NAPLEX review III (professional practice and management, then integrated practice) in twelve weeks as the "
              "JSON lists them. Error reporting, public health and ethics, then operations, inventory and quality, then timed practice across all "
              "five domains, calculation speed drills, two full-length practice exams each with a review, targeted remediation, and the last two "
              "weeks and test day. The practice-exam lessons describe how to sit 225 questions in six hours under exam conditions and how to "
              "analyze the result by domain; they still carry their own items. Error-log discipline is the thread: every lesson asks the "
              "candidate to name the kind of slip, not only the right answer."),
 'P4': ('R', "Course note: R profile; the pharmacy law review in twelve weeks as the JSON lists them, covering federal law and the principles of "
              "state law that are uniform across jurisdictions, in the four domains of the current content outlines: pharmacy and pharmacist "
              "practice, the medication-use process, regulatory authority and legal obligations, and pharmacy operations. Week 1 explains how the "
              "MPJE and the UMPJE work, exactly as the brief's facts allow, and builds a study plan. Every item's solution names the statute, "
              "regulation or principle it rests on, separates federal law from what varies by state, and says plainly where the candidate must "
              "study their own state's rules. Controlled-substance law gets the most weight. Paraphrase everything; quote nothing. The last "
              "lesson is a practice exam of 120 questions in two and a half hours and a plan for studying the candidate's own state."),
}

assert set(NOTES) == {c for c in cat if not cat[c].get('reusedFrom')}, set(NOTES) ^ {c for c in cat if not cat[c].get('reusedFrom')}
for code, (lvl, note) in NOTES.items():
    c = cat[code]
    text = (f"Write course {code} ({c['title']}) of the Pharmacy Learning Foundation. Read /home/claude/chemistry/toolkit/BRIEF.md first and follow "
            f"it exactly; your course data is /home/claude/chemistry/toolkit/courses/{code}.json. Write only "
            f"/home/claude/chemistry/content/{code}/L01.txt to L12.txt and project.txt"
            + (" (L04.txt already exists: keep it)." if code == 'D13' else ".") + " " + LEVEL[lvl] + " " + note + " " + FAULTS)
    open(f'{ROOT}/work/prompts/{code}.txt', 'w').write(text + '\n')
print(len(NOTES), 'prompts written')
