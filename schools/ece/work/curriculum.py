"""The Electrical and Computer Engineering Learning Foundation curriculum: kindergarten through a college degree in
electrical and computer engineering to the NCEES FE exam and the three PE electrical and computer exams.
K-12 is shared with the Coding Learning Foundation (computational thinking and Python from the start), with one new
high-school course in electricity and electronics; calculus, linear algebra, differential equations and probability
come from the Mathematics Learning Foundation, calculus-based physics from the physics pathway, and programming,
discrete mathematics, data structures, computer organization, C, networks, operating systems and security from the
Coding Learning Foundation (same lessons, renumbered). Writes work/courses_raw.json (writer-facing) and
work/meta.json (site-facing extras)."""
import json, copy

ROOT = '/home/claude/ece'
KIT = '/home/claude/learning-foundation-kit/schools'
SRC = {s: {c['code']: c for c in json.load(open(f'{KIT}/{s}/work/courses_raw.json'))} for s in ('code', 'math', 'toe')}

STAGES = [
    ('K', 'Elementary school (K–5)', 'Numbers, reading and writing, science and the world around us, and first steps in computational thinking and programming, learned with a grown-up close by.'),
    ('J', 'Middle school (6–8)', 'Ratios to algebra, reading and writing, the sciences (including first circuits), history, programming in Python, and how computers and the internet work.'),
    ('H', 'High school (9–12)', 'Algebra through calculus and statistics, physics and the other sciences, English and history, Python with data and objects, and a first course in electricity and electronics.'),
    ('C', 'College degree in electrical and computer engineering', 'Calculus, differential equations, linear algebra, probability and calculus-based physics; programming, data structures, computer organization, C and networks; circuits, digital logic, signals and systems, electronics, electromagnetics, embedded systems, measurement, control, communications, machines and power electronics; engineering economics and ethics; and a capstone design project, with signal processing, power systems, operating systems and computer security as electives.'),
    ('P', 'Professional licensure: the FE and PE exams', 'Review for the NCEES Fundamentals of Engineering exam and the three PE electrical and computer exams (Power; Electronics, Controls and Communications; Computer Engineering), with electrical codes, standards and safety.'),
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


# ---------------- reused courses: (source school, old code) -> new code, with an engineering reason ----------------
REUSE = [
    ('code', 'K1', 'K1', 'Counting and number sense are where every measurement begins.'),
    ('code', 'K2', 'K2', 'Place value, multiplication and fractions are the arithmetic of every circuit calculation.'),
    ('code', 'K3', 'K3', 'Multi-digit operations, fractions and decimals complete the arithmetic every later course uses.'),
    ('code', 'K4', 'K4', 'Reading opens every book, manual and word problem.'),
    ('code', 'K5', 'K5', 'Clear reading and writing let you follow instructions and explain what you built.'),
    ('code', 'K6', 'K6', 'Explaining your reasons in writing is the first step toward engineering reports.'),
    ('code', 'K7', 'K7', 'Science gives you things to observe, measure and compare.'),
    ('code', 'K8', 'K8', 'Matter, energy and simple circuits are the first physics an engineer meets.'),
    ('code', 'K9', 'K9', 'Communities and how people live and work show what engineering is for.'),
    ('code', 'K10', 'K10', 'Instructions, patterns and algorithms are how engineers think about machines.'),
    ('code', 'K11', 'K11', 'First programs show you that a machine does exactly what it is told.'),
    ('code', 'J1', 'J1', 'Ratios, rates and rational numbers are the language of measurement and scaling.'),
    ('code', 'J2', 'J2', 'Proportions and equations are how every circuit law is used.'),
    ('code', 'J3', 'J3', 'Functions and graphs are how engineers describe signals and responses.'),
    ('code', 'J4', 'J4', 'Close reading and clear writing help you read datasheets and explain designs.'),
    ('code', 'J5', 'J5', 'Life science shows the systems, signals and feedback that engineering imitates.'),
    ('code', 'J6', 'J6', 'Physical science introduces energy, motion and electricity, the subject of this school.'),
    ('code', 'J7', 'J7', "Earth and space science explains the energy resources and environment an engineer's work affects."),
    ('code', 'J8', 'J8', 'History and geography show how technology changed how people live.'),
    ('code', 'J9', 'J9', 'Variables, decisions, loops and functions in Python let you compute and simulate.'),
    ('code', 'J10', 'J10', 'Bits, logic, networks and how computers work are the foundations of computer engineering.'),
    ('code', 'H1', 'H1', 'Algebra and functions are the language of every engineering model.'),
    ('code', 'H2', 'H2', 'Geometry trains the careful step-by-step reasoning that design and proof need.'),
    ('code', 'H3', 'H3', 'Trigonometry and vectors are the mathematics of AC circuits, waves and fields.'),
    ('code', 'H4', 'H4', 'Precalculus completes the exponentials, logarithms and complex numbers that circuits and signals use.'),
    ('code', 'H5', 'H5', 'Calculus describes how currents, voltages and fields change.'),
    ('code', 'H6', 'H6', 'Statistics and probability are the tools of measurement, noise and reliability.'),
    ('code', 'H7', 'H7', 'Biology underlies biomedical engineering and the sensors that measure living things.'),
    ('code', 'H8', 'H8', 'Chemistry explains batteries, semiconductors and the materials of electronics.'),
    ('code', 'H9', 'H9', 'Physics is the foundation of circuits, electromagnetics and machines.'),
    ('code', 'H10', 'H10', 'Reading and writing well help you learn quickly and document your work.'),
    ('code', 'H11', 'H11', 'Research and professional writing prepare you for reports, proposals and specifications.'),
    ('code', 'H12', 'H12', 'Government and history show how standards, regulation and public safety are decided.'),
    ('code', 'H13', 'H13', 'World history shows how energy, communication and computing changed the world.'),
    ('code', 'H14', 'H14', 'Data, algorithms and simulations in Python are everyday engineering tools.'),
    ('code', 'H15', 'H15', 'Objects and data structures prepare you for larger programs and for software engineering.'),
    ('math', 'C1', 'C1', 'Integration, series and Taylor approximations are used in every circuits, signals and fields course.'),
    ('math', 'C2', 'C2', 'Vector calculus is the language of electromagnetics.'),
    ('math', 'C3', 'C3', 'Linear algebra solves circuit equations and describes state-space systems and signals.'),
    ('math', 'C6', 'C4', 'Differential equations describe transients in circuits, motors and control systems.'),
    ('math', 'C7', 'C5', 'Probability and statistics describe noise, measurement uncertainty, reliability and communication.'),
    ('toe', 'P1', 'C6', 'Calculus-based mechanics is the first physics of the engineering degree and the model for every later analysis.'),
    ('toe', 'P2', 'C7', 'Electricity and magnetism are the physics behind circuits, machines, electronics and waves.'),
    ('code', 'C1', 'C8', 'Programming is how engineers simulate, automate, test and build.'),
    ('code', 'C2', 'C9', 'Discrete mathematics underlies digital logic, algorithms, coding and networks.'),
    ('code', 'C4', 'C10', 'Data structures organize the data of every embedded, network and systems program.'),
    ('code', 'C6', 'C11', 'Computer organization shows how logic becomes a processor that runs your programs.'),
    ('code', 'C7', 'C12', 'C is the language of embedded systems, drivers and operating systems.'),
    ('code', 'C9', 'C13', 'Networks connect every modern device, and computer engineers design and secure them.'),
    ('code', 'C8', 'C30', 'Operating systems manage the processors, memory and devices that computer engineers design.'),
    ('code', 'C17', 'C31', 'Security protects the devices, networks and software that engineers build.'),
]
TITLE = {'C6': 'Physics I: calculus-based mechanics', 'C7': 'Physics II: electricity and magnetism'}
READY = {
    'C6': "Models motion with Newton's laws and the conservation laws, and estimates the uncertainty of simple measurements.",
    'C7': 'Computes fields, potentials and currents from charges and circuits, and applies induction with careful sign conventions.',
}
NEWCODE = {(s, old): new for s, old, new, _ in REUSE}
ELECTIVE = {'C28', 'C29', 'C30', 'C31'}
REQ_OVERRIDE = {  # reused college courses get prerequisites from this school
    'C1': (['H5'], ['H4']),
    'C2': (['C1'], ['H3']),
    'C3': (['H4'], ['C1']),
    'C4': (['C1'], ['C3']),
    'C5': (['C1'], ['C2', 'H14']),
    'C6': (['H5'], ['H9', 'C1']),
    'C7': (['C6', 'C1'], ['C2']),
    'C11': (['C8'], ['C9', 'C16']),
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
        for lst, out in ((t.get('req') or [], req), (t.get('soft') or [], soft)):
            for r in lst:
                if (s, r) in NEWCODE:
                    out.append(NEWCODE[(s, r)])
                else:
                    dropped.append((new, r))
        t['req'], t['soft'] = req, soft
    t['prerequisites'] = (', '.join(t['req']) if t['req'] else 'None') + ('; helpful: ' + ', '.join(t['soft']) if t['soft'] else '') + '.'
    COURSES.append(t)

# ---------------- free readings (each checked online on Dec 3, 2026) ----------------
LEC = ('Lessons In Electric Circuits by Tony R. Kuphaldt (free online)', 'https://ibiblio.org/kuphaldt/electricCircuits/')
FIORE_DC = ('DC Electrical Circuit Analysis: A Practical Approach by James M. Fiore (free open textbook)', 'https://open.umn.edu/opentextbooks/textbooks/884')
FIORE_AC = ('AC Electrical Circuit Analysis: A Practical Approach by James M. Fiore (free open textbook)', 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/AC_Electrical_Circuit_Analysis:_A_Practical_Approach_(Fiore)')
MIT6004 = ('MIT OpenCourseWare 6.004 Computation Structures, Spring 2017 (free online)', 'https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/')
MIT6003 = ('MIT OpenCourseWare 6.003 Signals and Systems, Fall 2011 (free online)', 'https://ocw.mit.edu/courses/6-003-signals-and-systems-fall-2011/')
FIORE_SEMI = ('Semiconductor Devices: Theory and Application by James M. Fiore (free open textbook)', 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Semiconductor_Devices_-_Theory_and_Application_(Fiore)')
FIORE_OPAMP = ('Operational Amplifiers and Linear Integrated Circuits: Theory and Application by James M. Fiore (free open textbook)', 'https://open.umn.edu/opentextbooks/textbooks/574')
ELLINGSON = ('Electromagnetics, Volume 1, by Steven W. Ellingson (free open textbook)', 'https://vtechworks.lib.vt.edu/handle/10919/84164')
LEESESHIA = ('Introduction to Embedded Systems: A Cyber-Physical Systems Approach by Edward A. Lee and Sanjit A. Seshia (free online)', 'https://leeseshia.org/')
MIT6071 = ('MIT OpenCourseWare 6.071J Introduction to Electronics, Signals, and Measurement, Spring 2006 (free online)', 'https://ocw.mit.edu/courses/6-071j-introduction-to-electronics-signals-and-measurement-spring-2006/')
FBS = ('Feedback Systems: An Introduction for Scientists and Engineers, second edition, by Karl Johan Åström and Richard M. Murray (free online)', 'https://www.cds.caltech.edu/~murray/amwiki/Second_Edition.html')
MIT602 = ('MIT OpenCourseWare 6.02 Introduction to EECS II: Digital Communication Systems, Fall 2012 (free online)', 'https://ocw.mit.edu/courses/6-02-introduction-to-eecs-ii-digital-communication-systems-fall-2012/')
MIT6061 = ('MIT OpenCourseWare 6.061 Introduction to Electric Power Systems, Spring 2011 (free online)', 'https://ocw.mit.edu/courses/6-061-introduction-to-electric-power-systems-spring-2011/')
ENGECON = ('Engineering Economics, a free open textbook (Pressbooks)', 'https://openpress.usask.ca/engecon')
NASASE = ('NASA Systems Engineering Handbook (free online)', 'https://www.nasa.gov/reference/systems-engineering-handbook/')
DSPGUIDE = ("The Scientist and Engineer's Guide to Digital Signal Processing by Steven W. Smith (free online)", 'https://dspguide.com/')
NPTEL_PSA = ('NPTEL Power System Analysis, video lectures by A. K. Sinha, IIT Kharagpur (free online)', 'https://nptel.ac.in/courses/108105067')
NCEES_FE = ('NCEES: the FE exam, its specifications and the FE Reference Handbook (free from NCEES)', 'https://ncees.org/exams/fe-exam/')
NCEES_PE = ('NCEES: the PE Electrical and Computer exams and their specifications (free from NCEES)', 'https://ncees.org/exams/pe-exam/electrical-and-computer/')
OSHA = ('OSHA: Electrical safety, hazards and standards (free online)', 'https://www.osha.gov/electrical')

# ---------------- new high-school course ----------------
C('H16', 'Electricity and electronics: circuits, sensors and microcontrollers', 'L', ['H1', 'J6'], ['H9', 'H14'],
  'Learn how electricity works and how to build with it safely: charge, current and voltage; resistance and Ohm\'s law; series and parallel circuits; power, energy and batteries; measuring with a multimeter; capacitors and timing; diodes and LEDs; transistors as switches; sensors and voltage dividers; digital signals and logic gates; microcontrollers and their programs; and safe design and debugging, with low-voltage battery circuits or a free circuit simulator.',
  'Every electrical and computer engineering course builds on these ideas, and building small circuits safely is the best way to make them real.',
  "Computes currents, voltages and power in simple circuits with Ohm's law, plans safe low-voltage measurements, and designs a small sensor circuit with a program that reads it.",
  LEC,
  [('Charge, current and voltage', "Resistance and Ohm's law", "Compute the current, voltage and resistance in supplied circuits with Ohm's law."),
   ('Series and parallel circuits', 'Power, energy and batteries', 'Find the equivalent resistance, the currents and the power in a supplied series–parallel circuit.'),
   ('Measuring with a multimeter, safely', 'Capacitors and RC timing', 'Plan safe multimeter measurements of a battery circuit and compute an RC time constant.'),
   ('Diodes and LEDs', 'Transistors as switches', 'Week 7 midterm; choose the current-limiting resistor for an LED and a transistor switch.'),
   ('Sensors and voltage dividers', 'Digital signals and logic gates', 'Design a voltage-divider sensor circuit and the logic that reads it.'),
   ('Microcontrollers: inputs, outputs and programs', 'Safe design, testing and debugging', 'Write a program for a simulated microcontroller that reads a sensor and drives an LED.')],
  'Night-light build: design a light-sensing night light powered by a battery of 9 volts or less (a photoresistor in a voltage divider, a transistor switch and an LED with its current-limiting resistor), compute every voltage, current and power before you build, build it on a solderless breadboard or in a free online circuit simulator if you have no parts, measure it with a multimeter, add a microcontroller version whose program you model in Python, and write a short lab report with a parts list, your calculations, your measurements and what you would improve.')

# ---------------- new college courses ----------------
C('C14', 'Circuit analysis I: DC circuits and transients', 'T', ['H5'], ['C7', 'C1'],
  'Learn to analyze any linear circuit: circuit variables and the passive sign convention; Kirchhoff\'s laws; series, parallel and divider circuits; nodal and mesh analysis; linearity, superposition and source transformation; Thévenin and Norton equivalents and maximum power transfer; the ideal operational amplifier; capacitors and inductors; first-order RC and RL transients; second-order RLC circuits; and solving and simulating circuits with linear algebra in Python.',
  'Circuit analysis is the foundation of electrical engineering: every later course in electronics, signals, power and control assumes it.',
  'Writes and solves the equations of resistive, op-amp and RLC circuits by hand and in Python, finds equivalent circuits, and computes transient responses.',
  FIORE_DC,
  [('Circuit variables, elements and the passive sign convention', "Kirchhoff's laws and Ohm's law", 'Apply KCL, KVL and the passive sign convention to a supplied circuit and check that the power balances.'),
   ('Series, parallel and divider circuits', 'Nodal analysis', 'Solve a supplied circuit by nodal analysis by hand and with a Python linear solver.'),
   ('Mesh analysis', 'Linearity, superposition and source transformation', 'Solve a supplied circuit by mesh analysis and check it by superposition.'),
   ('Thévenin and Norton equivalents and maximum power transfer', 'The ideal operational amplifier', 'Week 7 midterm; find the Thévenin equivalent of a supplied circuit and the load for maximum power.'),
   ('Capacitors and inductors', 'First-order RC and RL circuits', 'Compute the step response and time constant of a supplied RC circuit.'),
   ('Second-order RLC circuits', 'Solving and simulating circuits with linear algebra', 'Classify a supplied RLC circuit by its damping and simulate its response in Python.')],
  'Circuit solver: write a plain-Python nodal-analysis program (resistors, independent sources, dependent sources and ideal op-amps) that reads a small netlist, solves it by Gaussian elimination, and reports node voltages, branch currents and the power balance; verify it on six circuits you also solve by hand; add a time-stepping simulation (backward Euler) of RC and RLC transients and compare it with the analytic solution; and write a short report.')

C('C15', 'Circuit analysis II: AC circuits, power and frequency response', 'T', ['C14', 'C1'], ['C4', 'C3'],
  'Extend circuit analysis to sinusoidal steady state and beyond: sinusoids and complex numbers; phasors and impedance; AC nodal and mesh analysis; AC Thévenin and Norton equivalents; average, reactive and complex power; power factor correction; balanced three-phase circuits in wye and delta; three-phase power and its measurement; magnetically coupled circuits and transformers; frequency response, resonance and transfer functions; Bode plots and passive filters; and the Laplace transform in circuit analysis.',
  'Power grids, filters, amplifiers and communication circuits all run on sinusoids, and phasor analysis is how engineers design them.',
  'Analyzes AC circuits with phasors and complex arithmetic, computes and corrects power and power factor, solves balanced three-phase systems, and designs simple filters from their frequency response.',
  FIORE_AC,
  [('Sinusoids and complex numbers', 'Phasors and impedance', 'Convert between sinusoids and phasors and find the impedance of supplied networks.'),
   ('AC nodal and mesh analysis', 'AC Thévenin and Norton equivalents', 'Solve a supplied AC circuit by nodal analysis with complex arithmetic in Python.'),
   ('AC power: average, reactive and complex power', 'Power factor correction and maximum power transfer', "Compute complex power and size the capacitor that corrects a supplied load's power factor."),
   ('Balanced three-phase circuits: wye and delta', 'Three-phase power and its measurement', 'Week 7 midterm; solve a balanced wye–delta three-phase system and its power.'),
   ('Magnetically coupled circuits and transformers', 'Frequency response, resonance and transfer functions', 'Analyze an ideal-transformer circuit and find the resonant frequency and bandwidth of an RLC circuit.'),
   ('Bode plots and passive filters', 'The Laplace transform in circuit analysis', 'Draw the Bode plot of a supplied transfer function and solve a circuit with the Laplace transform.')],
  'AC analysis toolkit: extend a plain-Python nodal solver to complex phasors (R, L, C, ideal transformers and dependent sources); use it to analyze a single-phase load with power factor correction and a balanced three-phase system; design an RLC filter to a stated specification and tabulate its frequency response (magnitude in decibels and phase); verify every result against hand calculations; and write a report.')

C('C16', 'Digital logic design', 'T', ['H1'], ['C9', 'C8'],
  'Learn to design digital hardware: number systems and codes; Boolean algebra and logic gates; canonical forms and Karnaugh maps; multiplexers, decoders and adders; arithmetic circuits and two\'s complement; latches and flip-flops; registers and counters; Moore and Mealy finite state machines; state machine design and minimization; CMOS logic, noise margins and timing; hardware description languages and programmable logic; and memories and a datapath with its control unit.',
  'Every computer, controller and digital system is built from these blocks, and the FE and PE exams test them directly.',
  'Simplifies and implements logic functions, designs counters and finite state machines, finds timing limits, and describes designs in a hardware description language.',
  MIT6004,
  [('Number systems and codes', 'Boolean algebra and logic gates', 'Convert numbers between bases and simplify supplied expressions with Boolean algebra.'),
   ('Canonical forms and Karnaugh maps', 'Combinational building blocks: multiplexers, decoders and adders', 'Minimize a four-variable function with a Karnaugh map and implement it with a multiplexer.'),
   ("Arithmetic circuits and two's complement", 'Latches and flip-flops', 'Design a ripple-carry adder–subtractor with overflow detection.'),
   ('Registers and counters', 'Finite state machines: Moore and Mealy', 'Week 7 midterm; design a modulo-10 counter and a sequence detector as a state machine.'),
   ('State machine design and minimization', 'CMOS logic, noise margins and timing', 'Minimize a supplied state machine and find the maximum clock frequency of a supplied circuit.'),
   ('Hardware description languages and programmable logic', 'Memories and a datapath with its control unit', 'Describe a supplied design in Verilog and design a small datapath with its control unit.')],
  'Logic simulator and controller design: write a plain-Python simulator for gates, flip-flops and a clock; use it to design and verify a traffic-light or vending-machine controller as a finite state machine and a 4-bit arithmetic logic unit, with exhaustive tests; write the same designs in Verilog for reference; and write a report that includes a timing analysis.')

C('C17', 'Signals and systems', 'P', ['C15', 'C4'], ['C3', 'H14'],
  'Learn the mathematics of signals and the systems that process them: signal classification and operations; linearity, time invariance, causality and stability; discrete- and continuous-time convolution; Fourier series and the Fourier transform; frequency response and filtering; the Laplace transform with poles and zeros; sampling and reconstruction; the discrete-time Fourier transform and the DFT; the z-transform; and systems described by difference and differential equations, computing everything in plain Python.',
  'Communication, control, signal processing, audio, imaging and power electronics all rest on signals and systems.',
  'Computes convolutions, Fourier representations and transforms by hand and in code, predicts how LTI systems filter signals, and applies the sampling theorem.',
  MIT6003,
  [('Signals: classification, operations and elementary signals', 'Systems: linearity, time invariance, causality and stability', 'Classify supplied systems as linear, time-invariant, causal and stable, with proofs or counterexamples.'),
   ('Convolution in discrete time', 'Convolution in continuous time', 'Compute discrete convolutions by hand and in Python, and a continuous convolution analytically.'),
   ('Fourier series', 'The continuous-time Fourier transform', 'Compute the Fourier series of a square wave and check it numerically.'),
   ('Frequency response and filtering', 'The Laplace transform: poles, zeros and the region of convergence', "Week 7 midterm; find an LTI system's response to a sinusoid and the poles and zeros of a supplied transfer function."),
   ('Sampling and reconstruction', 'The discrete-time Fourier transform and the DFT', 'Find the Nyquist rate of a supplied signal and compute a DFT in plain Python.'),
   ('The z-transform', 'Systems described by difference and differential equations', 'Find the z-transform and impulse response of a supplied difference equation and test its stability.')],
  'Signals lab: in plain Python, implement convolution, the DFT, a radix-2 FFT and a difference-equation filter; use them to analyze a synthetic signal (a sum of tones plus noise generated by stated code), design a simple filter that removes an interfering tone, demonstrate aliasing by sampling below the Nyquist rate, and write a report that ties each result to the theory.')

C('C18', 'Electronics I: semiconductor devices and amplifiers', 'T', ['C14'], ['C15', 'C7'],
  'Learn how semiconductor devices work and how to design with them: carriers, doping and the pn junction; diode models and analysis; rectifiers, Zener regulators and clippers; bipolar junction transistors and their DC bias; small-signal models and the common-emitter amplifier; BJT amplifier configurations; MOSFETs and their DC bias; MOSFET small-signal models and amplifiers; the CMOS inverter; amplifier frequency response; multistage and differential amplifiers; and current mirrors and IC biasing.',
  'Diodes and transistors are the building blocks of every electronic system, from power supplies to processors.',
  'Biases diodes and transistors, builds small-signal models, computes the gain, resistances and bandwidth of single- and multistage amplifiers, and analyzes CMOS logic.',
  FIORE_SEMI,
  [('Semiconductor physics: carriers, doping and the pn junction', 'Diodes: models and analysis', 'Compute carrier concentrations in doped silicon and solve a diode circuit by iteration in Python.'),
   ('Diode circuits: rectifiers, Zener regulators and clippers', 'Bipolar junction transistors: operation and DC bias', 'Design a full-wave rectifier with a Zener regulator and bias a BJT stage.'),
   ('BJT small-signal models and the common-emitter amplifier', 'BJT amplifier configurations', 'Find the voltage gain and the input and output resistances of a supplied common-emitter amplifier.'),
   ('MOSFETs: operation and DC bias', 'MOSFET small-signal models and amplifiers', 'Week 7 midterm; bias a MOSFET amplifier and find its small-signal gain.'),
   ('CMOS digital circuits: the inverter', 'Frequency response of amplifiers', 'Compute the noise margins of a CMOS inverter and the bandwidth of a supplied amplifier.'),
   ('Multistage and differential amplifiers', 'Current mirrors and IC biasing', 'Analyze a supplied differential pair and its current-mirror bias.')],
  'Amplifier design report: design a two-stage amplifier (a common-emitter or common-source gain stage followed by a follower) to a stated gain, bandwidth and load; compute its bias point and small-signal performance by hand; check the bias with a plain-Python Newton solver using exponential and square-law device models and the whole design in a free circuit simulator; optionally build and measure it on a breadboard from a supply of 12 volts or less; and write a design report.')

C('C19', 'Electronics II: analog integrated circuits and feedback', 'T', ['C18', 'C15'], ['C17'],
  'Design with analog integrated circuits: nonideal op-amps (offset, bias currents and finite gain); gain-bandwidth, slew rate and output limits; the four feedback topologies and loop gain; stability, phase margin and compensation; active filters and Butterworth and Chebyshev responses; oscillators; comparators, Schmitt triggers and timers; data converters; power amplifiers; linear regulators and an introduction to switching supplies; and noise and instrumentation amplifiers.',
  'Analog circuits connect every digital system to the physical world: sensors, audio, radio, power and measurement all need them.',
  'Designs op-amp circuits that account for real limits, analyzes feedback and stability, designs active filters, oscillators and converters, and budgets noise and error in a signal chain.',
  FIORE_OPAMP,
  [('Op-amp circuits and nonideal op-amps: offset, bias currents and finite gain', 'Gain-bandwidth, slew rate and output limits', 'Compute the effect of offset, bias currents and finite gain on a supplied op-amp circuit.'),
   ('Feedback: the four topologies and loop gain', 'Stability of feedback amplifiers: phase margin and compensation', 'Find the loop gain and phase margin of a supplied feedback amplifier.'),
   ('Active filters: Sallen–Key and multiple-feedback circuits', 'Filter responses: Butterworth and Chebyshev', 'Design a second-order Butterworth low-pass filter to a stated cutoff frequency.'),
   ('Oscillators and the Barkhausen criterion', 'Comparators, Schmitt triggers and timers', 'Week 7 midterm; design a Wien-bridge oscillator and a Schmitt trigger with stated thresholds.'),
   ('Data converters: DACs and ADCs', 'Power amplifiers: classes A, B and AB', 'Compute the resolution and quantization error of a converter and the efficiency of a class-B stage.'),
   ('Power supplies: linear regulators and an introduction to switching converters', 'Noise and instrumentation amplifiers', 'Design a linear regulator for a stated load and compute the output noise of an instrumentation amplifier.')],
  'Sensor signal chain: design the analog front end for a stated sensor (a thermistor or a strain gauge): the bridge, an instrumentation amplifier, an anti-aliasing filter and an ADC; compute gain, bandwidth, noise and error budgets; check the filter response and the loop stability numerically in plain Python and in a free circuit simulator; optionally build it from a supply of 12 volts or less; and write a design report with a bill of materials.')

C('C20', 'Engineering electromagnetics and transmission lines', 'T', ['C7', 'C2'], ['C15', 'C4'],
  'Learn the electromagnetics that engineers use: vector analysis; transmission lines, characteristic impedance and wave propagation; reflection, standing waves and input impedance; the Smith chart and impedance matching; transients on lines; electrostatics, capacitance and dielectrics; magnetostatics, inductance and magnetic materials; time-varying fields and Maxwell\'s equations; plane waves, loss and power flow; and reflection at boundaries, with first steps in waveguides and antennas.',
  'High-speed digital circuits, radio, antennas, power lines and every interference problem are electromagnetic problems.',
  'Analyzes transmission lines and designs matching networks, computes static fields, capacitance and inductance, and describes plane waves and their reflection with Maxwell\'s equations.',
  ELLINGSON,
  [('Vector analysis and coordinate systems', 'Transmission lines: the lumped-element model and characteristic impedance', 'Compute the characteristic impedance and phase velocity of a supplied coaxial line.'),
   ('Reflection, standing waves and input impedance', 'The Smith chart and impedance matching', 'Find the input impedance and SWR of a terminated line and design a quarter-wave or single-stub match.'),
   ('Transients on transmission lines', 'Electrostatics: Coulomb, Gauss and potential', 'Draw the bounce diagram for a supplied step transient and compute a field with Gauss\'s law.'),
   ('Capacitance, dielectrics and boundary conditions', 'Magnetostatics: Biot–Savart and Ampère', 'Week 7 midterm; compute the capacitance of a supplied structure and the field of a supplied current distribution.'),
   ('Inductance and magnetic materials', "Time-varying fields: Faraday's law and Maxwell's equations", "Compute an inductance and apply Faraday's law to a supplied loop."),
   ('Plane waves: propagation, loss and the Poynting vector', 'Reflection at boundaries, waveguides and antennas', 'Compute the attenuation and skin depth of a plane wave in a lossy medium and its reflection at a boundary.')],
  'Transmission-line and matching study: write a plain-Python tool (with complex arithmetic) that computes input impedance, reflection coefficient, SWR and a single-stub match for a lossless line, plus a time-domain bounce-diagram simulator for a step on a mismatched line; use it to design a match for a stated antenna load at a stated frequency, check it against Smith-chart reasoning, and write a report.')

C('C21', 'Embedded systems and microcontrollers', 'T', ['C16', 'C12'], ['C11'],
  'Design the computers inside devices: microcontroller architecture; memory maps, registers and bit manipulation; digital input and output, debouncing and polling; interrupts and timers; PWM, ADCs and DACs; UART, SPI and I2C; finite state machines and event-driven design; real-time scheduling; concurrency, race conditions and RTOS primitives; fixed-point arithmetic; low-power design and watchdogs; and testing, debugging and embedded security, with C shown for reference and every idea modeled and tested in Python.',
  'Embedded systems are the most common computers on earth, and designing them joins hardware and software.',
  'Configures peripherals at the register level, designs interrupt-driven and state-machine firmware, analyzes real-time schedules, and tests embedded code.',
  LEESESHIA,
  [('Embedded systems and microcontroller architecture', 'Memory maps, registers and bit manipulation', 'Compute the addresses and bit masks for supplied register operations.'),
   ('Digital I/O, debouncing and polling', 'Interrupts and timers', "Model a button debouncer and compute a timer's prescaler and reload value."),
   ('PWM, ADCs and DACs', 'Serial communication: UART, SPI and I2C', "Compute PWM duty cycles, ADC codes and a UART frame's timing."),
   ('Finite state machines and event-driven design', 'Real-time scheduling: deadlines, rate-monotonic and EDF', 'Week 7 midterm; design a supplied controller as a state machine and test a task set for schedulability.'),
   ('Concurrency: shared data, race conditions and RTOS primitives', 'Fixed-point arithmetic and numerical issues', 'Find the race condition in a supplied interrupt-driven program and implement a fixed-point filter.'),
   ('Low-power design and reliability: sleep modes and watchdogs', 'Testing, debugging and embedded security', 'Estimate battery life from a supplied duty cycle and write tests for a ring buffer.')],
  'Embedded controller design: specify, model and test the firmware for a battery-powered device of your choice (a thermostat, a data logger or a line-following robot): a state-machine design, a schedulability analysis, a fixed-point control or filter routine and a ring-buffer driver, each modeled and unit-tested in plain Python; write the C version for a real low-voltage microcontroller board if you have one (optional); and write a design report with a power budget.')

C('C22', 'Electrical measurements and instrumentation laboratory', 'L', ['C14'], ['C18', 'C5'],
  'Learn to measure electrical quantities well and safely: lab safety and the lab notebook; units, standards and uncertainty; multimeters and loading effects; bridges and resistance measurement; the oscilloscope and function generator; measuring frequency response; sensors and transducers; signal conditioning, grounding, noise and shielding; data acquisition, sampling and resolution; statistics of measurements and least-squares calibration; measuring power and power factor from sampled waveforms; and writing lab reports, all with low-voltage battery circuits or a free circuit simulator.',
  'Every design is finished only when it is measured, and engineers must know how far to trust a number.',
  'Plans safe low-voltage measurements, chooses and uses instruments, computes and reports uncertainty, calibrates sensors with least squares, and writes clear lab reports.',
  MIT6071,
  [('Lab safety, low-voltage practice and the lab notebook', 'Units, standards and measurement uncertainty', 'Write a lab-notebook entry with an uncertainty budget for a supplied measurement.'),
   ('Multimeters: voltage, current, resistance and loading', 'Bridges and resistance measurement', 'Compute the loading error of a supplied meter and balance a Wheatstone bridge.'),
   ('The oscilloscope and function generator', 'Measuring frequency response', 'Measure or simulate the frequency response of an RC filter and compare it with theory.'),
   ('Sensors and transducers: temperature, light and strain', 'Signal conditioning, grounding, noise and shielding', 'Week 7 midterm; design the conditioning for a supplied sensor and identify a ground loop.'),
   ('Data acquisition: sampling, resolution and aliasing', 'Statistics of measurements and least-squares calibration', 'Choose an ADC resolution and sampling rate for a stated sensor and fit a calibration line with its uncertainty.'),
   ('Measuring power and power factor from sampled waveforms', 'Lab reports and the design of experiments', 'Compute real power and power factor from supplied sampled waveforms and write a lab report.')],
  'Instrumented measurement study: with a battery-powered circuit of 12 volts or less (or a free circuit simulator if you have no parts), characterize a sensor (a thermistor or a photoresistor) across its range: plan the experiment, record data with uncertainties, fit a calibration curve by least squares in plain Python, measure an RC filter\'s frequency response, and write a full lab report with an uncertainty analysis.')

C('C23', 'Control systems', 'T', ['C17'], ['C3', 'C4'],
  'Learn to analyze and design feedback control: dynamic models; transfer functions and block diagrams; first- and second-order time response; stability and the Routh–Hurwitz criterion; steady-state error and system type; root locus; PID control and tuning; frequency response, Bode plots and stability margins; the Nyquist criterion; lead and lag compensation; state-space models, controllability and pole placement; and digital control.',
  'Feedback control runs motors, power converters, vehicles, aircraft, robots and the power grid.',
  'Models plants, predicts closed-loop behavior, tests stability, designs PID, lead-lag and state-feedback controllers to specifications, and simulates them in Python.',
  FBS,
  [('Feedback and dynamic models', 'Transfer functions and block diagrams', 'Model a supplied electrical or mechanical system and reduce a block diagram to a transfer function.'),
   ('Time response: first- and second-order systems', 'Stability and the Routh–Hurwitz criterion', 'Find the overshoot and settling time of a supplied second-order system and test stability with the Routh array.'),
   ('Steady-state error and system type', 'Root locus', 'Compute steady-state errors and sketch the root locus of a supplied loop.'),
   ('PID control and tuning', 'Frequency response: Bode plots and stability margins', 'Week 7 midterm; tune a PID controller for a supplied plant and find its gain and phase margins.'),
   ('The Nyquist criterion', 'Lead and lag compensation', 'Apply the Nyquist criterion to a supplied loop and design a lead compensator.'),
   ('State-space models, controllability and pole placement', 'Digital control: sampling and discretization', 'Place the poles of a supplied state-space system and discretize a controller.')],
  'Control design study: model a DC motor speed or position system (or an inverted pendulum on a cart) with stated parameters, design a PID and a lead-lag controller to stated specifications with root-locus and frequency-response methods, simulate the closed loop in plain Python with a numerical integrator, check the stability margins, implement a discrete-time version, and write a design report.')

C('C24', 'Communication systems', 'T', ['C17', 'C5'], ['C18'],
  'Learn how information is sent over wires and through the air: signals, spectra and bandwidth; amplitude modulation; frequency and phase modulation; superheterodyne receivers; random signals and noise; signal-to-noise ratio, noise figure and noise temperature; sampling, quantization and PCM; baseband transmission, line codes and intersymbol interference; ASK, FSK, PSK and QAM; matched filters and bit error rates; channel capacity and error-control coding; and multiplexing, multiple access and link budgets.',
  'Radio, cellular, Wi-Fi, satellite and fiber systems all rest on these ideas, and the FE and PE exams test them.',
  'Computes the bandwidth, power, noise and error performance of analog and digital communication systems, simulates a digital link in Python, and builds link budgets.',
  MIT602,
  [('Signals, spectra and bandwidth in communication', 'Amplitude modulation: AM, DSB and SSB', 'Compute the bandwidth and power of a supplied AM signal.'),
   ('Angle modulation: FM and PM', 'Receivers: the superheterodyne and frequency translation', "Estimate the bandwidth of an FM signal with Carson's rule and plan a receiver's frequencies."),
   ('Random signals and noise: power spectral density', 'Noise in communication systems: SNR, noise figure and noise temperature', 'Compute the output SNR and cascaded noise figure of a supplied receiver chain.'),
   ('Sampling, quantization and pulse-code modulation', 'Digital baseband transmission: line codes, ISI and the Nyquist criterion', 'Week 7 midterm; compute the quantization SNR and bit rate of a supplied PCM system.'),
   ('Digital modulation: ASK, FSK, PSK and QAM', 'Detection, matched filters and bit error rates', 'Compute the bit error rates of BPSK and QPSK at a stated Eb/N0 and simulate one in Python.'),
   ('Channel capacity and error-control coding', 'Multiplexing, multiple access and link budgets', 'Compute the Shannon capacity of a supplied channel and a radio link budget.')],
  'Digital link simulation: build a plain-Python baseband simulation of a digital link (bits, QPSK or 16-QAM mapping, additive Gaussian noise from a seeded generator, and detection), measure the bit error rate against Eb/N0 and compare it with theory, add a Hamming code and measure the coding gain, and write a report that includes a link budget for a stated radio scenario.')

C('C25', 'Electric machines and power electronics', 'T', ['C15', 'C7'], ['C18'],
  'Learn how electrical energy is converted: magnetic circuits and materials; ideal and practical transformers; transformer tests, efficiency and regulation; electromechanical energy conversion; DC machines; synchronous machines; induction machines and their equivalent circuit; induction motor performance, starting and speed control; power semiconductor devices; DC–DC converters; rectifiers and inverters; and motor drives and renewable-energy interfaces. All work is calculation and simulation.',
  'Most electrical energy passes through a transformer, a motor or a power converter, and power engineers design and apply them.',
  'Analyzes transformers and DC, synchronous and induction machines from their equivalent circuits, and designs and analyzes the basic power-electronic converters and drives.',
  MIT6061,
  [('Magnetic circuits and materials', 'Transformers: ideal and practical models', 'Solve a supplied magnetic circuit and an ideal-transformer problem.'),
   ('Transformer tests, efficiency and voltage regulation', 'Electromechanical energy conversion', "Compute a transformer's efficiency and voltage regulation from supplied test data."),
   ('DC machines', 'Synchronous machines', 'Compute the speed and torque of a supplied DC motor and the excitation of a synchronous generator.'),
   ('Induction machines: the equivalent circuit', 'Induction motor performance, starting and speed control', "Week 7 midterm; compute an induction motor's torque, current and efficiency from its equivalent circuit."),
   ('Power semiconductor devices', 'DC–DC converters: buck, boost and buck–boost', "Choose a buck converter's duty cycle, inductor and capacitor for a stated ripple."),
   ('Rectifiers and inverters', 'Motor drives and renewable-energy interfaces', 'Compute the output of a three-phase rectifier and the volts-per-hertz settings of a drive.')],
  'Drive system study: for a stated pump or fan application, choose an induction motor from its equivalent-circuit parameters, compute its torque–speed curve and efficiency in plain Python, size a variable-frequency drive\'s rectifier and inverter at the level of voltages and currents, design a buck converter for the controller\'s low-voltage supply to a ripple specification, simulate its switching waveform numerically, and write a report. All work is calculation and simulation: never work on mains-powered or high-voltage equipment.')

C('C26', 'Engineering economics, ethics and professional practice', 'T', ['H4'], ['C5'],
  'Learn to make sound engineering decisions and to practice responsibly: cash flows and the time value of money; interest formulas; present, annual and future worth; rate of return and incremental analysis; benefit–cost ratios, payback and breakeven; depreciation, taxes and after-tax cash flows; inflation, replacement and risk; cost estimation and life-cycle cost; engineering ethics and codes of ethics; ethics cases on safety, conflicts of interest and whistleblowing; licensure, contracts, liability and intellectual property; and project management and teamwork.',
  'Engineers choose among designs by cost as well as performance, and they are responsible to the public for safety; the FE exam tests both.',
  'Compares alternatives with time-value-of-money methods, accounts for depreciation, taxes, inflation and risk, and analyzes ethical and professional questions with codes of ethics.',
  ENGECON,
  [('Cash flows and the time value of money', 'Interest formulas: single payments, annuities and gradients', 'Draw cash-flow diagrams and compute equivalent values with interest formulas.'),
   ('Present, annual and future worth', 'Rate of return and incremental analysis', 'Choose between supplied alternatives by present worth and by incremental rate of return.'),
   ('Benefit–cost ratios, payback and breakeven analysis', 'Depreciation, taxes and after-tax cash flows', 'Compute a benefit–cost ratio and after-tax cash flows with supplied depreciation.'),
   ('Inflation, replacement analysis and risk', 'Cost estimation and life-cycle cost', 'Week 7 midterm; carry out a sensitivity analysis and a life-cycle cost estimate for a supplied project.'),
   ('Engineering ethics and codes of ethics', 'Ethics cases: safety, conflicts of interest and whistleblowing', 'Analyze a supplied ethics case with a code of ethics.'),
   ('Professional practice: licensure, contracts, liability and intellectual property', 'Project management, teamwork and communication', 'Write a project plan with a schedule, a budget and a risk register.')],
  'Engineering decision memo: for a stated electrical project (replacing motors with high-efficiency motors and drives, or a rooftop solar installation, with clearly illustrative prices, rates and tax assumptions), compute present worth, annual worth, rate of return, payback and breakeven with depreciation and taxes in plain Python, run a sensitivity analysis, and write a decision memo that also identifies the safety, ethical and professional responsibilities involved.')

C('C27', 'Senior design project (capstone)', 'E', ['C18', 'C21', 'C26'], ['C22', 'C19'],
  'Carry one electrical or computer engineering design from need to verified result: the design process and problem definition; requirements and specifications; concept generation and selection; system architecture and interfaces; analysis and modeling; designing for safety, standards and regulations; prototyping and design reviews; verification and test planning; reliability and failure modes and effects analysis; schedules, budgets and risk; technical documentation; and presenting a design.',
  'Design is what engineers do, and a capstone project is where the degree comes together and where a portfolio begins.',
  'Writes measurable requirements, selects and justifies a design, verifies it with planned tests, analyzes its reliability and safety, and documents and presents it professionally.',
  NASASE,
  [('The design process and problem definition', 'Requirements and specifications', 'Write a problem statement and a requirements document with measurable specifications for your project.'),
   ('Concept generation and selection', 'System architecture and interfaces', "Select a concept with a weighted decision matrix and draw your system's block diagram with its interfaces."),
   ('Analysis and modeling to support design decisions', 'Designing for safety, standards and regulations', 'Model one critical subsystem and identify the safety standards that apply to it.'),
   ('Prototyping and design reviews', 'Verification and test planning', 'Week 7 midterm; hold a preliminary design review and write a verification plan.'),
   ('Reliability and failure modes and effects analysis', 'Schedules, budgets and risk', 'Carry out an FMEA and update your schedule, budget and risk register.'),
   ('Technical documentation and design reports', 'Presenting a design', 'Write the final design report and give a recorded design-review presentation.')],
  'Capstone design: carry an electrical or computer engineering design of your choice (a low-voltage sensor network, an embedded controller, a battery-powered instrument or a simulated power converter) from requirements through concept selection, analysis, a prototype or simulation, verification testing and documentation; deliver a requirements document, design-review records, a verification report with test data, an FMEA, a final design report and a recorded presentation. All hardware is battery powered at 12 volts or less, or simulated.')

C('C28', 'Digital signal processing', 'P', ['C17'], ['C5', 'H14'],
  'Learn to process signals with computers: discrete-time signals and systems; the z-transform and system functions; the DTFT and frequency response; sampling, aliasing and reconstruction in practice; the DFT, circular convolution, zero padding and leakage; the FFT; FIR filter design by windowing and by frequency sampling and optimization; IIR design with the bilinear transform; filter structures and finite word-length effects; multirate processing; and spectral estimation, implementing each method in plain Python.',
  'Audio, imaging, communications, radar, control and instrumentation all process signals digitally.',
  'Designs and implements FIR and IIR filters to specifications, uses the DFT and FFT correctly, analyzes quantization effects, and changes sampling rates.',
  DSPGUIDE,
  [('Discrete-time signals and systems', 'The z-transform and system functions', 'Find the system function, poles and zeros of a supplied difference equation.'),
   ('The DTFT and frequency response', 'Sampling, aliasing and reconstruction in practice', 'Compute a frequency response in plain Python and predict the aliasing at a supplied sampling rate.'),
   ('The DFT: circular convolution, zero padding and leakage', 'The fast Fourier transform', 'Compute a zero-padded DFT, explain the leakage and implement a radix-2 FFT.'),
   ('FIR filter design by windowing', 'FIR design by frequency sampling and optimization', 'Week 7 midterm; design a windowed-sinc FIR low-pass filter to a stated specification.'),
   ('IIR filter design with the bilinear transform', 'Filter structures and finite word-length effects', 'Design an IIR filter with the bilinear transform and quantize its coefficients.'),
   ('Multirate processing: decimation and interpolation', 'Spectral estimation and applications', 'Design a decimator and estimate a spectrum with averaged periodograms.')],
  'Audio filter project: in plain Python, design an FIR and an IIR filter that remove a stated interference from a synthetic audio-like signal generated by stated code; compare their frequency responses, phase, order and computational cost; implement them in fixed-point arithmetic and measure the quantization effects; resample the signal by a rational factor; and write a report.',
  elective=True)

C('C29', 'Power systems analysis', 'T', ['C15', 'C25'], ['C3'],
  'Learn to analyze the electric grid: power system structure and the per-unit system; three-phase power and single-line diagrams; transmission line parameters, models and performance; transformers and generators in system models; the bus admittance matrix; power flow by Gauss–Seidel and Newton–Raphson; voltage control and reactive power; symmetrical faults; symmetrical components and unsymmetrical faults; protection and relay coordination; and stability and economic dispatch.',
  'The grid is the largest machine ever built, and power engineers plan, operate and protect it.',
  'Builds per-unit network models, solves power flows, computes fault currents with symmetrical components, coordinates protection, and solves economic dispatch problems.',
  NPTEL_PSA,
  [('Power system structure and the per-unit system', 'Three-phase power and single-line diagrams', 'Convert a supplied single-line diagram to per-unit on a common base.'),
   ('Transmission line parameters', 'Transmission line models and performance', 'Compute the ABCD constants and voltage regulation of a supplied line.'),
   ('Transformers and generators in power system models', 'Network matrices: the bus admittance matrix', 'Build the bus admittance matrix of a supplied network.'),
   ('Power flow: Gauss–Seidel and Newton–Raphson', 'Voltage control and reactive power', 'Week 7 midterm; solve a three-bus power flow by Newton–Raphson in plain Python.'),
   ('Symmetrical faults', 'Symmetrical components and unsymmetrical faults', 'Compute the fault currents for a supplied three-phase fault and a single-line-to-ground fault.'),
   ('Power system protection and relay coordination', 'Stability and economic dispatch', 'Coordinate two overcurrent relays and solve an economic dispatch for supplied cost curves.')],
  'Power system study: for a stated five-bus system, compute per-unit data and the bus admittance matrix, solve the power flow by Newton–Raphson in plain Python with complex arithmetic, compute three-phase and single-line-to-ground fault currents with symmetrical components, check how a capacitor bank changes the voltages, solve an economic dispatch, and write an engineering report.',
  elective=True)

# ---------------- professional licensure ----------------
C('P1', 'FE Electrical and Computer exam review', 'T', ['C15', 'C16', 'C17', 'C18'], ['C20', 'C23', 'C24', 'C25', 'C26'],
  'Prepare for the NCEES Fundamentals of Engineering (FE) Electrical and Computer exam: how the computer-based exam and its reference handbook work; then timed review of every area of the specification: mathematics, probability and statistics, engineering economics, ethics and professional practice, properties of electrical materials, DC and AC circuits, linear systems, signal processing, electronics, power systems, electromagnetics, control systems, communications, computer networks, digital systems, computer systems and software engineering.',
  'The FE exam is the first step toward a professional engineering license, and passing it shows you command the whole degree.',
  'Solves FE-style problems in every area of the specification quickly and accurately with the reference handbook, and passes a timed full-length practice exam.',
  NCEES_FE,
  [('The FE exam, the reference handbook and mathematics', 'Probability, statistics and engineering economics', 'Find formulas in the reference handbook quickly and solve timed mathematics, statistics and economics problems.'),
   ('Ethics, professional practice and properties of electrical materials', 'Circuit analysis: DC and transients', 'Solve timed problems on ethics, materials and DC circuits.'),
   ('Circuit analysis: AC steady state and three-phase', 'Linear systems and signal processing', 'Solve timed problems on AC circuits, linear systems and signal processing.'),
   ('Electronics', 'Power systems', 'Week 7 midterm; solve timed electronics and power problems.'),
   ('Electromagnetics and control systems', 'Communications', 'Solve timed problems on electromagnetics, control and communications.'),
   ('Digital systems and computer systems', 'Computer networks, software engineering and a timed practice exam', 'Take a full-length timed practice exam and analyze your errors by area.')],
  'FE readiness plan: map your strengths against the current NCEES FE Electrical and Computer specification, write a twelve-week study plan, build a personal index to the current FE Reference Handbook, take a full-length timed practice exam assembled from this course and the official NCEES practice exam, analyze every error by area, and retest your weakest areas until you reach your target.')

C('P2', 'PE Electrical Power exam review', 'T', ['P1', 'C29', 'C25'], ['P5'],
  'Prepare for the NCEES PE Electrical and Computer: Power exam: the exam, its reference handbook and its design standards; then timed review of circuit analysis (three-phase, per-unit and symmetrical components); measurement and instrumentation; general applications such as lighting, demand and grounding; electrical safety and code applications; rotating machines and motor starting; transformers, capacitors, storage and alternative generation; power electronics, relays and control logic; transmission and distribution analysis; and fault analysis, protection and coordination.',
  'The PE license lets you take legal responsibility for power-system designs, and the exam tests the judgment of a practicing power engineer.',
  'Solves PE Power-style problems in every area of the specification under time pressure, using the reference handbook and the listed codes efficiently.',
  NCEES_PE,
  [('The PE Power exam, references and design standards', 'Circuit analysis: three-phase, per-unit and symmetrical components', 'Solve timed per-unit, three-phase and symmetrical-component problems.'),
   ('Measurement and instrumentation: instrument transformers, metering and testing', 'General applications: lighting, demand and energy calculations', 'Solve timed metering, instrument-transformer, lighting and demand problems.'),
   ('Grounding, lightning and surge protection', 'Electrical safety and code applications: wiring methods, conductors and overcurrent protection', 'Solve timed grounding, surge and code-application problems, finding the governing article of the code quickly.'),
   ('Hazardous locations, special occupancies, shock and arc flash', 'Rotating machines: application and motor starting', 'Week 7 midterm; solve timed safety and motor-application problems.'),
   ('Electric power devices: transformers, capacitors, storage and alternative generation', 'Power electronics, relays and control logic', 'Solve timed transformer, capacitor, storage and power-electronics problems.'),
   ('Transmission and distribution: voltage drop, regulation, power factor and power quality', 'Fault analysis, protection and coordination, power flow and stability', 'Solve timed voltage-drop, fault and protection problems and take a timed practice exam.')],
  'PE Power readiness: map yourself against the current NCEES PE Power specification, build a tabbed index to the design standards it lists in the editions it lists, take a timed practice exam assembled from this course and the official NCEES practice exam, write worked solutions with code references for every miss, and retest your weakest areas.')

C('P3', 'PE Electronics, Controls and Communications exam review', 'T', ['P1', 'C19', 'C23', 'C24'], ['C28', 'C20'],
  'Prepare for the NCEES PE Electrical and Computer: Electronics, Controls and Communications exam: timed review of circuit analysis and design; measurement and instrumentation; safety and reliability; signal processing; digital systems; electromagnetics and fiber optics; electronic components; electronic circuits; analog and digital control systems; communication techniques; noise and interference; and communication systems.',
  'The PE license lets you take legal responsibility for electronics, control and communication designs, and the exam tests the judgment of a practicing engineer.',
  'Solves PE ECC-style problems in every area of the specification under time pressure with the reference handbook.',
  NCEES_PE,
  [('Circuit analysis and design', 'Measurement and instrumentation', 'Solve timed circuit-design and instrumentation problems.'),
   ('Safety and reliability', 'Signal processing', 'Solve timed reliability, safety and signal-processing problems.'),
   ('Digital systems', 'Electromagnetics and fiber optics', 'Solve timed digital-systems and electromagnetics problems.'),
   ('Electronic components', 'Electronic circuits', 'Week 7 midterm; solve timed electronic-component and electronic-circuit problems.'),
   ('Analog and digital control systems', 'Communication techniques: analog and digital modulation', 'Solve timed control-system and modulation problems.'),
   ('Noise, interference and coding', 'Communication systems and a timed practice exam', 'Solve timed noise, coding and communication-system problems and take a timed practice exam.')],
  'PE ECC readiness: map yourself against the current NCEES PE Electronics, Controls and Communications specification, build a personal index to the reference handbook, take a timed practice exam assembled from this course and the official NCEES practice exam, write worked solutions for every miss, and retest your weakest areas.')

C('P4', 'PE Computer Engineering exam review', 'T', ['P1', 'C21', 'C11', 'C13'], ['C30', 'C31'],
  'Prepare for the NCEES PE Electrical and Computer: Computer Engineering exam: timed review of data representation; computer architecture (processors, instruction sets, memory and I/O); systems software (operating systems, compilers, linkers, firmware and virtualization); application development; digital devices and programmable logic; digital electronics; computer networks and cybersecurity; and quality processes such as requirements, testing, reliability and configuration management.',
  'The PE license lets computer engineers take legal responsibility for hardware and software that affect public safety, and the exam tests the whole discipline.',
  'Solves PE Computer Engineering-style problems in every area of the specification under time pressure with the reference handbook.',
  NCEES_PE,
  [('Data representation', 'Computer architecture: processors and instruction sets', 'Solve timed data-representation and processor problems.'),
   ('Computer architecture: memory hierarchy and I/O', 'Systems software: operating systems', 'Solve timed memory-hierarchy and operating-system problems.'),
   ('Systems software: compilers, linkers, firmware and virtualization', 'Application development: design, algorithms and implementation', 'Solve timed systems-software and application-development problems.'),
   ('Digital devices: logic, programmable logic and timing', 'Digital electronics: logic families, interfacing and power', 'Week 7 midterm; solve timed digital-device and digital-electronics problems.'),
   ('Computer networks: protocols, addressing and performance', 'Cybersecurity: threats, cryptography and secure design', 'Solve timed networking and cybersecurity problems.'),
   ('Quality processes: requirements, testing, reliability and configuration management', 'Integrated review and a timed practice exam', 'Solve timed quality-process problems and take a timed practice exam.')],
  'PE Computer Engineering readiness: map yourself against the current NCEES PE Computer Engineering specification, build a personal index to the reference handbook, take a timed practice exam assembled from this course and the official NCEES practice exam, write worked solutions for every miss, and retest your weakest areas.')

C('P5', 'Electrical codes, standards and safety', 'T', ['C15'], ['C25', 'C29'],
  'Learn how electrical work is kept safe and how to use the codes and standards that govern it: how codes and standards are written and adopted (the NEC, the NESC, NFPA 70E, OSHA rules, IEEE, UL and IEC standards); shock, arc flash and arc blast; de-energizing, lockout/tagout and verifying the absence of voltage; risk assessment, approach boundaries and protective equipment; grounding and bonding; overcurrent protection and conductor sizing; wiring methods and load calculations; motor and transformer protection; hazardous locations; utility systems and the NESC; product safety, listing and EMC; and a disciplined method for answering code questions. The lessons describe the codes in general terms and never reproduce them.',
  'Electrical codes and safety rules protect lives, and every licensed electrical engineer is expected to know and apply them; the PE Power exam tests them directly.',
  'Identifies the hazards and governing codes for an electrical situation, explains grounding, bonding and overcurrent protection, applies safe work practices, and finds the right provision in the current code efficiently.',
  OSHA,
  [('How codes and standards are written and adopted', 'Electrical hazards: shock, arc flash and arc blast', 'Identify the codes and standards that govern supplied situations and the hazards in a supplied scenario.'),
   ('Safe work practices: de-energizing, lockout/tagout and verifying absence of voltage', 'Risk assessment, approach boundaries and protective equipment', 'Write a lockout/tagout sequence for a supplied machine and explain the information on a supplied arc-flash label.'),
   ('Grounding and bonding', 'Overcurrent protection and conductor sizing', 'Explain the grounding and bonding paths and the overcurrent protection of a supplied system.'),
   ('Wiring methods, branch circuits, feeders and load calculations', 'Motors, transformers and their protection', 'Week 7 midterm; carry out an illustrative load, conductor and voltage-drop calculation.'),
   ('Hazardous (classified) locations', 'Utility systems and the National Electrical Safety Code', 'Classify supplied hazardous locations and explain utility clearances and grounding qualitatively.'),
   ('Product safety, listing, EMC and international standards', 'Navigating the code: a method for code questions', 'Answer supplied code-navigation questions with a written method, citing the edition your jurisdiction adopts.')],
  'Safety and code review: for a stated small commercial building (described in words with a single-line diagram written as a list), identify the hazards and the governing codes and standards, explain the grounding and overcurrent-protection design, carry out load, conductor and voltage-drop calculations with clearly labeled illustrative values, write a lockout/tagout procedure for one piece of equipment, and write a review memo that names the code provisions to check in the edition your jurisdiction adopts.')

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
