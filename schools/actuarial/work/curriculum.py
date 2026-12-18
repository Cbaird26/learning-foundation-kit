"""The Actuarial Science Learning Foundation curriculum: kindergarten through a college degree in actuarial science to every
exam of the Society of Actuaries' ASA (Exams P, FM, FAM, SRM and PA, one of ALTAM or ASTAM, and the ATPA assessment) and
the VEE subjects. K-12 is shared with the Finance, Economics and Accounting Learning Foundations; the degree reuses
calculus and linear algebra from Mathematics, economics, accounting and corporate finance from Accounting, investments,
derivatives and risk management from Finance, and data science from AI: same lessons, renumbered.
Writes work/courses_raw.json (writer-facing) and work/meta.json (site-facing extras)."""
import json, copy

ROOT = '/home/claude/actuarial'
KIT = '/home/claude/learning-foundation-kit/schools'
SRC = {s: {c['code']: c for c in json.load(open(f'{KIT}/{s}/work/courses_raw.json'))}
       for s in ('accounting', 'finance', 'math', 'ai')}

STAGES = [
    ('K', 'Elementary school (K–5)', 'Numbers, reading and writing, science, the world around us and first money math, learned with a grown-up close by.'),
    ('J', 'Middle school (6–8)', 'Ratios to algebra, reading and writing, life and physical science, history, first programs in Python and financial literacy.'),
    ('H', 'High school (9–12)', 'Algebra through calculus and statistics, the sciences, English and history, Python for data, personal finance and economics.'),
    ('C', 'Actuarial science degree', 'The undergraduate foundation: calculus and linear algebra, probability for Exam P, mathematical statistics, the theory of interest for Exam FM, economics, accounting and corporate finance (the subjects of the SOA\'s VEE requirement), investments, derivatives and risk management, data science, and actuarial modeling in Python.'),
    ('A', 'The ASA exams', 'The mathematics and modeling of the Associate of the Society of Actuaries: long-term and short-term actuarial mathematics for Exam FAM, statistics for risk modeling (SRM), predictive analytics (PA), the advanced exams ALTAM and ASTAM, the ATPA assessment, and actuarial practice and professionalism.'),
    ('P', 'Exam review', 'Timed review and full-length practice exams for Exams P, FM, FAM and SRM, the written-answer exams ALTAM and ASTAM, and Exam PA.'),
]
LEVEL = {'K': 'elementary', 'J': 'middle', 'H': 'high', 'C': 'college', 'A': 'advanced', 'P': 'professional'}
FINAL_MIN = {'elementary': 30, 'middle': 45, 'high': 60, 'college': 120, 'advanced': 180, 'professional': 180}
HOURS = {'elementary': '2–3', 'middle': '3–4', 'high': '4–6', 'college': '8–12', 'advanced': '10–14', 'professional': '10–14'}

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


# ---------------- reused courses: (school, old code, new code, actuarial reason) ----------------
REUSE = [
    ('accounting', 'K1', 'K1', 'Counting and number sense are where every count of claims and every probability begins.'),
    ('accounting', 'K2', 'K2', 'Place value, multiplication and fractions are the arithmetic behind every rate, premium and percentage.'),
    ('accounting', 'K3', 'K3', 'Multi-digit operations, fractions and decimals complete the arithmetic that interest and probability depend on.'),
    ('accounting', 'K4', 'K4', 'Reading opens every book, insurance policy and report.'),
    ('accounting', 'K5', 'K5', 'Clear reading and writing let you follow directions and explain what you found.'),
    ('accounting', 'K6', 'K6', 'Explaining your reasons in writing is the first step toward the clear memos actuaries write.'),
    ('accounting', 'K7', 'K7', 'Science teaches careful observation and measurement, the habits behind every model built from data.'),
    ('accounting', 'K8', 'K8', 'Life, matter and energy build the habits of evidence and checking.'),
    ('accounting', 'K9', 'K9', 'Communities and how people work and trade together are the first look at the risks people share.'),
    ('accounting', 'K10', 'K10', 'Counting, earning, saving and spending money is the first step toward interest, insurance and financial security.'),
    ('accounting', 'J1', 'J1', 'Ratios, rates and rational numbers are the language of interest rates, loss ratios and probabilities.'),
    ('accounting', 'J2', 'J2', 'Proportions, equations and probability prepare you for chance, risk and expected values.'),
    ('accounting', 'J3', 'J3', 'Pre-algebra and functions prepare you for the formulas of interest and probability.'),
    ('accounting', 'J4', 'J4', 'Reading and writing well underlies every report and course that follows.'),
    ('accounting', 'J5', 'J5', 'Cells, body systems, heredity and ecology are the biology beneath mortality and health risk.'),
    ('accounting', 'J6', 'J6', 'Physical science builds the habit of measuring carefully and checking units.'),
    ('accounting', 'J7', 'J7', 'Earth and space science explains the weather, floods and climate that property insurers cover.'),
    ('accounting', 'J8', 'J8', 'History and geography show how societies came to share risk, from merchants\' agreements to social insurance.'),
    ('accounting', 'J9', 'J9', 'Variables, decisions, loops and functions in Python are the tools for building models.'),
    ('accounting', 'J10', 'J10', 'Banking, budgets, interest and credit are your first look at the time value of money.'),
    ('accounting', 'H1', 'H1', 'Algebra and functions are the tools for every formula in interest theory and probability.'),
    ('accounting', 'H2', 'H2', 'Geometry trains the careful, step-by-step reasoning that proofs and derivations need.'),
    ('accounting', 'H3', 'H3', 'Trigonometry and vectors complete the precalculus path.'),
    ('accounting', 'H4', 'H4', 'Precalculus brings exponential and logarithmic functions, the shapes of compound interest and of mortality.'),
    ('accounting', 'H5', 'H5', 'Calculus is the language of the force of interest, probability densities and expected values.'),
    ('accounting', 'H6', 'H6', 'Statistics and probability are the first look at the uncertainty actuaries measure.'),
    ('accounting', 'H7', 'H7', 'Biology explains the body and the causes of death and disease behind mortality and health risk.'),
    ('accounting', 'H8', 'H8', 'Chemistry completes the sciences behind health, hazards and the environment.'),
    ('accounting', 'H9', 'H9', 'Physics trains modeling with equations and explains the forces behind accidents and natural catastrophes.'),
    ('accounting', 'H10', 'H10', 'Literature and composition build the reading and writing every actuary uses.'),
    ('accounting', 'H11', 'H11', 'Rhetoric, research and professional writing prepare you for actuarial memos, reports and presentations.'),
    ('accounting', 'H12', 'H12', 'U.S. history and government explain the laws and institutions behind insurance regulation and Social Security.'),
    ('accounting', 'H13', 'H13', 'World history and geography show the range of places, economies and risks that insurers face.'),
    ('accounting', 'H14', 'H14', 'Python for data, algorithms and simulations prepares you for actuarial models in code.'),
    ('accounting', 'H15', 'H15', 'Personal finance brings interest, loans, insurance and retirement saving into your own life.'),
    ('accounting', 'H16', 'H16', 'Microeconomics and macroeconomics explain markets, prices, interest rates and inflation.'),
    ('math', 'C1', 'C2', 'Integration, sequences and series are the mathematics of continuous annuities, expected values and survival models.'),
    ('math', 'C2', 'C3', 'Multiple integrals and partial derivatives are needed for joint distributions and for models with several variables.'),
    ('math', 'C3', 'C4', 'Vectors and matrices are the language of regression, multiple state models and principal components.'),
    ('accounting', 'C3', 'C8', 'Intermediate microeconomics is half of the economics in the SOA\'s VEE Economics subject: consumers, firms, markets and information.'),
    ('accounting', 'C4', 'C9', 'Macroeconomics, money and banking is the other half of the VEE Economics subject: output, inflation, interest rates and monetary policy.'),
    ('accounting', 'C1', 'C10', 'Financial accounting is half of the SOA\'s VEE Accounting and Finance subject, and an insurer\'s statements are where its reserves and capital appear.'),
    ('accounting', 'C6', 'C11', 'Corporate finance, with the time value of money and capital budgeting, is the other half of the VEE Accounting and Finance subject.'),
    ('finance', 'C10', 'C12', 'Risk, return, portfolios and asset pricing are the investment side of insurance and pensions.'),
    ('finance', 'C14', 'C13', 'Forwards, futures, options and swaps underlie Exam FAM\'s option pricing and the guarantees in ALTAM\'s equity-linked products.'),
    ('finance', 'C19', 'C14', 'Risk management and insurance shows how firms and households transfer risk, the business actuaries serve.'),
    ('ai', 'C14', 'C15', 'Reading, cleaning, joining and charting tables in Python is the daily work behind every predictive model.'),
]
NEWCODE = {(s, old): new for s, old, new, _ in REUSE}
REQ_OVERRIDE = {  # reused courses whose source prerequisites are not in this school under the same codes
    'C2': (['H5'], ['H4']),
    'C3': (['C2'], ['H3', 'C4']),
    'C4': (['H4'], ['C2']),
    'C8': (['H16', 'H5'], []),
    'C9': (['H16'], ['C8']),
    'C10': (['H1'], ['H15']),
    'C11': (['C10', 'H4'], ['C7']),
    'C12': (['C11', 'C5'], ['C7']),
    'C13': (['C12'], ['C7', 'C5']),
    'C14': (['C12', 'C5'], ['C13']),
    'C15': (['H14'], ['C5', 'C4']),
}
ELECTIVE = {'C12', 'C14'}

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

