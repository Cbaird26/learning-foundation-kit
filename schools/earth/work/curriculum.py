"""The Earth and Climate Science Learning Foundation curriculum: kindergarten through a bachelor's degree in geology or in
atmospheric, ocean and climate science, review for the two geologist licensing exams (ASBOG Fundamentals of Geology and
Practice of Geology), and the first year of graduate school.
The two degree tracks are built from outside standards: the solid Earth track covers the eight content domains of the ASBOG
exams; the atmosphere, ocean and climate track covers the coursework the U.S. Office of Personnel Management requires of a
federal meteorologist (series 1340) and the topics of the American Meteorological Society's 2023 statement on the bachelor's
degree. K-12, the introductory chemistry, mathematics and physics and two electives come from the Chemistry school, and a
machine learning elective from the AI school: same lessons, renumbered.
Writes work/courses_raw.json (writer-facing) and work/meta.json (site-facing extras)."""
import json, copy

ROOT = '/home/claude/earth'
KIT = '/home/claude/learning-foundation-kit/schools'
SRC = {s: {c['code']: c for c in json.load(open(f'{KIT}/{s}/work/courses_raw.json'))} for s in ('chemistry', 'ai')}

STAGES = [
    ('K', 'Elementary school (K–5)', 'Numbers, reading and writing, science, the world around us and first programs, learned with a grown-up close by.'),
    ('J', 'Middle school (6–8)', 'Ratios to algebra, reading and writing, life, physical and earth science, history, and programming in Python.'),
    ('H', 'High school (9–12)', 'Algebra through calculus and statistics, biology, chemistry, physics, and Earth and space science, English and history, and Python for data and simulation.'),
    ('C', 'College: the introductory courses', 'The first two years, shared by both degree tracks: physical and historical geology, weather, oceans and climate, maps and field methods, scientific computing on real records, and the chemistry, calculus-based physics, statistics and mathematics through differential equations that the later courses use.'),
    ('S', "Bachelor's degree: the solid Earth, water and landscapes", 'The upper-level courses of a geology degree: minerals, rocks, sediments and strata, structure and tectonics, landscapes, geochemistry, geophysics, surface water and groundwater, engineering geology and hazards, resources, and field geology on supplied maps and data. Together they cover the eight content domains of the national geologist exams.'),
    ('A', "Bachelor's degree: atmosphere, ocean and climate", 'The upper-level courses of a degree in atmospheric, ocean and climate science: thermodynamics, dynamics, radiation and clouds, synoptic, mesoscale and tropical weather, measurement and remote sensing, atmospheric chemistry, physical oceanography and ocean biogeochemistry, climate dynamics, past climates and ice, statistics, and climate impacts and policy.'),
    ('E', 'Electives', 'Optional mathematics and computing that deepen the physical and data courses: Fourier methods and partial differential equations, numerical analysis, and machine learning.'),
    ('R', 'Geologist licensing exam review', 'Review for the two national exams of the National Association of State Boards of Geology (ASBOG): Fundamentals of Geology, usually taken near graduation, and Practice of Geology, taken after supervised work, with full-length timed practice exams.'),
    ('G', 'Graduate school: first-year courses', 'First-year graduate courses in geophysical fluid dynamics, geodynamics, seismology, advanced geochemistry, the physics of climate, and inverse theory with data assimilation, and a research apprenticeship that practices reading the literature, the qualifying exam and a research proposal.'),
]
LEVEL = {'K': 'elementary', 'J': 'middle', 'H': 'high', 'C': 'college', 'S': 'college', 'A': 'college', 'E': 'college', 'R': 'graduate', 'G': 'graduate'}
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


# ---------------- reused courses: (school, old code, new code, the reason in Earth and climate terms) ----------------
REUSE = [
    ('chemistry', 'K1', 'K1', 'Counting and number sense come before every measurement of rain, rock or time.'),
    ('chemistry', 'K2', 'K2', 'Place value, multiplication and fractions are the arithmetic of maps, scales and averages.'),
    ('chemistry', 'K3', 'K3', 'Multi-digit operations, fractions and decimals are the arithmetic behind every record you will read.'),
    ('chemistry', 'K4', 'K4', 'Reading opens every book, map legend and set of instructions.'),
    ('chemistry', 'K5', 'K5', 'Clear reading and writing let you record what you saw so that someone else can check it.'),
    ('chemistry', 'K6', 'K6', 'Explaining your reasons in writing is the first step toward a field report.'),
    ('chemistry', 'K7', 'K7', 'Living things, weather and materials are a first look at the systems Earth scientists study.'),
    ('chemistry', 'K8', 'K8', 'Life, matter and energy are the first ideas behind water, air, rock and climate.'),
    ('chemistry', 'K9', 'K9', 'Communities, maps and geography teach you to read a place, which is how Earth science begins.'),
    ('chemistry', 'K10', 'K10', 'Instructions, patterns and algorithms are how scientists write methods that others can follow.'),
    ('chemistry', 'K11', 'K11', 'First programs in Python start the computing that weather, oceans and climate are studied with.'),
    ('chemistry', 'J1', 'J1', 'Ratios, rates and rational numbers are the language of map scales, slopes, speeds and concentrations.'),
    ('chemistry', 'J2', 'J2', 'Proportions, equations and probability prepare you for rates of change and for judging a forecast.'),
    ('chemistry', 'J3', 'J3', 'Pre-algebra, functions and geometry prepare you for graphs, cross-sections and the sphere we live on.'),
    ('chemistry', 'J4', 'J4', 'Reading and writing well underlies every course, report and paper that follows.'),
    ('chemistry', 'J5', 'J5', 'Cells, body systems and heredity prepare you for fossils, evolution and life in the sea.'),
    ('chemistry', 'J6', 'J6', 'Matter, motion, energy and electricity are the physical science that Earth runs on.'),
    ('chemistry', 'J7', 'J7', 'Earth and space science is the first full look at the subject: rocks, oceans, air, weather and the sky.'),
    ('chemistry', 'J8', 'J8', 'History and geography show how climate, water, soil and ore shaped where people live.'),
    ('chemistry', 'J9', 'J9', 'Variables, decisions, loops and functions in Python are the tools for reading real records.'),
    ('chemistry', 'H1', 'H1', 'Algebra and functions are the tools for every equation in Earth science.'),
    ('chemistry', 'H2', 'H2', 'Geometry builds the spatial reasoning behind maps, faults, folds and crystals.'),
    ('chemistry', 'H3', 'H3', 'Trigonometry and vectors give the angles of tilted layers and the directions of wind, waves and stress.'),
    ('chemistry', 'H4', 'H4', 'Precalculus brings exponential and logarithmic functions: the mathematics of decay, pressure and magnitude scales.'),
    ('chemistry', 'H5', 'H5', 'Calculus is the language of rates, flows and fields.'),
    ('chemistry', 'H6', 'H6', 'Statistics and probability prepare you to judge trends, floods and forecasts.'),
    ('chemistry', 'H7', 'H7', 'Biology explains evolution, ecosystems and the carbon that life moves.'),
    ('chemistry', 'H8', 'H8', 'Chemistry introduces the atoms, reactions and solutions that minerals, seawater and air are made of.'),
    ('chemistry', 'H9', 'H9', 'Physics brings forces, energy, waves and heat, which every later course builds on.'),
    ('chemistry', 'H10', 'H10', 'Literature and composition build the reading and writing every scientist uses.'),
    ('chemistry', 'H11', 'H11', 'Rhetoric, research and professional writing prepare you for reports, papers and public meetings.'),
    ('chemistry', 'H12', 'H12', 'U.S. history and government explain the laws and agencies that manage land, water, weather and hazards.'),
    ('chemistry', 'H13', 'H13', 'World history and geography show how land, sea, climate and resources shaped nations.'),
    ('chemistry', 'H14', 'H14', 'Python for data, algorithms and simulations prepares you to analyze records and to build simple models of Earth.'),
    ('chemistry', 'C1', 'C8', 'Atoms, the mole, gases, solutions and bonding are the chemistry of minerals, water and air.'),
    ('chemistry', 'C2', 'C9', 'Equilibrium, acids and bases, kinetics, thermodynamics and electrochemistry explain weathering, seawater and ore.'),
    ('chemistry', 'C4', 'C10', 'Integration and series are needed for budgets, heat flow and every later course in mathematics.'),
    ('chemistry', 'C5', 'C11', 'Partial derivatives, gradients, divergence and curl are the language of pressure, flow and the rotating atmosphere.'),
    ('chemistry', 'C6', 'C12', 'Vectors, matrices and eigenvalues describe stress, strain, rotations and patterns in large data sets.'),
    ('chemistry', 'C7', 'C13', 'Differential equations describe decay, box models, groundwater flow and motion in air and sea; federal meteorologists must have studied them.'),
    ('chemistry', 'C8', 'C14', 'Probability and inference let you separate a trend from noise and say how sure you are.'),
    ('chemistry', 'C9', 'C15', 'Mechanics, energy and rotation are the physics beneath faults, rivers, winds and currents.'),
    ('chemistry', 'C10', 'C16', 'Electric and magnetic fields are the physics beneath the magnetic field, radiation, radar and electrical surveys.'),
    ('chemistry', 'E1', 'E1', 'Fourier series and the heat, wave and Laplace equations are the mathematics of seismic waves, tides and heat in the ground.'),
    ('chemistry', 'E2', 'E2', 'Root finding, integration, linear systems and differential equations done numerically are what is inside every weather and groundwater model.'),
    ('ai', 'C10', 'E3', 'Machine learning now helps forecast weather, pick earthquakes and read satellite images; this course teaches it from the ground up, with its limits.'),
]
NEWCODE = {(s, old): new for s, old, new, _ in REUSE}
REQ_OVERRIDE = {  # reused college courses: prerequisites restated in this school's codes
    'C8': (['H8', 'H1'], []),
    'C9': (['C8'], []),
    'C10': (['H5'], ['H4']),
    'C11': (['C10'], ['H3']),
    'C12': (['H4'], ['C10']),
    'C13': (['C10'], ['C12']),
    'C14': (['C10'], ['C11', 'H14']),
    'C15': (['H5'], ['H9', 'C10']),
    'C16': (['C15', 'C10'], ['C11']),
    'E1': (['C11', 'C12', 'C13'], []),
    'E2': (['C11', 'C12'], ['C13', 'H14']),
    'E3': (['C12', 'C14'], ['C11', 'C7']),
}
ELECTIVE = {'E1', 'E2', 'E3'}

dropped = []
for s, old, new, why in REUSE:
    t = copy.deepcopy(SRC[s][old])
    t['code'] = new
    t['stage'] = new[0]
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

