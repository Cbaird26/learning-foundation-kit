"""The Architecture Learning Foundation curriculum: kindergarten through a professional degree in architecture of the
kind NAAB accredits to review for all six divisions of NCARB's Architect Registration Examination (ARE 5.0).
K-12 is shared with the Electrical and Computer Engineering Learning Foundation (math through calculus, the sciences,
English, history and Python), with four new courses in drawing, design and the history of art and architecture; the
degree reuses calculus-based mechanics from ECE: same lessons, renumbered.
Writes work/courses_raw.json (writer-facing) and work/meta.json (site-facing extras)."""
import json, copy

ROOT = '/home/claude/architecture'
KIT = '/home/claude/learning-foundation-kit/schools'
SRC = {s: {c['code']: c for c in json.load(open(f'{KIT}/{s}/work/courses_raw.json'))} for s in ('ece',)}

STAGES = [
    ('K', 'Elementary school (K–5)', 'Numbers, reading and writing, science, the world around us, first programs, and drawing and building the places people use, learned with a grown-up close by.'),
    ('J', 'Middle school (6–8)', 'Ratios to algebra, reading and writing, life, physical and earth science, history, programming in Python, and sketching, perspective and models of the built world.'),
    ('H', 'High school (9–12)', 'Algebra through calculus and statistics, the sciences, English and history, Python for data and simulation, architectural drawing and a first design studio, and the history of art and architecture.'),
    ('C', 'Architecture degree', 'A professional degree of the kind the National Architectural Accrediting Board (NAAB) accredits: drawing and design studios from space and form to a comprehensive building, the history and theory of architecture, structures, materials and construction, environmental systems and building science, site and urban design, codes and accessibility, construction documents, digital design in Python, sustainability, and professional practice and project delivery.'),
    ('P', 'ARE review', 'Review for all six divisions of NCARB\'s Architect Registration Examination (ARE 5.0): Practice Management, Project Management, Programming & Analysis, Project Planning & Design, Project Development & Documentation, and Construction & Evaluation, with case studies, timed sets and full-length practice exams.'),
]
LEVEL = {'K': 'elementary', 'J': 'middle', 'H': 'high', 'C': 'college', 'P': 'professional'}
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