# ---------------- free readings (each found online on Dec 17, 2026) ----------------
BLS = ('U.S. Bureau of Labor Statistics, Occupational Outlook Handbook: Actuaries (free)', 'https://www.bls.gov/ooh/math/actuaries.htm')
GS = ('Introduction to Probability by Charles Grinstead and J. Laurie Snell (free under the GNU Free Documentation License)', 'https://chance.dartmouth.edu/teaching_aids/books_articles/probability_book/book.html')
ER = ('Probability and Statistics: The Science of Uncertainty, 2nd edition, by Michael Evans and Jeffrey Rosenthal (free PDF from the authors)', 'https://www.probability.ca/jeff/probstatbook.html')
FINAN = ('A Basic Course in the Theory of Interest and Derivatives Markets by Marcel Finan (free PDF, hosted by Central College; written for Exam FM)', 'https://departments.central.edu/wp-content/uploads/sites/7/files/2013/12/Finan-study-guide.pdf')
SLUD = ('Actuarial Mathematics and Life-Table Statistics by Eric Slud (free PDF, University of Maryland)', 'https://www.math.umd.edu/~evs/s470/BookChaps/01Book.pdf')
LIFECON = ('Life Contingencies: The Mathematics, Statistics, and Economics of Life Insurance, from the Open Actuarial Textbooks Project (free online; in development)', 'https://openacttextdev.github.io/LifeCon')
LDA = ('Loss Data Analytics, 2nd edition, from the Open Actuarial Textbooks Project (free online)', 'https://openacttexts.github.io/LDAVer2/index.html')
ISLP = ('An Introduction to Statistical Learning with Applications in Python by James, Witten, Hastie, Tibshirani and Taylor (free PDF from the authors)', 'https://statlearning.com')
HEALY = ('Data Visualization: A Practical Introduction by Kieran Healy (free to read online)', 'https://kieranhealy.org/publications/dataviz/')
LIFELIB = ('lifelib: open-source life actuarial models in Python, with documented example models (free)', 'https://www.github.com/fumitoh/lifelib')
CODE = ('SOA Code of Professional Conduct (free PDF)', 'https://www.soa.org/Files/static-pages/about/governance/soa-code-of-professional-conduct.pdf')
ASOP = ('Actuarial Standards Board: the actuarial standards of practice (free)', 'https://www.actuarialstandardsboard.org/standards-of-practice/')
SOA_ASA = ('SOA: the ASA requirements (free)', 'https://www.soa.org/education/exam-req/edu-asa-req/')
SOA_P = ('SOA Exam P syllabus, January 2027 (free PDF)', 'https://www.soa.org/globalassets/assets/files/edu/2027/spring/syllabi/2027-01-exam-p-syllabus.pdf')
SOA_P_SAMPLE = ('SOA Exam P online sample exam (free)', 'https://www.soa.org/education/exam-req/syllabus-study-materials/edu-exam-p-online-sample.aspx')
SOA_FM = ('SOA Exam FM syllabus, February 2027 (free PDF)', 'https://www.soa.org/globalassets/assets/files/edu/2027/spring/syllabi/2027-02-exam-fm-syllabus.pdf')
SOA_FAM = ('SOA Exam FAM syllabus, February 2027 (free PDF)', 'https://www.soa.org/globalassets/assets/files/edu/2027/spring/syllabi/2027-2-fam-syllabus.pdf')
SOA_FAMS_Q = ('SOA Exam FAM sample questions on the short-term topics (free PDF)', 'https://www.soa.org/4ac5ce/globalassets/assets/files/edu/2024/fall/questions/2024-10-exam-fam-s-sample-questions.pdf')
SOA_SRM = ('SOA Exam SRM syllabus, January 2027 (free PDF)', 'https://www.soa.org/globalassets/assets/files/edu/2027/spring/syllabi/2027-01-exam-srm-syllabus.pdf')
SOA_PA = ('SOA Exam PA syllabus, April 2027 (free PDF)', 'https://www.soa.org/globalassets/assets/files/edu/2027/spring/syllabi/2027-4-exam-pa-syllabus.pdf')
SOA_ALTAM = ('SOA Exam ALTAM syllabus, October 2026 (free PDF)', 'https://www.soa.org/globalassets/assets/files/edu/2026/fall/syllabi/2026-10-altam-syllabus.pdf')
SOA_ALTAM_Q = ('SOA Exam ALTAM sample questions (free PDF)', 'https://www.soa.org/globalassets/assets/files/edu/2023/spring/2023-07-altam-sample-questions.pdf')
SOA_ASTAM = ('SOA Exam ASTAM syllabus, fall 2026 (free PDF)', 'https://www.soa.org/globalassets/assets/files/edu/2026/astam/2026-fall-exam-astam-syllabus.pdf')
SOA_WRITTEN = ('SOA guide to written-answer exams (free PDF)', 'https://www.soa.org/globalassets/assets/files/edu/edu-guide-to-written-exam.pdf')
SOA_ATPA = ('SOA: the components of the ATPA assessment (free)', 'https://www.soa.org/education/exam-req/edu-exam-atpa/components/')