# ---------------- free readings (each link is opened and its chapters listed in work/readings.md before writers cite it) ----------------
CK12_HS = ('CK-12 Earth Science for High School', 'https://www.ck12.org/book/ck-12-earth-science-for-high-school/')
EARLE = ('Steven Earle: Physical Geology, 2nd edition (free online book)', 'https://opentextbc.ca/physicalgeology2ed/')
HISTGEO = ('Bentley and others: Historical Geology (free online book)', 'https://opengeology.org/historicalgeology/')
STULL = ('Roland Stull: Practical Meteorology, an Algebra-based Survey of Atmospheric Science (free online book)', 'https://www.eoas.ubc.ca/books/Practical_Meteorology/')
WEBB = ('Paul Webb: Introduction to Oceanography (free online book)', 'https://rwu.pressbooks.pub/webboceanography/')
SCHMITTNER = ('Andreas Schmittner: Introduction to Climate Science (free online book)', 'https://open.oregonstate.education/climatescience/')
GEOINFO = ('David DiBiase and others: The Nature of Geographic Information (free online text, Penn State)', 'https://www.e-education.psu.edu/natureofgeoinfo/c1.html')
EEDS = ('Abernathey and others: An Introduction to Earth and Environmental Data Science (free online book)', 'https://earth-env-data-science.github.io/intro.html')
PERKINS = ('Dexter Perkins: Mineralogy (free online book)', 'https://opengeology.org/Mineralogy/')
JLPET = ('Dexter Perkins: Petrology, an Introduction to Igneous and Metamorphic Rocks and Processes (free online book)', 'https://opengeology.org/petrology/')
SOUTHARD = ('John Southard: Introduction to Fluid Motions, Sediment Transport, and Current-Generated Sedimentary Structures (free, MIT)', 'https://ocw.mit.edu/courses/12-090-introduction-to-fluid-motions-sediment-transport-and-current-generated-sedimentary-structures-fall-2006/')
WALDRON = ('Waldron and Snyder: Geological Structures, a Practical Introduction (free online book)', 'https://pressbooks.openeducationalberta.ca/introductorystructuralgeology/')
MIT_163 = ('MIT OpenCourseWare 12.163 Surface Processes and Landscape Evolution (Fall 2004)', 'https://ocw.mit.edu/courses/12-163-surface-processes-and-landscape-evolution-fall-2004/')
FREEZE = ('Freeze and Cherry: Groundwater (1979, free online)', 'https://gw-project.org/books/groundwater/')
GPG = ('GeoSci.xyz: Geophysics for Practicing Geoscientists (free online book)', 'https://gpg.geosci.xyz/')
HELSEL = ('Helsel and others: Statistical Methods in Water Resources (U.S. Geological Survey, 2020, free)', 'https://pubs.usgs.gov/publication/tm4A3')
FHWA_SOILS = ('Federal Highway Administration: Soils and Foundations Reference Manual (free)', 'https://www.fhwa.dot.gov/engineering/geotech/pubs/nhi06088.pdf')
USGS_MCS = ('U.S. Geological Survey: Mineral Commodity Summaries (free, new each year)', 'https://www.usgs.gov/centers/national-minerals-information-center/mineral-commodity-summaries')
TARBOTON = ('David Tarboton: Rainfall-Runoff Processes (free online workbook, Utah State University)', 'https://hydrology.usu.edu/rrp/Workbook.htm')
HEM = ('John Hem: Study and Interpretation of the Chemical Characteristics of Natural Water (U.S. Geological Survey, 1985, free)', 'https://pubs.usgs.gov/publication/wsp2254')
MIT_744 = ('MIT OpenCourseWare 12.744 Marine Isotope Chemistry (Fall 2012)', 'https://ocw.mit.edu/courses/12-744-marine-isotope-chemistry-fall-2012/')
BRUNE_AIR = ('William Brune: Fundamentals of Atmospheric Science, the lesson on atmospheric composition (free online course text, Penn State METEO 300)', 'https://www.e-education.psu.edu/meteo300/')
BRUNE = ('William Brune: Fundamentals of Atmospheric Science (free online course text, Penn State METEO 300)', 'https://www.e-education.psu.edu/meteo300/')
STEWART = ('Robert Stewart: Introduction to Physical Oceanography (free online book)', 'https://open.umn.edu/opentextbooks/textbooks/20')
CLIMLAB = ('Brian Rose: The Climate Laboratory (free online book)', 'https://brian-rose.github.io/ClimateLaboratoryBook/')
AR6_WG1 = ('IPCC: Climate Change 2021, The Physical Science Basis (free)', 'https://www.ipcc.ch/report/ar6/wg1/')
AR6_SYR = ('IPCC: Climate Change 2023, Synthesis Report (free)', 'https://www.ipcc.ch/report/ar6/syr/')
JETSTREAM = ('NOAA: JetStream, an online school for weather (free)', 'https://www.noaa.gov/jetstream')
METED = ('UCAR COMET: MetEd training lessons (free with registration)', 'https://www.meted.ucar.edu/')
MIT_003 = ('MIT OpenCourseWare 12.003 Atmosphere, Ocean and Climate Dynamics (Fall 2008)', 'https://ocw.mit.edu/courses/12-003-atmosphere-ocean-and-climate-dynamics-fall-2008/')
MIT_800 = ('MIT OpenCourseWare 12.800 Fluid Dynamics of the Atmosphere and Ocean (Fall 2004)', 'https://ocw.mit.edu/courses/12-800-fluid-dynamics-of-the-atmosphere-and-ocean-fall-2004/')
MIT_802 = ('MIT OpenCourseWare 12.802 Wave Motion in the Ocean and the Atmosphere (Spring 2008)', 'https://ocw.mit.edu/courses/12-802-wave-motion-in-the-ocean-and-the-atmosphere-spring-2008/')
MIT_742 = ('MIT OpenCourseWare 12.742 Marine Chemistry (Fall 2006)', 'https://ocw.mit.edu/courses/12-742-marine-chemistry-fall-2006/')
MIT_520 = ('MIT OpenCourseWare 12.520 Geodynamics (Fall 2006)', 'https://ocw.mit.edu/courses/12-520-geodynamics-fall-2006/')
MIT_510 = ('MIT OpenCourseWare 12.510 Introduction to Seismology (Spring 2010)', 'https://ocw.mit.edu/courses/12-510-introduction-to-seismology-spring-2010/')
NOAA_PALEO = ('NOAA National Centers for Environmental Information: Paleoclimatology (free)', 'https://www.ncei.noaa.gov/products/paleoclimatology')
EVENSEN = ('Evensen, Vossepoel and van Leeuwen: Data Assimilation Fundamentals (2022, open access)', 'https://link.springer.com/book/10.1007/978-3-030-96709-3')
OBAS = ('National Academies: On Being a Scientist, a Guide to the Responsible and Ethical Conduct of Research (the online edition, which replaces the third edition of 2009)', 'https://nap.nationalacademies.org/pubs/29488/')
ASBOG = ('National Association of State Boards of Geology (ASBOG): the blueprints of the two national exams and the candidate handbook', 'https://asbog.org/documents/blueprints.php')
USGS_FIELD = ('U.S. Geological Survey: National Geologic Map Database, with map standards and symbols (free)', 'https://ngmdb.usgs.gov/')

# ---------------- high school: one new course ----------------
C('H15', 'Earth and space science', 'L', ['H1', 'H8'], ['H9', 'J7'],
  'Earth as a system, at the level of the national high school standards: the Sun, the planets and the universe; how rocks are dated and what they record; the inside of Earth and the motion of its plates; minerals, rocks and the rock cycle; earthquakes and volcanoes; water, weathering and landscapes; the atmosphere, weather and the ocean; the carbon cycle and the energy budget; climate and how it is changing; and the resources and hazards people live with.',
  'This is the high school course the whole degree grows from, and the only one that shows rock, water, air, life and sky as one system. It covers the high school Earth and space science standards that most states use in some form.',
  'Explains a landscape, a storm or an earthquake with matter and energy, reads graphs and maps of real Earth data, tells how scientists know the age of a rock, and separates what the evidence shows about climate from what people decide to do about it.',
  CK12_HS,
  [('The solar system, the motion of the planets and the energy of the Sun', 'Stars, light and the history of the universe', 'Use a planet\'s distance to find its year, from supplied data.'),
   ('Reading time in rocks: relative and radiometric dating', 'Inside Earth and the motion of its plates', 'Find an age and a plate speed from supplied measurements.'),
   ('Minerals, rocks and the rock cycle', 'Earthquakes and volcanoes', 'Locate an earthquake from three supplied records.'),
   ('Water, weathering and the shaping of the land', 'The atmosphere: layers, pressure, winds and weather', 'Week 7 midterm; explain a supplied weather map.'),
   ('The ocean: salt, heat, currents and tides', 'The energy budget and the carbon cycle', 'Balance a simple energy budget for a planet.'),
   ('Climate: evidence, causes and models', 'Resources, hazards and living well on Earth', 'Read a trend and its uncertainty from a real record.')],
  'Make a guide to the Earth science of one real place you know or choose from a list: its rocks and their ages, its landforms and what made them, its weather and climate from published averages, one hazard and one resource. Use at least one graph you drew from real data, one labeled map and one cross-section, and name every source.')

# ---------------- college: the introductory courses written here ----------------
C('C1', 'Physical geology: Earth materials and processes', 'F', ['H8'], ['H15', 'H9'],
  'What Earth is made of and how it works: plate tectonics and its evidence, the interior and isostasy, minerals and how to identify them, igneous rocks and volcanoes, weathering, soils and sedimentary rocks, metamorphic rocks, relative and absolute time, faults, folds and mountain belts, earthquakes, streams, landslides and groundwater, and the work of ice, wind and waves.',
  'This is the first course of nearly every geology degree and the prerequisite for the rest. Its subjects return, deeper, in all twelve courses of the solid Earth track and in all eight domains of the licensing exams.',
  'Identifies the common minerals and rocks from supplied descriptions and says how each formed, reads a simple geologic map and cross-section, works out a sequence of events, locates an earthquake, and explains a landform by the process that made it.',
  EARLE,
  [('Plate tectonics: the evidence, the boundaries and the driving forces', "Earth's interior, isostasy and heat", 'Classify plate boundaries on a supplied map and find a plate speed.'),
   ('Minerals: structure, properties and identification', 'Magma, crystallization and igneous rocks', 'Identify minerals and name rocks from a supplied table.'),
   ('Volcanoes: eruption styles, products and hazards', 'Weathering, soils and sedimentary rocks', 'Match volcanic products to the magma that made them.'),
   ('Metamorphism and metamorphic rocks', 'Geologic time: relative order and radiometric ages', 'Week 7 midterm; order the events in a supplied cross-section.'),
   ('Stress, faults, folds and mountain building', 'Earthquakes: waves, location, magnitude and shaking', 'Locate an earthquake and find its magnitude from supplied records.'),
   ('Streams, floods, landslides and groundwater', 'Glaciers, deserts and shorelines', 'Explain a supplied landscape by its processes.')],
  'Write an illustrated geologic story of one supplied region: the rocks and minerals, their order and ages, the structures, the plate setting, the landscape and the hazards, with a labeled map, a cross-section, and a paragraph on what evidence would change the story.')

C('C2', 'Historical geology: Earth and life through time', 'F', ['C1'], ['H7'],
  'The history of Earth and its life, and how it is read: principles of stratigraphy, radiometric dating and the geologic time scale, how fossils form and how they date rocks, the origin of Earth and the Hadean, Archean and Proterozoic, oxygen and snowball Earth, the main fossil groups, the Paleozoic, Mesozoic and Cenozoic with their mass extinctions, and the Quaternary, human evolution and the debate over the Anthropocene.',
  'Geologists tell time with rocks and fossils, and every map and correlation depends on it. The course is standard in a geology degree, and stratigraphy and paleontology make up one domain of the licensing exams.',
  'Places events on the current time scale, uses fossils and unconformities to correlate and date strata, recognizes the main fossil groups from descriptions and drawings, and weighs the evidence for the causes of a mass extinction.',
  HISTGEO,
  [('Reading strata: principles, contacts and unconformities', 'Dating rocks and building the geologic time scale', 'Build a history from a supplied stratigraphic section.'),
   ('Fossils: how they form and what they leave out', 'Evolution, extinction and dating rocks with fossils', 'Correlate three sections with supplied fossil ranges.'),
   ('The origin of Earth, the Hadean and the Archean', 'The Proterozoic: oxygen, supercontinents and snowball Earth', 'Weigh supplied evidence for early oxygen.'),
   ('The main fossil groups, from microfossils to vertebrates', 'The early Paleozoic: the Cambrian and Ordovician radiations', 'Week 7 midterm; identify fossil groups from drawings.'),
   ('The late Paleozoic: forests, ice and the end-Permian extinction', 'The Mesozoic: Pangea divides, dinosaurs and birds, and the end of the Cretaceous', 'Compare two mass extinctions with supplied data.'),
   ('The Cenozoic: mammals, mountains and cooling', 'The Quaternary, human evolution and the Anthropocene question', 'Read a cooling trend from the deep-sea oxygen record.')],
  'Reconstruct the history of one supplied basin from its section, fossils and dates: the environments in order, the gaps, the correlations to the time scale, the events that reach the whole world and the ones that are only local, with a chart to scale and a statement of what is uncertain.')

C('C3', 'Weather and the atmosphere: an introduction to meteorology', 'T', ['H4'], ['H9', 'H15'],
  'How the atmosphere works and how weather is forecast: composition, pressure and temperature, the energy of sunlight and the seasons, humidity and the change of water between its phases, stability and clouds, how rain, snow and hail form, forces and winds, the global circulation and the jet streams, air masses and fronts, midlatitude cyclones, thunderstorms and tornadoes, hurricanes, and forecasting with observations, models and probability.',
  'It is the first course in the atmosphere track and useful to anyone who reads a forecast. Its quantities, from the lapse rate to the geostrophic wind, are derived and used again in the thermodynamics and dynamics courses.',
  'Reads a surface map, a sounding and a satellite description, computes humidity, cloud base and wind from supplied data, explains why a storm formed where it did, and states a forecast as a probability.',
  STULL,
  [('The atmosphere: composition, pressure, density and layers', 'Sunlight, infrared radiation, seasons and daily temperature', 'Compute pressure and noon Sun angle for a supplied place.'),
   ('Humidity, dew point and changes of phase', 'Lapse rates, stability and clouds', 'Find a cloud base from surface data.'),
   ('How rain, snow and hail form', 'Forces and winds: pressure gradient, Coriolis and friction', 'Compute a geostrophic wind from supplied isobars.'),
   ('The global circulation and the jet streams', 'Air masses and fronts', 'Week 7 midterm; find the fronts on a supplied map.'),
   ('Midlatitude cyclones: birth, growth and decay', 'Thunderstorms, lightning and tornadoes', 'Judge a storm environment from a supplied sounding.'),
   ('Hurricanes: structure, hazards and seasons', 'Forecasting: observations, models and probability', 'Score a week of supplied probability forecasts.')],
  'Keep a two-week weather log for one place, from your own readings or a supplied record: temperature, pressure, wind, clouds and rain, with a forecast written each day before the day arrives. Explain each change with maps and the ideas of the course, and score your forecasts against persistence.',
  ('For short, official explanations with pictures, use the National Weather Service school JetStream.', [[JETSTREAM[0], JETSTREAM[1]]]))