# ---------------- reused courses: (school, old code, new code, architecture reason) ----------------
REUSE = [
    ('ece', 'K1', 'K1', 'Counting and number sense are where every measurement of a room, a site or a building begins.'),
    ('ece', 'K2', 'K2', 'Place value, multiplication and fractions are the arithmetic of areas, scales and quantities.'),
    ('ece', 'K3', 'K3', 'Multi-digit operations, fractions and decimals complete the arithmetic that drawings to scale depend on.'),
    ('ece', 'K4', 'K4', 'Reading opens every book, drawing note and building code.'),
    ('ece', 'K5', 'K5', 'Clear reading and writing let you follow directions and describe what you see and make.'),
    ('ece', 'K6', 'K6', 'Explaining your reasons in writing is the first step toward the design statements architects write.'),
    ('ece', 'K7', 'K7', 'Living things, weather and seasons are the first look at the climate and the sun that buildings answer to.'),
    ('ece', 'K8', 'K8', 'Life, matter and energy are the science beneath materials, heat and light in buildings.'),
    ('ece', 'K9', 'K9', 'Communities, maps and geography are the first look at how places are planned and shared.'),
    ('ece', 'K10', 'K10', 'Instructions, patterns and algorithms are how designers break a big problem into steps.'),
    ('ece', 'K11', 'K11', 'First programs in Python start the computing that architects use to draw, analyze and simulate buildings.'),
    ('ece', 'J1', 'J1', 'Ratios, rates and rational numbers are the language of scale drawings, slopes and proportions.'),
    ('ece', 'J2', 'J2', 'Proportions, equations and probability prepare you for scaling, estimating and weighing options.'),
    ('ece', 'J3', 'J3', 'Pre-algebra, functions and geometry prepare you for areas, volumes, angles and loads.'),
    ('ece', 'J4', 'J4', 'Reading and writing well underlies every report, proposal and course that follows.'),
    ('ece', 'J5', 'J5', 'Cells, body systems and ecology explain the human comfort and the ecosystems buildings must respect.'),
    ('ece', 'J6', 'J6', 'Matter, motion, energy and forces are the physics of structures, heat and light in buildings.'),
    ('ece', 'J7', 'J7', 'Earth and space science explains the soils, water, climate and sun paths every site has.'),
    ('ece', 'J8', 'J8', 'History and geography show how places and cultures shaped where and how people build.'),
    ('ece', 'J9', 'J9', 'Variables, decisions, loops and functions in Python are the tools for computational design.'),
    ('ece', 'H1', 'H1', 'Algebra and functions are the tools for every formula in structures, energy and cost.'),
    ('ece', 'H2', 'H2', 'Geometry is the language of architecture: shapes, proportions, angles, areas and volumes.'),
    ('ece', 'H3', 'H3', 'Trigonometry and vectors are needed for sun angles, roof slopes and the forces in structures.'),
    ('ece', 'H4', 'H4', 'Precalculus brings the functions behind growth, decay, light falloff and sound.'),
    ('ece', 'H5', 'H5', 'Calculus is the language of beam bending, heat flow and the mechanics of structures.'),
    ('ece', 'H6', 'H6', 'Statistics and probability help you read surveys, climate data and building performance.'),
    ('ece', 'H7', 'H7', 'Biology explains the human health, comfort and ecosystems that design serves.'),
    ('ece', 'H8', 'H8', 'Chemistry explains materials: concrete, steel, wood, glass, coatings and how they age.'),
    ('ece', 'H9', 'H9', 'Physics brings forces, energy, heat, light and sound, the physics of every building.'),
    ('ece', 'H10', 'H10', 'Literature and composition build the reading and writing every architect uses.'),
    ('ece', 'H11', 'H11', 'Rhetoric, research and professional writing prepare you for design presentations, proposals and reports.'),
    ('ece', 'H12', 'H12', 'U.S. history and government explain the laws, codes and public processes that shape what gets built.'),
    ('ece', 'H13', 'H13', 'World history and geography show the range of places, climates and cultures architecture answers to.'),
    ('ece', 'H14', 'H14', 'Python for data, algorithms and simulations prepares you for analyzing and generating designs in code.'),
    ('ece', 'C6', 'C2', 'Calculus-based mechanics (forces, equilibrium, energy and motion) is the physics beneath every structures course and ARE structural question.'),
]
NEWCODE = {(s, old): new for s, old, new, _ in REUSE}
REQ_OVERRIDE = {  # reused courses whose source prerequisites are not in this school under the same codes
    'C2': (['H5'], ['H9']),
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

# ---------------- free readings (each found online on Dec 18, 2026) ----------------
NCARB_LICENSE = ('NCARB: How to Earn Your Architecture License', 'https://www.ncarb.org/become-architect/earn-license')
NCARB_ARE = ('NCARB: ARE 5.0 Guidelines (June 2026)', 'https://ncarb.org/sites/default/files/ARE-Guidelines_June-2026.pdf')
NCARB_ARE_START = ('NCARB: How to Start ARE 5.0 (including the free practice exams)', 'https://www.ncarb.org/pass-are/are5')
NCARB_AXP = ('NCARB: AXP Experience Requirements', 'https://www.ncarb.org/gain-axp-experience/experience-requirements')
NCARB_FUTURE = ('NCARB: Pathways to Practice FAQs (the future ARE 6.0 and AXP 2.0)', 'https://www.ncarb.org/become-architect/pathways-to-practice/faqs')
OCW_HIST = ('MIT OpenCourseWare 4.605: Introduction to the History and Theory of Architecture', 'https://ocw.mit.edu/courses/4-605-introduction-to-the-history-and-theory-of-architecture-spring-2012/')
OCW_1750 = ('MIT OpenCourseWare 4.645: Architecture from 1750 to the Present (syllabus and readings)', 'https://ocw.mit.edu/courses/4-645-selected-topics-in-architecture-architecture-from-1750-to-the-present-fall-2004/pages/syllabus/')
SMART_GLOBAL = ('Smarthistory: History of Global Architecture', 'https://smarthistory.org/history-of-global-architecture')
SMART_ARCH = ('Smarthistory: Architecture', 'https://smarthistory.org/artwork-type/architecture/')
OCW_BT1 = ('MIT OpenCourseWare 4.461: Building Technology I: Materials and Construction', 'https://ocw.mit.edu/courses/architecture/4-461-building-technology-i-materials-and-construction-fall-2004/')
OCW_STRUCT = ('MIT OpenCourseWare 4.440: Basic Structural Design', 'https://ocw.mit.edu/courses/4-440-basic-structural-design-spring-2009/')
OCW_BT3 = ('MIT OpenCourseWare 4.463: Building Technology III: Building Structural Systems', 'https://ocw.mit.edu/courses/4-463-building-technology-iii-building-structural-systems-fall-2004/')
OT_STRUCT = ('Basic Concepts of Structural Design for Architecture Students (open textbook)', 'https://open.umn.edu/opentextbooks/textbooks/1082')
OT_STATICS = ('Engineering Statics: Open and Interactive (open textbook)', 'https://open.umn.edu/opentextbooks/textbooks/engineering-statics-open-and-interactive')
OT_STRENGTH = ('Strength of Materials (open textbook)', 'https://open.umn.edu/opentextbooks/textbooks/strength-of-materials')
WBDG_ENV = ('Whole Building Design Guide: Building Envelope Design Guide', 'https://www.wbdg.org/article/BEDG')
BSC_MOIST = ('Building Science Corporation, BSD-012: Moisture Control for New Residential Buildings', 'https://buildingscience.com/documents/digests/bsd-012-moisture-control-for-new-residential-buildings')
BSC_VAPOR = ('Building Science Corporation, BSD-106: Understanding Vapor Barriers', 'https://www.buildingscience.com/documents/digests/bsd-106-understanding-vapor-barriers')
OCW_ENV = ('MIT OpenCourseWare 4.401: Environmental Technologies in Buildings', 'https://ocw.mit.edu/courses/4-401-environmental-technologies-in-buildings-fall-2018/')
DOE_BSE = ('U.S. Department of Energy: Building Science Education', 'https://www.energy.gov/cmei/buildings/building-science-education')
BASC = ('Building America Solution Center: How-to Guidance', 'https://basc.pnnl.gov/how-to')
ICC_FREE = ('ICC Digital Codes: the International Codes (free to read online)', 'https://codes.iccsafe.org/codes/i-codes')
ADA_2010 = ('2010 ADA Standards for Accessible Design', 'https://www.ada.gov/law-and-regs/design-standards/2010-stds/')
AIA_DESIGN = ('AIA Framework for Design Excellence', 'https://www.aia.org/design-excellence/aia-framework-design-excellence')
AIA_ETHICS = ('AIA Code of Ethics and Professional Conduct', 'https://www.aia.org/code-ethics-professional-conduct')
OCW_STUDIO = ('MIT OpenCourseWare 4.104: Architectural Design: Intentions', 'https://ocw.mit.edu/courses/4-104-architectural-design-intentions-spring-2004/')
OCW_URBAN = ('MIT OpenCourseWare 11.328J: Urban Design Skills: Observing, Interpreting, and Representing the City', 'https://ocw.mit.edu/courses/11-328j-urban-design-skills-observing-interpreting-and-representing-the-city-fall-2004/')
OCW_UDSTUDIO = ('MIT OpenCourseWare 4.163J: Urban Design Studio', 'https://ocw.mit.edu/courses/4-163j-urban-design-studio-providence-spring-2005/')
LT_BLUEPRINT = ('Blueprint Reading and Technical Sketching (LibreTexts, open)', 'https://workforce.libretexts.org/Courses/Sacramento_City_College/Blueprint_Reading_and_Technical_Sketching_(Gentry)')
OCW_SKETCH = ('MIT OpenCourseWare: Design Handbook: Engineering Drawing and Sketching', 'https://ocw.mit.edu/courses/2-007-design-and-manufacturing-i-spring-2009/pages/related-resources/drawing_and_sketching/')
PVLIB = ('pvlib python: Solar Position (documentation)', 'https://pvlib-python.readthedocs.io/en/v0.9.3/reference/solarposition.html')
PYDOCS = ('The Python Tutorial', 'https://docs.python.org/3/tutorial/')


# ---------------- new K-12 courses ----------------
C('K12', 'Drawing and building: shapes, maps, models and the places we use', 'D', [], ['K2'],
  'A first course in looking at, drawing and making places for children with a grown-up: the shapes and patterns in buildings, drawing from life, maps of rooms seen from above, measuring with steps and grids, what makes towers and bridges stand, homes around the world and their climates, light and shade through the day, designing for the people who use a space, cardboard models, and neighborhoods and shared places.',
  'Architects start the way children do: by looking closely, drawing and building. Drawing what you see, mapping a room and making a model that stands up build the eye, the hand and the habits of testing that every later design course uses.',
  'Draws a recognizable building and a map of a room from above, explains in simple words why a wide base or a brace helps a tower stand, and builds and presents a small model of a place for someone, telling why it has its shape and where the light comes in.',
  SMART_ARCH,
  [('Lines, shapes and patterns in buildings', 'Drawing what you see: buildings, rooms and objects', 'Draw a building you know from life and label its shapes.'),
   ('Maps of a room: looking from above', 'Measuring with steps, rulers and grids', 'Draw a map of your bedroom or classroom on grid paper, to a simple scale.'),
   ('Building with blocks: walls, columns and arches', 'What makes a tower stand: balance, wide bases and bracing', 'Build a paper or block tower and test what makes it stronger.'),
   ('Homes around the world: climate and materials', 'Light, shade and the sun through the day', 'Week 7 midterm; trace the shadow of a stick at three times of day.'),
   ('Designing for people: friendly, safe and easy-to-use spaces', 'Making a model: cardboard, paper and tape', 'Plan and build a model of a small room for a pet or a friend.'),
   ('Neighborhoods: streets, parks and shared places', 'Sharing your design: telling the story of your model', 'Present your model and explain three choices you made.')],
  'Design and build a model of a small playhouse or reading nook: draw a map of it from above, build it from cardboard or paper, test that it stands up, and explain to a grown-up who it is for, where the light comes in and why you chose its shape.')

C('J10', 'Design and drawing 6–8: sketching, perspective, scale models and the built environment', 'D', ['J1'], ['K12'],
  'A middle school course in seeing and shaping the built environment: observational sketching, one- and two-point perspective, scale and measurement with architect\'s scales, plans, sections and elevations, how buildings stand up (forces, triangles and arches), materials and joints, designing with sun, wind and site, light and comfort, universal design, the design process from brief to revision, and neighborhoods and public space.',
  'Perspective, scale and the plan-section-elevation set are the basic language of architecture, and building and testing structures turns the physics of forces into something you can hold. This course connects the math and science of middle school to the places people use.',
  'Sketches a space in two-point perspective, draws a simple room to scale in plan, section and elevation, explains why triangles make trusses rigid, and presents a small building design that answers the sun, the site and the needs of people who use wheelchairs.',
  SMART_ARCH,
  [('Observational sketching: line, tone and proportion', 'One-point and two-point perspective', 'Sketch a street or a room in two-point perspective.'),
   ('Scale and measurement: architect\'s scales and ratios', 'Plans, sections and elevations: the views architects draw', 'Draw a plan, a section and an elevation of a simple room to scale.'),
   ('How buildings stand up: forces, triangles and arches', 'Materials and how they are joined', 'Build and load-test a paper or straw truss bridge.'),
   ('Climate, sun and site: designing with nature', 'Light, air and comfort in rooms', 'Week 7 midterm; map the sun and wind on a site you know.'),
   ('Accessibility and universal design: buildings for everyone', 'The design process: brief, ideas, testing and revision', 'Redesign a space so that someone using a wheelchair can use it fully.'),
   ('Cities and neighborhoods: streets, blocks and public space', 'Presenting a design: boards, models and stories', 'Present a design for a small community building with drawings and a model.')],
  'Design a small community library or pavilion for a site near you: write a short brief, sketch three ideas, choose one, draw it to scale (plan, section and elevation), build a scale model, check that every space can be reached by someone using a wheelchair, and present it with a one-page explanation of how it responds to the sun, the site and its users.')

C('H15', 'Architectural drawing and design: drafting, CAD concepts and a first studio', 'D', ['H2'], ['J10'],
  'A high school architecture course: drafting conventions (line weights, lettering, scales and dimensions), orthographic projection, axonometric and perspective drawing with light and shadow, reading construction drawings, CAD and BIM concepts, residential planning (rooms, circulation and adjacency), wood framing, foundations and roofs, site and orientation, stairs, doors, windows and accessibility basics, and a first design studio with program, concept, iteration, critique and presentation.',
  'Drafting and a first studio turn geometry into buildings and prepare a student for an architecture program\'s portfolio and first year. Reading real drawing sets and framing a small house also show how design becomes construction.',
  'Drafts a dimensioned plan, sections and elevations at scale, constructs an axonometric and a two-point perspective, reads a construction drawing set, plans a small house with sound circulation and an accessible entrance, and presents it in a portfolio page with a design statement.',
  LT_BLUEPRINT,
  [('Drafting conventions: line weights, lettering, scales and dimensions', 'Orthographic projection: plans, sections and elevations', 'Draft a dimensioned floor plan of a room to scale.'),
   ('Axonometric and isometric drawing', 'Perspective construction and rendering light and shadow', 'Construct an axonometric and a two-point perspective of a simple building.'),
   ('Reading construction drawings: symbols, schedules and details', 'CAD and BIM concepts: layers, objects, views and sheets', 'Answer questions about a supplied drawing set.'),
   ('Residential design basics: rooms, circulation and adjacency', 'Structure and enclosure in houses: wood framing, foundations and roofs', 'Week 7 midterm; draw a framing plan for a small room.'),
   ('Site and orientation: sun, slope, views and access', 'Stairs, doors, windows and accessibility basics', 'Plan a stair and an accessible route that meet supplied rules.'),
   ('The design studio: program, concept, iteration and critique', 'Presentation: boards, portfolio pages and verbal critique', 'Present a small house design and respond to a critique.')],
  'Design a small house (about 1,000 square feet) for a described client and site: write the program, test three plan options, choose one, draw a dimensioned plan, two sections, two elevations and an axonometric, check the stairs, doors and an accessible entrance against supplied rules, and assemble a portfolio page with a short design statement.',
  supplement=('Free sketching and drawing guidance from MIT\'s design handbook.', [list(OCW_SKETCH)]))

C('H16', 'Art and architecture through history: a visual survey', 'H', ['H10'], ['H13'],
  'A survey of art and architecture across the world\'s cultures, from the ancient world to today: how to look at form, space, material and light; Egypt, Mesopotamia, Greece and Rome; Asia and the Americas before 1500; medieval Europe and the Islamic world; the Renaissance and Baroque; global encounters from 1500 to 1800; industry and the nineteenth century; modernism; architecture after modernism; architecture today; and writing about art and architecture.',
  'Architecture is a cultural art as well as a technical one. Learning to look closely and to read buildings as expressions of their makers and their times prepares a student for architectural history, theory and design.',
  'Describes and analyzes a building or work of art from images in precise visual terms, places major works in their cultures and periods, compares works across traditions, and writes a clear argument about a building with evidence from looking.',
  SMART_GLOBAL,
  [('Looking closely: form, space, material and light', 'The ancient world: Egypt, Mesopotamia, Greece and Rome', 'Write a visual analysis of an ancient building from images.'),
   ('Asia and the Americas before 1500: temples, palaces and cities', 'Medieval Europe and the Islamic world: churches, mosques and cathedrals', 'Compare two sacred buildings from different traditions.'),
   ('The Renaissance and Baroque: proportion, perspective and drama', 'Global encounters from 1500 to 1800: palaces, gardens and colonial towns', 'Analyze how a Renaissance building uses proportion.'),
   ('Industry and revolution: iron, glass and new building types', 'Painting, sculpture and architecture in the nineteenth century', 'Week 7 midterm; explain how new materials changed a building type.'),
   ('Modernism: the machine age, the skyscraper and the house', 'After modernism: postmodern, high-tech, regional and global architecture', 'Compare two twentieth-century houses.'),
   ('Architecture today: sustainability, community and technology', 'Writing about art and architecture: description, analysis and argument', 'Write a short essay arguing for a building you admire.')],
  'Build an illustrated timeline of ten buildings from at least four continents and four eras, using public-domain or openly licensed images with their credits, and write a 1,200-word essay comparing how two of them use structure, material, light and space to express the values of the people who built them.',
  supplement=('Smarthistory\'s architecture essays and videos, by period and place.', [list(SMART_ARCH)]))

# ---------------- the architecture degree ----------------
C('C1', 'Introduction to architecture: the profession, design thinking and the path to licensure', 'E', ['H2'], ['H15', 'H16'],
  'An introduction to architecture as a discipline and a profession: what architects do and for whom, the paths to licensure (education, the AXP and the ARE), design thinking and critique, reading buildings in plan and section, health, safety and welfare as the reason architecture is licensed, codes, zoning and accessibility in outline, the building team and the phases of a project, sustainability and equity, careers in architecture and allied fields, and communicating design.',
  'A clear picture of the profession and the path to licensure lets a student plan the degree, the experience hours and the exams from the first year, and shows how every later course serves the architect\'s duty to protect the public.',
  'Explains what architects do, the three requirements for licensure and how they fit together, reads a building in plan and section, places project tasks in the right phase, and evaluates a project against a framework for design excellence.',
  NCARB_LICENSE,
  [('What architects do: buildings, people, clients and the public', 'The paths to licensure: education, the AXP and the ARE', 'Map a path to licensure in a jurisdiction of your choice.'),
   ('Design thinking: problems, briefs, iteration and critique', 'Reading buildings: plan, section, structure and enclosure', 'Analyze a building you can visit with a plan and a section sketch.'),
   ('Health, safety and welfare: why architecture is licensed', 'Codes, zoning and accessibility in outline', 'Identify the main code and zoning questions for a supplied project.'),
   ('The building team: owners, consultants, contractors and regulators', 'Project phases from programming to construction administration', 'Week 7 midterm; place supplied tasks in the right project phase.'),
   ('Sustainability, climate and the built environment', 'Equity, inclusion and who architecture serves', 'Evaluate a supplied project against the AIA Framework for Design Excellence.'),
   ('Careers in architecture and allied fields', 'Communicating design: drawings, models, writing and speaking', 'Write and present a one-page design statement.')],
  'Write a 1,500-word case study of a public building you can visit (or one with published drawings): its client and program, site, structure and enclosure, how it protects health, safety and welfare, its sustainability and accessibility, and the team and phases that produced it, illustrated with your own plan and section sketches.',
  supplement=('NCARB\'s experience requirements and the AIA\'s framework for design excellence.', [list(NCARB_AXP), list(AIA_DESIGN)]))

C('C3', 'Architectural drawing and representation: orthographic, axonometric, perspective and diagrams', 'D', ['H15'], ['H2', 'C1'],
  'The architect\'s graphic language: freehand drawing, orthographic projection (plans, sections and elevations at scale), axonometric and oblique drawings, one-, two- and three-point perspective, light, shade and shadow casting, analytical diagrams, physical and digital models, construction drawing conventions and graphic standards, rendering, and portfolio design.',
  'Architects think and communicate through drawings and models. Precise orthographic drawing, constructed perspective and clear diagrams are the base of every studio, every construction document and many ARE questions about reading drawings.',
  'Produces accurate measured plans, sections and elevations, constructs axonometric and perspective drawings with cast shadows, makes analytical diagrams and models of a building, and lays out a clear drawing sheet and portfolio.',
  LT_BLUEPRINT,
  [('Freehand drawing: proportion, line weight and observation', 'Orthographic projection: plans, sections and elevations at scale', 'Draw a measured plan and section of a room you can visit.'),
   ('Paraline drawings: axonometric and oblique', 'Perspective: one-, two- and three-point construction', 'Construct a perspective of a courtyard from a plan.'),
   ('Light, shade and shadow casting', 'Diagrams: circulation, structure, program and light', 'Produce a set of analytical diagrams of a precedent building.'),
   ('Physical models: massing, sectional and detail models', 'Digital modeling: surfaces, solids and parametric thinking', 'Week 7 midterm; build a massing model and a matching digital model.'),
   ('Construction drawing conventions: symbols, tags and schedules', 'Graphic standards: sheet layout, scales and title blocks', 'Lay out a two-sheet drawing set for a small pavilion.'),
   ('Rendering and representation: color, people and honesty', 'Portfolio design: selecting, sequencing and captioning work', 'Assemble a six-page portfolio from this course\'s work.')],
  'Document a small existing building (or a published precedent) completely: measured plans, two sections, elevations, an axonometric, a constructed perspective with cast shadows, a set of analytical diagrams and a sectional model, composed on boards with a title block, scale bars and a north arrow.',
  supplement=('MIT\'s design handbook on drawing and sketching.', [list(OCW_SKETCH)]))

C('C4', 'Design studio I: space, form and order', 'D', ['C3'], ['C1'],
  'The first design studio: the elements of form (point, line, plane and volume), space defined by planes, ordering principles (axis, symmetry, hierarchy, rhythm and datum), proportion and human scale, light as a material, movement and sequence, program and adjacency, from concept to diagram to plan, structure and form in a small building, material and tectonics, critique, and presentation.',
  'Studio is where architects learn to design: to turn a program and an idea into space, test it, take criticism and revise. Form, order, light and sequence are the vocabulary every later studio builds on.',
  'Composes clear spatial sequences with deliberate order, proportion and light, turns a program into an adjacency diagram and a plan, gives a small building a legible structural order, and presents and revises a design after critique.',
  OCW_STUDIO,
  [('Point, line, plane and volume: the elements of form', 'Space defined by planes and edges', 'Make three abstract spatial compositions from planes.'),
   ('Order: axis, symmetry, hierarchy, rhythm and datum', 'Proportion and scale: the human body and the room', 'Analyze the ordering principles of a precedent.'),
   ('Light as a material: apertures, reflection and shade', 'Movement and sequence: thresholds, paths and arrival', 'Design a sequence of three rooms around a path of light.'),
   ('Program: activities, sizes and relationships', 'From concept to diagram to plan', 'Week 7 midterm; turn a supplied program into an adjacency diagram and a plan.'),
   ('Structure and form: walls, frames and spans in a small building', 'Material and tectonics: how things are made and joined', 'Develop a small studio building with a clear structural order.'),
   ('Critique: giving and using feedback', 'Presenting a design: drawings, model and narrative', 'Present the studio building and revise it after critique.')],
  'Design a small artist\'s studio (about 600 square feet) on a flat site: a concept statement, an adjacency diagram, a plan, two sections, an axonometric showing the structural order, a light study at three times of day and a model, with a one-page reflection on how the design changed after critique.',
  supplement=('The AIA\'s framework for design excellence.', [list(AIA_DESIGN)]))

C('C5', 'History of architecture I: from the ancient world to 1750', 'H', ['H16'], ['H13'],
  'A global history of architecture to 1750: prehistoric shelter and the first cities, Egypt and Mesopotamia, Greece and the orders, Rome and concrete, South and Southeast Asia, China, Korea and Japan, the Islamic world, Mesoamerica and the Andes, Romanesque and Gothic Europe, Africa (Aksum, Great Zimbabwe, the Sahel and the Swahili coast), the Renaissance, and the Baroque and global early modern world.',
  'Architects design in conversation with history: building types, structural systems, ordering principles and urban forms all have long lineages. History also trains the analysis of buildings in plan, section and structure that design and the ARE\'s questions about context rely on.',
  'Identifies major buildings and traditions to 1750 across the world, explains how their structural systems and materials shaped their forms, analyzes buildings in plan and section, and compares buildings across cultures in a clear written argument.',
  SMART_GLOBAL,
  [('Prehistoric and early urban architecture: shelter, monument and city', 'Egypt and Mesopotamia: monument, ritual and the first cities', 'Compare two early monuments in plan and section.'),
   ('Greece: the orders, the temple and the city', 'Rome: concrete, the arch, the vault and the dome', 'Explain how Roman concrete changed what could be built.'),
   ('South and Southeast Asia: Buddhist and Hindu architecture', 'China, Korea and Japan: timber frames, courtyards and gardens', 'Analyze the structure and plan of a timber-framed hall.'),
   ('The Islamic world: mosques, madrasas and palaces', 'The Americas: Mesoamerica and the Andes', 'Week 7 midterm; compare two courtyard buildings from different traditions.'),
   ('Romanesque and Gothic: masonry, light and the cathedral', 'Africa: Aksum, Great Zimbabwe, the Sahel and the Swahili coast', 'Explain how Gothic structure made large windows possible.'),
   ('The Renaissance: proportion, perspective and the revival of antiquity', 'The Baroque and the global early modern world to 1750', 'Write a short comparative analysis of two domes.')],
  'Write a 2,000-word illustrated comparative study of three buildings from before 1750 on three continents, analyzing how each used the structural systems, materials and ordering principles of its time and place to serve its society, with your own plan and section diagrams and credited openly licensed images.',
  supplement=('MIT\'s introductory course in the history and theory of architecture.', [list(OCW_HIST)]))

C('C6', 'History of architecture II: 1750 to the present, and architectural theory', 'H', ['C5'], [],
  'Architecture from the Enlightenment to today and the theory that has shaped it: neoclassicism, the industrial revolution and iron and glass, nineteenth-century debates, the Chicago School and the skyscraper, early modernism, Wright and regional modernisms, postwar housing and cities, critiques of modernism and postmodernism, high-tech and digital design, global architecture today, and theories of form, function, meaning, place, environment, power and equity.',
  'Contemporary practice grows out of the arguments of the last two and a half centuries. Knowing them lets an architect place a project in its intellectual context, learn from successes and failures, and argue for a design with evidence.',
  'Traces the major movements and buildings since 1750 and the technologies and ideas behind them, explains the main critiques of modernism, analyzes recent work from around the world, and writes a fair, evidence-based argument on a theoretical question.',
  OCW_1750,
  [('Enlightenment and neoclassicism: reason, type and the public building', 'The industrial revolution: iron, glass, the railway station and the factory', 'Analyze a nineteenth-century iron-and-glass building.'),
   ('Nineteenth-century debates: revival, eclecticism and truth to materials', 'The Chicago School and the early skyscraper', 'Explain how the steel frame and the elevator changed the city.'),
   ('Early modernism: the Bauhaus and the machine age', 'Wright, organic architecture and regional modernisms', 'Compare two early modern houses.'),
   ('Postwar modernism: housing, cities and the international style', 'Critiques of modernism and postmodernism', 'Week 7 midterm; summarize one critique of modernism and its evidence.'),
   ('High-tech, deconstruction and the digital turn', 'Global architecture today: Africa, Asia, Latin America and beyond', 'Analyze a recent building from outside Europe and North America.'),
   ('Theory: form, function, meaning, place and the environment', 'Architecture, power and equity: who designs and who benefits', 'Write a short position paper on a theoretical question.')],
  'Write a 2,500-word position paper on a question in architectural theory (for example, whether form should follow function, or what a building owes its neighbors), grounded in at least four buildings from 1750 to the present and three primary texts, presenting the strongest opposing view fairly before arguing your own.',
  supplement=('Smarthistory\'s architecture essays and videos.', [list(SMART_ARCH)]))

C('C7', 'Structures I: statics and strength of materials', 'T', ['C2'], ['H3'],
  'The mechanics of building structures: loads and load paths, forces, moments and equilibrium, supports and free-body diagrams, trusses by joints and sections, shear and bending moment diagrams, section properties, axial, bending and shear stress, material behavior, deflection and serviceability, column buckling, load combinations in outline, and the rules of thumb that size structure at the design stage.',
  'Every building must carry its loads safely to the ground. Statics and strength of materials let an architect understand load paths, size members at the design stage, talk with engineers, and answer the ARE\'s structural questions.',
  'Traces a load path and finds tributary loads, solves trusses and draws shear and moment diagrams, computes section properties, stresses and deflections, sizes a column for buckling, and estimates member depths from rules of thumb.',
  OT_STRUCT,
  [('Loads: dead, live, snow, wind and seismic, and load paths', 'Forces and moments: vectors, resultants and equilibrium', 'Trace the load path of a supplied building from roof to footing.'),
   ('Supports, reactions and free-body diagrams', 'Trusses: method of joints and method of sections', 'Find the member forces in a supplied roof truss.'),
   ('Beams: shear and bending moment diagrams', 'Cross-section properties: centroid, moment of inertia and section modulus', 'Draw shear and moment diagrams for a supplied floor beam.'),
   ('Stress and strain: axial, bending and shear stress', 'Material behavior: elasticity, yielding, strength and stiffness', 'Week 7 midterm; check a beam\'s bending stress against an allowable stress.'),
   ('Deflection: formulas, limits and serviceability', 'Columns: buckling, slenderness and effective length', 'Size a column for a supplied load and height.'),
   ('Load combinations: allowable stress and strength design in outline', 'Structural intuition: span, depth and spacing rules of thumb', 'Estimate member depths for a supplied framing plan.')],
  'Analyze the structure of a small two-story building from supplied plans: tributary areas and load paths, a roof truss solved by joints and sections, shear and moment diagrams for the main floor beam, bending and shear stress checks, deflection against a span-based limit, and a column sized for buckling, presented as a calculation report with free-body diagrams.',
  supplement=('Two open textbooks for statics and strength of materials.', [list(OT_STATICS), list(OT_STRENGTH)]))

C('C8', 'Building materials and construction methods', 'T', ['H8'], ['C1'],
  'How buildings are made: construction as a system, soils and foundations, wood (light framing and heavy timber), masonry, steel, concrete (cast-in-place and precast), low- and steep-slope roofs, walls, cladding, rainscreens, curtain walls and glazing, interior construction, doors, windows and hardware, fire resistance, durability and maintenance, and embodied carbon, reuse and the life of materials.',
  'Design becomes building through materials and assemblies. Knowing how each material behaves, how assemblies keep out water, air and heat, and how they are built lets an architect detail buildings that last, and is central to three ARE divisions.',
  'Chooses and justifies foundations, structural materials and envelope assemblies for a building, draws a wall section with every layer\'s function, prepares door and window schedules, and compares assemblies for cost, durability, fire resistance and embodied carbon.',
  OCW_BT1,
  [('Construction as a system: foundations, structure, envelope, systems and finishes', 'Soils and foundations: shallow and deep, waterproofing and drainage', 'Choose a foundation for a supplied site and building.'),
   ('Wood: properties, light framing and heavy timber', 'Masonry: brick, block, stone, mortar and reinforcement', 'Detail a wood-framed wall and a masonry veneer.'),
   ('Steel: shapes, frames, connections and fireproofing', 'Concrete: mixes, reinforcement, cast-in-place and precast', 'Compare a steel and a concrete frame for a supplied building.'),
   ('Roofs: low-slope and steep-slope systems', 'Walls: cladding, rainscreens, curtain walls and glazing', 'Week 7 midterm; draw a wall section showing every layer\'s job.'),
   ('Interior construction: partitions, ceilings, floors and finishes', 'Doors, windows, hardware and openings', 'Prepare a door and window schedule for a supplied plan.'),
   ('Fire resistance, durability and maintenance', 'Embodied carbon, reuse and the life of materials', 'Compare the embodied carbon of two assemblies from supplied data.')],
  'Prepare a construction assembly study for a small building: choose and justify its foundation, structure and envelope, draw a full wall section and two details (roof edge and window head or sill) with every layer labeled and its purpose stated, and compare two alternative wall assemblies for cost, durability, fire resistance and embodied carbon from supplied data.',
  supplement=('The Whole Building Design Guide\'s building envelope design guide.', [list(WBDG_ENV)]))

C('C9', 'Design studio II: site, program and the small building', 'D', ['C4'], ['C8'],
  'The second studio: site analysis (topography, climate, access, views and context), programming, parti and massing on a sloping site, circulation, entry and accessible routes, structure and envelope as design, daylight, shading and natural ventilation, zoning and code envelopes in outline, accessibility in plan, materials and details, landscape, and final presentation and revision.',
  'A real site and a public program force a design to answer climate, topography, access, codes and people at once. This studio links the first studio\'s formal skills to the technical courses that follow.',
  'Analyzes a site and writes a program, tests massing options against them, develops a small public building with a structural grid, a daylight and ventilation strategy and accessible routes, checks it against supplied zoning and accessibility rules, and presents it clearly.',
  OCW_STUDIO,
  [('Site analysis: topography, climate, access, views and context', 'Programming: spaces, sizes, adjacencies and the brief', 'Produce a site analysis and a program for a small public building.'),
   ('Parti and massing on a sloping site', 'Circulation, entry and accessible routes', 'Test three massing options against the site analysis.'),
   ('Structure and envelope as design: choosing a system', 'Daylight, shading and natural ventilation', 'Develop the chosen scheme with a structural grid and a daylight strategy.'),
   ('Zoning and code envelopes: setbacks, height and area limits in outline', 'Accessibility in plan: routes, doors, toilet rooms and ramps', 'Week 7 midterm; check the scheme against supplied zoning and accessibility rules.'),
   ('Materials, details and the experience of the building', 'Landscape and the space between building and site', 'Develop a wall section and a landscape plan.'),
   ('Final presentation: drawings, model and narrative', 'Reflection and revision after critique', 'Present the building and revise it after critique.')],
  'Design a small public building (a branch library or community center of about 4,000 square feet) on a sloping site: site analysis, program, three massing options, a developed plan, sections and elevations, a structural grid, a daylight and ventilation strategy, a wall section, a landscape plan, and checks against supplied zoning and accessibility rules, with a model and a written narrative.',
  supplement=('The 2010 ADA Standards for Accessible Design.', [list(ADA_2010)]))

C('C10', 'Environmental systems I: climate, comfort and building science', 'T', ['H9'], ['C8'],
  'How buildings manage heat, air, moisture and light: climate data, degree days and design conditions, thermal comfort, conduction, convection and radiation, R-values and U-factors of assemblies, heat loss and gain through the envelope and by infiltration and ventilation, solar geometry and shading, vapor, dew point and condensation, air barriers and vapor retarders, passive heating and cooling, daylighting, energy codes and energy use intensity, and performance simulation in outline.',
  'Comfort, energy use, durability and health all depend on how the envelope handles heat, air, moisture and light. Building science lets an architect design envelopes that perform and answer many questions in the ARE\'s planning and documentation divisions.',
  'Sets design conditions from climate data, computes U-factors, heat loss and annual heating energy, sizes shading from sun angles, locates condensation risk in an assembly and the control layers that prevent it, and estimates daylight in a room.',
  OCW_ENV,
  [('Climate and the building: climate data, degree days and design conditions', 'Thermal comfort: temperature, humidity, air speed and radiant exchange', 'Read a supplied climate summary and set design conditions.'),
   ('Heat transfer: conduction, convection and radiation', 'R-values, U-factors and assemblies in series and parallel', 'Compute the U-factor of a supplied wall assembly.'),
   ('Heat loss and heat gain: envelope, infiltration and ventilation', 'Solar geometry: sun angles, sun paths and shading', 'Size an overhang for a south window from sun angles.'),
   ('Moisture: vapor, dew point and condensation in assemblies', 'Air barriers, vapor retarders and the control layers', 'Week 7 midterm; find where condensation could occur in a supplied wall.'),
   ('Passive heating and cooling: mass, glazing and ventilation', 'Daylighting: daylight factor, glare and window design', 'Develop a passive strategy for a supplied climate.'),
   ('Energy codes and energy use intensity', 'Building performance simulation in outline', 'Estimate the annual heating energy of a supplied building.')],
  'Prepare a building science report for a small house in a supplied climate: design conditions, U-factors of the main assemblies, a peak heat-loss calculation, a dew-point check of the walls with the control layers identified, an overhang sized from sun angles, a daylight estimate for the main room and an annual heating estimate from degree days, with recommendations.',
  supplement=('Building Science Corporation\'s digests on moisture control and vapor barriers, and the U.S. Department of Energy\'s building science education resources.', [list(BSC_MOIST), list(BSC_VAPOR), list(DOE_BSE)]))

C('C11', 'Structures II: wood, steel and concrete systems, lateral loads and foundations', 'T', ['C7'], ['C8'],
  'Structural systems and their design at the level an architect needs: systems and spans in wood, steel and concrete, framing plans and tributary areas, wood joists, beams and columns by allowable stress, steel beams and columns with supplied tables, reinforced concrete in outline, connections, wind and earthquake loads in outline, lateral systems (shear walls, braced frames, moment frames and diaphragms), foundations and bearing pressure, long-span systems, integration with architecture, and the assessment and reuse of existing structures.',
  'Choosing and laying out a structural system shapes the plan, section and expression of a building. Sizing typical members and placing the lateral system lets an architect design buildings that stand up and coordinate with engineers.',
  'Lays out a framing plan, sizes wood and steel members with supplied tables, checks a concrete beam against supplied rules, chooses and locates a lateral system, sizes a spread footing, and explains how a structure shapes the architecture.',
  OCW_BT3,
  [('Structural systems and their spans: wood, steel and concrete', 'Framing plans: bays, spacing, tributary areas and load paths', 'Lay out a framing plan for a supplied floor.'),
   ('Wood design: joists, beams and columns by allowable stress', 'Steel design: beams and columns with supplied tables', 'Size wood joists and a steel beam with supplied tables.'),
   ('Reinforced concrete: beams, slabs and columns in outline', 'Connections and their behavior', 'Check a concrete beam\'s reinforcement against supplied rules.'),
   ('Lateral loads: wind and earthquake in outline', 'Lateral systems: shear walls, braced frames, moment frames and diaphragms', 'Week 7 midterm; choose and locate a lateral system for a supplied plan.'),
   ('Foundations: bearing pressure, footings and soils', 'Long spans: trusses, arches, shells and cables', 'Size a spread footing for a supplied column load.'),
   ('Structure and architecture: integration with space and systems', 'Existing buildings: assessment, reuse and retrofit', 'Propose a structural strategy for reusing a supplied building.')],
  'Develop the structure of a three-story mixed-use building: a framing plan with tributary areas, joists and beams sized with supplied tables, a column sized for buckling, a lateral system chosen and located with a diagram of its load path, a spread footing sized for a supplied bearing pressure, and a short memo on how the structure shapes the architecture.',
  supplement=('MIT\'s course in basic structural design.', [list(OCW_STRUCT)]))

C('C12', 'Environmental systems II: mechanical, plumbing, fire protection, electrical, lighting and acoustics', 'T', ['C10'], [],
  'The active systems of buildings and their integration: HVAC system types, loads, airflow and equipment in outline, ventilation and indoor air quality, energy recovery, heat pumps and electrification, plumbing supply, drainage and fixtures, fire protection and smoke control, electrical service and distribution, photovoltaics and storage, lighting quantities and the lumen method, lighting controls and daylight integration, room acoustics and sound isolation, and coordinating systems in plan and section.',
  'Systems take space, money and energy, and they decide whether a building is comfortable, healthy and safe. An architect chooses systems early, makes room for them and coordinates them with structure and architecture; the ARE tests all of this.',
  'Chooses and justifies an HVAC system, estimates ventilation air, lays out a plumbing riser and a lighting plan by the lumen method, computes a reverberation time and picks finishes to meet a target, sizes a photovoltaic array, and coordinates systems in a ceiling section.',
  OCW_ENV,
  [('HVAC systems: all-air, air-water and hydronic', 'Loads, airflow, ducts and equipment sizing in outline', 'Choose an HVAC system for a supplied building and justify it.'),
   ('Ventilation and indoor air quality', 'Energy recovery, heat pumps and electrification', 'Estimate ventilation air for a supplied occupancy.'),
   ('Plumbing: water supply, drainage, venting and fixtures', 'Fire protection: sprinklers, standpipes, alarms and smoke control', 'Sketch a plumbing riser diagram for a small building.'),
   ('Electrical systems: service, distribution, power and safety', 'Renewable energy: photovoltaics and storage', 'Week 7 midterm; estimate the size of a photovoltaic array for a supplied load.'),
   ('Lighting: quantities, the lumen method and lighting design', 'Lighting controls and daylight integration', 'Lay out the lighting for a supplied classroom.'),
   ('Acoustics: sound, absorption, reverberation and isolation', 'Integrating systems in plan and section', 'Coordinate systems in a supplied ceiling section.')],
  'Coordinate the building systems of a small office building: choose and justify an HVAC system, estimate ventilation air, sketch the plumbing riser and the sprinkler approach, lay out the lighting of a typical office with the lumen method, compute a reverberation time for the conference room and pick finishes to meet a target, size a rooftop photovoltaic array, and coordinate everything in a ceiling section.',
  supplement=('The Building America Solution Center\'s how-to guides.', [list(BASC)]))

C('C13', 'Site planning, landscape and urban design', 'D', ['C9'], ['C10'],
  'Designing sites, streets and districts: surveys, topography, soils and hydrology, grading, drainage and stormwater, landscape as infrastructure, parking, roads and pedestrian routes, zoning and land use (setbacks, floor area ratio and height), subdivision and easements, the street and the block, public space, transit and walkable neighborhoods, resilience to flood and heat, community engagement and equity, and a small district plan.',
  'Every building sits on a site and in a city. Grading, drainage, zoning envelopes, access and public space decide much of what can be built and how well it serves its community, and they are a large part of the ARE\'s Programming & Analysis division.',
  'Reads a survey and grades a site to drain, lays out parking and accessible routes, computes a zoning envelope and floor area ratio, analyzes a block\'s form and density, and proposes a resilient, equitable district plan.',
  OCW_URBAN,
  [('Reading a site: surveys, topography, soils and hydrology', 'Grading and drainage: contours, slopes and stormwater', 'Grade a supplied parking area and path to drain.'),
   ('Landscape as infrastructure: planting, shade and habitat', 'Parking, roads and pedestrian routes', 'Lay out parking and an accessible route on a supplied site.'),
   ('Zoning and land use: setbacks, floor area ratio and height', 'Subdivision, easements and site constraints', 'Compute the buildable envelope of a supplied lot.'),
   ('The street and the block: urban form and density', 'Public space: plazas, parks and the life between buildings', 'Week 7 midterm; analyze a block\'s form and density from a plan.'),
   ('Transit, mixed use and walkable neighborhoods', 'Resilience: flood, heat and climate adaptation', 'Propose a resilience strategy for a supplied flood-prone site.'),
   ('Community engagement and equity in planning', 'Urban design studio: a small district plan', 'Present a district plan for a supplied site.')],
  'Prepare a site plan and urban design proposal for a supplied one-block site: site analysis, a grading and stormwater plan, zoning envelope calculations, building massing at a stated floor area ratio, parking and accessible routes, a public space with shade and planting, and a resilience strategy, with drawings and a short statement on how the plan serves its community.',
  supplement=('MIT\'s urban design studio.', [list(OCW_UDSTUDIO)]))

C('C14', 'Codes, life safety and accessibility', 'T', ['C9'], ['C8'],
  'How building codes and accessibility standards shape design: model codes, adoption and enforcement, occupancy classification, construction types and fire-resistance ratings, allowable height and area, occupant load, means of egress (number of exits, width, travel distance and arrangement), fire separations and opening protection, sprinklers and alarms, the 2010 ADA Standards (accessible routes, toilet rooms, ramps, parking and signage), energy, plumbing and other codes, zoning and permitting, and code analysis as a design tool.',
  'Codes protect the health, safety and welfare that licensure exists for, and code questions run through four ARE divisions. Doing a code analysis early keeps a design legal, safe and accessible without costly redesign.',
  'Classifies occupancies and construction types, checks height and area, computes occupant loads and egress widths, arranges exits and fire separations, checks accessible routes, toilet rooms and ramps against the 2010 ADA Standards, and prepares a clear code analysis.',
  ADA_2010,
  [('Why codes exist: model codes, adoption and enforcement', 'Occupancy classification and mixed uses', 'Classify the occupancies of a supplied mixed-use building.'),
   ('Construction types and fire-resistance ratings', 'Allowable height and area', 'Check a supplied building\'s height and area against supplied limits.'),
   ('Occupant load', 'Means of egress: exits, travel distance, width and arrangement', 'Compute occupant loads and exit widths for a supplied floor.'),
   ('Fire separation: walls, barriers, partitions and opening protection', 'Sprinklers, alarms and their effect on the code', 'Week 7 midterm; locate fire separations on a supplied plan.'),
   ('Accessibility: the 2010 ADA Standards and accessible routes', 'Accessible toilet rooms, ramps, parking and signage', 'Check a supplied toilet room and ramp against the ADA Standards.'),
   ('Energy, plumbing and other codes; zoning and permitting', 'Code analysis as a design tool', 'Prepare a one-sheet code analysis for a supplied building.')],
  'Prepare a complete code and accessibility analysis for a supplied two-story building: occupancy classification, construction type, allowable height and area, occupant loads, egress (number of exits, widths, travel distance and arrangement), fire separations, sprinkler and alarm requirements, an accessible route with toilet rooms and parking checked against the 2010 ADA Standards, and a code-analysis sheet, using the code values supplied with the project.',
  supplement=('The International Codes, free to read online at ICC Digital Codes (each jurisdiction adopts and amends its own edition).', [list(ICC_FREE)]))

C('C15', 'Design studio III: housing and the urban block', 'D', ['C13'], ['C11', 'C14'],
  'A housing studio: housing types, unit design (daylight, cross-ventilation and storage), aggregation into corridors, stairs, courts and blocks, density, parking and open space, structural grids and stacking, egress and fire separation in housing, affordability, cost and efficiency, universal design and aging in place, the ground floor and the street, facades, and housing for a real community.',
  'Housing is most of what cities are made of and one of architecture\'s most social tasks. Designing a block of homes combines unit design, structure, codes, cost and urban form at a scale where every decision repeats.',
  'Designs livable units and aggregates them into a block at a target density, develops typical floors with structure, egress and fire separation, adapts units for accessibility and aging in place, designs an active ground floor and facade, and explains who the housing serves.',
  OCW_UDSTUDIO,
  [('Housing types: houses, rowhouses, walk-ups and towers', 'Unit design: plans, daylight, cross-ventilation and storage', 'Design three housing units of different sizes.'),
   ('Aggregation: corridors, stairs, courts and the block', 'Density, parking and open space', 'Test three block arrangements at a target density.'),
   ('Structure and repetition: grids, bays and stacking', 'Egress and fire separation in housing', 'Develop a typical floor with structure and egress.'),
   ('Affordability, cost and construction efficiency', 'Universal design and aging in place', 'Week 7 midterm; adapt a unit for accessibility and aging in place.'),
   ('The ground floor: entries, shops, gardens and the street', 'Facades: rhythm, privacy and climate', 'Design the ground floor and a facade bay.'),
   ('Community and context: who the housing is for', 'Final presentation and critique', 'Present the housing block and revise it after critique.')],
  'Design a mixed-income housing block of about 60 units on a supplied urban site: unit plans, typical floor plans with structure and egress, the ground floor and its street life, a facade study, area and density tables, an accessibility strategy, and a narrative on who the housing serves and how it fits its neighborhood.',
  supplement=('The AIA\'s framework for design excellence.', [list(AIA_DESIGN)]))

C('C16', 'Construction documents, specifications and detailing', 'T', ['C8'], ['C14', 'C11'],
  'Documenting buildings for construction: the organization and coordination of a drawing set, drawing standards and BIM in outline, plans, sections and elevations for construction, schedules, detailing principles (water, air, heat, movement and tolerance), wall, roof, foundation and opening details, interior details, specifications (MasterFormat, sections and the project manual; prescriptive, performance and proprietary specifying), quantity takeoffs and cost estimates, and quality control.',
  'Construction documents are the architect\'s instructions to the builder and the basis of the construction contract. Clear, coordinated drawings and specifications prevent leaks, failures, claims and cost overruns, and are the core of the ARE\'s Project Development & Documentation division.',
  'Organizes and coordinates a drawing set, prepares schedules, draws details that control water, air, heat and movement, writes an outline specification in MasterFormat, and prepares a quantity takeoff and cost estimate.',
  WBDG_ENV,
  [('The construction document set: organization, sheets and coordination', 'Drawing standards and BIM in outline', 'Organize the sheet index for a supplied project.'),
   ('Plans, sections and elevations for construction', 'Schedules: doors, windows, finishes and equipment', 'Prepare a door schedule for a supplied plan.'),
   ('Detailing principles: water, air, heat, movement and tolerance', 'Wall, roof and foundation details', 'Draw a roof-to-wall detail with every layer labeled.'),
   ('Openings: window, door and curtain-wall details', 'Interior details: stairs, rails and partitions', 'Week 7 midterm; detail a window head, jamb and sill.'),
   ('Specifications: MasterFormat, sections and the project manual', 'Specifying products: prescriptive, performance and proprietary', 'Write an outline specification for a supplied assembly.'),
   ('Cost estimating from documents: quantities and unit costs', 'Quality control, coordination and checking a set', 'Prepare a quantity takeoff and estimate for a supplied wall.')],
  'Prepare a partial construction document set for a small building: a sheet index, a floor plan with tags, a building section, a wall section, three details (roof edge, window and foundation), door and window schedules, an outline specification for the exterior wall in MasterFormat, and a quantity takeoff and cost estimate for that wall, with a checklist of the coordination checks you made.',
  supplement=('MIT\'s course on materials and construction.', [list(OCW_BT1)]))

C('C17', 'Digital design and building performance in Python', 'P', ['H14'], ['C10', 'C7'],
  'Computation for architects in Python: data, geometry and functions, areas and volumes from outlines, parametric design and generating and evaluating options, solar geometry, shading, daylight and solar radiation estimates, heat loss and energy from U-factors and degree days, climate data, structural checks of beams and columns, multi-objective trade-offs, BIM data, schedules and model checking, and communicating results with honest uncertainty.',
  'Architects increasingly design with code: to generate options, test them against sun, energy, structure and cost, and check models. Writing small programs turns the formulas of the technical courses into tools for design decisions.',
  'Writes Python programs that compute a building\'s areas, volumes and envelope performance, sun angles and shading, heat loss and annual energy, and beam and column checks, generates and compares design options, and reports results clearly.',
  PYDOCS,
  [('Python for designers: data, geometry and functions', 'Geometry in code: points, polygons, areas and volumes', 'Compute the areas and volumes of a building from its outline in code.'),
   ('Parametric design: inputs, rules and variants', 'Generating and evaluating options', 'Generate and rank massing options by area and envelope.'),
   ('Solar geometry in code: sun position and shading', 'Daylight and solar radiation estimates', 'Compute sun angles and the shading of a window over a year.'),
   ('Heat loss and energy in code: degree days and U-factors', 'Reading weather files and climate data', 'Week 7 midterm; estimate annual heating energy from supplied climate data.'),
   ('Structural checks in code: beams, columns and spans', 'Optimization: trading area, cost, energy and daylight', 'Find the best of a set of options under stated goals.'),
   ('BIM data: schedules, quantities and model checking', 'Communicating results: tables, charts and honest uncertainty', 'Produce a performance summary for a supplied design.')],
  'Write a Python program that takes a simple building description (footprint, height, window areas, assemblies and orientation) and reports its areas and volumes, envelope U-factors and peak heat loss, annual heating from degree days, sun angles and overhang shading for its south windows, and a span check of its main beams, then compares three design options and recommends one in a short memo with tables and charts.',
  supplement=('The solar position functions of pvlib, an open-source Python library used in solar and building analysis.', [list(PVLIB)]))

C('C18', 'Sustainable design and climate action', 'T', ['C10'], ['C8'],
  'Designing buildings for a changing climate: operational and embodied carbon, frameworks and rating systems in outline, energy efficiency, renewable energy and all-electric buildings, water conservation, reuse and stormwater, healthy and low-carbon materials, life-cycle assessment and life-cycle cost, resilience to heat, flood, wildfire and power loss, health and well-being, ecology and site, equity and climate justice, and the reuse and decarbonization of existing buildings.',
  'Buildings account for a large share of energy use and emissions, and they must stand up to a changing climate. Architects make the early decisions that fix most of a building\'s carbon, water use, resilience and health.',
  'Estimates operational and embodied carbon, sets and plans for an energy use intensity target, compares materials for health and carbon, computes a simple life-cycle cost comparison, plans for a climate hazard, and writes a decarbonization plan for an existing building.',
  AIA_DESIGN,
  [('Climate change and the built environment: operational and embodied carbon', 'Frameworks and rating systems in outline', 'Estimate the operational and embodied carbon of a supplied building.'),
   ('Energy efficiency first: envelope, systems and loads', 'Renewable energy and all-electric buildings', 'Set an energy use intensity target and a strategy to meet it.'),
   ('Water: conservation, reuse and stormwater', 'Materials: health, embodied carbon and circularity', 'Compare two material choices for health and carbon.'),
   ('Life-cycle assessment and life-cycle cost', 'Resilience: heat, flood, wildfire and power loss', 'Week 7 midterm; compute a simple life-cycle cost comparison.'),
   ('Health and well-being: air, light, acoustics and biophilia', 'Ecology and site: habitat, landscape and heat islands', 'Propose a well-being strategy for a supplied workplace.'),
   ('Equity and climate justice', 'Existing buildings: reuse, retrofit and decarbonization', 'Write a decarbonization plan for a supplied existing building.')],
  'Prepare a sustainability strategy for a supplied mid-size building: an energy use intensity target with envelope, systems and renewable measures, an embodied-carbon comparison of two structural or envelope options, a water and stormwater plan, a resilience plan for one climate hazard, a life-cycle cost comparison of one major choice, and a statement on health and equity.',
  supplement=('The U.S. Department of Energy\'s building science education resources.', [list(DOE_BSE)]))

C('C19', 'Comprehensive design studio: integrating structure, envelope, systems and code', 'D', ['C15', 'C11', 'C12', 'C14'], ['C16', 'C18'],
  'The integrating studio NAAB\'s building integration and design synthesis criteria call for: a public building taken from program, site and performance goals through concept and massing, a structural system and grid, an envelope, mechanical, plumbing, electrical and fire systems, egress, fire separation and accessibility, daylight, energy and comfort checks, cost and constructability, an integrated wall section and details, resolution of conflicts, and a final presentation to a mixed jury.',
  'Real buildings succeed when structure, envelope, systems, codes, cost and architecture work together. This studio rehearses the integration that the ARE\'s Project Planning & Design and Project Development & Documentation divisions test and that practice demands.',
  'Designs a public building in which structure, envelope, systems, egress, accessibility, energy, daylight and cost are resolved together, documents the integration in plans, sections and a wall section, and defends the decisions to a jury of architects and engineers.',
  AIA_DESIGN,
  [('The comprehensive project: program, site and performance goals', 'Concept and massing against code and climate', 'Set performance goals and a concept for a supplied project.'),
   ('Structural system and grid', 'Envelope: walls, roof and glazing', 'Integrate a structural grid and an envelope strategy.'),
   ('Mechanical, plumbing, electrical and fire systems in plan and section', 'Egress, fire separation and accessibility', 'Coordinate systems and egress on typical floors.'),
   ('Daylight, energy and comfort checks', 'Cost and constructability', 'Week 7 midterm; check energy, daylight and cost against the goals.'),
   ('Developing a wall section and key details', 'Integration review: resolving conflicts', 'Produce an integrated wall section and resolve three conflicts.'),
   ('Final presentation to a mixed jury', 'Reflection: what integration taught you', 'Present the comprehensive project and revise it after critique.')],
  'Complete a comprehensive design of a two- to three-story public building (about 20,000 square feet): site plan, plans, sections and elevations; a structural system with sized members and a lateral system; an envelope with an integrated wall section and details; mechanical, plumbing, electrical and fire systems coordinated in plan and section; egress and accessibility; energy, daylight and cost checks against stated goals; and a narrative of the integration decisions.',
  supplement=('The Whole Building Design Guide\'s building envelope design guide.', [list(WBDG_ENV)]))

C('C20', 'Professional practice: the firm, ethics, law and business', 'E', ['C1'], ['C16'],
  'How architecture is practiced as a business and a profession: licensure and regulation, NCARB and the AXP, ethics and the AIA Code of Ethics, firm types and organization, business planning and marketing, firm finances (fees, overhead, utilization and profit), compensation methods and fee proposals, contracts, torts and the standard of care, risk management and professional liability insurance, owner-architect agreements in outline, intellectual property, leadership, mentoring and equity in practice, and continuing education.',
  'Good design needs a sound practice behind it: ethical judgment, clear contracts, managed risk and a firm that earns enough to do good work. These topics are the whole of the ARE\'s Practice Management division and part of Project Management.',
  'Resolves ethics cases with the AIA Code of Ethics, explains licensure and the AXP, builds a firm\'s financial plan with overhead, utilization, billing rates and break-even, prepares a fee proposal and compares compensation methods, identifies and manages project risks, and reviews a scope of services for gaps.',
  AIA_ETHICS,
  [('Licensure and regulation: boards, NCARB and the AXP', 'Ethics: the AIA Code of Ethics and the public interest', 'Resolve a supplied ethics case.'),
   ('Firm types and organization: from sole proprietor to large firm', 'Business planning, marketing and winning work', 'Write a one-page business plan for a small firm.'),
   ('Firm finances: fees, overhead, utilization and profit', 'Compensation methods and fee proposals', 'Prepare a fee proposal for a supplied project.'),
   ('Law for architects: contracts, torts and the standard of care', 'Risk management and professional liability insurance', 'Week 7 midterm; identify the risks in a supplied project and how to manage them.'),
   ('Owner-architect agreements in outline: scope, services and responsibilities', 'Intellectual property, copyright and confidentiality', 'Review a supplied scope of services for gaps.'),
   ('Leadership, mentoring, equity and the culture of practice', 'Continuing education, lifelong learning and the profession\'s future', 'Write a personal plan for licensure and practice.')],
  'Prepare a business plan for a small architecture firm: services and markets, organization, a financial plan with overhead, utilization, billing rates and break-even, a fee proposal for a supplied project with two compensation methods compared, a risk management plan, and a statement of the firm\'s ethical commitments, referring to the AIA Code of Ethics and the licensing requirements of a jurisdiction of your choice.',
  supplement=('NCARB on licensure and on the AXP\'s experience requirements.', [list(NCARB_LICENSE), list(NCARB_AXP)]))

C('C21', 'Project management and delivery: contracts, schedules, budgets and construction administration', 'E', ['C20'], ['C16'],
  'Managing projects from contract to closeout: delivery methods (design-bid-build, construction manager at risk, design-build and integrated project delivery), teams and roles, scope, phases, staffing and schedules, fee budgets and earned value, construction cost estimates by phase and cost control, bidding and negotiation, construction contracts, quality control, construction administration (submittals, RFIs and site visits), change orders and construction change directives, payment applications, substantial completion and closeout, and post-occupancy evaluation.',
  'Most of an architect\'s working life is managing projects: people, time, money, contracts and quality. These topics make up the ARE\'s Project Management and Construction & Evaluation divisions and much of the AXP.',
  'Chooses and justifies a delivery method, builds a staffing plan, schedule and fee budget with earned-value tracking, reconciles an estimate with a budget, sets up quality control, processes submittals, RFIs, change orders and payment applications, and plans closeout and post-occupancy evaluation.',
  NCARB_ARE,
  [('Project delivery methods: design-bid-build, CM at risk, design-build and IPD', 'Project teams, roles and responsibilities', 'Choose a delivery method for a supplied project and justify it.'),
   ('Work planning: scope, phases, staffing and schedules', 'Budgets: fee allocation, earned value and tracking', 'Build a staffing plan and schedule for a supplied project.'),
   ('Construction cost: estimates by phase and cost control', 'Bidding and negotiation: documents, addenda and award', 'Reconcile a supplied estimate with the owner\'s budget.'),
   ('Contracts in construction: owner, architect and contractor', 'Quality control: reviews, checklists and coordination', 'Week 7 midterm; set up a quality control plan for a supplied set.'),
   ('Construction administration: submittals, RFIs and site visits', 'Changes: change orders, construction change directives and claims', 'Process a supplied submittal and a change order.'),
   ('Payment applications, substantial completion and closeout', 'Post-occupancy evaluation and lessons learned', 'Prepare a closeout checklist and a post-occupancy plan.')],
  'Prepare a project management plan for a supplied project, from contract to closeout: a delivery method chosen and justified, a staffing plan and schedule with a critical path, a fee budget with earned-value tracking, a quality control plan, a submittal and RFI log with sample responses, a change order evaluated against the contract, a payment application review, and a closeout and post-occupancy plan.',
  supplement=('NCARB\'s AXP experience requirements, whose six areas mirror the ARE divisions.', [list(NCARB_AXP)]))

# ---------------- ARE review ----------------
ARE_SUP = ('NCARB\'s free practice exams for each division are available through your NCARB Record; NCARB also describes the coming ARE 6.0, which will not launch before late 2028.', [list(NCARB_ARE_START), list(NCARB_FUTURE)])

C('P1', 'ARE review: Practice Management', 'X', ['C20'], ['C21'],
  'Review for the ARE 5.0 Practice Management division (65 items in two hours and forty minutes): how the ARE works (divisions, item types, case studies, scoring and retakes), business operations, finances, risk and the development of practice, practice-wide delivery of services, and practice methodologies, with timed sets, case studies, error analysis and full-length practice exams.',
  'Practice Management has the lowest item count but some of the lowest pass rates. Timed practice with case studies and an error log turns knowledge of practice into fast, accurate answers.',
  'Answers Practice Management questions of every item type accurately at the exam\'s pace, works case studies efficiently, and scores at a passing level on full-length timed practice exams.',
  NCARB_ARE,
  [('How the ARE works: divisions, item types, case studies, scoring and a study plan', 'Business operations: firm structure, staffing and the regulatory context', 'Build a study plan from a supplied diagnostic result.'),
   ('Finances, risk and development of practice: fees, profitability and insurance', 'Practice-wide delivery of services: contracts, marketing and the client relationship', 'Complete supplied timed sets on finances and services.'),
   ('Practice methodologies: firm culture, quality, technology and ethics', 'Case studies in Practice Management', 'Complete a supplied case study under time.'),
   ('Mixed practice across all four sections', 'Error analysis and targeted review', 'Week 7 midterm; complete a timed mixed set and analyze your errors.'),
   ('Full-length practice exam I', 'Review of practice exam I', 'Take a full-length practice exam under timed conditions and analyze it.'),
   ('Full-length practice exam II and targeted review', 'The last two weeks and exam day', 'Write your exam-day plan.')],
  'Final readiness check: take a full-length Practice Management practice exam of 65 items in two hours and forty minutes under exam conditions (on-screen calculator and reference formulas only), analyze every error by section and type, remediate the weakest section, and write an exam-day plan covering pacing, case studies, flagging and checking.',
  supplement=ARE_SUP)

C('P2', 'ARE review: Project Management', 'X', ['C21'], ['C20'],
  'Review for the ARE 5.0 Project Management division (75 items in three hours): resource management, project work planning, contracts, project execution and project quality control, with timed sets, case studies, error analysis and full-length practice exams.',
  'Project Management questions test judgment about contracts, schedules, budgets and quality in realistic situations. Timed practice on case studies is the fastest way to readiness.',
  'Answers Project Management questions accurately at the exam\'s pace, reads contract and schedule exhibits quickly in case studies, and scores at a passing level on full-length timed practice exams.',
  NCARB_ARE,
  [('How the Project Management division works and a study plan', 'Resource management: teams, staffing and consultants', 'Build a study plan from a supplied diagnostic result.'),
   ('Project work planning: scope, schedules and budgets', 'Contracts: owner-architect, consultant and construction agreements', 'Complete supplied timed sets on planning and contracts.'),
   ('Project execution: tracking, communication and change', 'Project quality control: reviews, coordination and risk', 'Complete supplied timed sets on execution and quality.'),
   ('Case studies in Project Management', 'Mixed practice and error analysis', 'Week 7 midterm; complete a timed mixed set with a case study and analyze your errors.'),
   ('Full-length practice exam I', 'Review of practice exam I', 'Take a full-length practice exam under timed conditions and analyze it.'),
   ('Full-length practice exam II and targeted review', 'The last two weeks and exam day', 'Write your exam-day plan.')],
  'Final readiness check: take a full-length Project Management practice exam of 75 items in three hours under exam conditions, analyze every error by section and type, remediate the weakest section, and write an exam-day plan.',
  supplement=ARE_SUP)

C('P3', 'ARE review: Programming & Analysis', 'X', ['C13', 'C14'], ['C9'],
  'Review for the ARE 5.0 Programming & Analysis division (75 items in three hours): environmental and contextual conditions, codes and regulations at the programming stage, site analysis and programming, and building analysis and programming, including the area, efficiency, zoning and cost calculations the division asks for, with timed sets, case studies, error analysis and full-length practice exams.',
  'Programming & Analysis asks candidates to read sites, programs, codes and existing buildings and to calculate quickly. Timed practice with case studies and calculations builds both accuracy and pace.',
  'Answers Programming & Analysis questions accurately at the exam\'s pace, including site, zoning, area and cost calculations, works case studies efficiently, and scores at a passing level on full-length timed practice exams.',
  NCARB_ARE,
  [('How the Programming & Analysis division works and a study plan', 'Environmental and contextual conditions: climate, site and context', 'Build a study plan from a supplied diagnostic result.'),
   ('Codes and regulations at the programming stage: zoning, building codes and accessibility', 'Site analysis and programming: site data, constraints and opportunities', 'Complete supplied timed sets on codes and site analysis.'),
   ('Building analysis and programming: space needs, adjacencies and existing buildings', 'Quantitative skills: areas, efficiency, zoning envelopes and costs', 'Complete supplied timed sets on building analysis and calculations.'),
   ('Case studies in Programming & Analysis', 'Mixed practice and error analysis', 'Week 7 midterm; complete a timed mixed set with a case study and analyze your errors.'),
   ('Full-length practice exam I', 'Review of practice exam I', 'Take a full-length practice exam under timed conditions and analyze it.'),
   ('Full-length practice exam II and targeted review', 'The last two weeks and exam day', 'Write your exam-day plan.')],
  'Final readiness check: take a full-length Programming & Analysis practice exam of 75 items in three hours under exam conditions, analyze every error by section and type, remediate the weakest section, and write an exam-day plan.',
  supplement=ARE_SUP)

C('P4', 'ARE review: Project Planning & Design', 'X', ['C19'], ['C14', 'C18'],
  'Review for the ARE 5.0 Project Planning & Design division (100 items in four hours and five minutes): environmental conditions and context, codes and regulations, building systems, materials and assemblies, the integration of program and systems (structure, mechanical, electrical, plumbing, lighting and acoustics), and project costs and budgeting, with timed sets, case studies, error analysis and full-length practice exams.',
  'Project Planning & Design is the broadest and, by NCARB\'s figures, one of the hardest divisions. It rewards integrated knowledge applied quickly to drawings, codes and systems, which timed practice builds.',
  'Answers Project Planning & Design questions accurately at the exam\'s pace across codes, systems, integration and cost, works its case studies efficiently, and scores at a passing level on full-length timed practice exams.',
  NCARB_ARE,
  [('How the Project Planning & Design division works and a study plan', 'Environmental conditions and context: climate, site and sustainability', 'Build a study plan from a supplied diagnostic result.'),
   ('Codes and regulations: egress, fire separation, height and area, and accessibility', 'Building systems, materials and assemblies', 'Complete supplied timed sets on codes and systems.'),
   ('Project integration of program and systems: structure, mechanical, lighting and acoustics', 'Project costs and budgeting', 'Complete supplied timed sets on integration and cost.'),
   ('Case studies in Project Planning & Design', 'Mixed practice and error analysis', 'Week 7 midterm; complete a timed mixed set with a case study and analyze your errors.'),
   ('Full-length practice exam I', 'Review of practice exam I', 'Take a full-length practice exam under timed conditions and analyze it.'),
   ('Full-length practice exam II and targeted review', 'The last two weeks and exam day', 'Write your exam-day plan.')],
  'Final readiness check: take a full-length Project Planning & Design practice exam of 100 items in four hours and five minutes under exam conditions, analyze every error by section and type, remediate the weakest section, and write an exam-day plan.',
  supplement=ARE_SUP)

C('P5', 'ARE review: Project Development & Documentation', 'X', ['C16', 'C19'], ['C11', 'C12'],
  'Review for the ARE 5.0 Project Development & Documentation division (100 items in four hours and five minutes): the integration of building materials and systems, construction documentation, the project manual and specifications, codes and regulations, and construction cost estimates, with timed sets, case studies, error analysis and full-length practice exams.',
  'This division asks how designs become buildable, coordinated documents: details, systems, specifications and estimates. Timed practice with drawings and specifications builds the speed it requires.',
  'Answers Project Development & Documentation questions accurately at the exam\'s pace, reads details, schedules and specification excerpts quickly, works its case studies efficiently, and scores at a passing level on full-length timed practice exams.',
  NCARB_ARE,
  [('How the Project Development & Documentation division works and a study plan', 'Integration of building materials and systems: structure and envelope', 'Build a study plan from a supplied diagnostic result.'),
   ('Integration of building materials and systems: mechanical, electrical, plumbing and fire protection', 'Construction documentation: drawings, details and coordination', 'Complete supplied timed sets on systems and documents.'),
   ('The project manual and specifications', 'Codes and regulations, and construction cost estimates', 'Complete supplied timed sets on specifications, codes and estimates.'),
   ('Case studies in Project Development & Documentation', 'Mixed practice and error analysis', 'Week 7 midterm; complete a timed mixed set with a case study and analyze your errors.'),
   ('Full-length practice exam I', 'Review of practice exam I', 'Take a full-length practice exam under timed conditions and analyze it.'),
   ('Full-length practice exam II and targeted review', 'The last two weeks and exam day', 'Write your exam-day plan.')],
  'Final readiness check: take a full-length Project Development & Documentation practice exam of 100 items in four hours and five minutes under exam conditions, analyze every error by section and type, remediate the weakest section, and write an exam-day plan.',
  supplement=ARE_SUP)

C('P6', 'ARE review: Construction & Evaluation', 'X', ['C21'], ['C16'],
  'Review for the ARE 5.0 Construction & Evaluation division (75 items in three hours): preconstruction activities (bidding, negotiation and award), construction observation, administrative procedures and protocols (submittals, RFIs, changes, payment applications, claims and disputes), and project closeout and evaluation, with timed sets, case studies, error analysis and full-length practice exams.',
  'Construction & Evaluation tests the architect\'s role during construction under the contract documents. Practicing realistic construction administration situations under time is the surest preparation.',
  'Answers Construction & Evaluation questions accurately at the exam\'s pace, applies the contract roles of owner, architect and contractor correctly in case studies, and scores at a passing level on full-length timed practice exams.',
  NCARB_ARE,
  [('How the Construction & Evaluation division works and a study plan', 'Preconstruction activities: bidding, negotiation and contract award', 'Build a study plan from a supplied diagnostic result.'),
   ('Construction observation: site visits, field reports and quality', 'Construction observation: testing, nonconforming work and safety', 'Complete supplied timed sets on construction observation.'),
   ('Administrative procedures and protocols: submittals, RFIs and changes', 'Administrative procedures: payment applications, claims and disputes', 'Complete supplied timed sets on construction administration.'),
   ('Project closeout and evaluation: completion, warranties and post-occupancy', 'Case studies, mixed practice and error analysis', 'Week 7 midterm; complete a timed mixed set with a case study and analyze your errors.'),
   ('Full-length practice exam I', 'Review of practice exam I', 'Take a full-length practice exam under timed conditions and analyze it.'),
   ('Full-length practice exam II and targeted review', 'The last two weeks and exam day', 'Write your exam-day plan.')],
  'Final readiness check: take a full-length Construction & Evaluation practice exam of 75 items in three hours under exam conditions, analyze every error by section and type, remediate the weakest section, and write an exam-day plan.',
  supplement=ARE_SUP)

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
