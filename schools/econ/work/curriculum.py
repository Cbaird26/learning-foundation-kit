"""The Economics Learning Foundation curriculum: kindergarten through a college economics degree to the first-year
PhD core and qualifying exams. K-12 is shared with the Finance Learning Foundation (with money math, financial
literacy, personal finance and high-school economics); calculus, linear algebra, proof, probability and real analysis
come from the Mathematics Learning Foundation, intermediate microeconomics and macroeconomics from the Finance school,
and causal inference from the AI school (same lessons, renumbered). Writes work/courses_raw.json (writer-facing) and
work/meta.json (site-facing extras)."""
import json, copy

ROOT = '/home/claude/econ'
KIT = '/home/claude/learning-foundation-kit/schools'
SRC = {s: {c['code']: c for c in json.load(open(f'{KIT}/{s}/work/courses_raw.json'))} for s in ('finance', 'math', 'ai')}

STAGES = [
    ('K', 'Elementary school (K–5)', 'Numbers, reading and writing, science and the world around us, and money math, learned with a grown-up close by.'),
    ('J', 'Middle school (6–8)', 'Ratios to algebra, reading and writing, the sciences, history, programming in Python, and financial literacy.'),
    ('H', 'High school (9–12)', 'Algebra through calculus and statistics, the sciences, English and history, Python for data, personal finance, and introductory micro- and macroeconomics.'),
    ('C', 'College economics degree', 'Calculus, linear algebra, proof, probability and real analysis; intermediate micro- and macroeconomics, mathematical methods and game theory; econometrics and causal inference; industrial organization, labor, public, international trade, development and economic history; with behavioral, environmental and health economics and further real analysis as electives.'),
    ('P', 'Graduate study and qualifying exams in economics', 'The first-year PhD core in microeconomic, macroeconomic and econometric theory, with qualifying-exam preparation, a replication and a research proposal.'),
]
LEVEL = {'K': 'elementary', 'J': 'middle', 'H': 'high', 'C': 'college', 'P': 'professional'}
FINAL_MIN = {'elementary': 30, 'middle': 45, 'high': 60, 'college': 120, 'professional': 180}
HOURS = {'elementary': '2–3', 'middle': '3–4', 'high': '4–6', 'college': '8–12', 'professional': '10–14'}

COURSES = []


def C(code, title, profile, req, soft, purpose, why, ready, reading, units, project, elective=False):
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
                    'units': u, 'project': project, 'completion': completion, 'supplement': None, 'elective': elective})


# ---------------- reused courses: (source school, old code) -> new code, with an economics reason ----------------
REUSE = [
    ('finance', 'K1', 'K1', 'Counting and number sense are where every measurement of an economy begins.'),
    ('finance', 'K2', 'K2', 'Place value, multiplication and fractions are the arithmetic of prices and shares.'),
    ('finance', 'K3', 'K3', 'Multi-digit operations, fractions and decimals complete the arithmetic every later course uses.'),
    ('finance', 'K4', 'K4', 'Reading opens every book, chart and word problem.'),
    ('finance', 'K5', 'K5', 'Clear reading and writing let you follow and explain an argument.'),
    ('finance', 'K6', 'K6', 'Explaining your reasons in writing is the first step toward economic argument.'),
    ('finance', 'K7', 'K7', 'Science gives you things to observe, count and compare.'),
    ('finance', 'K8', 'K8', 'Science teaches you to test ideas against evidence, as economists test theories against data.'),
    ('finance', 'K9', 'K9', 'Communities, jobs and trade are the first economics you see around you.'),
    ('finance', 'K10', 'K10', 'Earning, saving and spending money are the first economic choices.'),
    ('finance', 'J1', 'J1', 'Ratios, rates and percents are the language of prices, growth and shares.'),
    ('finance', 'J2', 'J2', 'Proportions, equations and probability are the first tools of economic modeling.'),
    ('finance', 'J3', 'J3', 'Functions and graphs are how economists draw supply, demand and growth.'),
    ('finance', 'J4', 'J4', 'Close reading and clear writing help you read economics and explain your conclusions.'),
    ('finance', 'J5', 'J5', 'Life science shows how populations grow and compete for scarce resources.'),
    ('finance', 'J6', 'J6', 'Physical science is where equations meet measurements.'),
    ('finance', 'J7', 'J7', 'Earth science explains the resources and environment that economies depend on.'),
    ('finance', 'J8', 'J8', 'History and geography show how trade, work and money shaped societies.'),
    ('finance', 'J9', 'J9', 'Variables, decisions, loops and functions in Python let you compute with economic data.'),
    ('finance', 'J10', 'J10', 'Banking, budgets, interest and credit are economics in everyday life.'),
    ('finance', 'H1', 'H1', 'Algebra and functions are the language of economic models.'),
    ('finance', 'H2', 'H2', 'Geometry trains the step-by-step reasoning that economic proofs use.'),
    ('finance', 'H3', 'H3', 'Trigonometry and vectors prepare you for calculus and linear algebra.'),
    ('finance', 'H4', 'H4', 'Precalculus completes the functions, exponentials and logarithms that growth and interest need.'),
    ('finance', 'H5', 'H5', 'Calculus is how economists find optima and measure marginal effects.'),
    ('finance', 'H6', 'H6', 'Statistics and probability begin the analysis of economic data.'),
    ('finance', 'H7', 'H7', 'Biology underlies health, food and the environment, all major subjects of economics.'),
    ('finance', 'H8', 'H8', 'Chemistry uses rates, ratios and exponentials every day.'),
    ('finance', 'H9', 'H9', 'Physics is the model for building and testing mathematical theories of the world.'),
    ('finance', 'H10', 'H10', 'Reading and writing well help you learn quickly and argue clearly.'),
    ('finance', 'H11', 'H11', 'Research and professional writing prepare you to write papers and policy briefs.'),
    ('finance', 'H12', 'H12', 'Government and history show how economic policy is made.'),
    ('finance', 'H13', 'H13', 'World history shows how economies rose, fell and traded across time.'),
    ('finance', 'H14', 'H14', 'Data, algorithms and simulations in Python are the everyday tools of empirical economics.'),
    ('finance', 'H15', 'H15', 'Personal finance applies economics to your own income, saving, borrowing and investing.'),
    ('finance', 'H16', 'H16', 'Introductory micro- and macroeconomics give you the models the whole degree builds on.'),
    ('math', 'C1', 'C1', 'Integration, series and Taylor approximations complete the calculus that economic models use.'),
    ('math', 'C2', 'C2', 'Calculus in several variables is how economists optimize over many goods and inputs.'),
    ('math', 'C3', 'C3', 'Linear algebra is the language of econometrics, input–output models and dynamic systems.'),
    ('math', 'C4', 'C4', 'Proof is how economic theory establishes its results, and graduate programs expect you to write proofs.'),
    ('math', 'C7', 'C5', 'Probability and statistical inference are the foundations of econometrics and of choice under uncertainty.'),
    ('finance', 'C3', 'C6', 'Intermediate microeconomics is the core theory of consumers, firms and markets.'),
    ('finance', 'C4', 'C7', 'Intermediate macroeconomics explains output, inflation, unemployment, money and policy.'),
    ('ai', 'C22', 'C11', 'Causal inference is how economists learn what policies and programs actually do.'),
    ('math', 'C8', 'C13', 'Real analysis is the mathematics behind graduate economic theory, and PhD programs look for it.'),
    ('math', 'C12', 'C23', 'Metric spaces, compactness and fixed points are the tools of existence proofs in economic theory.'),
]
TITLE = {'C7': 'Intermediate macroeconomics, money and banking'}
READY = {}
NEWCODE = {(s, old): new for s, old, new, _ in REUSE}
ELECTIVE = {'C20', 'C21', 'C22', 'C23'}
REQ_OVERRIDE = {  # every reused college course gets prerequisites from this school
    'C1': (['H5'], ['H4']),
    'C2': (['C1'], ['H3']),
    'C3': (['H4'], ['C1']),
    'C4': (['H4'], ['C3']),
    'C5': (['C1'], ['C2', 'H14']),
    'C6': (['H16', 'H5'], ['C1']),
    'C7': (['H16'], ['C6']),
    'C11': (['C10'], ['C5']),
    'C13': (['C1', 'C4'], []),
    'C23': (['C13'], ['C2', 'C3']),
}