C('C4', 'Introduction to oceanography', 'T', ['H8'], ['C1', 'H9'],
  'The ocean as rock, water, motion and life: basins, ridges and trenches, marine sediments, salinity, temperature and density, light and sound in the sea, winds and surface currents, deep circulation, waves, tides, coasts and sea level, productivity and food webs, nutrients, oxygen, carbon and acidification, and the ocean\'s part in climate, with El Niño as the main example.',
  'The ocean holds most of the water, heat and quickly exchanged carbon of the climate system. This course prepares you for physical oceanography, ocean biogeochemistry and climate dynamics, and it introduces the coastal processes that geologists meet in hazards work.',
  'Explains the shape and age of the seafloor, computes density contrasts, wave speeds and tidal ranges from supplied data, traces a water mass and a current, and describes how nutrients and light control life in the sea.',
  WEBB,
  [('Ocean basins, ridges, trenches and the age of the seafloor', 'Marine sediments and what they record', 'Compute seafloor age and depth from a spreading rate.'),
   ('Seawater: salinity, temperature and density', 'Light, sound and heat in the sea', 'Find a sound path or a mixed layer from a supplied profile.'),
   ('Winds, Ekman transport and surface currents', 'The deep circulation and water masses', 'Trace a water mass on supplied sections.'),
   ('Waves: from wind to surf', 'Tides: forces, patterns and predictions', 'Week 7 midterm; read a tide curve and a wave record.'),
   ('Coasts, beaches and sea level', 'Life in the sea: productivity and food webs', 'Read a sea-level trend from the tide-gauge record.'),
   ('Nutrients, oxygen, carbon and acidification', 'The ocean in climate: heat, El Niño and what people take from the sea', 'Compare two El Niño years with the real index.')],
  'Take one stretch of coast or one ocean region from a list and describe it as an oceanographer would: its seafloor and sediments, water properties, currents, waves and tides, life and human use, with at least two graphs from real or supplied data and one explained forecast of how it may change.')

C('C5', 'The climate system and climate change', 'T', ['H4', 'H8'], ['C3', 'C4', 'H6'],
  'How climate works, how it has changed and how scientists judge what comes next: the energy balance and the greenhouse effect, circulation, the carbon cycle, orbital, solar and volcanic drivers, ice ages and deep time, the measured record of temperature, sea level and ice, radiative forcing, feedbacks and climate sensitivity, models and projections, detection and attribution, extremes, impacts and adaptation, and emissions and international agreements.',
  'Climate joins every part of this school, and it is the subject people most often hear about at second hand. This course works from the real records and from the assessed numbers of the Intergovernmental Panel on Climate Change, with their stated confidence.',
  'Builds a planetary energy balance, reads the real carbon dioxide, temperature, sea-level and ice records with their base periods and uncertainties, computes a forcing and a warming, and separates scientific findings from policy choices.',
  SCHMITTNER,
  [('Energy balance and the greenhouse effect', 'How air and ocean move heat', 'Compute the temperature of a planet with and without its greenhouse effect.'),
   ('The carbon cycle: stores, flows and lifetimes', 'Natural drivers: orbit, Sun and volcanoes', 'Balance a year of the global carbon budget.'),
   ('Climates of the past: ice ages and deep time', 'The measured record: temperature, sea level and ice', 'Compute trends from the real records.'),
   ('Radiative forcing and climate sensitivity', 'Feedbacks: water vapor, ice and clouds', 'Week 7 midterm; compute a warming from a forcing and a feedback.'),
   ('Climate models, scenarios and projections', 'Detection, attribution and extremes', 'Compare a simple model with the observed record.'),
   ('Impacts, risk and adaptation', 'Emissions, energy and agreements between nations', 'Describe three policy choices and the case made for and against each.')],
  'Answer one climate question that can be settled with public data, such as whether warming has sped up or whether sea ice is falling at both poles: state the question, analyze a real record in the page, show the uncertainty, compare your answer with an assessment report, and say what the data cannot tell.',
  ('For the assessed numbers and their confidence, use the summary of the latest physical science report.', [[AR6_WG1[0], AR6_WG1[1]]]))

C('C6', 'Maps, field methods and geographic information', 'F', ['C1'], ['H3', 'H6'],
  'The working skills of an Earth scientist: coordinates, datums and projections, topographic maps and profiles, compass and clinometer, strike and dip, field notes, describing rock and soil, measuring sections and logging core, reading geologic maps and drawing cross-sections, air photos, lidar and satellite images, geographic information systems (vector and raster data, overlay and interpolation), surveying and satellite positioning, and planning safe field work.',
  'General and field geology is the largest domain of the Fundamentals of Geology exam, and employers name maps and spatial data among the skills they look for first. Everything here is practiced on supplied maps, notes, photographs described in words, and data.',
  'Locates points in several coordinate systems, reads and draws contours, profiles and cross-sections, records strike, dip and lithology in standard form, chooses a projection and a spatial method for a purpose, and plans a safe day of field work.',
  GEOINFO,
  [('Coordinates, datums and map projections', 'Topographic maps: contours, profiles and gradients', 'Draw a profile and find a slope from a supplied map.'),
   ('Compass and clinometer: strike, dip and finding your position', 'Field notes, and describing rocks and soils', 'Correct a supplied page of field notes.'),
   ('Measuring sections and logging core', 'Geologic maps: units, contacts and the rule of Vs', 'Read dip directions from outcrop patterns.'),
   ('Cross-sections from geologic maps', 'Air photos, lidar and satellite images', 'Week 7 midterm; draw a cross-section from a supplied map.'),
   ('Geographic information systems I: vector and raster data', 'Geographic information systems II: overlay, distance and interpolation', 'Choose sites with a supplied set of map layers.'),
   ('Remote sensing: spectra, bands and indices', 'Surveying, satellite positioning, and planning safe field work', 'Write a field plan with a hazard check.')],
  'Prepare a complete map package for one supplied quadrangle: a base map with its coordinate system stated, station notes in standard form, a geologic map with legend, a cross-section, a simple spatial analysis that answers one question, and a page on accuracy and sources of error.')

C('C7', 'Scientific computing for Earth science in Python', 'P', ['H14', 'H5'], ['C5', 'H6'],
  'Python applied to real Earth records and simple models, in the page: numbers and units, reading and cleaning a record, plots, averages, anomalies and seasonal cycles, trends and their uncertainty, interpolation and profiles, Monte Carlo methods, root finding, box models and differential equations, diffusion, spectra of tides and ice ages, grids and maps, and code that others can check. The school\'s own earth module carries the records and the standard formulas.',
  'Weather, ocean, climate, groundwater and seismology are computational sciences, and the professional statements for both tracks ask for programming, data analysis and visualization. The skills are used in every later course.',
  'Writes short, tested programs that read a real record, handle gaps and units, compute a trend with an honest uncertainty, simulate a box model or diffusion, and find the periods in a time series.',
  EEDS,
  [('Numbers, units and the earth module', 'Reading a real record: gaps, flags and base periods', 'Load a real record and report what is missing.'),
   ('Plots that tell the truth: series, profiles and maps', 'Averages, anomalies and seasonal cycles', 'Separate the seasonal cycle from the carbon dioxide record.'),
   ('Trends and their uncertainty', 'Interpolation, profiles and vertical integrals', 'Fit a trend and check its residuals.'),
   ('Monte Carlo: propagating uncertainty and chance', 'Root finding and age problems', 'Week 7 midterm; date a rock with uncertainty.'),
   ('Box models: carbon, water and heat', 'Diffusion: heat in the ground and the shape of hillslopes', 'Simulate a pulse of carbon in a box model.'),
   ('Spectra: tides, El Niño and the ice ages', 'Grids, maps and code that others can check', 'Find the periods in a real record.')],
  'Build a small, documented program that answers one question about Earth with one of the real records in the page: load and check the data, analyze them, test the code on a case with a known answer, plot the result with its uncertainty, and write a one-page note that a reader could use to repeat it.')

# ---------------- bachelor's: the solid Earth, water and landscapes ----------------
C('S1', 'Mineralogy and crystallography', 'F', ['C1', 'C9'], ['C15', 'C12'],
  'The solids that rocks are made of: symmetry, lattices and the crystal systems, Miller indices and stereographic projection, crystal chemistry and Pauling\'s rules, X-ray diffraction, physical properties and identification, optical mineralogy with the polarizing microscope, mineral formulas and solid solution, the silicate structures, the carbonates, oxides, sulfides and other groups, and mineral stability and the part minerals play in health and industry.',
  'Every rock name, every ore body and much of soil behavior begins with minerals. Mineralogy opens the second domain of the licensing exams and is the prerequisite for petrology and geochemistry.',
  'Assigns symmetry and indices from supplied crystal drawings, calculates a formula from an analysis, indexes a simple diffraction pattern, and identifies the rock-forming minerals from hand-sample and optical properties.',
  PERKINS,
  [('Symmetry, lattices and the seven crystal systems', 'Miller indices and stereographic projection of crystals', 'Index the faces of supplied crystals.'),
   ('Crystal chemistry: bonding, radii, coordination and Pauling\'s rules', 'X-ray diffraction and Bragg\'s law', 'Find a unit cell from a supplied diffraction pattern.'),
   ('Physical properties and identification in hand sample', 'Optical mineralogy I: refractive index, relief and birefringence', 'Identify unknowns from a supplied table of properties.'),
   ('Optical mineralogy II: extinction, sign and interference figures', 'Mineral formulas, solid solution and end members', 'Week 7 midterm; recalculate a supplied analysis to a formula.'),
   ('Silicates I: olivine, garnet, pyroxenes and amphiboles', 'Silicates II: micas, clays, feldspars and quartz', 'Classify silicates by structure and composition.'),
   ('Carbonates, oxides, sulfides, sulfates and halides', 'Mineral stability, and minerals in health and industry', 'Read a stability diagram and explain a mineral hazard.')],
  'Prepare a mineral portfolio for ten supplied unknowns: the physical and optical properties that identify each, its structure and formula, its solid solutions, the rocks it forms in and what it tells about their history, with two formulas recalculated from supplied analyses and one identification you were unsure of explained.')

C('S2', 'Igneous and metamorphic petrology', 'F', ['S1'], ['C7'],
  'How rocks crystallize and recrystallize: textures and classification, melting of the mantle and crust, phase diagrams from the phase rule to ternary systems, trace elements in melting and crystallization, the physics of magma and eruptions, magmatism in each plate setting, metamorphic textures and protoliths, facies and grade, reactions and compositional diagrams, geothermometry and geobarometry, pressure–temperature–time paths, and metamorphism in subduction and collision.',
  'Igneous and metamorphic rocks make up most of the crust and record its heat and movement. Together with mineralogy and geochemistry they form one domain of the licensing exams, and phase diagrams are the reasoning tool of the graduate courses.',
  'Names rocks from modes and analyses, follows a melt through binary and ternary diagrams with the lever rule, models trace elements in melting and crystallization, and derives a pressure and temperature history from supplied mineral data.',
  JLPET,
  [('Textures and classification of igneous rocks', 'Why the mantle and crust melt', 'Name rocks from supplied modes and analyses.'),
   ('Phase diagrams I: the phase rule, eutectics and solid solution', 'Phase diagrams II: peritectics and ternary systems', 'Follow a cooling melt with the lever rule.'),
   ('Trace elements in melting and crystallization', 'Magma physics: viscosity, ascent, gas and eruption', 'Model a trace element in a supplied lava series.'),
   ('Igneous rocks in their plate settings', 'Metamorphism: agents, textures and protoliths', 'Week 7 midterm; match rock suites to tectonic settings.'),
   ('Index minerals, facies and facies series', 'Metamorphic reactions and compositional diagrams', 'Plot a supplied assemblage on a compatibility diagram.'),
   ('Geothermometers, geobarometers and pressure–temperature–time paths', 'Metamorphism in subduction, collision and around intrusions', 'Derive a path from supplied mineral data.')],
  'Interpret one supplied suite of igneous rocks and one of metamorphic rocks from the same mountain belt: classify them, model the melting or crystallization with trace elements, estimate the pressures and temperatures, and combine the evidence into a tectonic history with its uncertainties.')

C('S3', 'Sedimentology and stratigraphy', 'F', ['C1', 'C2'], ['S1', 'C10'],
  'From grain to basin: weathering and grain size, flow and sediment transport, bedforms and sedimentary structures, siliciclastic rocks and their provenance and diagenesis, carbonates and evaporites, facies and Walther\'s law, river, desert, lake and glacial environments, deltas, shores, shelves and the deep sea, stratigraphic units and codes, correlation with logs, sequence stratigraphy, and basin subsidence and age models.',
  'Sedimentary rocks hold the record of climate and life, most groundwater and most fuels. Sedimentology and stratigraphy lead one domain of the licensing exams and underlie hydrogeology, engineering geology and energy work.',
  'Computes grain-size statistics and settling velocities, interprets structures and facies in a measured section, names rocks from supplied point counts, correlates logs, and explains strata with sea level, sediment supply and subsidence.',
  SOUTHARD,
  [('Weathering, grain size and texture', 'Flow, settling and the start of sediment motion', 'Compute statistics from a supplied sieve analysis.'),
   ('Bedforms and sedimentary structures', 'Sandstones and mudrocks: classification, provenance and diagenesis', 'Read flow direction and strength from supplied structures.'),
   ('Carbonates, evaporites and biochemical rocks', 'Facies, facies models and Walther\'s law', 'Name carbonate rocks and their settings.'),
   ('Rivers, fans, deserts, lakes and glaciers', 'Deltas, shorelines, shelves and the deep sea', 'Week 7 midterm; interpret a supplied measured section.'),
   ('Stratigraphic units: rock, time, fossils, magnetism and chemistry', 'Correlation with sections and well logs', 'Correlate four supplied logs.'),
   ('Sequence stratigraphy and sea level', 'Basins: subsidence, burial and age models', 'Backstrip one supplied well.')],
  'Interpret a supplied set of three measured sections and two well logs from one basin: describe the facies, reconstruct the environments, correlate the sections, mark the sequences, build an age model from the supplied dates, and draw a restored cross-section with the reasoning written beside it.')