# ---------------- the actuarial science degree ----------------
C('C1', 'Introduction to actuarial science', 'E', [], ['H6', 'H15'],
  'Meet the profession that puts a price on risk: what actuaries do in life and health insurance, property and casualty insurance, pensions and social insurance, and beyond; how insurance pools risk; how probability, interest and data combine in an actuarial model; the path to the ASA through exams, the VEE subjects, e-learning modules and the professionalism course; the actuarial control cycle; and the communication, professionalism and emotional intelligence the work requires.',
  'Every later course is one piece of the work this course describes. Knowing why an insurer holds reserves or why a pension plan needs a discount rate makes the mathematics of the exams purposeful, and the SOA\'s own Pre-Actuarial Foundations module covers the same ground: the role of the actuary, what actuaries do and emotional intelligence.',
  'Explains how insurance and pensions manage risk, describes the main practice areas and the ASA pathway, computes simple expected losses and pure premiums for supplied risks, and writes a short, clear memo about a supplied risk for a reader who is not an actuary.',
  BLS,
  [('What actuaries do: risk, insurance, pensions and the actuarial profession', 'The pathway: SOA and CAS exams, the VEE subjects, e-learning modules and careers', 'Map a supplied job posting to the skills and credentials it asks for.'),
   ('Risk and how it is measured: probability, expected value and variability', 'Insurance: pooling, premiums and how an insurer works', 'Compute expected losses and a pure premium for a supplied group of risks.'),
   ('Life insurance and annuities: products, mortality and interest', 'Health, property and casualty insurance: coverages and claims', 'Compare supplied policies by what they pay and when.'),
   ('Pensions, retirement plans and social insurance', 'The actuarial control cycle: define the problem, design a solution, monitor the results', 'Week 7 midterm; trace a supplied pricing decision around the control cycle.'),
   ('Data, models and assumptions: from experience to a model', 'External forces: demographics, the economy, regulation, climate and society', 'Explain how a supplied external change affects a supplied product.'),
   ('Communicating actuarial work: memos, reports and audiences', 'Professionalism and emotional intelligence: codes of conduct, standards of practice and working with people', 'Write a one-page memo explaining a supplied result to a manager who is not an actuary.')],
  'Write a short actuarial memo for a fictional small mutual insurer that wants to add a new coverage: describe the risk, estimate the expected claims and a pure premium from supplied data, name the assumptions and what could make them wrong, describe how you would monitor the results with the control cycle, and finish with a plain-language summary for the insurer\'s board.',
  supplement=('The SOA lists the current ASA requirements: exams, the VEE subjects, e-learning modules and the professionalism course. Check them before you plan your exams, because they change.', [list(SOA_ASA)]))

C('C5', 'Probability for risk and insurance', 'T', ['C2'], ['C3', 'H6'],
  'Learn the probability of SOA Exam P (also the CAS\'s Exam 1) in full: sample spaces, counting, conditional probability and Bayes\' theorem; discrete and continuous random variables and the standard distributions (binomial, geometric, negative binomial, hypergeometric, Poisson, uniform, exponential, gamma, beta and normal); expectation, variance, percentiles and moment generating functions; insurance payments with deductibles, limits, coinsurance and inflation; joint, marginal and conditional distributions, covariance and correlation; order statistics; sums of independent random variables; and the central limit theorem.',
  'Probability is the language of risk and the first actuarial exam. Every later model of mortality, claims and investment returns is a probability model, and Exam P tests exactly these tools on insurance problems.',
  'Solves Exam P–style problems in all three topic areas (general probability, univariate random variables and multivariate random variables) accurately, including insurance payments with deductibles, limits and coinsurance, and explains each step.',
  GS,
  [('General probability: sample spaces, events, axioms and counting', 'Conditional probability, independence, Bayes\' theorem and the law of total probability', 'Solve supplied problems on counting, conditional probability and Bayes\' theorem.'),
   ('Discrete random variables: probability functions, distribution functions, mean and variance', 'Discrete distributions: binomial, geometric, negative binomial, hypergeometric, Poisson and uniform', 'Model supplied claim counts with discrete distributions.'),
   ('Continuous random variables: densities, distribution functions, percentiles, mode and moments', 'Continuous distributions: uniform, exponential, gamma, beta and normal', 'Compute probabilities, means and percentiles for supplied loss distributions.'),
   ('Insurance payments: deductibles, limits, coinsurance and inflation', 'Transformations of random variables and moment generating functions', 'Week 7 midterm; compute expected insurer payments for supplied policies.'),
   ('Joint distributions: joint, marginal and conditional distributions', 'Covariance, correlation, conditional expectation and the laws of total expectation and variance', 'Analyze supplied joint loss models.'),
   ('Sums of independent random variables and order statistics', 'The central limit theorem and normal approximations', 'Approximate the total claims of a supplied portfolio with the central limit theorem.')],
  'Build a probability model for a fictional portfolio of insurance policies: fit claim frequency and severity distributions to supplied summary data, compute the expected insurer payment per policy under a deductible, a limit and coinsurance, find the mean and variance of total claims, use the central limit theorem to set a premium with a 95% chance of covering claims, and check each result with a short Python simulation.',
  supplement=('The SOA publishes the Exam P syllabus and a free online sample exam; work the sample questions once this course is done.', [list(SOA_P), list(SOA_P_SAMPLE)]))

C('C6', 'Mathematical statistics', 'T', ['C5'], ['C4'],
  'Learn the mathematical statistics of the SOA\'s VEE requirement and the statistical base of FAM, SRM and the advanced exams: random samples and sampling distributions (chi-square, t and F); point estimation by the method of moments and maximum likelihood; bias, variance, mean squared error, consistency, efficiency, Fisher information and the Cramér–Rao bound; sufficiency; confidence intervals; hypothesis tests, power and the Neyman–Pearson lemma; likelihood ratio and chi-square tests; Bayesian estimation; and simple linear regression with its inference.',
  'Actuaries estimate mortality, claim sizes and trends from data, and every estimate needs a measure of its uncertainty. The SOA requires mathematical statistics as a VEE subject, and FAM\'s parametric estimation, SRM\'s model selection and ASTAM\'s credibility all build on it.',
  'Derives and computes moment and maximum likelihood estimators, evaluates estimators, builds confidence intervals and tests for supplied data, and explains a test\'s result and its limits.',
  ER,
  [('Random samples, statistics and sampling distributions: chi-square, t and F', 'Point estimation: the method of moments; bias, variance and mean squared error', 'Compute and compare estimators on supplied samples.'),
   ('Maximum likelihood estimation', 'Properties of estimators: consistency, efficiency, Fisher information and the Cramér–Rao bound', 'Derive maximum likelihood estimators for supplied models and their variances.'),
   ('Sufficiency and minimum variance unbiased estimators', 'Interval estimation: confidence intervals for means, proportions and variances', 'Build confidence intervals for supplied claim data.'),
   ('Hypothesis testing: errors, power and p-values', 'Most powerful tests: the Neyman–Pearson lemma and likelihood ratio tests', 'Week 7 midterm; design and carry out a supplied test and compute its power.'),
   ('Tests for means, variances and proportions, with one and two samples', 'Goodness of fit and contingency tables: chi-square tests', 'Test a supplied claim model for goodness of fit.'),
   ('Bayesian estimation: priors, posteriors and conjugate families', 'Simple linear regression: least squares, inference and analysis of variance', 'Fit and test a supplied regression and compare a classical with a Bayesian estimate.')],
  'Estimate a claim-size model from a supplied data set: fit an exponential and a gamma model by the method of moments and by maximum likelihood, give standard errors and confidence intervals, test whether the simpler model is adequate with a likelihood ratio test and a chi-square goodness-of-fit test, and write a one-page summary of which model you would use for pricing and why.')