dropped = []
for s, old, new, why in REUSE:
    t = copy.deepcopy(SRC[s][old])
    t['code'] = new
    t['title'] = TITLE.get(new, t['title'])
    t['stage'], t['level'] = new[0], LEVEL[new[0]]
    t['why'] = why
    t['reusedFrom'] = f'{s}:{old}'
    t['elective'] = new in ELECTIVE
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
        for lst, out in ((t.get('req', []), req), (t.get('soft', []), soft)):
            for r in lst:
                if (s, r) in NEWCODE:
                    out.append(NEWCODE[(s, r)])
                else:
                    dropped.append((new, r))
        t['req'], t['soft'] = req, soft
    t['prerequisites'] = (', '.join(t['req']) if t['req'] else 'None') + ('; helpful: ' + ', '.join(t['soft']) if t['soft'] else '') + '.'
    COURSES.append(t)

# ---------------- free readings (each checked online on Dec 2, 2026) ----------------
OSB_MATH = ('Mathematical methods for economic theory: a tutorial by Martin J. Osborne (free online)', 'https://mjo.osborne.economics.utoronto.ca/index.php/tutorial/index/1')
MIT1412 = ('MIT OpenCourseWare 14.12 Economic Applications of Game Theory, lecture notes by Muhamet Yildiz (free online)', 'https://ocw.mit.edu/courses/14-12-economic-applications-of-game-theory-fall-2012/')
ITER = ('Introduction to Econometrics with R by Christoph Hanck, Martin Arnold, Alexander Gerber and Martin Schmelzer (free online)', 'https://bookdown.org/machar1991/ITER/')
MIT14271 = ('MIT OpenCourseWare 14.271 Industrial Organization I, Fall 2022, lecture notes (free online)', 'https://ocw.mit.edu/courses/14-271-industrial-organization-i-fall-2022/')
MIT1464 = ('MIT OpenCourseWare 14.64 Labor Economics and Public Policy (free online)', 'https://ocw.mit.edu/courses/14-64-labor-economics-and-public-policy-fall-2009/')
MIT1441 = ('MIT OpenCourseWare 14.41 Public Finance and Public Policy, Fall 2024, by Jonathan Gruber (free online)', 'https://ocw.mit.edu/courses/14-41-public-finance-and-public-policy-fall-2024/')
SURANOVIC = ('International Trade: Theory and Policy by Steven Suranovic (free open textbook)', 'https://open.umn.edu/opentextbooks/textbooks/19')
MIT1473 = ('MIT OpenCourseWare 14.73 The Challenge of World Poverty (free online)', 'https://ocw.mit.edu/courses/14-73-the-challenge-of-world-poverty-spring-2011/')
CORE = ('The Economy 2.0 by CORE Econ (free online)', 'https://books.core-econ.org/')
MIT1413 = ('MIT OpenCourseWare 14.13 Psychology and Economics (free online)', 'https://ocw.mit.edu/courses/14-13-psychology-and-economics-spring-2020/')
MIT1442 = ('MIT OpenCourseWare 14.42 Environmental Policy and Economics (free online)', 'https://ocw.mit.edu/courses/14-42-environmental-policy-and-economics-spring-2011/')
EVANS = ('Health economics lecture notes by William N. Evans, University of Notre Dame (free PDFs)', 'https://sites.nd.edu/william-evans/?p=40')
MMT = ('Models in Microeconomic Theory by Martin J. Osborne and Ariel Rubinstein, expanded second edition (free, open access)', 'https://www.openbookpublishers.com/product/1159')
QE = ('Intermediate Quantitative Economics with Python, QuantEcon lectures by Thomas J. Sargent and John Stachurski (free online)', 'https://python.quantecon.org/intro.html')
QEA = ('Advanced Quantitative Economics with Python, QuantEcon lectures by Thomas J. Sargent and John Stachurski (free online)', 'https://python-advanced.quantecon.org/intro.html')
MIT14381 = ('MIT OpenCourseWare 14.381 Statistical Method in Economics, Fall 2018, lecture notes (free online)', 'https://ocw.mit.edu/courses/14-381-statistical-method-in-economics-fall-2018/')
MIT14382 = ('MIT OpenCourseWare 14.382 Econometrics, Spring 2017, lecture notes by Victor Chernozhukov (free online)', 'https://ocw.mit.edu/courses/14-382-econometrics-spring-2017/')
AEA = ('American Economic Association: resources for students preparing for graduate school (free online)', 'https://www.aeaweb.org/resources/students/grad-prep')