C('S4', 'Structural geology and tectonics', 'F', ['C1', 'C15'], ['C12', 'C6'],
  'How rocks deform and plates move: stress and the Mohr circle, strain, rock strength, friction and pore pressure, creep and the brittle to ductile change, faults and Anderson\'s theory, joints and veins, folds, foliations, lineations and shear zones, the stereonet, three-point problems, structure contours and balanced sections, plate motions on a sphere, triple junctions, and the structure of rifts, subduction zones, collisions and transform margins.',
  'Structure controls where water, oil, ore and failure planes go. It leads the structure, tectonics and seismology domain of the licensing exams, and the stereonet is a tool of engineering geology and seismology as well.',
  'Solves Mohr circle and failure problems, plots and rotates structures on a stereonet, finds true dip, thickness and fault slip from map data, draws and checks a cross-section, and computes plate velocities from Euler poles.',
  WALDRON,
  [('Stress: tractions, principal stresses and the Mohr circle', 'Strain and how it is measured', 'Resolve the stress on a supplied fault plane.'),
   ('Rock strength, friction and pore pressure', 'Creep, viscosity and the brittle to ductile change', 'Find the strength of the crust at depth.'),
   ('Faults: geometry, slip and Anderson\'s theory', 'Joints, veins and dikes', 'Find net slip from supplied offsets.'),
   ('Folds: geometry and mechanisms', 'Foliations, lineations and shear zones', 'Week 7 midterm; read shear sense from drawings.'),
   ('The stereonet: planes, lines and rotations', 'Three-point problems, structure contours and balanced sections', 'Plot supplied readings and find a fold axis.'),
   ('Plate motions: Euler poles, velocities and triple junctions', 'Rifts, subduction, collision and transform margins', 'Compute a plate velocity at a supplied place.')],
  'Analyze one supplied map area with its orientation data: plot the data on a stereonet, find the fold axes and the fault slip, draw and balance a cross-section, work out the principal stress directions, and place the structures in a plate tectonic setting with the evidence for and against.')

C('S5', 'Geomorphology and Quaternary geology', 'F', ['C1'], ['C6', 'C10'],
  'How landscapes form and change: uplift, base level and erosion, weathering and soils, hillslopes and landslides, river channels, long profiles and terraces, drainage basins, floodplains and fans, karst, coasts, glacial and periglacial landforms, wind and loess, dating of the last 2.6 million years, Quaternary stratigraphy and sea level, active tectonics and the mapping of surficial deposits.',
  'Most people live on Quaternary deposits, and most geologic hazards act on them. Surficial processes and Quaternary geology form the second largest domain of the Fundamentals of Geology exam, and the course supports hydrology, engineering geology and climate work.',
  'Explains a landform by process and history, computes channel slope, shear stress and stream power, reads soil profiles and terraces, chooses and interprets a dating method, and maps surficial units from supplied images and notes.',
  MIT_163,
  [('Landscapes as systems: uplift, base level and erosion', 'Weathering and soils: horizons, orders and time', 'Compute an erosion rate from a supplied sediment load.'),
   ('Hillslopes: creep, slides and flows', 'Rivers I: channels, hydraulic geometry and sediment', 'Compute shear stress and grain motion in a supplied reach.'),
   ('Rivers II: long profiles, stream power and terraces', 'Drainage basins, floodplains and alluvial fans', 'Read incision from supplied terrace ages.'),
   ('Karst: sinkholes, caves and springs', 'Coasts: beaches, barriers and cliffs', 'Week 7 midterm; interpret a supplied karst map.'),
   ('Glacial erosion, deposits and landforms', 'Frozen ground, dunes and loess', 'Reconstruct an ice margin from supplied deposits.'),
   ('Dating the Quaternary: radiocarbon, luminescence and cosmogenic nuclides', 'Quaternary stratigraphy, sea level, active faults and surficial maps', 'Find a slip rate from supplied offsets and ages.')],
  'Explain one supplied landscape from its elevation data, soils, deposits and dates: draw a surficial map with units, reconstruct the sequence of events, compute at least two rates (incision, retreat, slip or erosion), and state the hazard the landscape carries today.')

C('S6', 'Geochemistry and geochronology', 'T', ['C9', 'S1'], ['C13', 'C7'],
  'The chemistry of Earth and the clocks inside it: the origin and distribution of the elements, thermodynamics of natural reactions, water chemistry and the carbonate system, mineral solubility and weathering, oxidation and reduction with Eh–pH diagrams, adsorption and rates, trace elements and rare earth patterns, radioactive decay and isochrons, uranium–lead dating, argon dating and cooling ages, stable isotopes, and isotopes as tracers and mixing tools.',
  'Ages and compositions turn a rock\'s description into its history, and the chemistry of water decides what a well delivers. Geochemistry sits in the second domain of the licensing exams and leads to the graduate course in geochemistry.',
  'Computes saturation and pH in natural waters, reads an Eh–pH diagram, fits an isochron and a concordia age with uncertainty, interprets a cooling age, and uses stable isotopes to find temperature, source or mixing.',
  HEM,
  [('The elements: origin, abundance and behavior', 'Thermodynamics of reactions in Earth', 'Predict a reaction\'s direction from supplied data.'),
   ('Natural waters: activity, carbonate equilibria and pH', 'Solubility, saturation and weathering', 'Compute a saturation index for a supplied water.'),
   ('Oxidation and reduction: Eh–pH diagrams', 'Adsorption, ion exchange and reaction rates', 'Place a supplied groundwater on an Eh–pH diagram.'),
   ('Trace elements and rare earth patterns', 'Radioactive decay and isochrons', 'Week 7 midterm; fit an isochron to supplied data.'),
   ('Uranium–lead dating and concordia', 'Argon dating, fission tracks and cooling ages', 'Interpret a discordant set of ages.'),
   ('Stable isotopes: fractionation, water and past temperature', 'Isotopes as tracers: mixing, sources and radiocarbon', 'Find a mixing fraction from supplied isotopes.')],
  'Date and trace one supplied problem, such as the age and source of an ore, a lava flow or a groundwater: choose the systems that can answer, reduce the supplied data, compute ages or sources with uncertainties, test the assumptions, and report what remains open.')

C('S7', 'Geophysics: seismology, gravity, magnetism and heat', 'T', ['C1', 'C11', 'C15'], ['C16', 'S4'],
  'Seeing inside Earth with physics: elastic waves, ray paths, refraction and reflection surveys, earthquake location and moment, focal mechanisms, Earth\'s layers, the gravity field and its corrections, isostasy and flexure, the magnetic field, paleomagnetism and seafloor stripes, heat flow and the cooling of the seafloor, electrical, electromagnetic and radar surveys, and borehole logging, with integrated interpretation.',
  'Most of what is known below a few kilometers comes from geophysics, and near-surface surveys guide groundwater, engineering and mineral work. Seismology and geophysical methods appear in several domains of the licensing exams.',
  'Interprets refraction and reflection data, locates an earthquake and reads its mechanism, reduces gravity data to an anomaly and models a body, dates seafloor from magnetic stripes, and chooses a survey for a stated target.',
  GPG,
  [('Elastic waves and rock properties', 'Ray paths, travel times and seismic refraction', 'Find layer depths from a supplied refraction survey.'),
   ('Seismic reflection: moveout, stacking and resolution', 'Earthquakes: location, moment and magnitude', 'Pick velocities from a supplied gather.'),
   ('Focal mechanisms and stress drop', 'Earth\'s interior from seismic waves', 'Read supplied beach balls in their plate setting.'),
   ('Gravity: the geoid, corrections and anomalies', 'Isostasy and the bending of the lithosphere', 'Week 7 midterm; reduce a supplied gravity profile.'),
   ('Magnetism: the field, paleomagnetism and seafloor stripes', 'Heat flow, geotherms and the cooling seafloor', 'Find a spreading rate from a supplied magnetic profile.'),
   ('Electrical, electromagnetic and radar surveys', 'Borehole logs and combined interpretation', 'Interpret a supplied sounding and log.')],
  'Design and interpret a survey for one supplied problem (depth to bedrock, a buried fault, a salt-water boundary or a mineral target): choose and justify the methods, process the supplied data, model the result, compare two interpretations that both fit, and recommend where to drill.')

C('S8', 'Hydrology: rain, rivers and floods', 'T', ['C1', 'C14'], ['C7', 'C13'],
  'Water at and near the land surface: the water balance, measuring rain and design storms, evaporation and transpiration, soil water and infiltration, runoff and the curve number, hydrographs and the unit hydrograph, open-channel flow and stream gauging, flood frequency, flood routing, snow, drought and low flow, water quality loads, watershed models, water rights and a changing climate.',
  'Floods are among the costliest hazards, and every water supply begins with a balance. Hydrology is one of the subjects federal agencies count toward meteorologist and hydrologist positions, and it is the surface half of the hydrogeology course.',
  'Closes a water balance, computes evaporation, infiltration and runoff from supplied data, builds and routes a hydrograph, estimates a 100-year flood with its uncertainty, and explains what that phrase does and does not mean.',
  TARBOTON,
  [('The water cycle and the water balance', 'Rain: gauges, areal averages and design storms', 'Close the water balance of a supplied basin.'),
   ('Evaporation and transpiration', 'Soil water and infiltration', 'Compute infiltration and runoff for a supplied storm.'),
   ('How runoff forms, and the curve number', 'Hydrographs and the unit hydrograph', 'Separate baseflow and derive a unit hydrograph.'),
   ('Open-channel flow and stream gauging', 'Flood frequency', 'Week 7 midterm; fit a flood record and state the uncertainty.'),
   ('Flood routing', 'Snowpack and snowmelt', 'Route a supplied hydrograph through a reach.'),
   ('Drought, low flow and water quality loads', 'Watershed models, water rights and a changing climate', 'Compute a load and compare two water allocation rules.')],
  'Write a hydrologic report for one supplied watershed: water balance, design storm, runoff hydrograph, flood frequency with confidence limits, routing past a town, and a plain-language page for residents on what the flood map means and how sure it is.')

C('S9', 'Hydrogeology', 'T', ['C1', 'C13'], ['S3', 'S8', 'C9'],
  'Water underground: porosity, aquifers and hydraulic head, Darcy\'s law and hydraulic conductivity, layered and anisotropic ground, the flow equation and storage, flow nets, regional flow and exchange with streams, steady and transient flow to wells, slug tests, boundaries and leakage, groundwater chemistry and age, contaminant transport with dispersion, sorption and decay, and site investigation, remediation, saltwater intrusion and subsidence.',
  'Groundwater supplies a large share of the world\'s drinking water and irrigation, and most licensed geologists work with it. Hydrogeology is the largest domain of the Practice of Geology exam.',
  'Maps head and flow direction from wells, computes flow and travel time, analyzes pumping and slug tests, predicts drawdown and capture, estimates the spread and arrival of a contaminant, and judges a monitoring plan.',
  FREEZE,
  [('Porosity, aquifers and hydraulic head', 'Darcy\'s law and hydraulic conductivity', 'Find gradient and flow from three supplied wells.'),
   ('Layers, anisotropy and effective conductivity', 'The flow equation and storage', 'Compute an effective conductivity and a release from storage.'),
   ('Flow nets and seepage', 'Regional flow, and groundwater with streams and lakes', 'Draw and use a flow net under a supplied dam.'),
   ('Steady flow to wells', 'Transient flow to wells: Theis and Cooper–Jacob', 'Week 7 midterm; analyze a supplied pumping test.'),
   ('Slug tests, boundaries, leakage and unconfined aquifers', 'Groundwater chemistry and age', 'Analyze a slug test and a supplied water analysis.'),
   ('Contaminant transport: advection, dispersion, sorption and decay', 'Site investigation, remediation, salt water and subsidence', 'Predict an arrival time and judge a monitoring network.')],
  'Prepare a groundwater report for one supplied site with a suspected release: conceptual model, potentiometric map, aquifer test analysis, plume travel time with a range of parameters, a monitoring plan, and a comparison of two remedies, written so that a non-specialist owner could act on it.')