C('C7', 'Theory of interest', 'T', ['H5'], ['C2', 'H15'],
  'Learn the financial mathematics of SOA Exam FM (also the CAS\'s Exam 2): accumulation and present value, nominal and effective rates of interest and discount, and the force of interest; equations of value and yield rates; level, varying and continuous annuities and perpetuities; loans with amortization and sinking funds; bonds with their prices, book values and amortization schedules, including callable bonds; general cash flows, net present value and internal rate of return; spot and forward rates and the yield curve; and Macaulay and modified duration, convexity, cash-flow matching and immunization.',
  'Every actuarial value is a present value. Interest theory is the second actuarial exam and is used in every course after it: life insurance and annuities discount contingent payments, pensions discount future benefits, and asset-liability management matches an insurer\'s assets to its liabilities.',
  'Solves Exam FM–style problems in all five topic areas accurately and quickly, with a financial calculator or the formulas, and explains each cash-flow diagram and equation of value.',
  FINAN,
  [('Interest: accumulation functions, simple and compound interest, present value', 'Nominal and effective rates of interest and discount; the force of interest', 'Convert supplied rates and value supplied cash flows.'),
   ('Equations of value, yield rates and solving for time and rate', 'Level annuities: immediate, due, deferred and perpetuities', 'Value supplied annuities and solve for unknown payments and rates.'),
   ('Annuities payable more or less often than interest is convertible; continuous annuities', 'Varying annuities: arithmetic and geometric progressions', 'Value supplied varying annuities.'),
   ('Loans: amortization schedules and outstanding balances, prospective and retrospective', 'Sinking funds, refinancing and loans with varying payments', 'Week 7 midterm; build and analyze supplied loan schedules.'),
   ('Bonds: price formulas, premium and discount, book value and amortization', 'Callable bonds, yield rates, and general cash flows: net present value and internal rate of return', 'Price supplied bonds and compare supplied projects.'),
   ('The term structure: spot rates, forward rates and yield curves', 'Duration, convexity, cash-flow matching and immunization', 'Immunize a supplied liability and test it under rate shifts.')],
  'Manage the assets for a fictional insurer\'s block of fixed payments: value the liabilities with a supplied yield curve, price candidate bonds, build a portfolio that satisfies Redington immunization (matching present value and duration, with greater convexity), test the surplus under parallel and non-parallel rate shifts, compare it with exact cash-flow matching, and present the recommendation in a one-page memo with the calculations attached.',
  supplement=('The SOA publishes the Exam FM syllabus with its topic weights; it strongly recommends the BA II Plus or BA II Plus Professional calculator, since some problems require solving for interest rates.', [list(SOA_FM)]))

C('C16', 'Actuarial modeling in Python', 'P', ['H14', 'C7'], ['C5', 'C15'],
  'Build actuarial models in code: cash flows as lists, present values, loan and bond schedules, yields by root finding, life tables built from a mortality law, insurance and annuity values by recursion, Monte Carlo simulation of losses and present values, frequency–severity models with VaR and TVaR, a profit projection for term insurance, loss development triangles with the chain-ladder, and the practices that make a model trustworthy: tests, reconciliation, sensitivity analysis, documentation and version control.',
  'Actuaries spend much of their working day building, checking and explaining models. The ALTAM and ASTAM exams include a spreadsheet question, PA and ATPA test predictive models, and every employer uses spreadsheets or code; writing models in Python teaches the logic once and makes it testable.',
  'Writes, tests and documents Python models for annuities, loans, bonds, life tables, life insurance values and simulated losses, reconciles them with formulas, and explains a model\'s assumptions and limits.',
  LIFELIB,
  [('Why actuaries model: models, assumptions, spreadsheets and code', 'Python for actuaries: cash flows, functions and tests', 'Write and test functions for supplied present value problems.'),
   ('Interest and annuity models: present values, accumulations and schedules', 'Loans and bonds in code: amortization and bond schedules, yields by root finding', 'Build supplied loan and bond schedules and solve for yields.'),
   ('Life tables in code: building a table from a mortality law', 'Life insurance and annuity values by recursion', 'Build a life table from supplied parameters and value supplied benefits.'),
   ('Monte Carlo simulation: random numbers and simulated present values', 'Frequency–severity simulation, aggregate losses, VaR and TVaR', 'Week 7 midterm; simulate a supplied portfolio\'s losses and estimate VaR and TVaR.'),
   ('Cash-flow projection: a profit projection for term insurance', 'Loss development triangles and the chain-ladder in code', 'Project the profit of a supplied term policy and complete a supplied triangle.'),
   ('Model validation: checks, reconciliation and sensitivity testing', 'Reproducible actuarial work: documentation, version control and model governance', 'Validate and document a supplied model with a reviewer\'s checklist.')],
  'Build, test and document a small actuarial model in Python for a fictional insurer: a term life product valued from a mortality law and an interest rate, its premium by the equivalence principle, a year-by-year profit projection, a Monte Carlo check of the present value of benefits, sensitivity tests on mortality and interest, and a model document that a reviewer could use to reproduce every number.')

# ---------------- the ASA exams ----------------
C('A1', 'Long-term actuarial mathematics: survival models, insurance, annuities, premiums and policy values', 'T', ['C5', 'C7'], ['C16'],
  'Learn the long-term half of SOA Exam FAM: long-term insurance coverages and retirement programs; survival models, the force of mortality and mortality laws; life tables, fractional ages, and select and ultimate tables; present value random variables for whole life, term, endowment and deferred insurance and for life annuities, with their means and variances; benefits payable m times a year with the UDD and Woolhouse approximations; premiums by the equivalence principle, net and gross; portfolio percentile premiums and extra risks; and net and gross premium policy values with their recursions.',
  'This is the mathematics of life insurance, annuities and pensions: what a promise that depends on survival is worth today, what premium pays for it and what reserve an insurer must hold. It is the larger part of Exam FAM and the base of ALTAM.',
  'Computes survival probabilities, actuarial present values, premiums and policy values from life tables and mortality laws, Exam FAM–style, and explains what each value means for an insurer.',
  SLUD,
  [('Long-term coverages: life insurance, annuities, health insurance and retirement programs', 'Survival models: the future lifetime, the force of mortality and mortality laws', 'Describe supplied products and compute survival probabilities from a supplied mortality law.'),
   ('Life tables, fractional ages and the expectation of life', 'Select and ultimate mortality', 'Compute probabilities and life expectancies from supplied select and ultimate tables.'),
   ('Insurance benefits: whole life, term, endowment and deferred insurance', 'Life annuities: whole life, temporary and deferred; due, immediate and continuous', 'Value supplied insurance and annuity benefits and their variances.'),
   ('Benefits payable m times a year: the UDD and Woolhouse approximations', 'Premiums: the equivalence principle, net and gross premiums', 'Week 7 midterm; compute net and gross premiums for supplied policies.'),
   ('The loss at issue: its variance, portfolio percentile premiums and extra risks', 'Policy values: the future loss and net premium policy values', 'Compute policy values for supplied policies, prospectively and by recursion.'),
   ('Gross premium policy values and expenses', 'Retrospective and negative policy values, and policy values in practice', 'Analyze a supplied policy\'s policy values over its term.')],
  'Price and reserve a fictional 20-year endowment insurance from a supplied Makeham life table at 5% interest: compute the net and gross premiums with supplied expenses and the policy value at each year by recursion, check one policy value prospectively and retrospectively, find a portfolio percentile premium for 1,000 policies, chart the policy value over the term, and explain the shape of the chart in a short memo.',
  supplement=('The SOA publishes the Exam FAM syllabus and sample questions; the open Life Contingencies text is a second free reading.', [list(SOA_FAM), list(LIFECON)]))