# ---------------- new college courses ----------------
C('C8', 'Mathematical methods for economists', 'T', ['C2', 'C3'], ['C4'],
  'Learn the mathematics economists use every day: functions of several variables; convex sets and concave and quasiconcave functions; unconstrained optimization; equality-constrained optimization with Lagrange multipliers; inequality constraints and the Kuhn–Tucker conditions; existence of optima; the implicit function and envelope theorems for comparative statics; homogeneous functions and duality; difference and differential equations for dynamic models; and first steps in dynamic optimization and fixed-point theorems.',
  'Economic theory is written in this mathematics, and graduate courses assume it from the first week.',
  'Sets up and solves constrained optimization problems, derives comparative statics with the implicit function and envelope theorems, and checks second-order and concavity conditions.',
  OSB_MATH,
  [('Multivariable calculus for economics', 'Convex sets and concave and quasiconcave functions', 'Classify supplied utility and production functions as concave, quasiconcave or neither, with proofs.'),
   ('Unconstrained optimization: first- and second-order conditions', 'Equality constraints and Lagrange multipliers', "Solve a consumer's utility-maximization problem with a Lagrangian and interpret the multiplier."),
   ('Inequality constraints: the Kuhn–Tucker conditions', 'Existence of optima and the extreme value theorem', 'Solve a problem with a corner solution using the Kuhn–Tucker conditions.'),
   ('The implicit function theorem and comparative statics', 'The envelope theorem', "Week 7 midterm; derive the comparative statics of a firm's profit-maximizing choice."),
   ("Homogeneous functions, Euler's theorem and duality", 'Difference and differential equations for economic dynamics', 'Solve a linear difference-equation model and check its stability.'),
   ('Dynamic optimization: discounting and the Bellman equation', 'Fixed-point theorems: Brouwer and Kakutani', 'Compute a fixed point of a supplied map by iteration and explain when one exists.')],
  "Optimization casebook: solve eight economic optimization problems in full (consumer choice with Cobb–Douglas, CES and quasilinear utility; cost minimization; profit maximization; a problem with a corner solution; an intertemporal consumption problem; a comparative-statics exercise with the implicit function theorem), check each answer numerically with a plain-Python optimizer you write (a grid search and Newton's method on the first-order conditions), and write a two-page note on when the first-order conditions are sufficient.")

C('C9', 'Game theory', 'T', ['C6'], ['C5', 'C8'],
  'Learn to model strategic interaction: strategic-form games, dominance and iterated deletion, Nash equilibrium in pure and mixed strategies and its existence, applications to competition and public goods, extensive-form games, backward induction and subgame-perfect equilibrium, bargaining, repeated games and cooperation, games of incomplete information and Bayesian Nash equilibrium, auctions, signaling and perfect Bayesian equilibrium, and an introduction to mechanism design.',
  'Game theory is the language of modern microeconomics, industrial organization, political economy and contract theory.',
  'Finds equilibria of strategic, extensive and Bayesian games by hand and in code, and uses them to analyze competition, bargaining, auctions and signaling.',
  MIT1412,
  [('Strategic-form games and dominance', 'Iterated deletion of dominated strategies and rationalizability', 'Solve supplied games by iterated deletion and explain each step.'),
   ('Nash equilibrium in pure strategies', 'Mixed strategies and the existence of equilibrium', 'Find all Nash equilibria, pure and mixed, of supplied 2 × 2 and 3 × 3 games.'),
   ('Applications: Cournot, Bertrand and public goods', 'Extensive-form games and backward induction', 'Solve a Cournot duopoly and a sequential entry game.'),
   ('Subgame-perfect equilibrium', 'Bargaining: the alternating-offers model', 'Week 7 midterm; find the subgame-perfect equilibrium of a finite bargaining game.'),
   ('Repeated games and the folk theorem', 'Games of incomplete information: Bayesian Nash equilibrium', "Find the discount factors that sustain cooperation in a repeated prisoner's dilemma."),
   ('Auctions: first-price, second-price and revenue equivalence', 'Signaling, perfect Bayesian equilibrium and an introduction to mechanism design', 'Derive the equilibrium bid in a first-price auction with uniformly distributed values.')],
  "Strategy lab: write a plain-Python solver that finds all pure and mixed Nash equilibria of two-player games with up to four strategies each (by support enumeration), use it to check your hand solutions for eight games, model one real strategic situation of your choice (a market, a negotiation or a policy decision) as a game with its equilibria and predictions, and simulate a repeated prisoner's dilemma tournament among five strategies.")

C('C10', 'Econometrics I: regression analysis', 'P', ['C5', 'C3'], ['H14'],
  'Learn the workhorse tools of empirical economics: the simple and multiple linear regression model, ordinary least squares and its properties, hypothesis tests and confidence intervals, omitted variable bias, nonlinear regression functions and interactions, the internal and external validity of regression studies, heteroskedasticity-robust inference, binary dependent variables with linear probability, probit and logit models, and an introduction to instrumental variables, computing everything from scratch in plain Python.',
  'Regression is how economists measure relationships in data, and every empirical paper and policy evaluation relies on it.',
  'Estimates and interprets regressions by hand and in code, tests hypotheses with robust standard errors, and judges whether a regression supports a causal claim.',
  ITER,
  [('Probability and statistics for econometrics', 'Simple linear regression and least squares', 'Compute an OLS fit by hand and in code and interpret the slope.'),
   ('The assumptions of the regression model and the properties of OLS', 'Hypothesis tests and confidence intervals for one coefficient', 'Test a hypothesis about a slope with a heteroskedasticity-robust standard error.'),
   ('Multiple regression and omitted variable bias', 'Joint hypotheses and F-tests', 'Show how adding a control variable changes an estimate and explain why.'),
   ('Nonlinear regression functions: polynomials, logarithms and interactions', 'Assessing studies: internal and external validity', 'Week 7 midterm; interpret a log-linear regression with an interaction.'),
   ('Binary dependent variables: linear probability, probit and logit', 'Maximum likelihood estimation', "Fit a logit model by Newton's method in plain Python and interpret its marginal effects."),
   ('Instrumental variables regression', 'Experiments and quasi-experiments', 'Estimate a two-stage least squares regression and check the strength of the instrument.')],
  'Empirical study: on a synthetic data set generated in the starter code with stated parameters (wages, schooling, experience and an instrument), estimate a sequence of regressions in plain Python with robust standard errors you write from scratch, test hypotheses, add nonlinear terms and interactions, estimate the return to schooling with the instrument, compare every estimate with the known truth, and write a six-page report that states each identifying assumption and judges how credible each causal estimate would be with real data.')

