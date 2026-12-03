# Electrical and Computer Engineering Learning Foundation

**Open the school:** https://cbaird26.github.io/learning-foundation/electrical-and-computer-engineering/

A Khan Academy-style self-study school: 73 courses in five stages, from kindergarten through a complete college degree in
electrical and computer engineering to the NCEES FE exam and the three PE electrical and computer exams. The stages are
elementary, middle and high school (with computational thinking and Python from the start, and a high-school course in
electricity and electronics), the engineering degree, and professional licensure. The degree covers calculus II,
vector calculus, linear algebra, differential equations, probability and calculus-based physics; programming, discrete
mathematics, data structures, computer organization, C and computer networks; DC and AC circuit analysis, digital logic
design, signals and systems, electronics, analog integrated circuits, electromagnetics and transmission lines, embedded
systems, a measurement laboratory, control systems, communication systems, and electric machines and power electronics;
engineering economics, ethics and professional practice, and a capstone design project; with digital signal processing,
power systems analysis, operating systems and computer security as electives. The licensure stage reviews the FE
Electrical and Computer exam and the PE Power; Electronics, Controls and Communications; and Computer Engineering exams,
with a course on electrical codes, standards and safety.

Each course has 12 weekly lessons (an article, worked examples, common mistakes, and auto-graded practice and quiz
questions), a week 13–14 project with a review guide, and a cumulative final exam. Skills move through mastery levels
with unit quizzes, a midterm and course challenges, and missed questions go into an error log that brings back a
parallel problem 48 hours later.

## Circuits in words, answers in numbers

The page shows no pictures, so every circuit is written as a netlist (each part, the two nodes it connects and its
value), and waveforms, Bode plots, timing diagrams and state machines are given as equations and tables. The page grades
what a computer can check: numbers with units, complex phasors typed as `a+bj`, expressions, choices and code. For every
derivation, design or written analysis, it shows a complete model answer and a rubric, so you can compare your work line
by line and mark it yourself.

## Python in the page

Many courses include Python exercises that run real Python in the browser, with nothing to install: the page includes
Brython, which follows Python 3.14, with CPython's own json package. Press Run to try code and Check to grade it against
the exercise's tests; a program that runs too long is stopped after a few seconds. Lesson code that runs here has a "Try
it" button, and the Python tab is a scratchpad. The browser's Python has the whole language, complex numbers and most of
the standard library, but not threads, networking, the cmath module or third-party packages such as NumPy and SciPy, so
the exercises build each tool from scratch in plain Python on small data: nodal-analysis solvers, phasor and frequency-
response calculations, convolutions, DFTs and filters, logic and state-machine simulations, register and bit-field
operations, control loops stepped in time, bit-error-rate simulations and power-flow iterations. Projects are done on
your own computer, where those libraries and a free circuit simulator are available. Your code is never uploaded.

## Safety

Every hands-on activity uses batteries or a listed plug-in DC adapter at 12 volts or less, with current limited by the
circuit, or a free circuit simulator. Nothing here asks you to open, modify or measure mains-powered equipment or
building wiring; power systems, machines, power electronics at line voltage and electrical codes are taught through
calculation and simulation. Work on energized equipment is for qualified, trained persons following their employer's
procedures and the applicable standards.

## Using it

Open the site in any modern browser. The whole school is one self-contained page (`index.html`), so you can also save
the page and use it offline.

Progress and the error log are kept only in your own browser and are never uploaded. Keep using the same browser and do
not clear its site data; another browser or device starts fresh. The Tutor button prepares a prompt you can copy into a
chat with Claude.

## Accuracy and fairness

Every course was written and then independently reviewed. Every numeric and typed answer was checked against an
independent computation, every derivation and design was checked step by step, every Python exercise's model solution
was run against its tests both in standard Python and in the browser's Python, and every "what does this print?" answer
was produced by running the program. Electrical codes and standards (the NEC, the NESC, NFPA 70E) are described in
general terms and never reproduced: always use the edition your jurisdiction adopts. The exam-review courses use original
problems in the style of the exams; NCEES exams, specifications and licensure rules change, so check ncees.org and your
state licensing board before you rely on any detail. On questions of policy and values, such as energy sources, privacy
and automation, the lessons present the main views fairly and do not tell learners what to believe. Prices and rates in
exercises are illustrative. Self-study scores do not award credit, degrees, licenses or any credential, and they do not
count toward licensure.

Third-party software in the page: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