C('A2', 'Short-term actuarial mathematics: loss models, credibility, pricing and reserving', 'T', ['C5', 'C6'], ['C7', 'C13'],
  'Learn the short-term half of SOA Exam FAM: short-term insurance and reinsurance coverages; coverage modifications (deductibles, limits, coinsurance and inflation) and the loss elimination ratio; severity models with moments, percentiles, limited expected values and tail measures (VaR and TVaR); frequency models in the (a,b,0) and (a,b,1) classes; aggregate loss models; maximum likelihood estimation for complete, grouped, truncated and censored data; limited fluctuation credibility; pricing with the expected loss ratio method; loss reserving with the chain-ladder and Bornhuetter–Ferguson methods; and option pricing fundamentals with the binomial and Black–Scholes models.',
  'This is the mathematics of property, casualty and health insurance, where claims are frequent and their sizes vary widely. It is the other part of Exam FAM and the base of ASTAM.',
  'Computes Exam FAM–style results on coverage modifications, severity, frequency and aggregate losses, estimation, credibility, pricing, reserving and option prices accurately, and explains each to a reader who is not an actuary.',
  LDA,
  [('Short-term insurance and reinsurance coverages', 'Coverage modifications: deductibles, limits, coinsurance, inflation and the loss elimination ratio', 'Compute expected payments for supplied coverages.'),
   ('Severity models: moments, percentiles, limited expected values and tail measures (VaR and TVaR)', 'Frequency models: the (a,b,0) and (a,b,1) classes and the effect of deductibles', 'Compare supplied severity models and adjust supplied frequencies for a deductible.'),
   ('Aggregate loss models: the collective risk model, moments and approximations', 'Aggregate losses: computing distributions and stop-loss premiums', 'Model a supplied portfolio\'s aggregate losses.'),
   ('Parametric estimation: maximum likelihood for complete and grouped data', 'Maximum likelihood for truncated and censored data', 'Week 7 midterm; fit supplied claim data by maximum likelihood.'),
   ('Limited fluctuation credibility', 'Pricing short-term coverages: the expected loss ratio method, trend and rate changes', 'Set a credibility-weighted rate for a supplied line.'),
   ('Loss reserving: case reserves, the chain-ladder and Bornhuetter–Ferguson', 'Option pricing fundamentals: the binomial model, Black–Scholes and put–call parity', 'Reserve a supplied triangle and value a supplied option.')],
  'Price and reserve a fictional auto physical damage line: fit severity and frequency models to supplied claim data by maximum likelihood, compute the expected payment per policy under the line\'s deductible and limit, estimate the aggregate loss distribution and a stop-loss premium for a reinsurance treaty, set next year\'s rate with the expected loss ratio method and a credibility-weighted loss ratio, estimate unpaid claims from a supplied triangle with the chain-ladder and Bornhuetter–Ferguson methods, and summarize the results for the line\'s manager.',
  supplement=('The SOA publishes the Exam FAM syllabus and free sample questions for its short-term topics.', [list(SOA_FAM), list(SOA_FAMS_Q)]))

C('A3', 'Statistics for risk modeling', 'P', ['C6', 'C4'], ['C15'],
  'Learn the statistical learning of SOA Exam SRM: supervised and unsupervised learning, accuracy measures, the bias–variance trade-off and validation; linear regression with inference, categorical predictors, interactions, diagnostics and model selection by tests, AIC and BIC; ridge and lasso; K-nearest neighbors; generalized linear models with the exponential family and link functions; time series with random walks, stationarity, autocorrelation, smoothing and autoregressive models; decision trees, bagging, random forests and boosting; and principal components and clustering, with each method run in Python on actuarial data.',
  'Insurers price, reserve and manage risk with statistical models fit to their own data. SRM is the exam on these methods, and PA and ATPA ask you to apply them to business problems.',
  'Fits, interprets and compares linear models, GLMs, time series models, trees and unsupervised methods for supplied data, answers Exam SRM–style questions, including ones that show R output, and explains a model\'s results and limits.',
  ISLP,
  [('Statistical learning: supervised and unsupervised, regression and classification, accuracy measures', 'The bias–variance trade-off and validation: training and test sets, k-fold and leave-one-out cross-validation', 'Compare supplied models by validation error.'),
   ('Linear regression: least squares, interpretation and inference', 'Linear regression: categorical predictors, interactions and diagnostics', 'Fit and diagnose a supplied regression.'),
   ('Model selection: t and F tests, AIC, BIC and subset selection', 'Shrinkage: ridge and lasso regression; K-nearest neighbors', 'Select a model for supplied data and justify it.'),
   ('Generalized linear models: the exponential family, link functions, logistic and Poisson regression', 'Generalized linear models: deviance, likelihood ratio tests, predictions and intervals', 'Week 7 midterm; fit and interpret a supplied claim frequency GLM.'),
   ('Time series: random walks, stationarity, autocorrelation and smoothing', 'Time series: autoregressive and ARCH-type models, forecasts and intervals', 'Analyze and forecast a supplied series.'),
   ('Decision trees, bagging, random forests and boosting', 'Unsupervised learning: principal components, K-means and hierarchical clustering', 'Compare a tree ensemble with a GLM on supplied data and segment supplied policies.')],
  'Model claim frequency for a fictional auto insurer from a supplied data set in Python: explore the data, fit a Poisson GLM with an exposure offset, compare it with a regularized GLM and a tree ensemble by cross-validation, check the chosen model\'s diagnostics, use principal components or clustering to describe the policyholder segments, and write a two-page report for the pricing manager.',
  supplement=('The SOA publishes the Exam SRM syllabus; its readings include An Introduction to Statistical Learning, whose Python edition is this course\'s reading.', [list(SOA_SRM)]))

C('A4', 'Predictive analytics', 'P', ['A3'], ['C15', 'C16'],
  'Learn the predictive analytics of SOA Exam PA: turning a business problem into a modeling question; data types, data design and data quality; univariate and bivariate exploration and the principles of good graphs; feature engineering, principal components and clustering; generalized linear models with offsets, weights, interactions and regularization; decision trees, random forests and boosting with hyperparameter tuning; model evaluation and selection; and writing the results for a business audience, with every analysis run in Python and with R output read where the exam shows it.',
  'Exam PA asks you to solve a business problem with data and to explain the answer in writing, the work actuaries increasingly do. This course practices the whole workflow, from a vague question to a recommendation a manager can act on.',
  'Carries out a complete predictive analytics project on supplied data, from problem definition to recommendation, and writes Exam PA–style responses that are correct, concise and suited to the audience.',
  ISLP,
  [('Problem definition: business problems and descriptive, predictive and prescriptive analytics', 'Data: types, data design, quality and ethical use', 'Define the modeling question and data needs for a supplied business problem.'),
   ('Exploration: univariate summaries and graphs', 'Exploration: bivariate relationships and the principles of good graphs', 'Explore a supplied data set and critique supplied graphs.'),
   ('Feature engineering and data transformations', 'Principal components and clustering for features', 'Create and justify features for a supplied model.'),
   ('Generalized linear models: choosing a distribution and link, offsets and weights', 'Generalized linear models: interactions, interpretation, validation and regularization', 'Week 7 midterm; fit and interpret a supplied GLM.'),
   ('Decision trees: building, pruning and validating', 'Ensembles: bagging, random forests and boosting; tuning hyperparameters', 'Fit and tune a tree ensemble for supplied data.'),
   ('Comparing and selecting models: metrics, lift and the business decision', 'Communicating results: reports, executive summaries and recommendations', 'Write an Exam PA–style executive summary for a supplied analysis.')],
  'Complete an Exam PA–style project on a supplied data set about a fictional health insurer\'s member retention: define the business problem, explore and prepare the data, fit and compare a GLM and a tree-based model, choose one, interpret it, and write a report with an executive summary, the key findings, the recommendation and its limitations, for an audience of non-actuaries.',
  supplement=('The SOA publishes the Exam PA syllabus with its e-learning modules and past exams with model solutions; at the exam, code and output are supplied and you write your answers in Word. Healy\'s book is the exam\'s reading on graphs.', [list(SOA_PA), list(HEALY)]))