C('C12', 'Econometrics II: panel data, time series and forecasting', 'P', ['C10'], ['C11'],
  'Extend regression to data with structure in time: panel data with fixed and random effects and clustered standard errors, difference-in-differences and event studies with panel data, time series regression and forecasting, autoregressions and distributed lags, dynamic causal effects and HAC standard errors, stationarity, unit roots and cointegration, vector autoregressions and impulse responses, and volatility models, computed in plain Python.',
  'Most economic data follow people, firms or countries over time, and panel and time series methods are how economists measure effects and forecast.',
  'Estimates fixed-effects and difference-in-differences models with appropriate standard errors, builds and evaluates time series forecasts, and tests for unit roots and cointegration.',
  ITER,
  [('Panel data and the fixed-effects estimator', 'Random effects, clustered standard errors and the Hausman test', 'Estimate a fixed-effects model with the within transformation in plain Python.'),
   ('Difference-in-differences with panel data', 'Event studies and staggered adoption', 'Estimate a difference-in-differences effect and check the pre-trends.'),
   ('Time series data: lags, differences and autocorrelation', 'Autoregressions and forecasting', 'Fit an AR(p) model and compare forecasts by out-of-sample error.'),
   ('Distributed lag models and dynamic causal effects', 'HAC standard errors', 'Week 7 midterm; estimate a distributed lag model with HAC standard errors.'),
   ('Stationarity, unit roots and the Dickey–Fuller test', 'Cointegration and error-correction models', 'Test a supplied series for a unit root, simulating the Dickey–Fuller distribution.'),
   ('Vector autoregressions and impulse responses', 'Volatility clustering: ARCH and GARCH', 'Estimate a two-variable VAR and compute its impulse responses.')],
  'Panel and forecasting study: (1) on a synthetic panel of regions generated in the starter code with a known policy effect, estimate the effect with pooled OLS, fixed effects and difference-in-differences, compare with the truth and explain each bias; (2) on a synthetic macroeconomic series with stated parameters, build AR, distributed-lag and VAR forecasts, evaluate them by pseudo-out-of-sample error, and test for a unit root; write a report that ties each method to its assumptions.')

C('C14', 'Industrial organization', 'T', ['C6', 'C9'], ['C10'],
  'Study how firms compete and how markets are organized: market structure, concentration and market power; monopoly and price discrimination; product differentiation; oligopoly models of Cournot, Bertrand and Stackelberg; collusion and cartels; entry and entry deterrence; vertical relationships; advertising, search and switching costs; network effects and platforms; and antitrust policy toward mergers and dominant firms.',
  'Industrial organization explains prices, profits and market power, and it is the economics behind antitrust and regulation.',
  'Solves the standard oligopoly and price-discrimination models, measures concentration and market power, and evaluates mergers and conduct with economic reasoning.',
  MIT14271,
  [('Market structure, concentration and market power', 'Monopoly and deadweight loss', 'Compute HHI and Lerner indices for supplied markets.'),
   ('Price discrimination and two-part tariffs', 'Product differentiation: the Hotelling and logit models', 'Design the profit-maximizing two-part tariff for a supplied demand.'),
   ('Oligopoly: Cournot and Bertrand', 'Stackelberg leadership and capacity', 'Solve the Cournot, Bertrand and Stackelberg equilibria of a supplied market.'),
   ('Collusion, cartels and repeated games', 'Entry, entry deterrence and limit pricing', 'Week 7 midterm; find when collusion is sustainable in a repeated Bertrand game.'),
   ('Vertical relationships: double marginalization and vertical restraints', 'Advertising, search and switching costs', 'Show how vertical integration removes double marginalization in a supplied example.'),
   ('Network effects and two-sided platforms', 'Antitrust: mergers, dominance and remedies', 'Simulate the price effect of a merger in a supplied Cournot market.')],
  'Merger review memo: for a synthetic market with stated demand and costs, compute the pre-merger equilibrium prices, quantities and concentration, simulate the effects of a proposed merger under Cournot and differentiated-Bertrand assumptions in plain Python, test how cost savings change the outcome, and write a five-page memo, in the style of a competition authority, recommending whether to approve, block or condition the merger.')

C('C15', 'Labor economics', 'T', ['C6', 'C10'], ['C11'],
  'Study how labor markets work: labor supply and the participation decision, labor demand and elasticities, competitive equilibrium, monopsony and minimum wages, human capital and the returns to schooling, compensating differentials, discrimination and its measurement, unions, search and unemployment, wage inequality and technological change, and immigration, with attention to the empirical methods that labor economists pioneered.',
  'Most income is earned in labor markets, and labor economics is where many of the tools of empirical economics were built.',
  'Analyzes labor-market policies with supply-and-demand and search models and reads labor-economics evidence critically.',
  MIT1464,
  [('Labor supply: the consumption–leisure choice', 'Participation, taxes and transfers', 'Derive labor supply from a supplied utility function and show the effect of a wage tax.'),
   ('Labor demand and elasticities', 'Competitive equilibrium, monopsony and minimum wages', 'Compare employment under competition and monopsony with and without a minimum wage.'),
   ('Human capital and the returns to schooling', 'Estimating returns to education: ability bias and natural experiments', 'Compute the internal rate of return to a degree and discuss the bias in a supplied regression.'),
   ('Compensating wage differentials', 'Discrimination: theories and measurement', 'Week 7 midterm; decompose a wage gap with the Oaxaca–Blinder method.'),
   ('Unions and bargaining', 'Search, matching and unemployment', 'Solve a simple job-search model for the reservation wage.'),
   ('Wage inequality, skill-biased technical change and automation', 'Immigration and labor markets', 'Analyze how a supplied shift in relative supply and demand changes the skill premium.')],
  'Labor policy brief: pick one policy (a minimum wage increase, an expansion of the earned income tax credit or a job-training program), set out the theory with a model you solve, review three empirical studies and their identification strategies, reproduce one headline calculation in plain Python on synthetic data with stated parameters, and write a six-page brief that presents the main findings and views fairly, makes a recommendation, and is honest about the uncertainty.')

C('C16', 'Public economics', 'T', ['C6', 'C10'], ['C11'],
  'Study what governments do and how well: welfare economics and market failure, externalities and Pigouvian policy, public goods, cost–benefit analysis, social insurance and the trade-off between insurance and incentives, health insurance, unemployment insurance and retirement programs, tax incidence, the efficiency costs of taxation, optimal taxation and redistribution, and public choice.',
  'Public economics evaluates taxes, transfers and regulation, the decisions that shape every economy.',
  'Computes tax incidence and deadweight loss, analyzes externalities and public goods, and evaluates social insurance programs with theory and evidence.',
  MIT1441,
  [('Why study public finance: market failure and redistribution', 'Welfare economics and efficiency', 'Explain with a supplied example when a market outcome is inefficient.'),
   ('Externalities in theory', 'Externality policy: taxes, permits and regulation', 'Compute the Pigouvian tax for a supplied marginal damage function.'),
   ('Public goods and free riding', 'Cost–benefit analysis and the value of a statistical life', 'Find the efficient quantity of a public good from supplied valuations.'),
   ('Social insurance: moral hazard and adverse selection', 'Health insurance, unemployment insurance and retirement programs', 'Week 7 midterm; analyze adverse selection in a supplied insurance market.'),
   ('Tax incidence', 'The efficiency costs of taxation', 'Compute the incidence and deadweight loss of a tax for supplied elasticities.'),
   ('Optimal taxation and redistribution', 'Public choice and fiscal federalism', 'Apply the inverse-elasticity rule to supplied goods.')],
  'Policy evaluation: choose one tax or spending program, model its effects (incidence, deadweight loss and behavioral responses) with stated assumptions, compute the numbers in plain Python, summarize the empirical evidence on its effects, present the main arguments of its supporters and its critics fairly, and write a six-page evaluation.')