C('S10', 'Engineering geology and natural hazards', 'T', ['C1', 'C15'], ['S4', 'S5', 'S9'],
  'Ground as a building material and a hazard: describing and classifying soils, weight–volume relations and compaction, effective stress and seepage, consolidation and settlement, shear strength, rock mass quality, slope stability, landslide investigation and repair, earthquake shaking, liquefaction and fault rupture, volcanic, flood, coastal and tsunami hazards, expansive, collapsible and karst ground, foundations, dams and tunnels, and site investigation, risk and professional duty.',
  'Engineering geologists keep structures off ground that will fail. The subject is a full domain on both licensing exams and nearly a fifth of the Practice of Geology exam.',
  'Classifies soil from test data, computes effective stress, settlement and a factor of safety, rates a rock mass, estimates a hazard with its probability, and writes an investigation plan that a reviewer would accept.',
  FHWA_SOILS,
  [('Describing and classifying soils', 'Weight–volume relations and compaction', 'Classify supplied samples and check a compaction test.'),
   ('Effective stress and seepage', 'Consolidation and settlement', 'Compute the settlement of a supplied clay layer.'),
   ('Shear strength of soils', 'Rock mass quality and discontinuities', 'Rate a supplied rock mass.'),
   ('Slope stability and the factor of safety', 'Landslides: investigation, monitoring and repair', 'Week 7 midterm; compute a factor of safety wet and dry.'),
   ('Earthquake shaking, liquefaction and fault rupture', 'Volcanic, flood, coastal and tsunami hazards', 'Estimate a probability of exceedance and explain it.'),
   ('Expansive, collapsible and karst ground; foundations, dams and tunnels', 'Site investigation, risk and professional duty', 'Write a boring plan for a supplied site.')],
  'Write the geologic hazards section of a report for one supplied site: classify the soils, compute stability and settlement, assess earthquake and flood hazard with probabilities, recommend further investigation and mitigation, and state plainly the limits of the work and who must make the final design.')

C('S11', 'Economic geology and energy resources', 'F', ['S2', 'S3'], ['S6', 'S7'],
  'Where the materials and energy people use come from: resources and reserves, grade and tonnage, magmatic, hydrothermal and sea-floor ores, sedimentary and weathering ores, industrial and critical minerals, exploration with geochemistry, geophysics and drilling, sampling and quality control, estimating a resource, petroleum systems, reservoirs and well logs, coal, uranium and geothermal energy, mining methods, water and land effects, reclamation, project economics, and storage of carbon dioxide underground.',
  'Modern life and any change in energy supply depend on mined materials. Economic geology and energy resources form a domain of both licensing exams and one question in six on the Practice of Geology exam.',
  'Recognizes deposit types from supplied evidence, designs a sampling program, estimates tonnage, grade and oil in place, reads a simple log, computes the value of a project, and describes environmental effects and the rules that address them.',
  USGS_MCS,
  [('Resources, reserves, grade and tonnage', 'Magmatic ore deposits', 'Classify a supplied estimate and compute contained metal.'),
   ('Porphyry, skarn and epithermal deposits', 'Sea-floor sulfides, basin-hosted lead and zinc, and their models', 'Identify a deposit type from supplied alteration.'),
   ('Sedimentary and weathering ores: iron, uranium, placers and bauxite', 'Industrial and critical minerals', 'Read supply and import figures from a supplied table.'),
   ('Exploration: geochemistry, geophysics, drilling and quality control', 'Estimating a resource', 'Week 7 midterm; estimate a block model by two methods.'),
   ('Petroleum systems: source, maturity, reservoir, trap and seal', 'Reservoirs, well logs and volumes in place', 'Compute oil in place from supplied logs.'),
   ('Coal, uranium and geothermal energy', 'Mining, water, reclamation, project economics and carbon storage', 'Compute the net present value of a supplied project.')],
  'Evaluate one supplied prospect from regional geology to a decision: deposit or play model, exploration data with quality control, an estimate with its class and uncertainty, a simple cash-flow model, the main environmental effects and duties, and a recommendation that states what would change your mind.')

C('S12', 'Field geology: mapping, investigation and reports', 'F', ['C6', 'S3', 'S4'], ['S2', 'S5', 'S9'],
  'The capstone of the solid Earth track, on supplied maps, outcrop notes and borehole data: planning a field program, reading and building a stratigraphic column, mapping flat, tilted, folded and faulted strata, igneous, metamorphic and surficial terrain, measuring and correlating sections, drawing and testing cross-sections, contouring the subsurface, working out a geologic history, joining geophysical and water data into a site model, and writing the report a professional signs.',
  'A field course is the traditional finish of a geology degree, and general and field geology is about a sixth of each licensing exam. This course practices the reasoning on supplied data. It does not replace weeks outdoors with an instructor, which degrees and many state boards expect.',
  'Makes a defensible map and cross-section from scattered observations, contours a subsurface surface, writes a geologic history, keeps observation apart from interpretation, and writes a clear report with its limits stated.',
  USGS_FIELD,
  [('Planning a field program: questions, access, safety and sampling', 'Building a stratigraphic column and a legend', 'Write a plan and a column for a supplied area.'),
   ('Mapping flat and tilted strata', 'Mapping folded and faulted rocks', 'Complete a map from supplied outcrops.'),
   ('Mapping igneous and metamorphic terrain', 'Mapping surficial deposits', 'Draw contacts and explain each choice.'),
   ('Measured sections and correlation', 'Cross-sections: drawing, testing and restoring', 'Week 7 midterm; find the errors in a supplied section.'),
   ('Boreholes: structure contour and thickness maps', 'From map to geologic history', 'Contour a buried surface from supplied boreholes.'),
   ('Site models: joining rock, water and geophysical data', 'The geologic report and professional responsibility', 'Review a supplied report as a supervisor would.')],
  'Complete one full investigation from supplied data: field plan, geologic map with legend and symbols, two cross-sections, a subsurface contour map, a geologic history, a site model that answers the client\'s question, and a professional report with observation, interpretation, limits and references kept apart.')

# ---------------- bachelor's: atmosphere, ocean and climate ----------------
C('A1', 'Atmospheric thermodynamics', 'T', ['C3', 'C10', 'C15'], ['C9', 'C11'],
  'Heat, water and stability in the atmosphere: the gas laws for dry and moist air, hydrostatic balance and the hypsometric equation, the first law and adiabatic processes, potential temperature and entropy, the Clausius–Clapeyron equation, the measures of moisture, the saturated adiabat and equivalent potential temperature, the skew-T log-p diagram, static and conditional stability, convective energy and inhibition, mixing, fog and entrainment, and soundings in practice.',
  'Thermodynamics decides whether air rises, where cloud forms and how much energy a storm can use. With the dynamics course it meets the six semester hours of dynamics and thermodynamics that federal meteorologist positions require.',
  'Computes thickness, potential temperature, lifted condensation level and wet-bulb temperature, plots and reads a sounding, finds convective energy and inhibition, and explains the stability of a layer in words and numbers.',
  STULL,
  [('Gas laws for dry and moist air', 'Hydrostatic balance and the hypsometric equation', 'Compute the thickness of supplied layers.'),
   ('The first law, heat capacity and adiabatic processes', 'Entropy and potential temperature', 'Follow a parcel over a mountain.'),
   ('Phase changes and the Clausius–Clapeyron equation', 'Measures of moisture and the lifted condensation level', 'Convert between moisture measures for supplied air.'),
   ('Saturated ascent and equivalent potential temperature', 'The skew-T log-p diagram', 'Week 7 midterm; plot and read a supplied sounding.'),
   ('Static stability and buoyancy oscillations', 'Conditional instability, convective energy and inhibition', 'Compute convective energy by layers.'),
   ('Mixing, fog and entrainment', 'Soundings in practice: inversions, boundary layers and indices', 'Compare three supplied soundings and their weather.')],
  'Analyze a set of four supplied soundings from one day at one place: compute the thermodynamic quantities by hand for two levels and by program for all, plot each on a skew-T, describe the change of stability through the day, and predict what clouds and weather each allows, with the reasoning shown.')

C('A2', 'Atmospheric and oceanic dynamics I: balance and vorticity', 'T', ['C11', 'C13', 'C15'], ['A1', 'C12'],
  'The equations that move air and sea on a rotating planet, and the balances they settle into: the material derivative, continuity, the momentum equations, rotation and the Coriolis force, scale analysis and the Rossby number, geostrophic balance, pressure coordinates, gradient and other curved flows, the thermal wind, vertical motion, friction and Ekman layers, turbulence near the surface, circulation and vorticity, and shallow water and potential vorticity.',
  'Balanced flow is why winds follow isobars and currents follow slopes of the sea surface. It is the core of a meteorology or physical oceanography degree and part of the coursework that federal meteorologist positions require.',
  'Derives and scales the governing equations, computes geostrophic, gradient and thermal winds, finds vertical motion from divergence, solves the Ekman layer, and uses conservation of potential vorticity to predict motion.',
  MIT_003,
  [('Fluid parcels, the material derivative and continuity', 'Forces and the momentum equation', 'Compute advection and divergence on a supplied grid.'),
   ('Rotating frames: Coriolis and centrifugal effects', 'Scale analysis, the Rossby number and geostrophic balance', 'Scale the equations for a storm and for a current.'),
   ('Pressure coordinates and geopotential', 'Curved flow: gradient, cyclostrophic and inertial motion', 'Compute the wind around a supplied low and high.'),
   ('The thermal wind', 'Vertical motion and continuity', 'Week 7 midterm; build a jet from a temperature gradient.'),
   ('Friction and Ekman layers', 'Turbulence and the surface layer', 'Compute Ekman transport and a log wind profile.'),
   ('Circulation and vorticity', 'Shallow water and potential vorticity', 'Predict the path of air over a mountain range.')],
  'Take one supplied weather or ocean situation on a grid of pressures and temperatures and explain its motion completely: derive the balances that apply, compute geostrophic and gradient flow, thermal wind, divergence, vorticity and vertical motion by program, check them against each other, and state where the balances fail.')

C('A3', 'Atmospheric and oceanic dynamics II: waves, instability and the general circulation', 'T', ['A1', 'A2'], ['E1'],
  'How disturbances move, grow and shape the whole circulation: the vorticity equation, quasi-geostrophic theory, the omega and height tendency equations and Q-vectors, linear waves and group velocity, gravity and mountain waves, Rossby waves, Kelvin and equatorial waves, baroclinic and barotropic instability, the life cycle of storms, the Hadley cells and angular momentum, eddies and jets, the energy cycle and the stratosphere.',
  'This theory explains why midlatitude storms exist, why they move as they do and why the tropics feel El Niño far away. It is the bridge to the synoptic courses and to graduate fluid dynamics.',
  'Derives and uses the quasi-geostrophic equations to find where air rises, computes wave speeds and group velocities, tests a flow for instability, and explains the general circulation with momentum, heat and energy budgets.',
  MIT_800,
  [('The vorticity equation and barotropic flow', 'Quasi-geostrophic theory', 'Predict a trough\'s motion with a barotropic model.'),
   ('The omega equation', 'Q-vectors, height tendency and development', 'Find ascent on a supplied chart by two methods.'),
   ('Linear waves, dispersion and group velocity', 'Gravity waves and mountain waves', 'Compute a mountain wave for a supplied sounding.'),
   ('Rossby waves', 'Kelvin waves and equatorial waves', 'Week 7 midterm; compute wave speeds on supplied flows.'),
   ('Baroclinic instability', 'Barotropic instability and the life cycle of storms', 'Find the fastest growing wave of a supplied jet.'),
   ('The Hadley circulation and angular momentum', 'Eddies, jets, the energy cycle and the stratosphere', 'Close a supplied momentum budget.')],
  'Build and study a small model in the page, such as a barotropic vorticity model on a strip or the Eady problem: derive its equations, write and test the code against a case with a known answer, run experiments on wave speed or growth, and explain what the model gets right and leaves out about real weather.')

C('A4', 'Physical meteorology: radiation, clouds and precipitation', 'T', ['A1', 'C16'], ['C13'],
  'Light, heat and water at the small scale: radiation quantities and blackbody laws, absorption, emission and Beer\'s law, the radiative transfer equation, greenhouse gases and heating rates, scattering and the optics of rainbows and halos, aerosols and cloud nuclei, Köhler theory, growth of droplets by condensation and collision, ice nucleation and growth, rain, snow and hail, electrification and lightning, and clouds in the energy budget and in attempts to change the weather.',
  'Radiation drives the climate, and clouds are its least certain part. The course meets the three semester hours of physical meteorology that federal meteorologist positions require and prepares you for remote sensing and the physics of climate.',
  'Computes fluxes, optical depths and heating rates, explains the greenhouse effect from the transfer equation, predicts which particles form droplets, follows a droplet to rain, and relates radar reflectivity to rainfall.',
  BRUNE,
  [('Radiation quantities and blackbody laws', 'Absorption, emission and Beer\'s law', 'Compute transmission through supplied layers.'),
   ('The radiative transfer equation', 'Greenhouse gases and heating rates', 'Solve a layered greenhouse model.'),
   ('Scattering, visibility and atmospheric optics', 'Aerosols and cloud nuclei', 'Compute visibility and a rainbow angle.'),
   ('Köhler theory and the birth of droplets', 'Growth by condensation and collision', 'Week 7 midterm; follow a droplet to a raindrop.'),
   ('Ice: nucleation, vapor growth and riming', 'Rain, snow and hail: sizes and fall', 'Compute a rain rate from a supplied drop spectrum.'),
   ('Electrification and lightning', 'Clouds in the energy budget, and weather modification', 'Judge supplied evidence from a seeding experiment.')],
  'Follow the water and light of one supplied cloud from start to finish: the sounding that made it, the aerosol it formed on, droplet growth, the change to ice, precipitation and its radar echo, and its effect on sunlight and infrared radiation, with each step computed and the least certain step named.')