C('A5', 'Advanced long-term actuarial mathematics', 'T', ['A1'], ['C13', 'C6'],
  'Learn the mathematics of SOA Exam ALTAM: multiple state models with Kolmogorov\'s equations; multiple decrement tables and estimation of transition intensities; premiums and policy values for disability income, critical illness, long-term care and continuing care retirement communities, with Thiele\'s differential equation; joint life and last survivor benefits, with independent and dependent lives; profit testing with profit vectors and signatures, net present value, internal rate of return, profit margin and discounted payback; pension plans with replacement ratios, salary scales, service tables, accrued liabilities and normal costs; universal life insurance; and embedded options in equity-linked products, with Black–Scholes valuation and delta hedging.',
  'Modern life, health and pension products depend on several states, several lives, guarantees and profit targets. ALTAM is the long-term advanced exam of the ASA (candidates take ALTAM or ASTAM), and its written answers and spreadsheet question reward understanding over memorization.',
  'Solves ALTAM-style written-answer problems, shows the reasoning in full, builds the spreadsheet or Python calculations behind them, and interprets each result for a product decision.',
  SLUD,
  [('Multiple state models: transition intensities and Kolmogorov\'s equations', 'Multiple decrement models and tables; estimating transition intensities', 'Solve a supplied multiple state model numerically.'),
   ('Premiums and policy values in multiple state models; Thiele\'s differential equation', 'Long-term health insurance and continuing care retirement communities', 'Price and reserve a supplied disability income policy.'),
   ('Joint life and last survivor benefits: independent lives', 'Dependent lives: common shocks and multiple state models for couples', 'Value supplied joint life benefits.'),
   ('Profit testing: profit vectors, profit signatures and the net present value', 'Profit measures, profit-based premiums and reserves, and gains by source', 'Week 7 midterm; profit test a supplied term policy.'),
   ('Pension plans: defined contribution and defined benefit, replacement ratios and salary scales', 'Pension valuation: accrued benefits, the actuarial liability and the normal cost', 'Value a supplied pension benefit under two funding methods.'),
   ('Universal life insurance: account values, cost of insurance and no-lapse guarantees', 'Embedded options: guaranteed minimum benefits, Black–Scholes valuation and delta hedging', 'Profit test a supplied universal life policy and value a supplied guarantee.')],
  'Profit test a fictional universal life policy with a guaranteed minimum death benefit: project the account value, cost of insurance charges and expenses year by year, compute the profit vector, profit signature, net present value, internal rate of return and profit margin at a supplied risk discount rate, value the guarantee as an option, test two stress scenarios, and present the results in a short written report with the calculations attached.',
  supplement=('The SOA publishes the ALTAM syllabus and sample questions; its main text, Actuarial Mathematics for Life Contingent Risks, is not free, so this course\'s free reading is Slud\'s book, with the SOA\'s sample questions for practice.', [list(SOA_ALTAM), list(SOA_ALTAM_Q)]))

C('A6', 'Advanced short-term actuarial mathematics', 'T', ['A2'], ['C6'],
  'Learn the mathematics of SOA Exam ASTAM: severity models and how to create new ones; tail risk with extreme value distributions; aggregate loss models by convolution, recursion and discretization; coverage modifications with increased limits and deductible factors; construction and selection of parametric models by maximum likelihood, the delta method, Bayesian estimation, hypothesis tests and information criteria; credibility by Bayesian, Bühlmann, Bühlmann–Straub and empirical Bayes methods; and outstanding claims reserving and pricing, including stochastic reserving models, trend, rate changes and risk classification.',
  'Property, casualty and health actuaries price and reserve with these methods every day. ASTAM is the short-term advanced exam of the ASA (candidates take ALTAM or ASTAM), and its written answers ask you to choose and justify a method, not only compute.',
  'Solves ASTAM-style written-answer problems on loss models, credibility, reserving and pricing, builds the calculations in a spreadsheet or Python, and justifies each method chosen.',
  LDA,
  [('Severity models: parameters, transformations and mixtures', 'Tail risk: comparing tails and extreme value distributions', 'Fit and compare tails for supplied large claims.'),
   ('Aggregate models: convolution and recursion for (a,b,0) and (a,b,1) frequencies', 'Discretization, compound Poisson sums and stop-loss', 'Compute an aggregate distribution for a supplied portfolio.'),
   ('Coverage modifications: increased limits and deductible factors, and inflation', 'Construction of parametric models: maximum likelihood, standard errors and the delta method', 'Compute increased limits factors and fit a supplied model with standard errors.'),
   ('Bayesian estimation', 'Model selection: graphical checks, hypothesis tests and information criteria', 'Week 7 midterm; select a model for supplied data and defend it.'),
   ('Credibility: Bayesian credibility and the Bühlmann model', 'Credibility: Bühlmann–Straub and empirical Bayes estimation', 'Set credibility-weighted rates for supplied groups.'),
   ('Outstanding claims reserves: chain-ladder, Bornhuetter–Ferguson and stochastic models', 'Pricing: trend, rate changes and risk classification', 'Reserve a supplied triangle with an error estimate and price a supplied rate change.')],
  'Price and reserve a fictional commercial general liability line: fit and select a severity model for supplied large-loss data, compute increased limits factors, credibility-weight the line\'s experience with an empirical Bayes estimate, estimate unpaid claims with the chain-ladder and Mack\'s standard error, set an indicated rate change with trend, and write the results as an ASTAM-style written answer with the supporting calculations.',
  supplement=('The SOA publishes the ASTAM syllabus, sample questions and its study notes on outstanding claims reserves; Loss Models, its main text, is not free.', [list(SOA_ASTAM)]))

C('A7', 'Advanced topics in predictive analytics', 'P', ['A4'], ['A3'],
  'Prepare for the SOA\'s ATPA assessment, a take-home project: framing a realistic business problem; cleaning and exploring a large data set; engineering features; fitting regularized generalized linear models and tuned tree ensembles; validating models without leakage; interpreting them with variable importance and partial dependence; segmentation with unsupervised methods; fairness, ethics and regulation in predictive models; and writing and revising a complete report.',
  'ATPA asks for what an actuary does in practice: take a data set and a business question and produce a sound, well-documented recommendation in a few days. This course rehearses the whole assessment.',
  'Completes a take-home predictive analytics project in Python, from raw data to a written report that meets the standard of the ATPA assessment, and critiques a peer\'s report.',
  ISLP,
  [('The ATPA assessment: a business problem, a data set and a report', 'Framing the problem and defining success', 'Write the problem statement and success measures for a supplied business problem.'),
   ('Data cleaning: missing values, outliers and inconsistent records', 'Exploration and feature engineering for a large data set', 'Clean and explore a supplied data set.'),
   ('Regularized generalized linear models for a business problem', 'Tree ensembles: random forests and gradient boosting, tuned', 'Fit and tune two models for a supplied problem.'),
   ('Validation: cross-validation, leakage, holdout testing and calibration', 'Interpreting models: variable importance and partial dependence', 'Week 7 midterm; validate and interpret a supplied model.'),
   ('Unsupervised methods in a business workflow: segmentation', 'Fairness, ethics and regulation in predictive models', 'Assess a supplied model for the risk of unfair discrimination.'),
   ('Writing the report: structure, audience, visuals and limitations', 'A full take-home rehearsal and peer review', 'Complete and revise a full report on a supplied problem.')],
  'Complete a full ATPA-style rehearsal on a supplied data set about a fictional insurer\'s referrals of suspicious claims: frame the problem, clean and explore the data, fit and tune at least two models, validate them without leakage, interpret the chosen model, assess fairness, and write a report with an executive summary, methods, results, recommendations and limitations, within a 96-hour window.',
  supplement=('The SOA describes the ATPA assessment, its modules and its rules; check its schedule before you register.', [list(SOA_ATPA)]))