C('C17', 'International trade', 'T', ['C6'], ['C7', 'C8'],
  'Study why countries trade and how trade policy works: comparative advantage and the Ricardian model; the specific-factors and Heckscher–Ohlin models and the distribution of gains and losses; increasing returns, monopolistic competition and heterogeneous firms; the gravity model; tariffs, quotas and subsidies; trade agreements and the World Trade Organization; and the political economy of trade and globalization.',
  'Trade links every economy, and trade policy decides who gains and who loses from globalization.',
  'Solves the standard trade models, computes the welfare effects of trade policies, and evaluates trade-policy arguments with theory and evidence.',
  SURANOVIC,
  [('Why countries trade: the Ricardian model', 'Comparative advantage, wages and the gains from trade', 'Find the pattern of trade and the range of world prices in a supplied Ricardian example.'),
   ('The specific-factors model and income distribution', 'The Heckscher–Ohlin model and the Stolper–Samuelson theorem', 'Show who gains and who loses from trade in a supplied specific-factors example.'),
   ('Increasing returns and monopolistic competition', 'Heterogeneous firms and the gains from trade', 'Compute the gains from variety in a supplied monopolistic-competition example.'),
   ('The gravity model of trade', 'Trade costs and the measurement of trade', 'Week 7 midterm; estimate a gravity equation on synthetic data.'),
   ('Tariffs: partial-equilibrium welfare analysis', 'Quotas, subsidies and the large-country case', 'Compute the welfare effects of a tariff for a small and a large country.'),
   ('Trade agreements, the WTO and preferential trade', 'The political economy of trade and globalization', 'Evaluate a supplied trade-policy proposal with the models of this course.')],
  'Trade policy analysis: choose a recent tariff or trade agreement, model its effects in partial equilibrium with stated elasticities (welfare, tariff revenue, consumer and producer surplus and the terms of trade) in plain Python, estimate a gravity equation on a synthetic data set generated in the starter code, review the empirical evidence on the policy, and write a five-page analysis that presents the strongest arguments on each side.')

C('C18', 'Development economics', 'T', ['C6', 'C10'], ['C7', 'C11'],
  'Study why some countries are poor and what can be done: measuring poverty and inequality, growth and development across countries, poverty traps, nutrition and health, education, credit and microfinance, savings, insurance and risk sharing, institutions, property rights and land, governance and corruption, randomized evaluations, and aid and the scaling up of programs that work.',
  "Most of the world's people live in low- and middle-income countries, and development economics asks how to improve their lives with evidence.",
  'Measures poverty and inequality, analyzes development problems with economic models, and reads randomized evaluations critically.',
  MIT1473,
  [('Measuring poverty: poverty lines, headcounts and gaps', 'Inequality: Lorenz curves and the Gini coefficient', 'Compute the headcount ratio, the poverty gap and the Gini coefficient for supplied incomes.'),
   ('Growth and development across countries', 'Poverty traps: theory and evidence', 'Analyze when a supplied model has a poverty trap.'),
   ('Nutrition, health and productivity', 'Education: returns, quality and incentives', 'Interpret a randomized evaluation of a health or education program.'),
   ('Credit markets and microfinance', 'Savings, insurance and risk sharing', 'Week 7 midterm; explain credit rationing with a supplied model of asymmetric information.'),
   ('Institutions, property rights and land', 'Governance, corruption and the state', 'Evaluate evidence on the effect of institutions on income.'),
   ('Randomized evaluations: design, power and external validity', 'Aid, policy and scaling up what works', 'Compute the sample size needed for a supplied randomized evaluation.')],
  'Evaluation plan: design a randomized evaluation of a development program of your choice (the intervention, outcomes, unit of randomization, sample size from a power calculation in plain Python, threats to validity and ethics), analyze a synthetic data set from a similar program generated in the starter code, and write a six-page pre-analysis plan and results memo.')

C('C19', 'Economic history', 'T', ['H16'], ['C7', 'C10'],
  'Study how the modern economy came to be: measuring living standards in the past, the Malthusian economy before 1800, the Industrial Revolution and the debate over why it began in Britain, the great divergence, the first globalization, the gold standard and the Great Depression, the postwar boom and the end of Bretton Woods, the rise of East Asia, institutions and colonialism, and the economic history of the United States, and how economists use history as evidence.',
  'Economic history shows how growth, crises and institutions actually unfolded, and it tests economic theories against centuries of evidence.',
  'Explains the main episodes of economic history, computes growth rates and compares living standards across time, and weighs competing explanations against the evidence.',
  CORE,
  [('Measuring the past: GDP, real wages and living standards', 'The Malthusian economy before 1800', 'Compute compound growth rates and doubling times for supplied historical series.'),
   ('The Industrial Revolution: what happened', 'Why Britain? Competing explanations', 'Compare two explanations of the Industrial Revolution and the evidence for each.'),
   ('The great divergence and the spread of industrialization', 'The first globalization, 1870–1914', 'Analyze price convergence in supplied trade data.'),
   ('The gold standard and the interwar economy', 'The Great Depression: causes and policy', 'Week 7 midterm; explain how the gold standard transmitted the Depression.'),
   ('The postwar boom and the end of Bretton Woods', "The rise of East Asia and China's growth", 'Compare the growth paths of supplied economies.'),
   ('Institutions, colonialism and long-run development', 'The economic history of the United States', 'Evaluate a natural-experiment study in economic history.')],
  'Historical data study: assemble long-run series for two economies from public sources you cite (output per person, real wages or population), compute and compare growth rates across periods in plain Python, and write a six-page essay that explains one turning point (an industrialization, a depression or a takeoff) by weighing at least two competing explanations against the evidence.')

