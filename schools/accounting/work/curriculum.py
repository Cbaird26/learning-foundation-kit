"""The Accounting Learning Foundation curriculum: kindergarten through a college degree in accounting to the CPA Exam
(the three Core sections and all three Disciplines). K-12 is shared with the Finance Learning Foundation, and so are
financial accounting, managerial and cost accounting, microeconomics, macroeconomics, business statistics with Python,
corporate finance and financial statement analysis (same lessons, renumbered). The accounting major and the CPA
review are new. Writes work/courses_raw.json (writer-facing) and work/meta.json (site-facing extras)."""
import json, copy

ROOT = '/home/claude/accounting'
KIT = '/home/claude/learning-foundation-kit/schools'
SRC = {s: {c['code']: c for c in json.load(open(f'{KIT}/{s}/work/courses_raw.json'))} for s in ('finance',)}

STAGES = [
    ('K', 'Elementary school (K–5)', 'Numbers, reading and writing, science, the world around us and first ideas about money, learned with a grown-up close by.'),
    ('J', 'Middle school (6–8)', 'Ratios to algebra, reading and writing, science, history, first programs in Python and financial literacy.'),
    ('H', 'High school (9–12)', 'Algebra through calculus and statistics, the sciences, English and history, Python, personal finance and economics.'),
    ('C', 'College business core', 'Financial and managerial accounting, microeconomics and macroeconomics, business statistics with Python, corporate finance and financial statement analysis.'),
    ('A', 'Accounting degree', 'The accounting cycle, intermediate and advanced financial accounting, government and not-for-profit accounting, cost management, information systems and controls, data analytics, auditing, federal taxation, business law and professional ethics.'),
    ('P', 'Licensure: the CPA Exam', 'Reviews for the three Core sections (FAR, AUD and REG) and all three Disciplines (BAR, ISC and TCP), with CPA-style task-based simulations.'),
]
LEVEL = {'K': 'elementary', 'J': 'middle', 'H': 'high', 'C': 'college', 'A': 'college', 'P': 'professional'}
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