C('A8', 'Actuarial practice and professionalism', 'E', ['C1'], ['A1', 'A2'],
  'Learn how actuarial work is done and held to standards: the actuarial control cycle; the external forces (demographics, the economy, regulation, culture and the environment) that shape risk; designing solutions from data, models and assumptions with validation and reconciliation; pricing, reserving, solvency and funding across practice areas; enterprise risk management; communicating results to different audiences; and professionalism: the Code of Professional Conduct, qualification standards, the actuarial standards of practice, the discipline process and ethical cases, with the emotional intelligence that working with others requires. It covers the themes of the SOA\'s Actuarial Science Foundations module, its Fundamentals of Actuarial Practice course and the Associateship Professionalism Course.',
  'Passing exams is not the same as practicing. Employers, regulators and the public rely on actuaries for honest, competent work, and the ASA\'s e-learning and professionalism requirements exist to teach it.',
  'Analyzes a practice situation with the control cycle, designs and documents a solution with its assumptions and limits, communicates it to a supplied audience, and resolves supplied professionalism cases with reference to the Code and the standards of practice.',
  CODE,
  [('The actuarial control cycle in practice', 'External forces: demographics, the economy, regulation, culture and the environment', 'Analyze a supplied business change with the control cycle.'),
   ('Designing actuarial solutions: data, models, assumptions, validation and reconciliation', 'Risk in actuarial problems: identifying, quantifying and managing risk', 'Design and document a solution for a supplied problem.'),
   ('Pricing and product design across practice areas', 'Reserving, valuation and solvency', 'Review a supplied pricing memo and reserve report.'),
   ('Funding retirement and social insurance', 'Enterprise risk management: risk appetite, economic capital and stress testing', 'Week 7 midterm; analyze a supplied pension funding decision.'),
   ('Communicating actuarial work to different audiences', 'Professionalism: the Code of Professional Conduct, qualification standards and discipline', 'Rewrite a supplied technical result for two audiences.'),
   ('The actuarial standards of practice: data quality, modeling, assumptions and communications', 'Ethics cases and emotional intelligence: pressure, conflicts and teamwork', 'Resolve supplied professionalism cases with reference to the Code and the standards.')],
  'Act as the actuary in a fictional situation: a small insurer\'s chief executive wants a lower reserve than your analysis supports. Analyze the supplied data and your reserve estimate, document the assumptions and their sensitivity, identify the precepts of the Code of Professional Conduct and the standards of practice that apply, write the actuarial communication you would deliver, and write a reflection on how you would handle the conversation with the chief executive.',
  supplement=('The actuarial standards of practice are free to read from the Actuarial Standards Board.', [list(ASOP)]))

# ---------------- exam review ----------------
C('P1', 'Exam P review', 'X', ['C5'], [],
  'Review for SOA Exam P (also the CAS\'s Exam 1), a three-hour exam of 30 multiple-choice questions: how the exam works and how to plan your study, timed sets in each topic area (general probability, univariate random variables and multivariate random variables) with insurance applications, error analysis, and full-length timed practice exams with their reviews.',
  'Knowing probability is necessary but not enough: Exam P rewards accuracy under time. Timed practice by topic, an error log and full practice exams are how candidates close the gap.',
  'Answers Exam P–style questions accurately at the exam\'s pace (about six minutes each), keeps an error log that drives study, and scores at a passing level on full-length timed practice exams.',
  SOA_P,
  [('How Exam P works: format, scoring, calculators, the normal table and a study plan', 'General probability: timed sets', 'Build a study plan from a supplied diagnostic result.'),
   ('Univariate random variables: discrete distributions under time', 'Univariate random variables: continuous distributions under time', 'Complete supplied timed sets on univariate random variables.'),
   ('Insurance applications: deductibles, limits, coinsurance and inflation', 'Univariate mixed practice and error analysis', 'Complete a timed mixed set and analyze your errors.'),
   ('Multivariate random variables: joint, marginal and conditional distributions', 'Covariance, linear combinations, order statistics and the central limit theorem', 'Week 7 midterm; complete a timed set on multivariate random variables.'),
   ('Full-length practice exam I', 'Review of practice exam I', 'Take a full-length practice exam under timed conditions and analyze it.'),
   ('Full-length practice exam II and targeted review', 'The last two weeks and exam day', 'Write your exam-day plan.')],
  'Final readiness check: take a full-length practice exam of 30 questions in three hours under exam conditions (an allowed calculator and the normal table only), analyze every error by topic and type (concept, calculation or misreading), remediate the three weakest topics, and write an exam-day plan covering pacing, flagging and checking.',
  supplement=('The SOA publishes a free online sample exam for Exam P; take it in the last weeks under exam conditions.', [list(SOA_P_SAMPLE)]))

C('P2', 'Exam FM review', 'X', ['C7'], [],
  'Review for SOA Exam FM (also the CAS\'s Exam 2), a two-and-a-half-hour exam of 30 multiple-choice questions: how the exam works, calculator fluency with the BA II Plus, timed sets in each of its five topics (time value of money; annuities; loans; bonds; and general cash flows, portfolios and asset-liability management), error analysis, and full-length timed practice exams with their reviews.',
  'Exam FM rewards speed and accuracy with cash flows: about five minutes a question. Timed practice by topic, calculator fluency and full practice exams close the gap between knowing interest theory and passing.',
  'Answers Exam FM–style questions accurately at the exam\'s pace, uses a financial calculator fluently, and scores at a passing level on full-length timed practice exams.',
  SOA_FM,
  [('How Exam FM works: format, scoring, the BA II Plus and a study plan', 'Time value of money: timed sets', 'Build a study plan from a supplied diagnostic result.'),
   ('Annuities and other non-contingent cash flows: timed sets', 'Loans: timed sets', 'Complete supplied timed sets on annuities and loans.'),
   ('Bonds: timed sets', 'General cash flows, portfolios and asset-liability management: timed sets', 'Complete supplied timed sets on bonds and asset-liability management.'),
   ('Mixed practice and calculator speed', 'Error analysis and targeted review', 'Week 7 midterm; complete a timed mixed set and analyze your errors.'),
   ('Full-length practice exam I', 'Review of practice exam I', 'Take a full-length practice exam under timed conditions and analyze it.'),
   ('Full-length practice exam II and targeted review', 'The last two weeks and exam day', 'Write your exam-day plan.')],
  'Final readiness check: take a full-length practice exam of 30 questions in two and a half hours under exam conditions with an allowed calculator, analyze every error by topic and type, remediate the three weakest topics, and write an exam-day plan covering pacing, flagging and checking.')