C('C20', 'Behavioral and experimental economics', 'T', ['C6'], ['C9', 'C5'],
  'Study how real people depart from the standard model and how economists test it: experimental methods; expected utility and its violations; prospect theory, loss aversion and the endowment effect; present bias, procrastination and commitment; social preferences in ultimatum, dictator and public-goods games; beliefs, overconfidence and limited attention; behavioral game theory; and the policy uses of behavioral economics, from defaults to nudges, and their limits.',
  'Behavioral economics improves predictions where the standard model fails, and experiments are how economists test theories under control.',
  'Models choices with reference dependence, present bias and social preferences, designs simple experiments, and judges when behavioral policies help.',
  MIT1413,
  [('The standard model and its assumptions', 'Experimental economics: design, incentives and replication', 'Design an incentive-compatible experiment for a supplied question.'),
   ('Choice under risk: expected utility and its violations', 'Prospect theory and loss aversion', 'Compute prospect-theory values of supplied lotteries.'),
   ('Reference dependence and the endowment effect', 'Time preferences: exponential and present-biased discounting', 'Show how present bias produces procrastination in a supplied example.'),
   ('Commitment devices and sophistication', 'Social preferences: altruism, fairness and reciprocity', 'Week 7 midterm; predict behavior in ultimatum and dictator games with inequity aversion.'),
   ('Beliefs, overconfidence and biased learning', 'Limited attention and heuristics', 'Analyze a supplied market with inattentive consumers.'),
   ('Behavioral game theory: level-k reasoning and quantal response', 'Policy: defaults, nudges and their limits', 'Evaluate a supplied default-enrollment policy with evidence.')],
  'Experiment report: design and pre-register an experiment on one behavioral question (loss aversion, present bias or fairness), write the instructions and the payment scheme, simulate data from a stated behavioral model in plain Python, run the planned analysis with a power calculation, and write a five-page report that discusses replication and external validity.',
  elective=True)

C('C21', 'Environmental and natural resource economics', 'T', ['C6'], ['C16', 'C10'],
  'Study the economics of the environment and natural resources: externalities and the Coase theorem; efficient pollution; standards, taxes and cap-and-trade; prices versus quantities under uncertainty; valuing the environment; cost–benefit analysis and discounting; climate change, the social cost of carbon and integrated assessment; nonrenewable resources and the Hotelling rule; fisheries and forests; energy markets; and international environmental agreements.',
  'Environmental problems are market failures on a global scale, and economics designs the policies that address them at least cost.',
  'Compares environmental policy instruments, computes efficient pollution and extraction paths, and evaluates climate policy with explicit assumptions about discounting and uncertainty.',
  MIT1442,
  [('Externalities, property rights and the Coase theorem', 'Efficient pollution: marginal damage and marginal abatement cost', 'Find the efficient level of pollution for supplied cost and damage functions.'),
   ('Command-and-control and market-based instruments', 'Cap-and-trade and permit markets', 'Show that a permit market equalizes marginal abatement costs across firms.'),
   ('Prices versus quantities under uncertainty', 'Valuing the environment: revealed and stated preference', 'Apply the Weitzman rule to a supplied pollution problem.'),
   ('Cost–benefit analysis and discounting', 'Climate change: damages, the social cost of carbon and integrated assessment', 'Week 7 midterm; compute the present value of damages under different discount rates.'),
   ('Nonrenewable resources and the Hotelling rule', 'Renewable resources: fisheries and forests', 'Compute a Hotelling extraction path for a supplied resource.'),
   ('Energy markets and the energy transition', 'International environmental agreements', 'Analyze free riding in a supplied climate-agreement game.')],
  'Climate policy model: build a small integrated model in plain Python (emissions, temperature and damages with stated parameters), compute the optimal carbon tax path under two discount rates, compare a carbon tax with cap-and-trade under uncertainty, and write a five-page memo that states each assumption and presents the main views on discounting fairly.',
  elective=True)

C('C22', 'Health economics', 'T', ['C6', 'C10'], ['C11', 'C16'],
  'Study the economics of health and health care: the demand for health and the determinants of health; the demand for medical care; health insurance, risk and moral hazard; adverse selection and insurance markets; employer-provided insurance and mandates; physicians, hospitals and provider incentives; pharmaceutical innovation and pricing; public insurance such as Medicare and Medicaid; cost-effectiveness analysis; health behaviors and their regulation; and international comparisons of health systems.',
  "Health care is one of the largest parts of every rich country's economy, and health economics brings evidence to its hardest choices.",
  'Analyzes insurance markets, provider incentives and health policies with economic models, and evaluates health programs with cost-effectiveness analysis and causal evidence.',
  EVANS,
  [('The demand for health', 'Determinants of health and the health production function', 'Interpret evidence on a supplied determinant of health.'),
   ('The demand for medical care and its price elasticity', 'Health insurance: risk, expected utility and moral hazard', 'Compute the willingness to pay for insurance from a supplied utility function.'),
   ('Adverse selection and insurance markets', 'Employer-provided insurance and mandates', 'Show how a supplied insurance market can unravel through adverse selection.'),
   ('Physicians, hospitals and provider incentives', 'Pharmaceutical innovation, patents and pricing', 'Week 7 midterm; compare fee-for-service and capitation incentives in a supplied model.'),
   ('Public insurance: Medicare and Medicaid', 'Cost-effectiveness analysis and QALYs', 'Compute incremental cost-effectiveness ratios for supplied treatments.'),
   ('Health behaviors: smoking, obesity and Pigouvian taxes', 'Health systems compared', 'Evaluate a supplied health-behavior tax with evidence.')],
  'Health policy evaluation: choose one health policy (a coverage expansion, a tax on an unhealthy product or a payment reform), model its expected effects, carry out a cost-effectiveness analysis with stated assumptions and a sensitivity analysis in plain Python, review the causal evidence, and write a six-page evaluation that presents the main views fairly.',
  elective=True)