C('A5', 'Synoptic meteorology and weather forecasting', 'T', ['A2'], ['A3', 'C14'],
  'Analyzing and predicting the weather of whole continents: observations, station plots and contour analysis, upper-air charts and jets, air masses, fronts and frontogenesis, cyclone development and structure, winter weather, moisture transport, atmospheric rivers and heavy rain, anticyclones, blocking and teleconnections, numerical weather prediction and data assimilation, ensembles and predictability, statistical and machine learning methods, verification, and communicating a forecast and its uncertainty.',
  'This is where theory meets the forecast desk. With the mesoscale course it meets the six semester hours of analysis and prediction of weather systems that federal meteorologist positions require.',
  'Analyzes a surface and upper-air map by hand, explains development with vorticity and temperature advection, reads model and ensemble guidance critically, writes a probability forecast, verifies it, and explains the uncertainty to the public.',
  STULL,
  [('Observations, station plots and map analysis', 'Upper-air charts, troughs, ridges and jets', 'Analyze a supplied map with isobars and fronts.'),
   ('Air masses, fronts and frontogenesis', 'How cyclones develop', 'Diagnose development on supplied charts.'),
   ('Cyclone structure and conveyor belts', 'Winter weather: snow, sleet and freezing rain', 'Forecast precipitation type from supplied soundings.'),
   ('Moisture transport, atmospheric rivers and heavy rain', 'Highs, blocking and teleconnections', 'Week 7 midterm; compute moisture transport.'),
   ('Numerical weather prediction and data assimilation', 'Ensembles, predictability and machine learning forecasts', 'Read a supplied ensemble and state a probability.'),
   ('Verifying forecasts', 'Making and communicating a forecast', 'Score a forecaster and write a public forecast.')],
  'Write a complete forecast discussion for one supplied storm: map analysis at three times, the reasons for development, what the models and the ensemble show and why they differ, probabilities for the main hazards, a plain-language message for the public, and a verification against what happened.',
  ('For practice cases and training lessons used by forecasters, browse the MetEd catalog.', [[METED[0], METED[1]]]))

C('A6', 'Mesoscale and tropical meteorology: storms', 'T', ['A1', 'A2'], ['A5'],
  'The weather that does the most damage: mesoscale scales and the boundary layer, sea breezes and valley winds, drylines and outflows, how storms start, instability, wind shear and hodographs, ordinary cells and multicells, supercells, tornadoes, squall lines and derechos, flash floods, hail and lightning, mountain waves, cold-air damming and lake-effect snow, tropical waves, the monsoon and the Madden–Julian oscillation, and the structure, energy, track and hazards of tropical cyclones.',
  'Severe storms and hurricanes are where forecasts save the most lives. The course completes the federal requirement in weather analysis and prediction and uses the thermodynamics and dynamics of the first two courses.',
  'Judges a storm environment from a sounding and hodograph, explains why a storm becomes a supercell or a line, reads radar signatures described in a record, computes the energy available to a hurricane, and states hazards in terms a community can use.',
  STULL,
  [('Mesoscale motion and the boundary layer', 'Breezes, drylines, outflows and the start of storms', 'Predict a sea breeze from supplied data.'),
   ('Instability, shear and hodographs', 'Ordinary cells, multicells and cold pools', 'Compute shear and helicity from a supplied hodograph.'),
   ('Supercells', 'Tornadoes', 'Interpret supplied radar and sounding records.'),
   ('Squall lines, bow echoes and derechos', 'Flash floods, hail and lightning', 'Week 7 midterm; judge a flash-flood threat.'),
   ('Mountain waves, cold-air damming and lake-effect snow', 'Tropical waves, monsoons and the Madden–Julian oscillation', 'Find the lake-effect threat from supplied data.'),
   ('Tropical cyclones: structure and energy', 'Tropical cyclones: formation, track, surge and warning', 'Read the real hurricane record since 1966.')],
  'Prepare a case study of one supplied outbreak or hurricane: environment, initiation or formation, storm type and evolution, hazards by place and time, what the warnings said, how the risk was understood, and two changes to observation or communication that would have helped, with the evidence for each.')

C('A7', 'Atmospheric measurement and remote sensing', 'T', ['A1', 'C16'], ['C7', 'C14'],
  'How the atmosphere is measured, and how far to trust the numbers: accuracy, precision, response time and calibration, surface instruments, radiosondes, aircraft and profilers, the radar equation, Doppler velocity, dual polarization, radar rainfall and its errors, satellite orbits and radiometers, visible, infrared and water vapor images, retrieval of temperature, water and precipitation, lidar and radio occultation, ocean altimeters and scatterometers, and networks, quality control and open data.',
  'Every forecast and climate record begins as a measurement. The course meets the two semester hours of remote sensing or instrumentation that federal meteorologist positions require.',
  'Chooses an instrument and states its uncertainty, corrects a slow or biased record, computes reflectivity, velocity folding and rain rate, interprets satellite brightness temperatures, and finds the fault in a supplied record.',
  JETSTREAM,
  [('Accuracy, precision, response time and calibration', 'Surface instruments', 'Correct a record for a slow thermometer.'),
   ('Radiosondes, aircraft and profilers', 'Weather radar and the radar equation', 'Compute reflectivity from supplied returns.'),
   ('Doppler velocity and folding', 'Dual-polarization radar', 'Unfold a supplied velocity display.'),
   ('Radar rainfall and its errors', 'Satellites: orbits, sensors and channels', 'Week 7 midterm; choose an orbit and a channel for a task.'),
   ('Visible, infrared and water vapor images', 'Retrieving temperature, water and rain', 'Find a cloud-top height from supplied data.'),
   ('Lidar, radio occultation, altimeters and scatterometers', 'Networks, quality control and open data', 'Find the bad station in a supplied network.')],
  'Design an observing plan for one supplied question (a mountain flood watch, a city heat study, an ocean storm track): choose instruments and platforms, state the uncertainty and sampling of each, process a supplied sample of their data with quality control, and show whether the plan can answer the question within its budget.')

C('A8', 'Atmospheric chemistry and air quality', 'T', ['C3', 'C9'], ['C13', 'A1'],
  'What the air is made of and how people and nature change it: measures of composition, box models and lifetimes, transport times, photolysis and kinetics, stratospheric ozone and its catalytic loss, the ozone hole and the Montreal Protocol, the hydroxyl radical and tropospheric oxidation, smog and its nitrogen and organic limits, aerosols and fine particles, acid rain, dispersion of plumes, air quality standards and health, and methane, black carbon and other short-lived climate forcers.',
  'Air pollution shortens millions of lives a year by the World Health Organization\'s estimates, and the ozone treaty shows that chemistry can guide policy. The topic is part of the American Meteorological Society\'s statement on the bachelor\'s degree.',
  'Converts units and builds a box model, computes a lifetime and a steady state, explains the ozone hole and a smog episode from their reactions, predicts the effect of a cut in emissions, and computes a plume concentration.',
  BRUNE_AIR,
  [('Measures of composition', 'Box models and lifetimes', 'Find a lifetime and a source from supplied data.'),
   ('Transport: how fast air mixes', 'Photolysis and reaction rates', 'Compute a photolysis steady state.'),
   ('Stratospheric ozone and catalytic loss', 'The ozone hole and the Montreal Protocol', 'Explain the polar loss with supplied measurements.'),
   ('The hydroxyl radical and tropospheric oxidation', 'Smog: ozone, nitrogen oxides and organic compounds', 'Week 7 midterm; predict the effect of an emission cut.'),
   ('Aerosols and fine particles', 'Acid rain and nitrogen deposition', 'Read a supplied particle size distribution.'),
   ('Plumes and dispersion', 'Air quality standards, health and short-lived climate forcers', 'Compute a plume and compare it with a stated standard.')],
  'Explain one supplied air quality episode in a city: the weather that trapped the air, the chemistry that made the pollutant, a box or plume model that reproduces the size of it, the sources responsible, and two control options with their expected effects, side effects and uncertainties.')

C('A9', 'Physical oceanography', 'T', ['A2', 'C4'], ['C13'],
  'The motion and mixing of the sea: how the ocean is observed, the density of seawater, fluxes of heat and fresh water, geostrophic currents and dynamic height, Ekman transport and upwelling, wind-driven gyres and Sverdrup balance, western boundary currents, the mixed layer and thermocline, water masses, deep convection and overturning, surface waves and their spectra, shoaling waves and tsunamis, internal waves, tides, equatorial dynamics and El Niño, and eddies and mixing.',
  'The ocean stores and carries most of the heat of climate change and sets sea level at every coast. The course applies the first dynamics course to a fluid that is deep, salty and bounded by land.',
  'Computes geostrophic currents from profiles, Ekman and Sverdrup transports from wind stress, heat budgets of the mixed layer, wave and tide properties, and explains El Niño with equatorial waves.',
  STEWART,
  [('Observing the ocean, and the density of seawater', 'Heat and freshwater fluxes', 'Compute a mixed-layer heat budget.'),
   ('Geostrophic currents and dynamic height', 'Ekman transport and upwelling', 'Compute a current from two supplied profiles.'),
   ('Wind-driven gyres and Sverdrup balance', 'Western boundary currents', 'Compute a gyre transport from supplied winds.'),
   ('The mixed layer and the thermocline', 'Water masses, deep convection and overturning', 'Week 7 midterm; trace water masses on a supplied diagram.'),
   ('Surface waves, dispersion and spectra', 'Shoaling waves, tsunamis and internal waves', 'Predict a tsunami arrival on supplied depths.'),
   ('Tides', 'Equatorial dynamics, El Niño, eddies and mixing', 'Predict a tide from supplied constituents.')],
  'Describe the physics of one ocean region from supplied hydrographic sections, winds and sea level: water masses, geostrophic and Ekman transports, the mixed-layer budget, waves and tides, and one process that changes from year to year, with computed numbers and a discussion of what the sampling misses.')

C('A10', 'Ocean biogeochemistry and the global carbon cycle', 'T', ['C4', 'C9'], ['C13', 'A9'],
  'Chemistry and life in the sea and the carbon that links ocean, land and air: the composition of seawater and residence times, gas exchange, the carbonate system, calcium carbonate and acidification, light, nutrients and primary production, nutrient ratios and new production, the biological pump, oxygen minimum zones and the nitrogen cycle, iron and trace metals, sediments and burial, the global carbon budget, and the ocean\'s response to added carbon over years to hundreds of thousands of years.',
  'The ocean takes up about a quarter of the carbon dioxide people release each year. This course explains how, how fast and with what effect on life, and it prepares you for climate dynamics and paleoclimate.',
  'Solves the carbonate system for pH and saturation, computes gas exchange and production from supplied data, closes the global carbon budget with its uncertainties, and predicts the response of a simple ocean to added carbon.',
  MIT_742,
  [('Seawater composition and residence times', 'Gas exchange and solubility', 'Compute an air–sea carbon flux.'),
   ('The carbonate system: carbon, alkalinity and pH', 'Calcium carbonate and acidification', 'Solve the carbonate system for a supplied sample.'),
   ('Light, nutrients and primary production', 'Nutrient ratios and new production', 'Find the critical depth from a supplied profile.'),
   ('The biological pump', 'Low-oxygen waters and the nitrogen cycle', 'Week 7 midterm; compute export from supplied traps.'),
   ('Iron and trace metals', 'Sediments: decay, burial and the long record', 'Model oxygen in supplied sediment.'),
   ('The global carbon cycle and its yearly budget', 'Added carbon: buffering, weathering and proposed removal', 'Run a box model of a carbon pulse.')],
  'Build a small carbon model of ocean, land and air in the page, test it against the real carbon dioxide record, use it to answer one question about the fate of emissions, and write a report that compares it with the published yearly budget and says which processes it leaves out.')

C('A11', 'Climate dynamics and modeling', 'T', ['C5', 'A1', 'C13'], ['A2', 'A4', 'C7'],
  'How the climate system responds and varies, and how it is modeled: energy balance and radiative–convective equilibrium, heat transport between the equator and poles, water vapor, lapse rate and ice feedbacks, clouds, forcing and sensitivity, ocean heat uptake and the transient response, changes in rain and drought, El Niño, other modes of variability, climate models and their parameterizations, evaluation, ensembles and scenarios, detection and attribution, and projections of regional climate and sea level with their uncertainty.',
  'This course turns the introduction to climate into working physics and models. It is the center of the climate half of the degree and the prerequisite for the graduate course in the physics of climate.',
  'Builds and runs one- and two-layer energy balance models, computes feedbacks and sensitivity, analyzes a mode of variability in a real record, judges a model against observations, and explains a projection\'s sources of uncertainty.',
  CLIMLAB,
  [('Energy balance and radiative–convective equilibrium', 'Heat transport from equator to pole', 'Run a one-dimensional energy balance model.'),
   ('Water vapor, lapse rate and ice feedbacks', 'Clouds, effective forcing and climate sensitivity', 'Compute feedbacks from supplied model output.'),
   ('Ocean heat uptake and the transient response', 'How rain, evaporation and drought respond', 'Fit a two-layer model to a supplied run.'),
   ('El Niño and the Southern Oscillation', 'Other modes of variability', 'Week 7 midterm; analyze the real El Niño index.'),
   ('Climate models: grids, parameterizations and coupling', 'Evaluation, ensembles and scenarios', 'Judge supplied models against the observed record.'),
   ('Detection and attribution', 'Projections: regions, sea level, carbon budgets and uncertainty', 'Split a projection\'s uncertainty into its sources.')],
  'Build an energy balance model with an ocean, tune it only on the real record to 1990, predict the years since, and compare with what was measured: document the forcing used, show the uncertainty, test two values of sensitivity, and explain what the exercise can and cannot say about the future.')