C('P3', 'Exam FAM review', 'X', ['A1', 'A2'], [],
  'Review for SOA Exam FAM, a three-and-a-half-hour exam of 34 multiple-choice questions on long-term and short-term actuarial mathematics: how the exam works and the tables it provides, timed sets on survival models, insurance and annuity values, premiums and policy values, coverages, severity, frequency and aggregate models, estimation, credibility, pricing, reserving and option pricing, error analysis, and full-length timed practice exams with their reviews.',
  'FAM is the broadest of the multiple-choice exams, and its two halves use different ways of thinking. Mixed timed practice trains you to switch between them as the exam requires.',
  'Answers Exam FAM–style questions on both halves accurately at the exam\'s pace (about six minutes each), uses the provided tables quickly, and scores at a passing level on full-length timed practice exams.',
  SOA_FAM,
  [('How Exam FAM works: format, the provided tables and a study plan', 'Long-term: survival models and life tables under time', 'Build a study plan from a supplied diagnostic result.'),
   ('Long-term: insurance and annuity values under time', 'Long-term: premiums and policy values under time', 'Complete supplied timed sets on the long-term topics.'),
   ('Short-term: coverages, severity, frequency and aggregate models under time', 'Short-term: estimation, credibility, pricing, reserving and option pricing under time', 'Complete supplied timed sets on the short-term topics.'),
   ('Mixed practice across both halves', 'Error analysis and targeted review', 'Week 7 midterm; complete a timed mixed set and analyze your errors.'),
   ('Full-length practice exam I', 'Review of practice exam I', 'Take a full-length practice exam under timed conditions and analyze it.'),
   ('Full-length practice exam II and targeted review', 'The last two weeks and exam day', 'Write your exam-day plan.')],
  'Final readiness check: take a full-length practice exam of 34 questions in three and a half hours under exam conditions with the provided tables, analyze every error by topic and type, remediate the three weakest topics, and write an exam-day plan covering pacing, flagging and checking.',
  supplement=('The SOA publishes free sample questions for FAM\'s short-term topics, and sample questions for its long-term topics, on the exam\'s home page.', [list(SOA_FAMS_Q)]))

C('P4', 'Exam SRM review', 'X', ['A3'], [],
  'Review for SOA Exam SRM, a three-and-a-half-hour exam of 35 multiple-choice questions on statistics for risk modeling: how the exam works and how to read the R output it shows, timed sets on statistical learning basics, linear and generalized linear models, time series, decision trees and unsupervised learning, error analysis, and full-length timed practice exams with their reviews.',
  'SRM questions mix concepts, computations and output reading. Timed practice that covers all three, with an error log, is the fastest way to readiness.',
  'Answers Exam SRM–style questions accurately at the exam\'s pace, reads regression and GLM output quickly, and scores at a passing level on full-length timed practice exams.',
  SOA_SRM,
  [('How Exam SRM works: format, R output and a study plan', 'Basics of statistical learning: timed sets', 'Build a study plan from a supplied diagnostic result.'),
   ('Linear models: regression and inference under time', 'Linear models: GLMs, model selection, shrinkage and K-nearest neighbors under time', 'Complete supplied timed sets on linear models.'),
   ('Time series models: timed sets', 'Decision trees and ensembles: timed sets', 'Complete supplied timed sets on time series and trees.'),
   ('Unsupervised learning: timed sets', 'Mixed practice and error analysis', 'Week 7 midterm; complete a timed mixed set and analyze your errors.'),
   ('Full-length practice exam I', 'Review of practice exam I', 'Take a full-length practice exam under timed conditions and analyze it.'),
   ('Full-length practice exam II and targeted review', 'The last two weeks and exam day', 'Write your exam-day plan.')],
  'Final readiness check: take a full-length practice exam of 35 questions in three and a half hours under exam conditions, analyze every error by topic and type, remediate the three weakest topics, and write an exam-day plan covering pacing, flagging and checking.')

C('P5', 'ALTAM and ASTAM review: the written-answer exams', 'X', ['P3'], ['A5', 'A6'],
  'Review for the ASA\'s advanced written-answer exams, ALTAM or ASTAM (candidates take one): how the exams work (six questions and 60 points in three hours, five answered by hand in a booklet and one in an Excel workbook), how written answers are graded, showing work and stating assumptions, managing time, timed practice questions on each exam\'s topics, spreadsheet questions, and full-length practice exams reviewed against model solutions.',
  'Written-answer exams grade the method and the explanation as well as the number. Practicing complete answers under time, and grading them against model solutions, is how candidates learn what earns credit.',
  'Writes complete, well-organized ALTAM or ASTAM answers under time, builds a spreadsheet answer that a grader can follow, and scores at a passing level on a full-length practice exam graded against model solutions.',
  SOA_WRITTEN,
  [('How ALTAM and ASTAM work: format, grading and the formula sheet', 'Writing answers that earn credit: showing work, stating assumptions and explaining', 'Rewrite a supplied weak answer so that it would earn full credit.'),
   ('ALTAM: multiple state models, joint lives and profit testing under time', 'ALTAM: pensions, universal life and embedded options under time', 'Complete supplied timed ALTAM questions.'),
   ('ASTAM: severity, aggregate models and coverage modifications under time', 'ASTAM: model selection, credibility, reserving and pricing under time', 'Complete supplied timed ASTAM questions.'),
   ('Spreadsheet questions: building and checking a workbook under time', 'Mixed practice and error analysis', 'Week 7 midterm; complete a timed mixed set for your exam, including a spreadsheet question.'),
   ('Full-length practice exam I', 'Review against model solutions', 'Take a full-length practice exam under timed conditions and grade it.'),
   ('Full-length practice exam II and targeted review', 'The last two weeks and exam day', 'Write your exam-day plan.')],
  'Final readiness check: take a full-length ALTAM or ASTAM practice exam of six questions in three hours under exam conditions (one of them in a spreadsheet), grade it against model solutions, analyze where points were lost (method, calculation, explanation or time), remediate the weakest topics, and write an exam-day plan.',
  supplement=('Read the SOA\'s ALTAM and ASTAM syllabi and work their sample questions under time.', [list(SOA_ALTAM), list(SOA_ASTAM), list(SOA_ALTAM_Q)]))

C('P6', 'Exam PA review', 'X', ['A4'], ['A7'],
  'Review for SOA Exam PA, a three-and-a-half-hour written exam taken in Microsoft Word with supplied code and output: how the exam works and is graded, its task types (problem definition, data exploration, transformations and unsupervised learning, generalized linear models and trees), writing concise answers for the intended audience, managing time across tasks, and full-length practice exams reviewed against model solutions.',
  'Exam PA rewards clear thinking and clear writing under time, not code. Practicing its tasks against model solutions teaches what graders look for.',
  'Answers Exam PA–style tasks correctly and concisely under time, writes for the audience each task names, and completes a full practice exam at a passing level graded against a model solution.',
  SOA_PA,
  [('How Exam PA works: format, supplied code and output, and grading', 'Writing for the grader and for the business audience', 'Rewrite a supplied weak answer so that it would earn full credit.'),
   ('Problem definition and data exploration tasks under time', 'Data transformation and unsupervised learning tasks under time', 'Complete supplied timed tasks.'),
   ('Generalized linear model tasks under time', 'Tree-based model tasks under time', 'Complete supplied timed modeling tasks.'),
   ('Executive summaries and recommendations', 'Mixed practice and error analysis', 'Week 7 midterm; complete a timed mixed set of tasks and analyze your errors.'),
   ('Full-length practice exam I', 'Review against the model solution', 'Take a full-length practice exam under timed conditions and grade it.'),
   ('Full-length practice exam II and targeted review', 'The last two weeks and exam day', 'Write your exam-day plan.')],
  'Final readiness check: take a full-length Exam PA practice exam in three and a half hours, writing in a word processor with the supplied output only, grade it against the model solution, analyze where points were lost, remediate, and write an exam-day plan.')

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