# ---------------- graduate study and qualifying exams ----------------
C('P1', 'Microeconomic theory I: choice, consumers, producers and general equilibrium', 'T', ['C6', 'C8', 'C13'], ['C9'],
  'Learn first-year PhD microeconomics: preferences, utility and choice; revealed preference; consumer theory with duality, the Slutsky equation and integrability; welfare change and aggregation; producer theory with profit and cost functions; partial equilibrium; exchange economies and Walrasian equilibrium; existence; the first and second welfare theorems; and equilibrium with production.',
  'Consumer, producer and general equilibrium theory are the core of graduate microeconomics and of every PhD qualifying exam.',
  'Proves the standard results of consumer, producer and general equilibrium theory and solves qualifying-exam problems on them.',
  MMT,
  [('Preferences, utility and representation', 'Choice functions and revealed preference', 'Prove that a supplied preference relation has, or lacks, a continuous utility representation.'),
   ('The consumer problem: Walrasian demand and indirect utility', 'Expenditure minimization, duality and the Slutsky equation', 'Derive Hicksian and Walrasian demands for a supplied utility function and verify the Slutsky equation.'),
   ('Integrability, welfare change and aggregation', 'Producer theory: technology, profit and cost functions', "Prove Hotelling's lemma and Shephard's lemma."),
   ('Partial equilibrium and welfare', 'Exchange economies and the Edgeworth box', 'Week 7 midterm; find the contract curve and the Walrasian equilibrium of a supplied exchange economy.'),
   ('The existence of Walrasian equilibrium', 'The first and second welfare theorems', 'Prove the first welfare theorem and give a counterexample when one of its hypotheses fails.'),
   ('Equilibrium with production and the core', 'Uniqueness and stability of equilibrium', 'Compute the equilibrium of a supplied economy with production.')],
  'Qualifying-exam dossier in microeconomic theory I: write complete solutions to twenty exam-style problems, prove the Slutsky equation, Shephard\'s lemma and the first welfare theorem in full, compute the Walrasian equilibria of three economies in plain Python by a tâtonnement process and verify them analytically, and write a short survey of where the theory\'s assumptions fail.')

C('P2', 'Microeconomic theory II: uncertainty, games, information and mechanism design', 'T', ['P1', 'C9'], ['C5'],
  'Complete the first-year microeconomics core: choice under uncertainty and expected utility, risk aversion and stochastic dominance, strategic and extensive games at graduate depth, Bayesian games and perfect Bayesian equilibrium, signaling, adverse selection and screening, moral hazard and principal–agent contracts, mechanism design and the revelation principle, auctions, implementation and impossibility results, and matching.',
  'Information and incentives are the second half of graduate microeconomics and of the qualifying exam.',
  'Solves graduate problems on uncertainty, games, contracts and mechanism design, and proves the standard results.',
  MMT,
  [('Expected utility: axioms and representation', 'Risk aversion, certainty equivalents and stochastic dominance', 'Compare the risk attitudes of supplied utility functions with Arrow–Pratt measures.'),
   ('Strategic games: Nash equilibrium, existence and refinements', 'Extensive games: subgame perfection and sequential rationality', 'Find all the equilibria of a supplied extensive game and their refinements.'),
   ('Bayesian games and Bayesian Nash equilibrium', 'Perfect Bayesian equilibrium and signaling', 'Find the separating and pooling equilibria of a supplied signaling game.'),
   ('Adverse selection and screening', 'Moral hazard and the principal–agent problem', 'Week 7 midterm; solve a two-type screening problem.'),
   ('Mechanism design and the revelation principle', 'Auctions and revenue equivalence', 'Derive the optimal auction for a supplied value distribution.'),
   ('Implementation: VCG mechanisms and impossibility results', 'Matching: stable matching and deferred acceptance', 'Run deferred acceptance on a supplied market and prove that the result is stable.')],
  'Qualifying-exam dossier in microeconomic theory II: write complete solutions to twenty exam-style problems, prove revenue equivalence and the stability of deferred acceptance in full, implement deferred acceptance and a first-price auction simulation in plain Python, and write a short note on a recent application of mechanism design.')

C('P3', 'Macroeconomic theory I: dynamic programming, growth and business cycles', 'P', ['C7', 'C8'], ['C13', 'H14'],
  'Learn first-year PhD macroeconomics with computation: the Solow model; dynamic programming, the Bellman equation and value function iteration; contraction mappings; the Ramsey–Cass–Koopmans growth model; overlapping generations; optimal growth under uncertainty; consumption and saving, the permanent income hypothesis and precautionary saving; asset pricing with the Lucas tree; recursive competitive equilibrium; and real business cycle models, solving every model in plain Python.',
  'Dynamic models are how modern macroeconomics explains growth, saving and fluctuations, and the first-year sequence is built on them.',
  'Formulates macroeconomic models recursively, solves them by value function iteration and other methods in code, and analyzes their equilibria.',
  QE,
  [('Difference equations and the Solow model', 'Dynamic programming and the Bellman equation', 'Solve a supplied cake-eating problem by value function iteration.'),
   ('Contraction mappings and the properties of value functions', 'The Ramsey–Cass–Koopmans growth model', 'Compute the steady state and the saddle path of a supplied growth model.'),
   ('Overlapping generations models', 'Optimal growth under uncertainty', 'Solve a two-period overlapping generations model for its steady state.'),
   ('Consumption and saving: the permanent income hypothesis', 'Precautionary saving and borrowing constraints', 'Week 7 midterm; solve a consumption problem with a borrowing limit numerically.'),
   ('Asset pricing: the Lucas tree and stochastic discount factors', 'Recursive competitive equilibrium', 'Price a supplied Lucas-tree asset.'),
   ('Real business cycle models: calibration and simulation', 'Evaluating business cycle models against data', 'Simulate a supplied real business cycle model and compute its moments.')],
  'Computational macroeconomics dossier: solve the stochastic neoclassical growth model by value function iteration in plain Python (with a stated grid and tolerance), compute its policy functions, simulate time series and business-cycle moments, compare them with a log-linear approximation, and write complete solutions to fifteen qualifying-exam-style problems.')

C('P4', 'Macroeconomic theory II: money, frictions and heterogeneity', 'P', ['P3'], ['C12'],
  'Complete the first-year macroeconomics core: money, inflation and the quantity theory; optimal monetary policy; nominal rigidities and the New Keynesian model; Taylor rules and determinacy; fiscal policy, government debt and Ricardian equivalence; search and matching in the labor market; incomplete markets and heterogeneous agents; wealth inequality; financial frictions and crises; and open-economy macroeconomics and current policy debates.',
  'Monetary policy, unemployment and inequality are central questions of macroeconomics, and modern models answer them with frictions and heterogeneity.',
  'Solves and analyzes New Keynesian, search and heterogeneous-agent models and applies them to policy questions.',
  QEA,
  [('Money, inflation and the quantity theory', 'Optimal monetary policy and the Friedman rule', 'Compute seigniorage and inflation in a supplied money-demand model.'),
   ('Nominal rigidities and the New Keynesian model', 'Taylor rules and determinacy', 'Check the Taylor principle for determinacy in a supplied model.'),
   ('Fiscal policy, government debt and Ricardian equivalence', 'Debt sustainability and the fiscal theory of the price level', 'Compute the primary surplus that stabilizes supplied debt dynamics.'),
   ('Search and matching: the Diamond–Mortensen–Pissarides model', 'Unemployment dynamics and the volatility puzzle', 'Week 7 midterm; solve a supplied search model for steady-state unemployment.'),
   ('Incomplete markets and the Aiyagari model', 'Wealth inequality in heterogeneous-agent models', 'Compute the stationary wealth distribution of a supplied income-fluctuation problem.'),
   ('Financial frictions and crises', 'Open-economy macroeconomics and current policy debates', 'Analyze a supplied model of a credit-constrained economy.')],
  'Policy modeling dossier: solve a three-equation New Keynesian model under two policy rules and compute impulse responses in plain Python, solve a search-and-matching model and an Aiyagari model with stated grids, write complete solutions to fifteen qualifying-exam-style problems, and write a short essay on one current macroeconomic policy debate that presents the main positions fairly.')