C('A12', 'Past climates and ice: paleoclimatology and the cryosphere', 'T', ['C5', 'C2'], ['S5', 'S6', 'C7'],
  'Ice as part of the climate and as its archive: from snow to ice and glacier mass balance, ice flow and sliding, ice sheets, shelves and marine instability, sea ice and frozen ground, proxies and age models, ice cores, marine sediments and their isotopes, caves, trees, corals and pollen, orbital theory, glacial cycles and carbon dioxide, abrupt change, the Holocene and the last two thousand years, and deep-time greenhouse and snowball climates.',
  'Past climates are the only complete tests of how the system behaves far from today, and ice holds enough water to raise the sea by about 65 meters. The course draws on geology and on climate physics alike.',
  'Computes glacier balance and flow, builds an age model, converts isotopes to temperature or ice volume with their assumptions stated, finds orbital periods in real records, and weighs explanations for past changes.',
  NOAA_PALEO,
  [('From snow to ice, and glacier mass balance', 'How ice flows and slides', 'Compute balance and flow for a supplied glacier.'),
   ('Ice sheets, ice shelves and sea level', 'Sea ice, snow and frozen ground', 'Compute the sea level held in supplied ice volumes.'),
   ('Proxies, calibration and age models', 'Ice cores: isotopes, gases and dust', 'Read temperature and carbon dioxide from the real cores.'),
   ('Marine sediments: isotopes and other thermometers', 'Caves, trees, corals and pollen', 'Week 7 midterm; build an age model from supplied dates.'),
   ('Orbits and the pacing of ice ages', 'Glacial cycles and carbon dioxide', 'Find the orbital periods in the deep-sea record.'),
   ('Abrupt change and the last deglaciation', 'The Holocene and deep-time climates', 'Compare a past warm climate with the present change.')],
  'Test one claim about past climate with the real records in the page, such as which changed first at the end of the last ice age or how the length of glacial cycles changed: prepare the records and their age uncertainty, analyze them, state how sure the answer is, and compare it with two published explanations.')

C('A13', 'Statistics for Earth and climate data', 'P', ['C14', 'C7'], ['C12'],
  'The statistics that real Earth records need: distributions, anomalies and exploratory plots, dependence and effective sample size, tests, intervals and the bootstrap, regression with correlated errors, nonparametric trend tests, many tests at once and field significance, autocorrelation and red noise, spectral analysis, principal components, variograms and kriging, extreme values and return periods, and Bayesian updating with forecast verification.',
  'Earth data are correlated in time and space, short, gappy and changing, and textbook formulas that ignore this give false confidence. Both tracks and both professional statements ask for sound analysis of observations.',
  'Chooses a method that fits the structure of the data, computes an honest uncertainty for a trend, a spectrum or a return level, maps a field from scattered points, and explains the result without overstating it.',
  HELSEL,
  [('Distributions, anomalies and exploratory analysis', 'Dependence and effective sample size', 'Find the effective sample size of a real record.'),
   ('Tests, intervals and the bootstrap', 'Regression and trends with correlated errors', 'Compute a trend and its corrected uncertainty.'),
   ('Rank tests for trend and change', 'Many tests at once', 'Test a supplied set of rivers for trend.'),
   ('Autocorrelation and red noise', 'Spectral analysis', 'Week 7 midterm; test a spectral peak against red noise.'),
   ('Principal components and patterns', 'Variograms and kriging', 'Map a supplied field with its error.'),
   ('Extreme values and return periods', 'Bayesian updating and forecast verification', 'Estimate a return level and its interval.')],
  'Analyze one real record in the page from question to conclusion: explore it, choose and justify the methods, handle dependence, gaps and changes in measurement, report effect sizes with intervals, repeat the analysis a second way, and write the result for a reader who will use it to decide something.')

C('A14', 'Climate change: impacts, adaptation, mitigation and policy', 'W', ['C5'], ['A11', 'S8'],
  'What a changing climate means for people and what they can do, with the evidence and the arguments: how assessments weigh evidence, emission inventories and equivalence, scenarios and carbon budgets, risks from heat, water, food, coasts, ecosystems and health, adaptation and its limits, electricity, buildings, transport, industry and land, removing carbon and reflecting sunlight, the economics of damages, discounting and carbon prices, international agreements, national and local policy, and equity, communication and decisions under uncertainty.',
  'Graduates of both tracks are asked about climate change by employers, clients and neighbors. The course teaches the facts and the numbers, presents each side of contested choices fairly, and leaves the choices to the reader.',
  'Computes an emission inventory, a carbon budget and the cost of a measure from supplied data, assesses a risk with hazard, exposure and vulnerability, states the strongest case for and against a policy, and writes for a public audience.',
  AR6_SYR,
  [('How assessments weigh evidence', 'Emissions: inventories and equivalence', 'Compute an inventory from supplied activity data.'),
   ('Scenarios and carbon budgets', 'Heat, water and food', 'Compute the years left in a stated budget.'),
   ('Coasts, ecosystems and health', 'Adaptation and its limits', 'Compare two adaptation plans for a supplied town.'),
   ('Electricity: sources, costs and reliability', 'Buildings, transport, industry and land', 'Week 7 midterm; build a least-cost supply mix by hand.'),
   ('Removing carbon and reflecting sunlight', 'Economics: damages, discounting and carbon prices', 'Show how a discount rate changes a result.'),
   ('International agreements', 'National and local policy, fairness and decisions under uncertainty', 'Write the best case for and against a supplied proposal.')],
  'Write a decision brief for one supplied community that faces a climate risk: the evidence and its confidence, the exposure and who bears it, at least three options with costs, benefits, uncertainties and side effects, the strongest argument for and against each from people who hold those views, and a clear account of what the choice depends on. Do not choose for the community.')

# ---------------- licensing exam review ----------------
C('R1', 'Fundamentals of Geology exam review', 'R', ['C6', 'S1', 'S2', 'S3', 'S4'], ['S5', 'S6', 'S7', 'S9', 'S10', 'S11'],
  'Review for the national Fundamentals of Geology exam, arranged by its eight content domains in proportion to their weight: how the exam is built, maps and cross-sections, field investigation, minerals and igneous rocks, metamorphic rocks and geochemistry, sedimentary rocks, stratigraphy and paleontology, landforms and processes, Quaternary deposits and hazards, structure, tectonics and seismology, hydrogeology, engineering geology, and economic geology and energy.',
  'Most states that license geologists ask for this exam, usually near graduation. It has 140 multiple-choice questions in four hours. This course finds the weak domains and repairs them, with original questions and full-length timed practice.',
  'Works at the pace of the exam (about 100 seconds a question) across all eight domains, reads maps, sections, stereonets and tables quickly, and keeps an error log that shows the weakest areas repaired.',
  ASBOG,
  [('How the exam is built, with maps and cross-sections', 'Field investigations and the use of data', 'Take a diagnostic set and plan the review.'),
   ('Minerals and igneous rocks', 'Metamorphic rocks, geochemistry and sedimentary rocks', 'Complete a timed set on rocks and minerals.'),
   ('Stratigraphy, paleontology and correlation', 'Landforms and surface processes', 'Complete a timed set on strata and landforms.'),
   ('Quaternary deposits and surficial hazards', 'Structure and the stereonet', 'Week 7 midterm; repair the weakest domain so far.'),
   ('Tectonics and seismology', 'Hydrogeology', 'Complete a timed set on structure and water.'),
   ('Engineering geology', 'Economic geology and energy resources', 'Sit a full-length practice exam.')],
  'Sit two full-length practice exams under exam conditions at least a week apart. After each, sort every miss by domain and by cause (knowledge, reading, arithmetic or time), repair the two weakest domains with their lessons and fresh problems, and write a one-page plan for the last two weeks before the real exam.')

C('R2', 'Practice of Geology exam review', 'R', ['R1', 'S9', 'S10', 'S11', 'S12'], ['S5', 'S7', 'S8'],
  'Review for the national Practice of Geology exam, arranged by its eight content domains with their heavier weight on groundwater, engineering geology and resources: project planning, safety and ethics, site investigation and quality control, earth materials in practice, evaluating surface hazards, faults and earthquake hazard, aquifer tests and groundwater flow, wells and water quality, contaminant transport and remediation, soil and rock properties, slopes, foundations and construction, mineral resource evaluation, and energy and project economics.',
  'This exam follows several years of supervised work in most states and has 110 multiple-choice questions in four hours. It asks what a competent geologist does next, more often than what a term means. No review replaces the experience a state board requires.',
  'Chooses the defensible next step in a supplied situation, solves flow, stability, dosage and resource problems at exam pace (about 130 seconds a question), and explains the professional duty involved.',
  ASBOG,
  [('How the exam is built; planning, safety and ethics', 'Site investigation, logs and quality control', 'Take a diagnostic set and plan the review.'),
   ('Rocks, strata and geochemistry in practice', 'Evaluating surface hazards', 'Complete a timed set on site evaluation.'),
   ('Faults and earthquake hazard', 'Aquifer tests and groundwater flow', 'Analyze a supplied aquifer test at exam pace.'),
   ('Wells, monitoring and water quality', 'Contaminant transport and remediation', 'Week 7 midterm; choose a remedy for a supplied site.'),
   ('Soil and rock properties', 'Slopes, foundations and construction', 'Complete a timed set on engineering geology.'),
   ('Mineral resource evaluation', 'Energy resources, economics and reclamation', 'Sit a full-length practice exam.')],
  'Sit two full-length practice exams under exam conditions at least a week apart. After each, sort every miss by domain and cause, repair the two weakest domains, and write out for five missed questions what a licensed geologist would do, in what order, and why, as if explaining it to a client.')

# ---------------- graduate school: first-year courses ----------------
C('G1', 'Geophysical fluid dynamics', 'T', ['A3'], ['E1', 'A9'],
  'The theory of large-scale motion in rotating, stratified fluids: the Boussinesq and shallow-water equations, geostrophic adjustment, linear waves with rotation and stratification, a formal derivation of quasi-geostrophic theory, vertical and horizontal propagation of Rossby waves, conditions for instability, the Eady and Charney problems, Ekman layers and spin-down, wave and mean-flow interaction, geostrophic turbulence, and the wind-driven circulation and the theory of the thermocline.',
  'This is the first theoretical course in most graduate programs in atmospheric science and physical oceanography, and a common subject of their qualifying exams.',
  'Derives reduced equations by scaling and expansion, solves wave, adjustment and instability problems, uses potential vorticity and Eliassen–Palm fluxes to explain a circulation, and states the limits of each theory.',
  MIT_800,
  [('Rotating, stratified equations and the Boussinesq approximation', 'Shallow water: adjustment and potential vorticity', 'Solve a geostrophic adjustment problem.'),
   ('Linear waves with rotation and stratification', 'Quasi-geostrophic theory derived', 'Derive the equations from a scaling argument.'),
   ('Rossby waves: vertical propagation and stationary patterns', 'Necessary conditions for instability', 'Test supplied profiles for instability.'),
   ('The Eady and Charney problems', 'Ekman layers, spin-down and boundary layer theory', 'Week 7 midterm; solve an instability problem.'),
   ('Waves and the mean flow: Eliassen–Palm fluxes', 'Geostrophic turbulence', 'Compute a flux divergence from supplied data.'),
   ('The wind-driven circulation', 'Overturning, the thermocline and eddies', 'Solve the Stommel gyre with supplied winds.')],
  'Write a careful solution and discussion of one classic problem beyond the lessons (such as Charney–Drazin propagation, the Phillips two-layer model or the ventilated thermocline): derive it, solve it numerically in the page, check limits, relate it to an observed circulation, and present it as a twenty-minute talk in outline.')