# ---------------- reused courses from the Finance Learning Foundation: old code -> new code, with an accounting reason ----------------
REUSE = [
    ('finance', 'K1', 'K1', 'Counting and number sense are where every count of money and goods begins.'),
    ('finance', 'K2', 'K2', 'Place value, multiplication and fractions are the arithmetic behind every ledger.'),
    ('finance', 'K3', 'K3', 'Multi-digit operations, fractions and decimals complete the arithmetic that accounting depends on.'),
    ('finance', 'K4', 'K4', 'Reading opens every book, form and instruction.'),
    ('finance', 'K5', 'K5', 'Clear reading and writing let you follow directions and explain your work.'),
    ('finance', 'K6', 'K6', 'Explaining your reasons in writing is the first step toward clear audit and tax memos.'),
    ('finance', 'K7', 'K7', 'Science teaches careful observation and measurement.'),
    ('finance', 'K8', 'K8', 'Life, matter and energy build the habits of evidence and checking.'),
    ('finance', 'K9', 'K9', 'Communities and how people earn and trade show where businesses and governments come from.'),
    ('finance', 'K10', 'K10', 'Counting, earning, saving and spending money is the first bookkeeping a child does.'),
    ('finance', 'J1', 'J1', 'Ratios, rates and rational numbers are the language of percentages, margins and interest.'),
    ('finance', 'J2', 'J2', 'Proportions, equations and probability prepare you for allocations, estimates and sampling.'),
    ('finance', 'J3', 'J3', 'Pre-algebra and functions prepare you for formulas such as depreciation and present value.'),
    ('finance', 'J4', 'J4', 'Reading and writing well underlies every memo, report and course that follows.'),
    ('finance', 'J5', 'J5', 'Life science builds the habit of classifying and explaining systems.'),
    ('finance', 'J6', 'J6', 'Physical science builds the habit of measuring carefully and checking units.'),
    ('finance', 'J7', 'J7', 'Earth and space science rounds out the science every educated professional needs.'),
    ('finance', 'J8', 'J8', 'History and geography explain the economies and institutions accountants work within.'),
    ('finance', 'J9', 'J9', 'First Python programs are the start of the data analytics that modern accounting and auditing use.'),
    ('finance', 'J10', 'J10', 'Banking, budgets, interest and credit are accounting at the scale of one household.'),
    ('finance', 'H1', 'H1', 'Algebra and functions are the tools for every formula and model in accounting.'),
    ('finance', 'H2', 'H2', 'Geometry trains the careful, step-by-step proof that auditing reasoning resembles.'),
    ('finance', 'H3', 'H3', 'Trigonometry and vectors complete the precalculus path.'),
    ('finance', 'H4', 'H4', 'Precalculus brings exponential growth and the mathematics of compound interest.'),
    ('finance', 'H5', 'H5', 'Calculus is the language of marginal analysis and optimization in economics and finance.'),
    ('finance', 'H6', 'H6', 'Statistics and probability underlie audit sampling, analytics and forecasting.'),
    ('finance', 'H7', 'H7', 'Biology completes the high school sciences.'),
    ('finance', 'H8', 'H8', 'Chemistry completes the high school sciences.'),
    ('finance', 'H9', 'H9', 'Physics completes the high school sciences.'),
    ('finance', 'H10', 'H10', 'Literature and composition build the reading and writing every professional uses.'),
    ('finance', 'H11', 'H11', 'Rhetoric, research and professional writing prepare you for memos, reports and client letters.'),
    ('finance', 'H12', 'H12', 'U.S. history and government explain the laws and institutions behind taxation and regulation.'),
    ('finance', 'H13', 'H13', 'World history and geography explain the global economy that businesses report on.'),
    ('finance', 'H14', 'H14', 'Python for data and algorithms prepares you for accounting data analytics.'),
    ('finance', 'H15', 'H15', 'Personal finance introduces taxes, credit, investing and budgeting from the household side.'),
    ('finance', 'H16', 'H16', 'Microeconomics and macroeconomics explain markets, prices and the economy that financial statements describe.'),
    ('finance', 'C1', 'C1', 'Financial accounting is the foundation of the major: the accounting equation, the cycle and the four statements.'),
    ('finance', 'C2', 'C2', 'Managerial and cost accounting gives the costing, budgeting and variance tools of the BAR Discipline and every business.'),
    ('finance', 'C3', 'C3', 'Microeconomics explains costs, pricing and markets, which accountants measure and businesses act on.'),
    ('finance', 'C4', 'C4', 'Macroeconomics, money and banking explain interest rates, inflation and the economic environment of reporting.'),
    ('finance', 'C5', 'C5', 'Business statistics with Python gives the sampling, estimation and regression used in auditing and analytics.'),
    ('finance', 'C7', 'C6', 'Corporate finance gives the time value of money, capital budgeting and the cost of capital used throughout accounting.'),
    ('finance', 'C11', 'C7', 'Financial statement analysis is the business analysis half of the BAR Discipline and how users read what accountants prepare.'),
]
TITLE = {}
READY = {}
NEWCODE = {(s, old): new for s, old, new, _ in REUSE}
REQ_OVERRIDE = {  # reused courses whose source prerequisites are not in this school
    'C7': (['C1', 'C6'], ['A2']),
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

# ---------------- free readings (each checked online on Dec 6, 2026) ----------------
FIN = ('OpenStax Principles of Accounting, Volume 1: Financial Accounting (free)', 'https://openstax.org/books/principles-financial-accounting/pages/preface')
MGR = ('OpenStax Principles of Accounting, Volume 2: Managerial Accounting (free)', 'https://openstax.org/books/principles-managerial-accounting/pages/preface')
ASC = ('FASB Accounting Standards Codification (free online access from the Financial Accounting Foundation)', 'https://asc.fasb.org/Home')
GARS = ('GASB Governmental Accounting Research System (free online access from the Financial Accounting Foundation)', 'https://gars.gasb.org/Home')
IRS = ('IRS publications (free), such as Publication 17 for individuals, 542 for corporations, 541 for partnerships, 544 for sales of assets and 946 for depreciation', 'https://www.irs.gov/publications')
PCAOB = ('PCAOB auditing standards (free)', 'https://pcaobus.org/oversight/standards/auditing-standards')
COSO = ('COSO guidance on internal control (free summaries)', 'https://coso.org/guidance-on-ic')
NIST = ('NIST Cybersecurity Framework 2.0 (free)', 'https://www.nist.gov/cyberframework')
PY4E = ('Python for Everybody by Charles Severance (free)', 'https://www.py4e.com/book')
LAW = ('OpenStax Business Law I Essentials 2e (free)', 'https://openstax.org/books/business-law-i-essentials-2e/pages/preface')
ETH = ('Professional Ethics for Accountants by Anne and Rob Diamond (free open textbook)', 'https://pressbooks.pub/professionalethicsforaccountants/chapter/2/')
CPA = ('AICPA: Learn what is tested on the CPA Exam (the free blueprints)', 'https://www.aicpa-cima.com/resources/article/learn-what-is-tested-on-the-cpa-exam')

# ---------------- the accounting degree ----------------
C('A1', 'The accounting cycle lab: from journal entries to financial statements', 'S', ['C1'], ['J10'],
  'Practice the complete accounting cycle until it is automatic: analyzing transactions, journal entries, posting, trial balances, adjusting and closing entries, merchandising, payroll, receivables, plant assets, liabilities, equity transactions and bank reconciliations, with fresh journal-entry problems in every practice session.',
  'Every later course, every audit and every tax return assumes you can record any transaction correctly and quickly; this lab builds that fluency with unlimited practice.',
  'Records any common transaction with a balanced journal entry, carries a business through the full cycle to its financial statements, and finds and corrects posting and reconciliation errors.',
  FIN,
  [('The accounting equation and transaction analysis', 'Journal entries for a service business', 'Record a supplied month of transactions for a service business and prove that the equation stays in balance.'),
   ('Posting to the ledger and the trial balance', 'Adjusting entries: deferrals and accruals', 'Post a supplied journal, prepare an unadjusted trial balance and record the month-end adjusting entries.'),
   ('Financial statements, the worksheet and closing entries', 'Merchandising operations in a perpetual system', 'Prepare the statements and closing entries for a supplied business, then record a month of merchandise purchases and sales.'),
   ('Payroll accounting', 'Receivables, bad debts and notes receivable', 'Week 7 midterm; record a supplied payroll and the allowance-method entries for a year of receivables.'),
   ('Plant assets: acquisition, depreciation and disposal', 'Liabilities: notes payable, accrued interest and sales tax', 'Record the life of a supplied asset from purchase to sale and the entries for a supplied note payable.'),
   ('Equity transactions in a corporation', 'Cash control: petty cash and bank reconciliations', 'Record a supplied year of stock and dividend transactions and prepare a bank reconciliation with its entries.')],
  'Close the books: for a fictional small company, record a supplied month of transactions, post them, prepare the trial balance, record the adjusting entries from supplied month-end data, prepare the income statement, statement of retained earnings and balance sheet, record the closing entries and prepare the post-closing trial balance, then reconcile the bank account and explain every reconciling item.')

C('A2', 'Intermediate accounting I', 'S', ['C1', 'A1'], ['C6'],
  'Study US GAAP for the asset side of the balance sheet and for revenue: the conceptual framework and financial statement presentation; revenue from contracts with customers; cash, receivables and expected credit losses; inventory; property, plant and equipment, depreciation and impairment; intangible assets and goodwill; and current liabilities and contingencies.',
  'Financial Accounting and Reporting is the largest Core section of the CPA Exam, and intermediate accounting is where it begins: the standards, the estimates and the judgments behind every number on a balance sheet.',
  'Applies the five-step revenue model, measures receivables, inventory and long-lived assets under US GAAP, records impairments and contingencies, and explains each choice from the conceptual framework.',
  ASC,
  [('The conceptual framework and the standard setters', 'The income statement, comprehensive income and the balance sheet', 'Classify supplied items on a classified balance sheet and in a multiple-step income statement with other comprehensive income.'),
   ('Revenue recognition: the five-step model', 'Revenue: variable consideration, principal or agent, and contract balances', 'Apply the five steps to supplied contracts and record the entries, including a contract with variable consideration.'),
   ('Cash and receivables', 'Expected credit losses on receivables', 'Estimate an allowance for credit losses from supplied aging data and record the entries.'),
   ('Inventory: cost flows and the periodic and perpetual systems', 'Inventory: lower of cost and net realizable value, and estimation methods', 'Week 7 midterm; value a supplied inventory under FIFO and weighted average and apply the lower of cost and net realizable value.'),
   ('Property, plant and equipment: acquisition, exchanges and capitalized interest', 'Depreciation, depletion and impairment of long-lived assets', 'Compute the cost of a supplied self-constructed asset with capitalized interest and test a supplied asset group for impairment.'),
   ('Intangible assets, goodwill, and research and development', 'Current liabilities and contingencies', 'Account for supplied intangible assets and decide how to report supplied contingencies.')],
  'Year-end close for a fictional manufacturer: from a supplied unadjusted trial balance and year-end information (contracts, an aging schedule, an inventory count, an asset impairment indicator, a lawsuit and a warranty), record the adjusting entries with a reason for each, prepare a classified balance sheet and a multiple-step income statement, and write a short memo defending the three most judgmental estimates.')

C('A3', 'Intermediate accounting II', 'S', ['A2'], ['C6'],
  'Study US GAAP for liabilities and equity: long-term debt and bonds; leases for lessees and lessors; income taxes and deferred taxes; pensions and other postretirement benefits; stockholders\' equity; share-based compensation; and earnings per share.',
  'Bonds, leases, deferred taxes, pensions and earnings per share are among the most heavily tested topics in Financial Accounting and Reporting, and they are where most of a company\'s obligations live.',
  'Amortizes bonds by the effective interest method, accounts for leases from both sides, computes deferred taxes and pension expense, records equity transactions and computes basic and diluted earnings per share.',
  ASC,
  [('Bonds payable: issuance, the effective interest method and retirement', 'Notes payable, debt modifications and the fair value option', 'Prepare a bond amortization schedule for a supplied issue and record an early retirement.'),
   ('Leases: lessee accounting', 'Leases: lessor accounting and sale-leaseback transactions', 'Classify a supplied lease and prepare the lessee\'s and lessor\'s entries for its first two years.'),
   ('Income taxes: temporary differences and deferred taxes', 'Income taxes: valuation allowances, rate changes and uncertain positions', 'Compute current and deferred tax expense for a supplied company with several temporary differences.'),
   ('Pensions: defined benefit plans', 'Other postretirement benefits and pension disclosures', 'Week 7 midterm; compute pension expense and the funded status from supplied actuarial data.'),
   ('Stockholders\' equity: issuance, treasury stock and dividends', 'Share-based compensation', 'Record a supplied year of equity transactions and the expense for a supplied stock option grant.'),
   ('Earnings per share: basic', 'Earnings per share: diluted, with convertible securities and options', 'Compute basic and diluted earnings per share for a supplied capital structure.')],
  'Liabilities and equity workpaper: for a fictional public company, prepare the year\'s entries and supporting schedules from supplied data for a bond issue, a new lease, deferred taxes, the pension plan, an option grant and a stock dividend, then compute basic and diluted earnings per share and draft the related notes.')

C('A4', 'Intermediate accounting III', 'S', ['A3'], [],
  'Complete the US GAAP core: the statement of cash flows; accounting changes and error corrections; investments in debt and equity securities and the equity method; fair value measurement; derivatives and hedging; interim and segment reporting; subsequent events, related parties and other disclosures; and special purpose frameworks.',
  'The statement of cash flows, investments, error corrections and disclosures complete the Financial Accounting and Reporting blueprint and appear constantly in practice and in audits.',
  'Prepares a statement of cash flows by both methods, corrects errors and applies accounting changes, accounts for investments under each model, measures fair value and explains the disclosure requirements of US GAAP.',
  ASC,
  [('The statement of cash flows: the indirect method', 'The statement of cash flows: the direct method and noncash activities', 'Prepare a statement of cash flows by both methods from supplied comparative statements.'),
   ('Accounting changes', 'Correcting errors', 'Restate supplied financial statements for an error and a change in accounting principle.'),
   ('Investments in debt securities', 'Investments in equity securities and the equity method', 'Record a supplied portfolio of debt and equity investments under each model for two years.'),
   ('Fair value measurement', 'Derivatives and hedge accounting basics', 'Week 7 midterm; classify supplied fair value inputs and account for a simple supplied hedge.'),
   ('Interim and segment reporting', 'Subsequent events, related parties and other disclosures', 'Identify reportable segments from supplied data and decide how to report supplied subsequent events.'),
   ('Special purpose frameworks: the cash and tax bases', 'Financial statement ratios and the analysis of reported results', 'Convert supplied accrual-basis statements to the cash basis and compute key ratios.')],
  'Annual report review: for a fictional company, prepare its statement of cash flows from supplied statements and data, correct a supplied error found after issuance, account for its investment portfolio and an interest-rate hedge, and write the notes for segments, subsequent events and related parties, with a reviewer\'s checklist of what each note must contain.')

C('A5', 'Advanced accounting', 'S', ['A4'], [],
  'Account for groups of companies and special entities: business combinations; consolidated statements and noncontrolling interests; intercompany transactions; variable interest entities; foreign currency transactions and translation; partnerships; and the reporting of public companies to the SEC.',
  'Consolidations, business combinations and foreign currency are core to the Business Analysis and Reporting Discipline and to the work of every group of companies.',
  'Records a business combination, prepares consolidated statements with eliminations and noncontrolling interests, remeasures and translates foreign operations, and accounts for partnership formation, admission and liquidation.',
  ASC,
  [('Business combinations: the acquisition method', 'Goodwill, bargain purchases and measurement-period adjustments', 'Record a supplied acquisition and allocate the purchase price to the assets acquired and liabilities assumed.'),
   ('Consolidation at the date of acquisition', 'Consolidation after acquisition and noncontrolling interests', 'Prepare a consolidation worksheet for a supplied parent and subsidiary one year after acquisition.'),
   ('Intercompany inventory transactions', 'Intercompany sales of plant assets and intercompany debt', 'Eliminate supplied intercompany sales and profits on a consolidation worksheet.'),
   ('Variable interest entities and the equity method revisited', 'Foreign currency transactions and hedges', 'Week 7 midterm; record supplied foreign currency purchases and sales and their settlement.'),
   ('Translation and remeasurement of foreign financial statements', 'Partnerships: formation, allocation of income and admission of partners', 'Translate supplied foreign statements and allocate a supplied partnership\'s income.'),
   ('Partnership liquidations', 'Public company reporting: SEC forms and Regulation S-X', 'Prepare a supplied partnership liquidation schedule and outline what a public company files and when.')],
  'Group reporting: for a fictional parent with a domestic subsidiary and a foreign subsidiary, prepare the consolidated balance sheet and income statement from supplied trial balances, with eliminations for intercompany sales and a loan, the noncontrolling interest and the translation of the foreign subsidiary, and explain each elimination entry.')

C('A6', 'Governmental and not-for-profit accounting', 'S', ['A2'], [],
  'Learn how state and local governments and not-for-profit organizations report: the GASB framework and fund accounting; governmental, proprietary and fiduciary funds; the modified accrual basis and budgetary accounting; government-wide statements and reconciliations; capital assets and long-term liabilities in governments; and not-for-profit net assets, contributions and statements under FASB standards.',
  'Government and not-for-profit accounting is tested in Financial Accounting and Reporting and in the Business Analysis and Reporting Discipline, and it is a large part of public sector and nonprofit practice and audits.',
  'Records governmental fund transactions on the modified accrual basis with budgetary entries, converts fund statements to government-wide statements, and records not-for-profit contributions with and without donor restrictions.',
  GARS,
  [('The governmental environment and the GASB framework', 'Fund accounting: the fund types and their statements', 'Classify supplied activities into the correct funds and fund types.'),
   ('The modified accrual basis in governmental funds', 'Budgetary accounting and encumbrances', 'Record a supplied year of general fund transactions with budgetary and encumbrance entries.'),
   ('Capital projects and debt service funds', 'Proprietary funds: enterprise and internal service funds', 'Record a supplied bond-financed construction project across the funds involved.'),
   ('Fiduciary funds', 'Government-wide statements and the reconciliation from fund statements', 'Week 7 midterm; prepare a supplied reconciliation from governmental fund balances to net position.'),
   ('The annual comprehensive financial report and required supplementary information', 'Not-for-profit organizations: net assets and contributions', 'Record supplied not-for-profit contributions, pledges and releases from donor restrictions.'),
   ('Not-for-profit statements of activities, financial position and cash flows', 'Health care and higher education entities: an overview', 'Prepare a supplied not-for-profit statement of activities with functional expenses.')],
  'Town and charity: record a supplied year of transactions for a fictional town\'s general fund and a capital project, prepare the fund statements and the reconciliation to the government-wide statements, then prepare the statement of activities and financial position for a fictional charity from supplied data, explaining each difference between the two reporting models.')

C('A7', 'Cost management and performance analysis', 'T', ['C2'], ['C5', 'C6'],
  'Extend managerial accounting to the analysis tested in the Business Analysis and Reporting Discipline: cost estimation and regression; activity-based management; standard costing and complete variance analysis; budgeting and forecasting; cost-volume-profit analysis with several products; transfer pricing; performance measures and the balanced scorecard; and capital budgeting under uncertainty.',
  'Businesses hire accountants to explain why results differed from plan and what to do next; this course turns cost data into decisions and is the core of the business analysis in BAR.',
  'Estimates cost behavior from supplied data, computes and interprets a full set of variances, builds and flexes budgets, sets transfer prices, measures divisional performance and evaluates capital projects.',
  MGR,
  [('Cost behavior and estimation: high-low and regression', 'Activity-based costing and activity-based management', 'Estimate a supplied cost function by regression and compare traditional and activity-based product costs.'),
   ('Standard costing: materials and labor variances', 'Overhead variances and the analysis of results', 'Compute and interpret a full set of variances for a supplied month.'),
   ('The master budget and cash budgeting', 'Rolling forecasts and forecasting methods', 'Prepare a supplied cash budget and a rolling forecast from supplied data.'),
   ('Cost-volume-profit analysis with several products', 'Relevant costs and constrained resources', 'Week 7 midterm; find the break-even sales mix and the best use of a supplied constrained resource.'),
   ('Responsibility accounting and transfer pricing', 'Performance measures: return on investment, residual income and the balanced scorecard', 'Set a transfer price for a supplied pair of divisions and evaluate their performance.'),
   ('Capital budgeting: net present value and internal rate of return', 'Sensitivity, scenario analysis and post-audits', 'Evaluate a supplied investment with a sensitivity table.')],
  'Variance and plan review: for a fictional manufacturer, analyze a supplied year of actual and budgeted results with a full variance analysis, identify the three variances that most need management\'s attention and their likely causes, prepare next year\'s flexible budget and cash budget, and evaluate a proposed equipment purchase with sensitivity analysis.')

C('A8', 'Accounting information systems and internal control', 'T', ['C1'], ['A1'],
  'Learn how accounting systems capture and control data: business processes and transaction cycles; documentation with flowcharts and data flow diagrams; databases, enterprise systems and data management; the COSO internal control framework; control activities over transaction processing; fraud risk; and internal control over financial reporting under the Sarbanes-Oxley Act.',
  'Every audit begins with understanding the client\'s systems and controls, and the Information Systems and Controls Discipline tests them directly.',
  'Documents a supplied business process, identifies its risks and the controls that address them, designs a simple relational database, and evaluates internal control with the COSO components and principles.',
  COSO,
  [('Accounting information systems and business processes', 'Documentation: flowcharts and data flow diagrams', 'Draw a flowchart and a data flow diagram for a supplied sales process.'),
   ('The revenue cycle', 'The expenditure and payroll cycles', 'Identify the risks and controls in a supplied purchasing and payment process.'),
   ('The production, financing and reporting cycles', 'Databases and relational design', 'Design a relational schema for a supplied set of business records.'),
   ('Enterprise systems and data management', 'The COSO internal control framework', 'Week 7 midterm; map supplied controls to COSO\'s components and principles.'),
   ('Control activities: application and general controls', 'Fraud: the fraud triangle, schemes and red flags', 'Recommend controls for supplied fraud schemes.'),
   ('Internal control over financial reporting and the Sarbanes-Oxley Act', 'Evaluating and reporting control deficiencies', 'Classify supplied deficiencies as deficiencies, significant deficiencies or material weaknesses.')],
  'Controls review: for a fictional distributor, document its order-to-cash and procure-to-pay processes from a supplied narrative, build a risk and control matrix that maps each risk to a control and a COSO principle, identify the gaps, and recommend controls that are practical for a small staff.')

C('A9', 'Information systems, security and SOC engagements', 'T', ['A8'], [],
  'Study the content of the Information Systems and Controls Discipline: IT governance; IT general controls over access, change and operations; cybersecurity risks, threats and the NIST Cybersecurity Framework; data management and privacy; system development and change; business resilience; and System and Organization Controls (SOC) engagements.',
  'Information systems are where most financial data lives and where many risks now arise; this course prepares you for IT audit, advisory work and the ISC Discipline.',
  'Evaluates IT general controls, maps a security program to the NIST Cybersecurity Framework, explains data privacy obligations in general terms, and plans and reads SOC 1 and SOC 2 reports.',
  NIST,
  [('IT governance and enterprise architecture', 'Information systems and the cloud', 'Map a supplied organization\'s systems and decide which are in scope for financial reporting.'),
   ('IT general controls: logical access', 'IT general controls: change management and operations', 'Evaluate supplied access and change records for control failures.'),
   ('Cybersecurity risks and threats', 'The NIST Cybersecurity Framework 2.0', 'Map a supplied security program to the framework\'s six functions.'),
   ('Data management, data governance and privacy', 'System development and the change process', 'Week 7 midterm; evaluate a supplied data lifecycle and a system implementation plan.'),
   ('Business resilience: backup, recovery and continuity', 'SOC engagements: SOC 1, SOC 2 and SOC 3', 'Compare supplied recovery objectives with backups and choose the right SOC report for supplied users.'),
   ('Planning and performing a SOC 2 examination', 'Reading SOC reports: exceptions, carve-outs and complementary controls', 'Evaluate a supplied SOC 2 report from a user organization\'s point of view.')],
  'IT audit memo: for a fictional company that uses a cloud payroll provider, evaluate supplied evidence about its IT general controls, map its security program to the NIST Cybersecurity Framework, read the provider\'s supplied SOC 1 report and identify the complementary user entity controls the company must operate, and write a memo with your findings and recommendations.')

C('A10', 'Data analytics for accounting with Python', 'P', ['C5', 'H14'], ['A1'],
  'Use Python in the page to work with accounting data: reading and cleaning data; summarizing and visualizing transactions; audit data analytics such as duplicate, gap and Benford tests; journal entry testing; sampling; regression and forecasting; and data quality and governance.',
  'Auditors and accountants now test whole populations of transactions; this course gives you the programming and analytical skills the BAR and ISC Disciplines and modern practice expect.',
  'Writes Python that reads, cleans and summarizes accounting data, runs common audit analytics on a full population, draws samples, fits a simple forecast and explains what the results do and do not show.',
  PY4E,
  [('Python for accountants: data types, lists and dictionaries', 'Reading and cleaning data with the csv module', 'Clean a supplied file of transactions and report what you changed.'),
   ('Summarizing data: totals, groups and pivots', 'Descriptive statistics and text charts', 'Summarize a supplied general ledger by account and month.'),
   ('Audit analytics: duplicates, gaps and outliers', 'Benford\'s law', 'Run duplicate, gap and Benford tests on a supplied population of invoices.'),
   ('Journal entry testing', 'Three-way matching and other control tests', 'Week 7 midterm; flag supplied journal entries that meet risk criteria.'),
   ('Sampling with Python', 'Regression and forecasting', 'Draw a reproducible sample from a supplied population and fit a sales forecast.'),
   ('Data quality, governance and documentation', 'Communicating results to managers and auditors', 'Document a supplied analytic so another accountant could rerun it.')],
  'Audit analytics project: for a fictional company\'s supplied purchase and payment data, write and document Python that cleans the data, tests for duplicate payments, gaps in check numbers, unusual vendors and a Benford pattern, matches purchase orders, receipts and invoices, and selects a sample for follow-up, then write a one-page summary of your findings with their limits.')

C('A11', 'Auditing and assurance I', 'S', ['C1', 'A8'], ['C5'],
  'Learn how a financial statement audit is planned and performed: the auditing standards and standard setters; professional responsibilities and quality management; engagement acceptance; materiality; risk assessment and the understanding of the entity and its internal control; fraud risk; audit evidence and assertions; tests of controls; analytical procedures; audit sampling; and documentation.',
  'Auditing and Attestation is a Core section of the CPA Exam, and the audit is the service that makes financial statements trustworthy.',
  'Plans a supplied audit: sets materiality, assesses the risks of material misstatement at the assertion level, designs tests of controls and substantive procedures, evaluates a sample and documents the work.',
  PCAOB,
  [('The audit profession, standard setters and the auditing standards', 'Professional responsibilities, quality management and engagement acceptance', 'Compare the AICPA and PCAOB standards for a supplied audit and decide whether to accept a supplied engagement.'),
   ('Planning the audit and materiality', 'Understanding the entity and its environment', 'Set overall and performance materiality for a supplied client and explain your benchmark.'),
   ('Assessing the risks of material misstatement', 'Fraud risk', 'Assess supplied risks at the assertion level and identify the fraud risks.'),
   ('Understanding internal control', 'Tests of controls', 'Week 7 midterm; design tests of controls for a supplied revenue process.'),
   ('Audit evidence and assertions', 'Analytical procedures', 'Perform supplied analytical procedures and decide which fluctuations need follow-up.'),
   ('Audit sampling for tests of controls', 'Audit sampling for substantive tests', 'Evaluate a supplied attribute sample and a supplied monetary unit sample.')],
  'Audit planning memorandum: for a fictional manufacturing client, set materiality from supplied financial data, assess the risks of material misstatement for revenue, inventory and accounts payable, identify the fraud risks and significant risks, and design the tests of controls and substantive procedures, with the timing and extent of each.')

C('A12', 'Auditing and assurance II', 'S', ['A11'], [],
  'Complete the audit and learn the other assurance services: substantive procedures for each cycle; completing the audit; audit reports and their modifications; the integrated audit of internal control over financial reporting; reviews, compilations and preparation engagements; attestation engagements; and government audits.',
  'Most Auditing and Attestation questions are about evidence, conclusions and reports; this course takes an audit from fieldwork to the signed opinion and covers the other reports CPAs issue.',
  'Designs and evaluates substantive procedures for each cycle, completes the audit, chooses the right report and modification for supplied situations, and distinguishes audits, reviews, compilations and attestation engagements.',
  PCAOB,
  [('Auditing revenue and receivables', 'Auditing purchases, payables and payroll', 'Design substantive procedures for supplied receivables and evaluate supplied confirmation results.'),
   ('Auditing inventory and cost of sales', 'Auditing cash, investments, plant assets, debt and equity', 'Plan an inventory observation and the tests of a supplied bank reconciliation.'),
   ('Completing the audit: subsequent events, going concern and representations', 'Communications with management and those charged with governance', 'Evaluate supplied subsequent events and going concern indicators.'),
   ('The auditor\'s report', 'Modified opinions and additional paragraphs', 'Week 7 midterm; choose the opinion and paragraphs for supplied situations.'),
   ('The integrated audit of internal control over financial reporting', 'Reviews, compilations and preparation engagements', 'Decide the effect of supplied control deficiencies on the report and compare the levels of service.'),
   ('Attestation engagements and agreed-upon procedures', 'Government audits and the Single Audit', 'Choose the right engagement and report for supplied client needs.')],
  'From fieldwork to opinion: for a fictional client, evaluate supplied substantive test results for receivables, inventory and payables, propose the adjusting entries, evaluate supplied subsequent events and a going concern indicator, decide on the opinion, and draft the auditor\'s report with any paragraphs it needs.')

C('A13', 'Federal taxation of individuals', 'S', ['C1'], ['H15'],
  'Learn the federal income tax for individuals: the tax formula, filing status and dependents; gross income and exclusions; deductions for and from adjusted gross income; business income and the self-employment tax; capital gains and losses; credits; the alternative minimum tax in outline; and payments, withholding and filing.',
  'Taxation and Regulation is a Core section of the CPA Exam, and individual returns are where most tax careers begin.',
  'Computes taxable income and tax for supplied individuals, classifies income and deductions correctly, nets capital gains and losses, applies the main credits and explains each step from the tax formula.',
  IRS,
  [('The tax formula, filing status and dependents', 'Gross income: what is taxed', 'Classify supplied items of income and decide a supplied taxpayer\'s filing status and dependents.'),
   ('Exclusions from gross income', 'Deductions for adjusted gross income', 'Compute adjusted gross income for a supplied taxpayer.'),
   ('The standard deduction and itemized deductions', 'Business income, the self-employment tax and the qualified business income deduction', 'Compute itemized deductions and a sole proprietor\'s net earnings for supplied data.'),
   ('Property transactions: basis and gain or loss', 'Capital gains and losses', 'Week 7 midterm; net a supplied set of capital gains and losses and compute the tax treatment.'),
   ('Credits for individuals', 'The alternative minimum tax in outline', 'Apply supplied credits and explain when the alternative minimum tax could apply.'),
   ('Payments, withholding, estimated tax and filing', 'Passive activities and at-risk limits', 'Complete a supplied return from source documents to the tax due or refund.')],
  'Prepare a return: for a fictional family with wages, a small business, investment sales and a rental, compute adjusted gross income, the deductions, taxable income, tax, credits and the balance due or refund from supplied documents, using the supplied practice tax table, and explain the three choices that most change the result.')

C('A14', 'Federal taxation of entities and property transactions', 'S', ['A13'], ['A3'],
  'Learn how property transactions and business entities are taxed: basis, recognized gain and nonrecognition; cost recovery and depreciation recapture; C corporations from formation to liquidation; S corporations; partnerships; and an overview of trusts, estates, gift and estate taxes and tax-exempt organizations.',
  'Entity taxation and property transactions make up much of Taxation and Regulation and nearly all of the Tax Compliance and Planning Discipline, and they shape how every business is formed and run.',
  'Computes realized and recognized gain in supplied exchanges, cost recovery and recapture, a corporation\'s taxable income and earnings and profits, and partners\' and shareholders\' basis and pass-through income.',
  IRS,
  [('Basis, realized and recognized gain, and like-kind exchanges', 'Involuntary conversions and the sale of a residence', 'Compute the recognized gain and new basis in supplied exchanges and conversions.'),
   ('Cost recovery: depreciation, expensing and amortization', 'Section 1231 property and depreciation recapture', 'Compute supplied cost recovery and the character of gain on a supplied asset sale.'),
   ('C corporations: formation and taxable income', 'C corporations: book-tax differences and the tax computation', 'Reconcile supplied book income to taxable income for a corporation.'),
   ('Corporate distributions and earnings and profits', 'Corporate liquidations and reorganizations in outline', 'Week 7 midterm; compute earnings and profits and the tax effects of supplied distributions.'),
   ('S corporations', 'Partnerships: formation, basis and allocations', 'Compute shareholders\' and partners\' basis and pass-through items from supplied data.'),
   ('Partnership distributions and guaranteed payments', 'Trusts, estates, gift and estate taxes, and tax-exempt organizations', 'Compute the tax effects of supplied partnership distributions and a supplied gift.')],
  'Entity comparison: for a fictional business with supplied projections, compute the owners\' combined tax under a C corporation, an S corporation and a partnership using supplied practice rates, account for the contribution of property at formation and a later distribution, and recommend a structure with the trade-offs.')

C('A15', 'Tax research, procedure and planning', 'S', ['A14'], [],
  'Learn how tax professionals research, practice and plan: tax research with primary and secondary sources; IRS procedures, examinations and appeals; statutes of limitations and penalties; professional responsibilities in tax practice; tax planning for individuals; planning for entities and their owners; multistate taxation basics; and gift and estate planning basics.',
  'The Tax Compliance and Planning Discipline tests planning, and every tax practice runs on research, procedure and ethics.',
  'Researches a supplied tax question and writes a supported conclusion, explains IRS procedures and penalties, and compares supplied planning alternatives with their tax effects.',
  IRS,
  [('The sources of tax law', 'The tax research process and communicating conclusions', 'Research a supplied question and write a short memo citing the authority.'),
   ('IRS organization, examinations and appeals', 'Statutes of limitations, interest and penalties', 'Compute the interest and penalty exposure in a supplied late-filing case in outline.'),
   ('Professional responsibilities in tax practice', 'Tax planning principles: timing, character and entity', 'Resolve supplied tax practice dilemmas under the professional rules.'),
   ('Planning for individuals: compensation and retirement', 'Planning for individuals: education, charitable giving and investments', 'Week 7 midterm; compare supplied alternatives for a taxpayer\'s retirement and giving.'),
   ('Planning for entities and owners', 'Multistate taxation: nexus and apportionment', 'Compare supplied compensation plans for an S corporation owner and apportion supplied income among states.'),
   ('Gift and estate planning basics', 'Tax planning cases', 'Evaluate a supplied gift plan and present a supplied planning case.')],
  'Planning engagement: for a fictional business owner nearing retirement, research two supplied issues and document your conclusions, compare supplied alternatives for selling the business and for charitable giving with their projected tax effects using supplied practice rates, and write a client letter with your recommendations and the risks.')

C('A16', 'Business law for accountants', 'E', ['C1'], [],
  'Learn the business law tested in Taxation and Regulation: contracts; sales under the Uniform Commercial Code; agency; debtor-creditor relationships, secured transactions and bankruptcy; business structures and their governance; federal regulation of securities and employment; and accountants\' legal liability.',
  'Accountants advise businesses and are liable to them and to others; knowing the law of contracts, agency, credit, business entities and professional liability protects clients and the accountant.',
  'Analyzes supplied fact patterns under contract, sales, agency, secured transaction and bankruptcy rules, compares business structures, and explains when an accountant is liable and to whom.',
  LAW,
  [('The legal system and contract formation', 'Contract defenses, performance and remedies', 'Analyze supplied fact patterns for a valid contract and the remedies for breach.'),
   ('Sales under the Uniform Commercial Code', 'Agency: authority and liability', 'Decide supplied sales and agency questions.'),
   ('Debtor-creditor relationships and suretyship', 'Secured transactions: attachment, perfection and priority', 'Rank supplied creditors\' claims to collateral.'),
   ('Bankruptcy', 'Business structures: partnerships and limited liability companies', 'Week 7 midterm; analyze supplied bankruptcy claims and compare owner liability across structures.'),
   ('Corporations: formation, governance and fiduciary duties', 'Federal regulation: securities, employment and the environment', 'Decide supplied governance questions and identify the federal rules that apply to a supplied business.'),
   ('Accountants\' legal liability under common law', 'Accountants\' liability under the securities laws', 'Decide whether supplied plaintiffs can recover from an accountant and on what grounds.')],
  'Legal issues memo: for a fictional company that is forming a subsidiary, borrowing against its inventory and facing a dispute with a supplier, analyze the supplied facts under contract, secured transaction and business structure law, and explain the liability its auditor could face if the financial statements it relies on are wrong.')

C('A17', 'Professional ethics and responsibilities', 'E', ['C1'], ['A11'],
  'Learn the ethical and professional rules accountants live by: ethical reasoning; the AICPA Code of Professional Conduct and its conceptual framework of threats and safeguards; independence under the AICPA, SEC, PCAOB and government auditing rules; integrity, objectivity, due care and confidentiality; professional responsibilities in tax practice; regulation by state boards and the Sarbanes-Oxley Act; and responding to wrongdoing.',
  'Ethics and independence are tested in all three Core sections, most state boards require an ethics exam or course for the license, and a CPA\'s license and reputation depend on them.',
  'Applies the conceptual framework to supplied dilemmas, decides independence questions under each body of rules, and explains a CPA\'s duties to clients, the public and regulators.',
  ETH,
  [('Ethical reasoning for professionals', 'The AICPA Code of Professional Conduct and its conceptual framework', 'Analyze supplied dilemmas with the threats and safeguards approach.'),
   ('Independence: the AICPA rules', 'Independence: SEC, PCAOB and government auditing rules', 'Decide supplied independence questions under each set of rules.'),
   ('Integrity, objectivity and due care', 'Confidentiality, fees, commissions and advertising', 'Decide supplied questions about fees, commissions and client information.'),
   ('Members in business and in public practice', 'Professional responsibilities in tax practice', 'Week 7 midterm; resolve supplied dilemmas for a member in business and a tax preparer.'),
   ('Regulation of the profession: state boards, licensure and peer review', 'The Sarbanes-Oxley Act and the PCAOB', 'Explain the licensure path in a supplied state in general terms and the auditor provisions of Sarbanes-Oxley.'),
   ('Responding to noncompliance with laws and regulations', 'Ethics cases', 'Decide a supplied response to suspected wrongdoing and present a supplied ethics case.')],
  'Ethics casebook: for four supplied cases (an independence question, a confidentiality conflict, a tax position under pressure from a client, and suspected fraud by a manager), identify the rules and the threats involved, evaluate the safeguards, decide what the accountant should do, and explain how the answer would change for a member in business.')

# ---------------- licensure: the CPA Exam ----------------
C('P1', 'CPA Exam review: Financial Accounting and Reporting (FAR)', 'S', ['A4'], ['A5', 'A6'],
  'Review the Financial Accounting and Reporting Core section: the financial reporting framework and statements; select balance sheet accounts; select transactions; and state and local government reporting, with CPA-style multiple-choice questions and task-based simulations in every lesson.',
  'FAR is the broadest section of the CPA Exam; a structured review that drills every blueprint area with simulations turns course knowledge into exam performance.',
  'Answers CPA-style multiple-choice questions and completes task-based simulations across the FAR blueprint at exam speed, and diagnoses and repairs weak areas.',
  CPA,
  [('How the CPA Exam works and how to study for it', 'The financial reporting framework and general purpose statements', 'Plan your FAR study schedule and complete a supplied set of statement-presentation simulations.'),
   ('Revenue, receivables and inventory', 'Property, plant and equipment, intangibles and impairment', 'Complete supplied simulations on revenue and long-lived assets.'),
   ('Debt, leases and contingencies', 'Income taxes, pensions and equity', 'Complete supplied simulations on leases and deferred taxes.'),
   ('Investments, fair value, cash flows and changes', 'Select transactions: business combinations, foreign currency and more', 'Week 7 midterm; complete a timed mixed FAR set.'),
   ('State and local governments', 'Not-for-profit entities and special purpose frameworks', 'Complete supplied government and not-for-profit simulations.'),
   ('Full-length FAR practice set', 'Error analysis and final review', 'Analyze your errors by blueprint area and plan the final week.')],
  'Final readiness check: complete two supplied full-length FAR practice sets under timed conditions, analyze your errors by blueprint area and question format, remediate the weakest areas, and write your test-day plan.',
  supplement=('Read the current CPA Exam blueprints and candidate information from the AICPA and NASBA; your state board of accountancy decides eligibility.', [list(CPA)]))

C('P2', 'CPA Exam review: Auditing and Attestation (AUD)', 'S', ['A12'], ['A17'],
  'Review the Auditing and Attestation Core section: ethics, professional responsibilities and general principles; assessing risk and developing a planned response; performing further procedures and obtaining evidence; and forming conclusions and reporting, with CPA-style simulations in every lesson.',
  'AUD rewards precise knowledge of the standards and of which report fits which situation; this review drills both until they are automatic.',
  'Answers CPA-style questions and completes simulations across the AUD blueprint, including document review and report selection, at exam speed.',
  CPA,
  [('How AUD is tested', 'Ethics, independence and professional responsibilities', 'Complete supplied independence and ethics simulations.'),
   ('Engagement acceptance, planning and materiality', 'Risk assessment and internal control', 'Complete supplied risk assessment simulations.'),
   ('Further procedures: tests of controls and substantive procedures', 'Audit sampling and data analytics', 'Complete supplied sampling and evidence simulations.'),
   ('Completing the audit', 'Forming an opinion and the auditor\'s report', 'Week 7 midterm; complete a timed mixed AUD set.'),
   ('Other engagements: reviews, compilations, attestation and SOC reports', 'Integrated audits and government audits', 'Complete supplied report-selection simulations.'),
   ('Full-length AUD practice set', 'Error analysis and final review', 'Analyze your errors by blueprint area and plan the final week.')],
  'Final readiness check: complete two supplied full-length AUD practice sets under timed conditions, analyze your errors by blueprint area and question format, remediate the weakest areas, and write your test-day plan.',
  supplement=('Read the current CPA Exam blueprints and candidate information from the AICPA and NASBA; your state board of accountancy decides eligibility.', [list(CPA)]))

C('P3', 'CPA Exam review: Taxation and Regulation (REG)', 'S', ['A14', 'A16'], ['A17'],
  'Review the Taxation and Regulation Core section: ethics, professional responsibilities and federal tax procedures; business law; federal taxation of property transactions; federal taxation of individuals; and federal taxation of entities, with CPA-style simulations in every lesson.',
  'REG combines the tax code with business law and professional responsibilities; a systematic review keeps the many rules distinct and quick to apply.',
  'Answers CPA-style questions and completes tax computation and research-style simulations across the REG blueprint at exam speed.',
  CPA,
  [('How REG is tested', 'Professional responsibilities and federal tax procedures', 'Complete supplied procedure and penalty simulations.'),
   ('Business law: contracts, agency and debtor-creditor relationships', 'Business law: business structures and federal regulation', 'Complete supplied business law simulations.'),
   ('Property transactions and cost recovery', 'Individuals: income and exclusions', 'Complete supplied property transaction simulations.'),
   ('Individuals: deductions, credits and the tax computation', 'C corporations', 'Week 7 midterm; complete a timed mixed REG set.'),
   ('S corporations and partnerships', 'Trusts, estates and tax-exempt organizations in outline', 'Complete supplied pass-through entity simulations.'),
   ('Full-length REG practice set', 'Error analysis and final review', 'Analyze your errors by blueprint area and plan the final week.')],
  'Final readiness check: complete two supplied full-length REG practice sets under timed conditions, analyze your errors by blueprint area and question format, remediate the weakest areas, and write your test-day plan.',
  supplement=('Read the current CPA Exam blueprints and candidate information from the AICPA and NASBA; tax provisions become testable on the schedule the AICPA announces.', [list(CPA)]))

C('P4', 'CPA Exam review: Business Analysis and Reporting (BAR)', 'S', ['A5', 'A7'], ['C7', 'A6'],
  'Review the Business Analysis and Reporting Discipline: business analysis, including financial statement analysis, forecasting, cost and variance analysis and data analytics; technical accounting and reporting, including advanced revenue, intangibles, derivatives, leases, share-based payments and business combinations; and state and local governments, with CPA-style simulations in every lesson.',
  'BAR is the Discipline for future financial reporting and advisory accountants; it goes deeper than FAR into technical accounting and analysis.',
  'Answers CPA-style questions and completes analysis and technical accounting simulations across the BAR blueprint at exam speed.',
  CPA,
  [('How BAR is tested', 'Financial statement analysis and ratios', 'Complete supplied ratio and trend simulations.'),
   ('Forecasting, budgeting and variance analysis', 'Data analytics in business analysis', 'Complete supplied forecasting and variance simulations.'),
   ('Technical accounting: revenue, intangibles and impairment', 'Technical accounting: leases, derivatives and hedging', 'Complete supplied technical accounting simulations.'),
   ('Technical accounting: share-based payments and business combinations', 'Consolidations and public company reporting', 'Week 7 midterm; complete a timed mixed BAR set.'),
   ('State and local governments: advanced topics', 'Integrated cases', 'Complete supplied government reporting simulations.'),
   ('Full-length BAR practice set', 'Error analysis and final review', 'Analyze your errors by blueprint area and plan the final week.')],
  'Final readiness check: complete two supplied full-length BAR practice sets under timed conditions, analyze your errors by blueprint area and question format, remediate the weakest areas, and write your test-day plan.',
  supplement=('Read the current CPA Exam blueprints and candidate information from the AICPA and NASBA.', [list(CPA)]))

C('P5', 'CPA Exam review: Information Systems and Controls (ISC)', 'S', ['A9'], ['A10', 'A12'],
  'Review the Information Systems and Controls Discipline: information systems and data management; security, confidentiality and privacy; and considerations for System and Organization Controls (SOC) engagements, with CPA-style simulations in every lesson.',
  'ISC is the Discipline for future IT auditors and advisors; it tests systems, security frameworks and SOC engagements in depth.',
  'Answers CPA-style questions and completes systems, security and SOC simulations across the ISC blueprint at exam speed.',
  CPA,
  [('How ISC is tested', 'Information systems and IT governance', 'Complete supplied systems and governance simulations.'),
   ('Data management and analytics', 'System development, change management and resilience', 'Complete supplied data and change management simulations.'),
   ('Security frameworks and threats', 'Security controls and incident response', 'Complete supplied security framework simulations.'),
   ('Confidentiality and privacy', 'SOC engagements: planning and scoping', 'Week 7 midterm; complete a timed mixed ISC set.'),
   ('SOC engagements: performing and reporting', 'Reading and using SOC reports', 'Complete supplied SOC report simulations.'),
   ('Full-length ISC practice set', 'Error analysis and final review', 'Analyze your errors by blueprint area and plan the final week.')],
  'Final readiness check: complete two supplied full-length ISC practice sets under timed conditions, analyze your errors by blueprint area and question format, remediate the weakest areas, and write your test-day plan.',
  supplement=('Read the current CPA Exam blueprints and candidate information from the AICPA and NASBA.', [list(CPA)]))

C('P6', 'CPA Exam review: Tax Compliance and Planning (TCP)', 'S', ['A15'], ['A14'],
  'Review the Tax Compliance and Planning Discipline: individual tax compliance and planning, including personal financial planning; entity tax compliance; entity tax planning; and property transactions, with CPA-style simulations in every lesson.',
  'TCP is the Discipline for future tax professionals; it goes beyond REG into compliance detail and planning for individuals, entities and their owners.',
  'Answers CPA-style questions and completes compliance and planning simulations across the TCP blueprint at exam speed.',
  CPA,
  [('How TCP is tested', 'Individual compliance: complex returns', 'Complete supplied individual compliance simulations.'),
   ('Individual planning: retirement, education and gifts', 'Personal financial planning', 'Complete supplied individual planning simulations.'),
   ('Entity compliance: C corporations', 'Entity compliance: S corporations and partnerships', 'Complete supplied entity compliance simulations.'),
   ('Entity planning: formation, operation and distributions', 'Entity planning: liquidations and multistate issues', 'Week 7 midterm; complete a timed mixed TCP set.'),
   ('Property transactions: planning sales and exchanges', 'Trusts, estates and tax-exempt organizations', 'Complete supplied property transaction simulations.'),
   ('Full-length TCP practice set', 'Error analysis and final review', 'Analyze your errors by blueprint area and plan the final week.')],
  'Final readiness check: complete two supplied full-length TCP practice sets under timed conditions, analyze your errors by blueprint area and question format, remediate the weakest areas, and write your test-day plan.',
  supplement=('Read the current CPA Exam blueprints and candidate information from the AICPA and NASBA; tax provisions become testable on the schedule the AICPA announces.', [list(CPA)]))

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