C('P5', 'Econometric theory I: estimation, asymptotics and least squares', 'P', ['C10', 'C5', 'C3'], ['C13'],
  'Learn the statistical theory behind econometrics at the first-year PhD level: distributions, moments and conditioning; estimators and their bias, variance and mean squared error; the method of moments and maximum likelihood; laws of large numbers and central limit theorems; the delta method; Wald, likelihood ratio and score tests; the linear regression model in matrix form; the finite-sample and asymptotic theory of least squares; robust and clustered inference; the bootstrap; and generalized least squares.',
  'Econometric theory explains when estimators work and how to measure uncertainty, and every empirical economist relies on it.',
  'Derives the properties of estimators and tests, proves the asymptotic theory of least squares, and checks it by simulation.',
  MIT14381,
  [('Probability review: distributions, moments and conditioning', 'Estimators: bias, variance and mean squared error', 'Derive the bias and variance of supplied estimators.'),
   ('The method of moments and maximum likelihood', 'Laws of large numbers and central limit theorems', 'Prove the consistency of a supplied estimator and check it by simulation.'),
   ('The delta method and asymptotic normality', 'Hypothesis tests: Wald, likelihood ratio and score', 'Compute the three tests for a supplied problem and compare them.'),
   ('The linear regression model in matrix form', 'Finite-sample properties of least squares and the Gauss–Markov theorem', 'Week 7 midterm; prove the Gauss–Markov theorem.'),
   ('The asymptotic theory of least squares', 'Heteroskedasticity-robust and clustered inference', 'Show by Monte Carlo simulation that robust standard errors are consistent where classical ones fail.'),
   ('The bootstrap', 'Generalized least squares and restricted estimation', 'Bootstrap a confidence interval and compare it with the asymptotic one.')],
  'Theory and simulation dossier: write complete solutions to twenty qualifying-exam-style problems, prove the consistency and asymptotic normality of least squares under stated conditions, and run a Monte Carlo study in plain Python that compares the coverage of classical, robust and bootstrap confidence intervals under three error designs, with a written report.')

C('P6', 'Econometric theory II: instruments, GMM, likelihood, panel data and time series', 'P', ['P5'], ['C11', 'C12'],
  'Complete the first-year econometrics core: endogeneity and instrumental variables; two-stage least squares and its asymptotics; weak and many instruments; the generalized method of moments, efficient weighting and the J test; maximum likelihood theory and limited dependent variable models; panel data estimators and dynamic panels; stationary time series, ARMA processes and asymptotics for dependent data with HAC estimation; unit roots and cointegration; and an introduction to high-dimensional regression and double machine learning.',
  'Instrumental variables, GMM, likelihood, panel and time series methods are the core tools of graduate econometrics.',
  'Derives and applies IV, GMM, likelihood, panel and time series estimators with correct inference, and diagnoses weak instruments and dependence.',
  MIT14382,
  [('Endogeneity and instrumental variables', 'Two-stage least squares and its asymptotics', 'Derive the asymptotic distribution of two-stage least squares.'),
   ('Weak instruments and many instruments', 'The generalized method of moments: efficiency and the J test', 'Show by simulation how weak instruments bias two-stage least squares.'),
   ('Maximum likelihood theory: consistency and efficiency', 'Limited dependent variables: probit, logit and Tobit', 'Derive the score and the information matrix of the probit model.'),
   ('Panel data: fixed effects, random effects and first differences', 'Dynamic panels and the Arellano–Bond estimator', 'Week 7 midterm; prove that the within estimator is unbiased under strict exogeneity.'),
   ('Stationary time series: ARMA processes and ergodicity', 'Asymptotics for dependent data and HAC estimation', 'Compute the autocovariances of a supplied ARMA process.'),
   ('Unit roots and cointegration', 'High-dimensional regression and double machine learning', 'Simulate the Dickey–Fuller distribution and compare it with the normal.')],
  'Theory and simulation dossier: write complete solutions to twenty qualifying-exam-style problems, prove the consistency and asymptotic normality of GMM under stated conditions, and run Monte Carlo studies in plain Python of weak-instrument bias, the bias of fixed effects in dynamic panels and spurious regression with unit roots, with a written report.')

C('P7', 'Research apprenticeship and qualifying exams', 'E', ['P1', 'P3', 'P5'], ['P2', 'P4', 'P6'],
  'Complete the first milestones of a research career in economics: prepare systematically for written qualifying exams in microeconomics, macroeconomics and econometrics, read and referee research papers, replicate a published result with public data and code, find a research question, write a research proposal with a credible identification strategy, present it, and plan an application to PhD programs or research positions.',
  'Qualifying exams test the core this curriculum has built, and reading, replicating and proposing research are how economists begin.',
  'Passes timed mock qualifying exams in the core, replicates a published result, and writes and presents a credible research proposal.',
  AEA,
  [('How qualifying exams work and how to prepare', 'Building a study plan and a problem bank', "Write a twelve-week study plan for your program's qualifying exams."),
   ('Qualifying exam review: microeconomics', 'Qualifying exam review: macroeconomics', 'Take a timed mock exam in microeconomics and grade it with a rubric.'),
   ('Qualifying exam review: econometrics', 'Reading and refereeing a research paper', 'Write a referee report on a published paper.'),
   ('Replication: data, code and transparency', 'Finding a research question', 'Week 7 midterm; replicate the main table of a paper with public data and code.'),
   ('Writing a research proposal: question, contribution and identification', 'Data sources and research ethics', 'Draft a research proposal.'),
   ('Presenting research', 'Applying to PhD programs and research positions', 'Give a recorded twenty-minute presentation of your proposal.')],
  'Replication and research proposal: replicate the main result of a published empirical paper whose data and code are public, write an eight- to twelve-page research proposal that extends it with a clear question, contribution and identification strategy, give a recorded twenty-minute presentation, and pass a final mock qualifying exam across microeconomics, macroeconomics and econometrics.')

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