C('G2', 'Continuum mechanics and geodynamics', 'T', ['S4', 'S7', 'C13'], ['E1', 'C12'],
  'How the solid Earth bends, flows, conducts heat and breaks: tensors, stress and equilibrium, strain and conservation laws, elasticity and point loads, flexure of the lithosphere, heat conduction and the cooling plate, viscous flow and postglacial rebound, thermal convection and its scaling, mantle convection and plumes, creep laws and strength envelopes, faults and the earthquake cycle, subduction and corner flow, and magma moving through a porous mantle, with other planets for comparison.',
  'Continuum mechanics is the shared language of tectonics, geodesy, glaciology and seismology, and geodynamics is a core first-year course and a common qualifying subject in solid Earth programs.',
  'Sets up and solves boundary value problems for bending, conduction and viscous flow, scales a convection problem, builds a strength envelope, models surface motion from a locked fault, and judges which approximations hold.',
  MIT_520,
  [('Tensors, stress and equilibrium', 'Strain, strain rate and conservation laws', 'Compute invariants and balances for supplied fields.'),
   ('Elasticity and point loads', 'Flexure of the lithosphere', 'Fit an elastic thickness to a supplied trench profile.'),
   ('Heat conduction: half-space and plate models', 'Viscous flow and postglacial rebound', 'Find a mantle viscosity from supplied shorelines.'),
   ('Thermal convection and scaling', 'Mantle convection and plumes', 'Week 7 midterm; scale convection in the mantle.'),
   ('Creep laws and strength envelopes', 'Faults and the earthquake cycle', 'Fit a locking depth to supplied velocities.'),
   ('Subduction and corner flow', 'Magma in a porous mantle, and other planets', 'Compute a slab temperature profile.')],
  'Take one geodynamic observation supplied with data (a flexural moat, a rebound record, a heat-flow profile or a velocity field across a fault), derive and solve the model for it, fit the parameters with uncertainty, compare with a rival model, and write it as a short paper.')

C('G3', 'Seismology', 'T', ['S7', 'C13'], ['E1', 'G2'],
  'Waves and earthquakes in depth: the elastic wave equation, reflection and transmission, rays in layered and spherical Earths, inversion of travel times, surface waves and dispersion, normal modes, attenuation and anisotropy, moment tensors and radiation patterns, finite faults and source spectra, the statistics of earthquakes, friction and earthquake physics, tomography, receiver functions and noise correlation, early warning and automatic picking of waves.',
  'Seismology is the sharpest tool for Earth\'s interior and the basis of earthquake hazard. It is a first-year course in geophysics programs and a common qualifying subject.',
  'Derives plane-wave and ray solutions, computes travel times and coefficients, interprets dispersion and moment tensors, estimates stress drop and recurrence, and reads a tomographic image critically.',
  MIT_510,
  [('The elastic wave equation and plane waves', 'Reflection, transmission and the free surface', 'Compute coefficients for a supplied interface.'),
   ('Rays in layered and spherical Earths', 'Inverting travel times', 'Trace rays and invert a supplied travel-time curve.'),
   ('Surface waves and dispersion', 'Normal modes', 'Measure dispersion on a supplied record.'),
   ('Attenuation and anisotropy', 'Moment tensors and radiation patterns', 'Week 7 midterm; interpret a supplied moment tensor.'),
   ('Finite faults, spectra and stress drop', 'Earthquake statistics', 'Fit magnitude and aftershock laws to a real catalog.'),
   ('Friction and the physics of earthquakes', 'Tomography, receiver functions, noise and early warning', 'Design an early warning test on supplied records.')],
  'Analyze the real global earthquake catalog in the page, or a supplied set of records, to answer one research question: magnitude statistics and their completeness, clustering in time and space, or the mechanism and stress drop of one event, with uncertainties, a null hypothesis and a comparison with published values.')

C('G4', 'Advanced geochemistry: thermodynamics, isotopes and reservoirs', 'T', ['S6', 'S2'], ['C13', 'A10'],
  'The quantitative chemistry of Earth: thermodynamics of solids and solutions, phase equilibria by minimizing energy, diffusion and closure, reaction rates, the theory of isotope fractionation, clumped isotopes and mass-independent sulfur, newer stable isotope systems, uranium-series dating, radiogenic isotopes and mantle reservoirs, the growth of the crust, short-lived nuclides and the early solar system, and the global cycles of carbon, sulfur, strontium and oxygen through time.',
  'Geochemistry gives solid Earth science its clocks, thermometers and tracers and gives climate science its longest records. It is a first-year course and a common qualifying subject.',
  'Computes equilibria and activities in solid solutions, models diffusion and closure, derives a fractionation factor, solves isotope mass balances and box models, and judges competing models of mantle and crust.',
  MIT_744,
  [('Thermodynamics of solids and solutions', 'Phase equilibria by energy minimization', 'Compute a reaction boundary with activities.'),
   ('Diffusion and closure', 'Reaction rates and dissolution', 'Find a cooling rate from a supplied mineral profile.'),
   ('The theory of isotope fractionation', 'Clumped isotopes and mass-independent sulfur', 'Compute a temperature from supplied clumped data.'),
   ('Newer stable isotope systems', 'Uranium-series disequilibrium', 'Week 7 midterm; date a supplied coral.'),
   ('Radiogenic isotopes and mantle reservoirs', 'Growth of the crust and box models', 'Fit a two-reservoir model to supplied data.'),
   ('Short-lived nuclides and the early solar system', 'Global cycles through time', 'Model a carbon isotope excursion.')],
  'Write a critical review with a quantitative model of one open geochemical question (the time of core formation, the start of plate tectonics, the rise of oxygen or the source of an isotope excursion): assemble the published constraints, build a mass balance or box model in the page, show which data decide the matter, and propose the measurement that would help most.')

C('G5', 'The physics of climate', 'T', ['A11', 'A4'], ['A3', 'E1'],
  'Climate from first principles: absorption lines, bands and radiative transfer, why carbon dioxide forcing grows with the logarithm of its amount, radiative–convective equilibrium, moist convection and the tropical atmosphere, water vapor feedback and the runaway greenhouse, clouds, the theory of the Hadley circulation, midlatitude eddies and heat transport, limits on global rainfall, ocean heat uptake and patterns of warming, random forcing and El Niño theory, and the climates of other planets and of tipping points.',
  'This course explains why the results of large models come out as they do. It joins radiation, dynamics and thermodynamics and is a core graduate course for climate science.',
  'Derives the main results of climate theory in simple models, computes forcing and feedback from spectra and profiles, tests a theory against supplied output from complex models, and says what remains uncertain and why.',
  CLIMLAB,
  [('Absorption lines, bands and radiative transfer', 'Why carbon dioxide forcing is logarithmic', 'Compute a forcing from a supplied absorption band.'),
   ('Radiative–convective equilibrium', 'Moist convection and the tropical atmosphere', 'Run a single-column model to equilibrium.'),
   ('Water vapor feedback and the runaway greenhouse', 'Clouds and cloud feedbacks', 'Compute feedbacks by a kernel method.'),
   ('Theory of the Hadley circulation', 'Midlatitude eddies and heat transport', 'Week 7 midterm; predict a cell\'s width.'),
   ('Limits on global rainfall', 'Ocean heat uptake and patterns of warming', 'Explain a changing sensitivity in supplied output.'),
   ('Random forcing and El Niño theory', 'Other planets, habitability and tipping points', 'Solve a recharge oscillator with noise.')],
  'Reproduce one result of climate theory with a model you write in the page (the logarithmic forcing, the width of a Hadley cell, polar amplification in a moist energy balance model or a runaway greenhouse), test it over a range of conditions, compare with supplied output from complex models, and explain any difference.')

C('G6', 'Inverse theory, data assimilation and machine learning for Earth data', 'P', ['C12', 'C14', 'C7'], ['A13', 'E2', 'E3'],
  'Learning about Earth from incomplete, noisy data: linear inverse problems, singular values, null spaces and resolution, regularization, Bayesian inversion, Monte Carlo sampling, nonlinear problems and adjoints, the Kalman filter, ensemble filters with localization and inflation, variational assimilation, reanalysis and observing-system design, regression and neural networks for Earth data with validation that respects space and time, and emulators, hybrid models and machine learning weather forecasts with their limits.',
  'Tomography, weather forecasting, groundwater calibration and satellite retrieval are the same problem in different clothes. The methods are used across every graduate program in the field.',
  'Sets up an inverse problem, chooses and justifies regularization or a prior, reports resolution and uncertainty, builds and tunes a small ensemble filter, and validates a learned model without fooling anyone.',
  EVENSEN,
  [('Linear inverse problems and least squares', 'Singular values, null spaces and resolution', 'Invert a supplied small tomography problem.'),
   ('Regularization and the trade-off curve', 'Bayesian inversion and priors', 'Compare a regularized and a Bayesian answer.'),
   ('Monte Carlo sampling', 'Nonlinear problems, Gauss–Newton and adjoints', 'Sample a posterior for a supplied fault model.'),
   ('The Kalman filter', 'Ensemble filters: localization and inflation', 'Week 7 midterm; run a filter on a chaotic model.'),
   ('Variational assimilation', 'Reanalysis and the design of observing systems', 'Rank the value of supplied observations.'),
   ('Machine learning for Earth data', 'Emulators, hybrid models and learned forecasts', 'Find the leak in a supplied validation.')],
  'Carry one estimation problem from data to decision in the page (locating a source, estimating a fault\'s slip, tracking a chaotic system or mapping a field): write the forward model, invert by two methods, test on synthetic data, report resolution and uncertainty, and show how the answer changes with the assumptions.')

C('G7', 'Research apprenticeship: the literature, the qualifying exam and the research proposal', 'E', ['A13'], ['G1', 'G2', 'G5', 'G6'],
  'The first two years of a graduate program as skills that can be practiced: choosing a program, an advisor and a question, reading and presenting current papers, keeping up with the literature, field, laboratory and computing safety and culture, designing an observational, experimental or modeling study, open data, code and reproducibility, the written and oral qualifying exam, the research proposal, working with communities and landowners, funding, authorship, mentoring and the responsible conduct of research.',
  'Coursework ends early in a graduate degree, and what remains is research. Programs test readiness for it with a qualifying exam and a proposal, and practice before arriving helps most students who did not grow up around research.',
  'Presents a current paper critically, answers qualifying-style questions aloud and in writing, designs a study with a stated uncertainty and data plan, and writes and defends an original proposal.',
  OBAS,
  [('The shape of a graduate degree: programs, advisors and milestones', 'Safety and culture in the field, the laboratory and the computer room', 'Compare supplied program requirements and plan a first year.'),
   ('Reading current literature with speed and doubt', 'Presenting someone else\'s work', 'Prepare a seminar outline on a supplied paper.'),
   ('The qualifying exam: what it tests and how to prepare', 'Finding a research question', 'Answer a supplied set of qualifying-style questions.'),
   ('Designing a study: observations, experiments and models', 'Open data, code and reproducibility', 'Week 7 midterm; critique the design of a supplied study.'),
   ('The proposal: question, significance and objectives', 'The proposal: methods, expected results and risks', 'Write the one-page summary of your proposal.'),
   ('The oral exam: defending a proposal', 'Communities, funding, authorship and responsible conduct', 'Answer supplied oral-exam questions in writing.')],
  'Write an original research proposal of about ten pages on a question outside the work of any group you know: summary, background and significance from literature you found yourself, objectives or hypotheses, methods with data and uncertainty, expected results with alternatives, a data and code plan, safety and community considerations, and a timeline. Then write out answers to ten hard questions a committee might ask.',
  ('For what employers and universities expect of graduate students in the geosciences, read the community report of the American Geosciences Institute.', [['Vision and Change in the Geosciences: Shaping the Future of Graduate Geoscience Education (2023, free)', 'https://profession.americangeosciences.org/reports/vision-change']]))

# ---------------- order: by stage, then by number ----------------
ORDER = {k: i for i, (k, _, _) in enumerate(STAGES)}
COURSES.sort(key=lambda c: (ORDER[c['code'][0]], int(c['code'][1:])))

# ---------------- notes on the readings (written after each reading has been opened: work/readings.md) ----------------
READING_NOTE = {}
for c in COURSES:
    if c['code'] in READING_NOTE:
        c['readingNote'] = READING_NOTE[c['code']]

if __name__ == '__main__':
    json.dump(COURSES, open(f'{ROOT}/work/courses_raw.json', 'w'), indent=1, ensure_ascii=False)
    json.dump({'stages': [{'key': k, 'name': n, 'blurb': b} for k, n, b in STAGES], 'hours': HOURS, 'finalMin': FINAL_MIN},
              open(f'{ROOT}/work/meta.json', 'w'), indent=1, ensure_ascii=False)
    from collections import Counter
    codes = {c['code'] for c in COURSES}
    pos = {c['code']: i for i, c in enumerate(COURSES)}
    assert len(codes) == len(COURSES), 'a code is used twice'
    for c in COURSES:
        for r in c['req'] + c['soft']:
            assert r in codes, (c['code'], r)
        for r in c['req']:
            assert pos[r] < pos[c['code']] or c['code'][0] in 'KJHCSAERG', (c['code'], r)
    # no circle of prerequisites
    req = {c['code']: c['req'] for c in COURSES}
    seen, done = set(), set()
    def visit(x, path):
        assert x not in path, ('circle', path + [x])
        if x in done:
            return
        for y in req[x]:
            visit(y, path + [x])
        done.add(x)
    for x in req:
        visit(x, [])
    new = [c for c in COURSES if 'reusedFrom' not in c]
    print(len(COURSES), 'courses;', len(new), 'new;', dict(Counter(c['stage'] for c in COURSES)))
    print('new:', ' '.join(c['code'] for c in new))
    print('prerequisites dropped from reused courses:', dropped)
    longest = max(COURSES, key=lambda c: len(c['title']))
    print('longest title', longest['code'], len(longest['title']))
