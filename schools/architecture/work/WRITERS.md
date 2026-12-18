# Writer runs (Architecture Learning Foundation)

Each new course has a prompt in work/prompts/<CODE>.txt, made by the lead's make_prompts script from a level note
(school design, school history, degree design, degree history, degree technical, degree practice, programming, ARE
review), a course note and the list of faults reviews find most often. A writer agent (Claude) is started with:

    Read the file /home/claude/architecture/work/prompts/<CODE>.txt and carry out the task it describes, exactly as it describes it.

Decisions that affect several courses:
- C10 week 7 is the brief's example lesson (moisture in assemblies: vapor, dew point and condensation), also kept as
  toolkit/example_architecture_lesson.txt. Lessons on wall moisture or wall sections in C8, C16, C18, C19, P4 and P5 use
  new assemblies, climates, numbers and drawings.
- Drawings use the drawing language (toolkit/drawfmt.py); hotspot items grade a click by region. New courses need
  drawings and hotspots in most lessons (the validator counts them once all twelve lessons exist).
- Code values are never stated as facts: prompts and exhibits give the values to use.
- Fresh generated problems exist for every lesson of C7, C10, C12 and C14 (written separately by the lead).
- The tools: #tools, #tools-beam, #tools-column, #tools-wall, #tools-heat, #tools-sun, #tools-light.
- The building module (src/building.py, embedded in src/pyharness.py by scripts/embed_building.py) is `bld` in checks.

Waves: 1 (C7, C10, C11, C12, C14, C8, C16, C1, C3, C4, C5, K12); 2 (C6, C9, C13, C15, C17, C18, C19, C20, C21, J10,
H15, H16); 3 (P1-P6).
