# Actuarial Science Learning Foundation

**Open the school:** https://cbaird26.github.io/learning-foundation/actuarial-science/

A Khan Academy-style self-study school: 66 courses in six stages, from kindergarten through an undergraduate degree in
actuarial science to every exam of the Society of Actuaries' ASA (Associate of the Society of Actuaries). The stages
are elementary, middle and high school (math through calculus I and statistics, reading and writing, science, history,
programming in Python, money math, financial literacy, personal finance and economics); the actuarial science degree (introduction to actuarial science, calculus II,
multivariable calculus, linear algebra, probability for risk and insurance, mathematical statistics, the theory of
interest, microeconomics, macroeconomics, financial accounting, corporate finance, derivatives, data science and
actuarial modeling in Python, with investments and risk management as electives), which covers Exams P and FM and the
three VEE subjects (economics, accounting and finance, and mathematical statistics); the ASA exams (long-term and
short-term actuarial mathematics for Exam FAM, statistics for risk modeling for Exam SRM, predictive analytics for Exam
PA, advanced long-term and advanced short-term actuarial mathematics for ALTAM and ASTAM, advanced topics in predictive
analytics for the ATPA assessment, and actuarial practice and professionalism); and six exam reviews (Exams P, FM, FAM,
SRM and PA, and the written-answer exams ALTAM and ASTAM).

Each course has 12 weekly lessons (an article, worked examples, common mistakes, and auto-graded practice and quiz
questions), a week 13–14 project with a review guide, and a cumulative final exam. Skills move through mastery levels
with unit quizzes, a midterm and course challenges, and missed questions go into an error log that brings back a
parallel problem 48 hours later. The exam reviews add timed sets and full-length practice exams in the style of each
exam, with complete worked solutions and a note on the fastest method.

## Fresh exam-style problems

Probability for risk and insurance, the theory of interest, and long-term and short-term actuarial mathematics give a
fresh, computer-generated problem in every practice session, at the level of Exams P, FM and FAM by the end of each
lesson: probability and insurance payments, annuities, loans, bonds, yields, duration and immunization, survival
models, insurance and annuity values from the Standard Ultimate Life Table, premiums and policy values, coverage
modifications, aggregate losses, estimation, credibility, pricing, reserving and option pricing. Every problem states
its assumptions, gives the table values a hand computation needs, and comes with hints and a worked solution; the
multiple-choice problems take their wrong choices from the errors candidates really make.

## Interest and annuity tools

Calculators that show their work: time value of money (solve for any one of the present value, payment, future value,
term or rate, with annuities-immediate and annuities-due), loan amortization (the schedule, and the outstanding balance
by the prospective and retrospective methods), bonds (price, premium or discount, book values and the price-yield
curve), yields and the term structure (spot and forward rates, present values and the yield to maturity), and duration,
convexity and immunization (Macaulay and modified duration, convexity, Redington's conditions and cash-flow matching).
Each result has its formula, a chart, its numbers in a table, and can be copied as Python to reproduce it.

## Life table and loss explorers

The life table explorer builds a mortality table from Makeham's law (the Standard Ultimate Life Table's parameters by
default) and shows survival curves, the force of mortality, life expectancy, insurance and annuity values, premiums and
policy values as you change the age, term, interest rate and parameters. The loss explorer takes a severity
distribution (exponential, gamma, Pareto, lognormal or Weibull) and a coverage (an ordinary or franchise deductible, a
maximum covered loss, coinsurance and inflation) and shows the expected payment per loss and per payment, the loss
elimination ratio, value at risk and tail value at risk, and the aggregate loss distribution by Panjer's recursion with
stop-loss premiums.

## Actuarial models in Python

Modeling, statistics and predictive analytics lessons run real Python in your browser with no installation. A built-in
module, `actuarial`, provides what the courses need: interest and annuity functions, loans, bonds, durations and spot
and forward rates; life tables, mortality laws, insurance and annuity values (including m-thly and continuous ones),
select mortality and joint lives; severity and frequency distributions, coverage modifications, aggregate losses,
Panjer's recursion and stop-loss premiums; credibility; the chain-ladder and Bornhuetter-Ferguson methods; option
pricing by the binomial model and Black-Scholes; and regression, ridge and lasso, nearest neighbors, principal
components, clustering and time series helpers. Two statistics modules (`psystats` and `phstats`) add the standard
distributions and generalized linear models.

## Using it

Open the site in any modern browser. The whole school is one self-contained page (`index.html`), so you can also save
the page and use it offline.

Progress, the error log and your tool and explorer settings are kept only in your own browser and are never uploaded.
Keep using the same browser and do not clear its site data; another browser or device starts fresh. The Tutor button
prepares a prompt you can copy into a chat with Claude.

## Accuracy, honesty and safety

Every course was written and then independently reviewed. Every present value, annuity, loan and bond value, life table
function, premium, policy value, loss model quantity, estimate and model output was recomputed, and every case was
checked so that its exhibits support each question and each question has one defensible answer. Facts about the exams
and the ASA requirements are as the Society of Actuaries published them in late 2026; the SOA is studying changes to
the ASA pathway, so check its current pages before you plan your exams. Facts that change, such as tax rules,
contribution limits, Social Security projections and insurance regulations, are taught as principles with a pointer to
the current official source.

The exam reviews are original study material. They are not affiliated with or endorsed by the Society of Actuaries
(SOA), the Casualty Actuarial Society (CAS) or any university, and they use no released exam questions or commercial
study-manual problems. Self-study scores do not award credit, VEE credit, exam credit or any credential.

This is education, not financial, investment, insurance, tax or legal advice. Every person, company, policy, plan and
data set in the practice, the tools and the explorers is invented for learning. On contested questions (rating factors
and fairness in insurance, Social Security and pension reform, health insurance policy), the lessons present the main
views fairly and do not tell learners what to believe. Lessons on mortality and life insurance treat death and illness
factually; if you are struggling, in the United States you can call or text 988 (the Suicide and Crisis Lifeline).

Third-party software in the page: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
