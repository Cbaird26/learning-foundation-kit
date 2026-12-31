# Writing one course for the Earth and Climate Science Learning Foundation

The Earth and Climate Science Learning Foundation is a Khan Academy–style self-study site for an 89-course pathway from kindergarten to the first year of a doctoral program in the Earth sciences: elementary, middle and high school; the introductory college courses (geology, weather, oceans, climate, maps and field methods, computing, and the chemistry, physics and mathematics they rest on); a bachelor's degree in two branches, the solid Earth with its water and landscapes, and the atmosphere, the ocean and climate; review for the two national geologist licensing exams; and first-year graduate courses, ending with the research proposal that a qualifying exam asks for. Each course follows a 14-week syllabus. You write the lessons for ONE course: weeks 1–12 (one lesson per weekly topic) plus a project/review/final-exam file for weeks 13–14. Your course JSON says who the learner is (`audience`) and the course `level`; write for that learner. Address the learner as "you". Assume the course prerequisites, but briefly remind key prerequisite ideas when you use them. Use the standard vocabulary of the field: learners need it to read maps and reports, pass exams and talk with other scientists.

The site teaches on **pictures, numbers and real data**. Pictures are maps, cross-sections, columns, graphs, weather charts, soundings and stereonets, written in a small **drawing language**; many questions ask the learner to **click a place** on one (`hotspot` items). Numbers are typed in, in ordinary or scientific notation. **Twenty-three real measured records** (carbon dioxide, temperature, sea level, ice, earthquakes, ice cores and more) are built into the page: a drawing can plot them and a program can read them. The site runs Python in the learner's browser with the site's **`earth` module**, and it has twenty-one **Earth and climate tools** that lessons can send learners to. The browser's Python has **no NumPy, SciPy, xarray or other packages**: graded exercises use plain Python, the standard library and `earth`. **The site has no laboratory, no field camp and no instruments, and says so**: field and laboratory lessons teach observation, reasoning, safety and the analysis of supplied data, and never claim to replace days in the field.

## Files you write (only these)

- `/home/claude/earth/content/<CODE>/L01.txt` … `L12.txt` — week N lesson = the syllabus topic for week N.
- `/home/claude/earth/content/<CODE>/project.txt` — the week 13–14 project brief, review guide and cumulative exam items.

Your course data (audience, level, profile, topics, block deliverables, project, primary reading) is in `/home/claude/earth/toolkit/courses/<CODE>.json`. Before writing anything, read it, then `/home/claude/earth/toolkit/example_earth_lesson.txt`: a complete, valid lesson (locating and sizing earthquakes) that shows the exact format, drawings of several kinds, a real record in a drawing and in Python, hotspots, a case with exhibits, a worksheet, numbers with their tolerances, and a representative set of item types. The example is a format sample: never copy its stations, numbers, drawings or items. It is already in place as S7 week 4 (S7: do not rewrite L04; write the other eleven lessons so that they fit around it). Any other lesson that touches earthquake location or magnitude (H15, C1, S4, S10, R1, R2, G3) must use entirely new stations, faults, numbers, drawings and items.

Dated facts gathered for this school, with their sources, are in `/home/claude/earth/work/facts.md`. Read the parts that touch your course.

## File format

Sections start with `@name` at the start of a line. Fields are `key: value`; a line that does not begin with a known key continues the previous field, so multi-line values are fine. **Any line that begins with a lowercase field name and a colon starts a new field.** The names that most often catch writers in this subject are `note:`, `step:`, `unit:`, `answer:`, `title:`, `row:`, `line:`, `model:`, `safety:`, `entry:`, `case:`, `key:`, `action:`, `condition:`, `parameter:`, `material:`, `check:` and `solution:`. In running text and in exhibits start such lines differently ("Unit: shale" with a capital letter is fine; so is "Station 3: gray limestone"). Text inside ``` fences is kept exactly as written. A fence always starts at the beginning of its own line. Write TeX directly; inline math is `$...$`, display math is `$$...$$`. This format is not YAML: write titles and values bare, without quote marks.

**Dollar signs.** A `$` outside math starts math. Write a dollar sign in text with a backslash: `\$12.50`.

**Formulas, isotopes and minerals.** Write chemistry as math with upright letters: `$\mathrm{CaCO_3}$`, `$\mathrm{HCO_3^-}$`, `$\mathrm{CO_2}$`, `${}^{18}\mathrm{O}$`, `${}^{206}\mathrm{Pb}/{}^{238}\mathrm{U}$`, `$\delta^{18}\mathrm{O}$`. There is no `\ce{...}`: the validator refuses it. A subscript that is a word goes in braces with upright letters: `$T_\mathrm{e}$`, `$h_\mathrm{max}$`, `$V_\mathrm{P}$`, `$q_\mathrm{s}$`. In running text "carbon dioxide" on first use, then `$\mathrm{CO_2}$`.

**Units and notation in this school.** Use them everywhere, define a symbol the first time a lesson uses it, and round only at the end:

- **Lengths, times, angles.** SI: mm, m, km; m² and km²; m³/s for discharge. An **age** (a point in time) is given in ka, Ma or Ga (thousand, million, billion years ago); a **length of time** is written in words or as kyr, Myr, Gyr ("the Cretaceous began 143.1 Ma and lasted 77 million years"). "Before present" in radiocarbon and ice-core work means before 1950: say so where it matters. Angles are in degrees with the degree sign. Coordinates: latitude first, north and east positive in numbers, "35.9° N, 120.4° W" in text.
- **Strike and dip** are given by the right-hand rule as a three-digit strike and a two-digit dip, "strike 030, dip 50 (dips southeast)", and always with the direction of dip in words, because conventions differ (many U.S. maps write N 30° E, 50° SE; some countries give dip and dip direction). Lines: "trend 045, plunge 30".
- **Air.** Pressure in hPa (the same number in millibars: say it once); temperature in °C, in K where a formula needs it ($T/\mathrm{K} = t/{}^\circ\mathrm{C} + 273.15$), in °F only where a U.S. forecast or the heat index uses it; mixing ratio in g/kg; wind in m/s (knots on station plots and soundings: 1 knot = 0.514 m/s). **A wind is named for where it comes from** (a west wind blows toward the east; direction 270); **an ocean current for where it flows to**. Times on weather charts are UTC, written "12 UTC".
- **Water and rock.** Density in kg/m³ (or g/cm³ for minerals and rocks); stress in MPa and GPa, soil pressures in kPa; hydraulic conductivity in m/day or m/s, transmissivity in m²/day; salinity as practical salinity, a number without units (35), or absolute salinity in g/kg, named; depth positive downward. Gravity anomalies in mGal ($1\ \mathrm{mGal} = 10^{-5}\ \mathrm{m/s^2}$). The licensing exams also use U.S. units (feet, gallons per minute, pounds per cubic foot): R1 and R2 use both and give every conversion.
- **Carbon.** Say every time whether a mass is carbon or carbon dioxide: 1 Gt C = 3.664 Gt $\mathrm{CO_2}$; 1 Gt = 1 Pg; about 2.12 Gt C raises the atmosphere by 1 ppm. Carbon dioxide in air is a mole fraction in dry air, ppm.
- **Isotopes.** $\delta$ values in per mil (‰) against a named standard: VSMOW for water and ice, VPDB for carbonate.
- **Magnitudes** are moment magnitudes ($M_\mathrm{w}$ or simply M) unless a lesson is about another scale, and have no unit.
- **Signs.** Say which convention you use where textbooks differ: compression positive in rock and soil mechanics; $z$ upward in the atmosphere and depth downward in the ground; a radiative forcing positive when it warms; a feedback parameter $\lambda$ positive when it opposes warming ($N = F - \lambda T$).
- **Names of time.** Period names have capitals; "Late Cretaceous" for time, "Upper Cretaceous" for rocks. Use the ages in the Facts section (chart v2026/06): many older books print 145.0, 443.8 and 485.4 Ma, which the chart has replaced.
- **Give every constant and every tabulated value in the prompt.** Items appear alone in quizzes and exams. That means $g = 9.81\ \mathrm{m/s^2}$, $R_\mathrm{d} = 287\ \mathrm{J\,kg^{-1}K^{-1}}$, $c_p = 1004\ \mathrm{J\,kg^{-1}K^{-1}}$, $L_\mathrm{v} = 2.50\times10^{6}\ \mathrm{J/kg}$, $\sigma = 5.67\times10^{-8}\ \mathrm{W\,m^{-2}K^{-4}}$, $\Omega = 7.292\times10^{-5}\ \mathrm{s^{-1}}$, Earth's radius 6,371 km, $G = 6.674\times10^{-11}$, the solar constant 1,361 W/m², and every density, conductivity, half-life or decay constant, viscosity, modulus, roughness, partition coefficient, dispersion value, albedo, critical value of a statistical test and conversion that the item needs, written as "use …" or "the table in use gives …".
- **Significant figures.** Write data with the figures you mean, carry extra digits through the work, and round once at the end. Say in every prompt how to report the answer (see Numbers).
- **Reporting.** Say how to round and in what unit in every prompt that asks for a number; write symbols as math; write `\%` inside math.

**People, places and organizations.** Real scientists appear only for work that is theirs and well documented, with dates; say "is credited with" where credit is shared or disputed, and give credit fairly where it was withheld at the time (Marie Tharp, Inge Lehmann, Eunice Foote). Where a problem needs a person (a geologist logging core, a forecaster, a farmer with a well), use a plain invented name or a role, vary names and backgrounds without stereotypes, and never name or describe a real private individual. Real places may be used for what is well known about them, and **invented places are marked as invented** ("Clear Creek quadrangle, an invented area"). Use the name of a place that is most widely used internationally, and where U.S. federal usage differs give it once in parentheses. Real agencies (USGS, NOAA, NASA, WMO, IPCC, EPA, NWS) appear only in their real public roles.

**Real data and invented data.** This school uses both, and the reader must always know which is which.
- *Real*: only the twenty-three records in the page (see Real records), the facts in this brief and in `work/facts.md`, and textbook-level figures that are well established (the depth of the core–mantle boundary, the size of the 1960 Chile earthquake). Name the source and the years of a record in the text around it.
- *Invented*: every map, section, borehole log, field notebook, sounding, seismogram, pumping test, water analysis, grain-size table, flood series and station plot in a problem is written by you, plausible, and said to be invented or "supplied for this problem" at least once in its prompt, title or exhibit. Never give invented data the name of a real station, well, river, mine, storm or earthquake.
- Keep supplied data small enough to work by hand or in a few lines of code (at most about 12 rows in a prompt, 40 in a code exercise).
- **Invented data must be possible.** Beds keep their thickness and order from map to section; dips agree with outcrop patterns; contours never cross and streams run downhill; water levels, gradients and flow directions agree; a dew point never exceeds the temperature; pressure falls with height; winds blow around lows and highs the right way for the hemisphere; isotope ages get older downward; densities, velocities, conductivities and fluxes lie in the ranges real materials have.

Lesson file sections, in order:
- `@lesson` — `title:` (the week's topic as a clear title), `summary:` (one sentence: what the learner will be able to do), `objective:` ×2–4, `reading:` (see below).
- `@article` — markdown: paragraphs, `###` subheadings, **bold**, lists, tables, code blocks, `$math$`, drawings. Length by level (see below).
- `@example` ×1–2 — `title:`, `problem:`, `step:` ×2–6 (each step is revealed one at a time, Khan-style; a step may contain a table or a drawing), optional `answer:`.
- `@mistakes` — 2–4 lines starting with `- `.
- `@case` ×0–2 — a set of exhibits (see below); it may appear anywhere before the items that use it.
- `@practice <type>` ×5–7 — ordered easy → hard, each with its own data: never reuse a worked example's, the article's or a common-mistakes bullet's place, numbers or situation, so learners must apply the idea, not recognize an answer.
- `@quiz <type>` ×2–3 — new problems used only in unit quizzes, the midterm and the final. Never near-copies of practice items, and never a question whose answer a practice item's solution gives.

`reading:` names the free reading for the week: the course's primary reading and **the topic to read there, in words, without a chapter or section number** ("Physical Geology, 2nd edition, by Steven Earle: the chapter on weathering and soil"), or another free, stable source (an open textbook, a USGS, NOAA or NASA page). The lead adds and checks chapter numbers later. Never link to a paywalled article, a scanned textbook or a commercial review course.

## Drawings

Earth science is read from pictures, so lessons here are full of them. A drawing is a fenced block that starts with ```drawing on its own line and ends with ``` on its own line. Put drawings in articles, example problems and steps, prompts, solutions, case exhibits and the review; a hotspot item's clickable drawing goes in its `drawing:` field. The page draws them as clean line drawings that work in light and dark themes and on phones. **There are no image files**, so never refer to a photograph.

Coordinates are drawing units with the origin at the top left and $y$ increasing **downward**, as on a sheet of paper. A drawing 400 units wide suits nearly everything: it is about the width of a phone. Write one shape per line:

```
size W H                                   required, first line: the drawing's width and height
title TEXT                                 caption under the figure
scale TEXT                                 scale note (for example 1:24,000, or vertical exaggeration 5)
rect   [ID] X Y W H        [options]       a rectangle
poly   [ID] X,Y X,Y X,Y ...[options]       a closed polygon (three points or more)
pline  [ID] X,Y X,Y ...    [options]       an open line of straight pieces
curve  [ID] X,Y X,Y ...    [options]       a smooth line through the points; closed makes a closed curve, which can be
                                           filled and clicked; label="1012" writes a contour's value on the line
circle [ID] CX CY R        [options]       half draws only the upper half (a Mohr circle on its axis)
line   [ID] X1 Y1 X2 Y2    [options]
arrow  X1 Y1 X2 Y2         [options]       an arrow with its head at X2 Y2
text   [ID] X Y "TEXT"     [size=N] [anchor=start|middle|end] [rot=DEG]
dim    X1 Y1 X2 Y2 "TEXT"  [off=N]         a dimension line between two points, offset by off
north  X Y R                               a north arrow
grid   X1 Y1 X2 Y2 STEP                    light reference lines
zone   ID X Y W H                          an invisible rectangle that can be clicked (hotspot answers)
Geology
fault  KIND X,Y X,Y ...    [flip]          normal (ticks on the side that went down), thrust (teeth on the upper plate),
                                           left or right (strike-slip, with half arrows), unknown (a plain heavy line).
                                           Ticks and teeth are on the right of the direction you draw in; flip: on the left
fold   KIND X,Y X,Y ...                    anticline (arrows point away) or syncline (arrows point in)
strike X Y AZIMUTH DIP     [overturned]    a strike and dip symbol with the dip beside it (right-hand rule);
                                           dip 0 draws the horizontal symbol, dip 90 the vertical one
wavy   X1 Y1 X2 Y2                         an unconformity
slip   X1 Y1 X2 Y2 left|right              half arrows along a fault trace: facing the fault from either side, the far side
                                           moves to your left or right. In a section with the right-hand block down: right
mark   X Y KIND            [size=N]        a symbol: dot, star, triangle, square, cross, well, volcano
Weather
front  KIND X,Y X,Y ...    [flip]          cold, warm, occluded, stationary, dryline. Symbols go on the right of the direction
                                           you draw in, which must be the side the front moves toward. In the Northern
                                           Hemisphere draw cold, warm and occluded fronts toward the low, a stationary front
                                           from west to east and a dryline from south to north
station X Y [t=N] [td=N] [p=N] [wind=DIR/KNOTS] [cloud=0-8] [wx=rain|snow|fog|thunder|drizzle|showers]
high X Y ["1028"]   low X Y ["992"]        a pressure center with its value
seis   X Y W H SECONDS p=N s=N [surface=N] [seed=N]    a seismogram with arrivals at these seconds
Frames, which give the shapes after them real coordinates written with an at sign, such as @-75,40
axes X Y W H X0 X1 Y0 Y1 [xlabel="..."] [ylabel="..."] [logx] [logy] [nogrid] [nonumbers]    a graph; X0 is at the left and Y0 at the
                                           bottom, so 800 0 puts the oldest age at the left and 5000 0 puts depth downward
map  X Y W H LON0 LON1 LAT0 LAT1 [land] [plates] [step=30] [nogrid]       a map; use 20 to 380 to center the Pacific
skewt X Y W H                              a skew-T log-p diagram, 1050 to 100 hPa; coordinates are @temperature,pressure
net  CX CY R [kind=area|angle]             a stereonet (lower hemisphere); coordinates are @trend,plunge
great STRIKE DIP           [options]       a plane's great circle on the net before it
record NAME [x=COL] [y=COL] [from=N] [to=N] [scale=N] [kind=line|points|bars]   a real record on the axes before it
```

After a frame, any `X Y` or `X,Y` may be written `@a,b` instead; `rect` and `zone` then take two opposite corners (`zone ID @a,b @c,d`), and a circle's radius may be `@r`, a length along the frame's x axis.

- **Options** after the numbers: `fill=NAME`; `weight=1|2|3|4` (thin to heavy); `dash`; `center` (a center line); `tone=blue|red|green|gray|brown` (the color of a line, arrow or word); `label="TEXT"` (words at the middle of a shape); `hit=14` on a `curve`, `pline` or `line` that has an ID makes the line itself clickable, in a band 14 units wide along its whole length (use it for every "click the curve", and not a row of zones).
- **Fills.** `none`, `white` (covers what is behind), `solid`, `dark`, `water`, `ice`; the rock patterns `sandstone`, `siltstone`, `shale`, `limestone`, `dolostone`, `conglomerate`, `chert`, `salt`, `coal`, `granite`, `basalt`, `tuff`, `gneiss`, `schist`, `till`, `sand`, `gravel`, `clay`, `soil`; and the map colors `yellow`, `orange`, `green`, `blue`, `purple`, `pink`, `brown`, `gray`. Use rock patterns in columns and sections and map colors on geologic maps, as published maps do. **Color never carries a meaning alone**: write the unit's symbol or name on every colored area.
- **Words in drawings** are plain text in double quotes: no `$...$`, no markdown. Use Unicode for symbols (², °, ×, δ, ₂, ‰, μ). The default letter size is right for a phone; for a tight label use `size=` 11 or 10 in a 400-unit drawing, never smaller than 9. The validator refuses words that run outside the drawing and warns where two labels overlap. **Do not letter places or curves with letters that the lesson uses as symbols** (P, S and K in seismology, T and p in the air, Q and K for water): number them, or use letters the lesson does not need. In the dark theme a drawing stays on light paper with the same colors, so words such as "dark: normal polarity" or "the sunlit side" hold in both themes. An ID may not be one of the drawing words `center`, `closed`, `dash`, `flip`, `half`, `land`, `logx`, `logy`, `nogrid`, `nonumbers`, `overturned`, `plates`. In a hotspot, give each lettered region an ID of one word and its letter (`well-L`, `bed-3`): a click on the letter then counts as a click on the region, even where the letter stands outside it. Leave about 45 to 60 units to the left of `axes` for its numbers and label and 40 below it.
- **IDs** are words that start with a letter (letters, digits, `-` and `_`): `aquifer`, `unit-b`, `cold_front`. A shape needs an ID only to be clickable in a hotspot. Use IDs that describe the region, because a learner who marks the wrong place is told "a mark in the region unit b".
- **Look at every drawing you make.** After writing a lesson run

  ```
  python3 /home/claude/earth/toolkit/drawview.py <CODE> <week>
  ```

  and open every picture it names with the Read tool. It shows the drawings as a phone does, with each hotspot's answer shaded. Look for what the validator cannot see: beds that do not line up across a fault, a dip symbol pointing the wrong way, contours that cross a stream wrongly, a front with its symbols on the cold side, a label on the wrong thing, a line hidden under a fill. A picture that is wrong teaches the wrong thing.

**Rules that keep drawings right**
- *Cross-sections*: say "vertical equals horizontal" or give the exaggeration. Beds keep their thickness; the same beds meet across a fault with the offset the text states. For a normal fault the block **above** the fault plane has moved down, for a reverse or thrust fault up. Draw later things last (a dike over the beds it cuts, water over a channel).
- *Geologic maps*: north up, with a `north` arrow and a bar scale made with `dim`; dip symbols beside the contacts they measure; the oldest unit in the core of an anticline and the youngest in the core of a syncline; an explanation (legend) as rows of small `rect` with labels, or symbols on the map explained in the text. Contacts of dipping beds bend in valleys by the rule of Vs.
- *Topographic maps*: closed curves for hills, each labeled or with the contour interval stated; contours never touch or cross; where a contour crosses a stream it bends upstream.
- *Weather maps*: in the Northern Hemisphere winds blow counterclockwise around a low and cross the isobars a little toward it; the warm front lies ahead (usually east) of the low, the cold front trails to the south or southwest. Isobars are labeled in steps of 4 hPa and kink at fronts. A station's wind direction is where the wind comes from.
- *Graphs*: label both axes with the unit. Ages may run either way; say which. Never two vertical scales on one graph.
- *Columns and logs*: draw to scale with depth marked, youngest at the top.
- **Words around every drawing.** Some learners cannot see drawings. Say in the text what each figure shows ("The section below shows three flat beds, sandstone over shale over limestone, cut by a fault that slopes down to the right") so that the lesson still makes sense without it. A hotspot's prompt or case must describe the picture well enough to say what the regions are.
- Never copy a published map, figure or chart. Draw your own simplified version of something well known, and say "simplified".

**Three samples**

```
size 400 200
title Three flat beds cut by a normal fault (supplied for this problem)
scale vertical equals horizontal
poly 10,40 180,40 205,90 10,90 fill=sandstone label="Sandstone"
poly 10,90 205,90 230,140 10,140 fill=shale label="Shale"
poly 10,140 230,140 250,180 10,180 fill=limestone label="Limestone"
poly 180,40 390,40 390,70 195,70 fill=till
poly 195,70 390,70 390,120 220,120 fill=sandstone label="Sandstone"
poly 220,120 390,120 390,170 245,170 fill=shale label="Shale"
poly 245,170 390,170 390,180 250,180 fill=limestone
fault unknown 180,40 250,180
slip 196 72 226 132 right
text 296 58 "Gravel" size=11
```

```
size 400 250
title Annual mean carbon dioxide at Mauna Loa, 1959 to 2025 (NOAA Global Monitoring Laboratory)
axes 60 12 325 185 1955 2030 300 440 xlabel="Year" ylabel="Parts per million"
record co2 weight=3
line @1955,350 @2030,350 dash
```

```
size 400 250
title Earthquakes near a trench (positions simplified)
map 45 10 335 200 130 155 30 45 land plates step=5
zone trench @142,34 @146,42
mark @142,38 star tone=red
text @150,38 "Pacific plate" anchor=middle size=11
```

**How many.** The validator counts drawings and hotspots in each new course once all twelve lessons exist; the numbers for each profile are under Writing for each level.

## Real records

Twenty-three measured records are built into the page, the same data in drawings (`record NAME` on an `axes` frame) and in Python (`earth.data('NAME')`). In Python, `earth.records()` lists them, `earth.about('NAME')` prints the columns, units, years, source and terms, and `earth.data('NAME')` returns the columns as lists in that order. A missing value is `None`.

| Name | What it is | Columns (first is x) | Covers | Credit in the text |
|---|---|---|---|---|
| `co2` | Carbon dioxide at Mauna Loa, yearly | year, ppm | 1959–2025 | NOAA Global Monitoring Laboratory; Scripps to 1974 |
| `co2_monthly` | The same, monthly | year, month, ppm | Mar 1958–Nov 2026 | same |
| `co2_global` | Carbon dioxide, world marine surface | year, ppm | 1979–2025 | NOAA Global Monitoring Laboratory |
| `temperature` | Global temperature anomaly (base 1951–1980) | year, anomaly | 1880–2025 | NASA GISS, GISTEMP v4 |
| `temperature_monthly` | The same, monthly | year, month, anomaly | 1880–2026 | same |
| `temperature_hadcrut` | Global temperature anomaly (base 1961–1990) | year, anomaly | 1850–2025 | Met Office and University of East Anglia, HadCRUT5 |
| `sea_level` | Global sea level, tide gauges | year, mm, uncertainty | 1880–2019 | Church and White (2011), CSIRO |
| `sea_level_satellite` | Global sea level, altimeters | year, mm | 1993–2024 | NOAA |
| `ocean_heat_700` | Ocean heat to 700 m | year, heat (10²² J), error | 1955–2025 | NOAA NCEI |
| `ocean_heat_2000` | Ocean heat to 2,000 m, five-year means | year, heat (10²² J), error | 1957–2023 | NOAA NCEI |
| `sea_ice_north` | Arctic sea ice extent | year, minimum, maximum | 1979–2026 | National Snow and Ice Data Center |
| `sea_ice_south` | Antarctic sea ice extent | year, minimum, maximum | 1979–2026 | same |
| `snow` | Northern snow cover | year, january, june | 1967–2026 | Rutgers Global Snow Lab |
| `glaciers` | Reference glacier mass balance | year, balance, cumulative | 1956–2025 | World Glacier Monitoring Service |
| `enso` | Oceanic Niño Index (the traditional index; since February 2026 NOAA's official count uses the Relative Oceanic Niño Index, which takes off the departure of the tropical ocean as a whole) | year, month, oni | 1950–Mar 2022 | NOAA Climate Prediction Center |
| `hurricanes` | Atlantic hurricane seasons | year, named, hurricanes, major, ace | 1851–2025 | NOAA National Hurricane Center, HURDAT2 |
| `quakes` | Earthquakes of M 6.5 and more | date, lat, lon, depth, magnitude | 2000–Dec 18, 2026 | U.S. Geological Survey |
| `quakes_per_year` | Counts by magnitude | year, m6, m7, m8 | 1900–2025 | USGS and ISC-GEM |
| `icecore_co2` | Carbon dioxide in Antarctic ice | age (ka), ppm | 0–805 ka | Bereiter and others (2015) |
| `icecore_temperature` | EPICA Dome C, Antarctica | age (ka), deuterium, temperature | 0–802 ka | Jouzel and others (2007) |
| `greenland` | GISP2 oxygen isotopes | age (ka), d18o | 0–60 ka | Grootes and others (1993) |
| `benthic` | Deep-sea oxygen isotopes, LR04 | age (ka), d18o | 0–5,320 ka | Lisiecki and Raymo (2005) |
| `cenozoic` | Deep-sea isotopes since the dinosaurs | age (Ma), d18o, d13c | 0–67 Ma | Westerhold and others (2020) |

- **Use them honestly.** The two temperature series have different base periods: never subtract one from the other, and never call either "above pre-industrial" without converting it (subtract the record's own 1850–1900 mean from `temperature_hadcrut`). Sea level zeros are arbitrary: use differences. Hurricane counts before about 1966 and magnitude-6 counts before the 1970s are too low because fewer were detected. The `enso` record ends in March 2022: say so whenever you use it, and make no statement from it about later years. Oxygen isotopes in deep-sea shells record ice and temperature together.
- **Read values off, do not remember them.** `python3 /home/claude/earth/toolkit/calc.py "about('co2')"` describes a record and `python3 /home/claude/earth/toolkit/calc.py "dict(zip(*data('co2')))[2025]"` prints a value. Every number you state from a record must come from it. An item about a record prints the values it needs in its prompt, or gives the learner the program that reads them.
- A record of more than 260 values is drawn from the lowest and highest value of each short stretch, so its peaks are kept but single months may be left out; use `from=` and `to=` when a learner has to read one value.
- A drawing takes the first column as x and the second as y unless you say `x=` and `y=` (`record hurricanes y=ace`). `from=` and `to=` cut it to a span; monthly records are placed at year plus the middle of the month; `quakes` takes `x=lon y=lat kind=points` on a `map` frame.

## Item types

Item fields: `prompt:`, `answer:`, `check:`, `hint:` ×1–3 (progressive; the last hint gets the learner to the method but not the answer), `solution:` (complete and short; for choice-based items, say why the right options are right and why the tempting wrong ones are wrong), plus the fields each type needs.

| type | learner does | you give |
|---|---|---|
| `num` | one number | `answer:`, `check:`, usually `tol:`, and `unit:` |
| `mc` | one choice | `choice:` lines, the correct one written `choice*:`; keep the right choice no longer than the wrong ones, because a qualification or a reason tacked on to it alone gives it away (the validator warns when it is clearly the longest, or the longest in more than two items out of five) |
| `ms` | select all that apply | `choice:` lines, every correct one written `choice*:` |
| `hotspot` | clicks one place on a map, section, graph or chart | `drawing:` (a ```drawing block whose regions have IDs) and `answer:` (the ID or IDs of the right region) |
| `self` | writes a description, an interpretation, an explanation, a plan or a report, then compares with a model | `solution:` (model answer) and `rubric:` ×2–4 |
| `table` | fills the blank cells of a worksheet: a water budget, a grain-size table, a decay table, a gravity reduction, a carbon budget | `header:`, `cells:` rows with `{{number}}` blanks, `check:` |
| `matrix` | chooses an option in every row of a grid | `column:` ×2–5, `row:` ×3–8, optional `multi: yes`; the page keeps the rows in the order you write them, so mix them: the validator refuses rows whose right answers follow the order of the columns, alternate or cycle |
| `cloze` | completes a sentence from drop-down lists | `cloze:` with `{1}`, `{2}`, … and one `blank:` per list |
| `highlight` | selects the parts of a field note, a report or a forecast that answer the question | `passage:` with `[[selectable parts]]` and `[[*correct parts]]` |
| `order` | puts entries in order | `entry:` ×3–7, written in the correct order |
| `expr` | types a formula in symbols | `vars:`, `answer:`, `check:` (see below) |
| `code` | writes Python in an editor, runs it, presses Check | `starter:`, `tests:` and/or `stdout:`, `model:` (see below) |
| `text` | predicts the exact output of a short program | `answer:` (the exact text) and `check:` |

Do not use `journal`, `bowtie`, `list` or `tuple` items, or the fields `ppcp:` and `cjmm:`: they belong to other schools.

**Hotspots.** The `drawing:` field holds one ```drawing block, starting on the line after `drawing:`; `answer:` names the right region's ID (several IDs separated by commas when any of them is right). The learner places one mark; the site grades it by the region it falls in: the topmost region with an ID (rect, poly, circle, a closed curve or a zone; later lines are on top) that contains the mark, or the nearest region within a small margin. So:

- Give IDs to the right region and to **at least two plausible wrong regions** (the other beds of a section, the other fields of a phase diagram, the other sectors of a cyclone, the other wells); shapes without IDs are just drawing. A shape drawn inside the answer region must have no ID, or a click on it grades wrong; the validator reports it.
- Make every answer region at least 2.5% of the drawing's larger side across (10 units in a 400-unit drawing) and not much more than a quarter of the drawing. For a point, a line or a thin layer put a `zone` around it (the S arrival on a seismogram, the base of the cloud on a sounding, a stretch of coast), and put zones on the tempting wrong places too.
- Never label the answer with the name the item asks for ("click the angular unconformity" on a drawing that says so). Label with letters or neutral words, or ask about a property ("Click the layer that would yield the most water to a well") and give the facts in the prompt or in the drawing.
- Say in the prompt what to click and what counts ("Click the point on the map where …", "Click the bed that …"), and describe the picture well enough for the question to make sense in words.
- **What makes a good one here**: finding the oldest or youngest unit on a map; the side of a fault that moved up; the place on a contour map where a stream would start, a slope is steepest or a flood would reach; the part of a cyclone with the heaviest snow; the trough, ridge or jet on an upper-air map; the condensation level or a stable layer on a sounding; the first S wave; the recharge area; the well upgradient of a leak; the point on a graph where the trend changes; the ice age before last on a real isotope record.
- `solution:` says where the right region is and why, and why the tempting wrong ones are wrong. A hotspot needs no `check:`; the validator confirms that the answer region can be clicked and that the other regions grade wrong.

```
@practice hotspot
prompt: The cross-section shows an invented hillside. Rain soaks into the sandstone at the top of the hill, and the clay below it lets almost no water through. Click the place where you would look first for a spring.
drawing:
```drawing
size 400 200
title A hillside in cross-section (invented; vertical exaggeration 3)
poly 10,40 150,40 230,95 10,95 fill=sandstone label="Sandstone"
poly 10,95 230,95 280,130 10,130 fill=clay label="Clay"
poly 10,130 280,130 350,165 390,170 390,190 10,190 fill=shale label="Shale"
zone hilltop 40 24 70 28
zone contact 214 80 34 30
zone valley 340 150 48 36
```
answer: contact
hint: Follow the water down. Where can it go when it reaches the clay?
solution: Water moves down through the sandstone, cannot enter the clay, and flows sideways along the top of the clay until the contact meets the slope. Springs and seeps line that contact. The hilltop is where the water goes in, and the valley floor is on shale, below the clay that holds the water up.
```

**Choices.** `mc` items have 4 choices (3 is the minimum), `ms` items 4–6. **The site shuffles choices and drop-down options**, so never write "all of the above", "none of the above" or "both A and B", and in hints and solutions name an option by its content, never by its position. Each `mc` item has exactly one best answer. Distractors come from real errors: strike read for dip, apparent dip taken for true dip, the footwall taken for the hanging wall, relative age read from height on the page without looking for overturning, weather taken for climate, porosity taken for permeability, Darcy velocity taken for the speed of the water, a west wind blowing toward the west, a low turning the wrong way, dew point taken for relative humidity, a warm front's rain put behind it, magnitude taken for shaking, a rise of 1 °C taken for 1 °F, tonnes of carbon taken for tonnes of carbon dioxide, forcing taken for feedback, the ozone hole taken for the cause of warming, melting sea ice taken for a cause of sea-level rise.

**Worksheets (`table`).** `header:` names the columns, separated by ` | `. Each `cells:` line is one row with the same number of cells: a text cell (a label or a given number) or a blank written `{{number}}` with its correct value. A table has 2–16 blanks. **A blank is graded to the precision you write it to**: half a unit of its last decimal place, so `{{0.0987}}` accepts 0.09865 to 0.09875 and `{{4.76}}` accepts 4.755 to 4.765. Write each blank to the precision the prompt asks for, trailing zeros included. A blank may be in scientific notation, `{{1.33e-3}}` or `{{-2.5e-4}}`, graded to the last digit of its mantissa; learners may type 1.33e-3, 1.33x10^-3 or 0.00133. When one rounded column feeds the next, a learner who rounds along the way can miss the last figure of a later column: set `tol: 1%`, which gives every blank 1% of its own value (or half a unit of its last place, whichever is wider), and works for blanks in scientific notation too. A plain number (`tol: 0.1`) widens every blank by the same amount and does not go with scientific notation. Say in the prompt whether to round each row or only the final answers. `check:` is a Python list of every blank's value in reading order, row by row and left to right, computed from the facts. When a blank's exact value (from `check:`) lies within 0.15 of a unit of a rounding boundary, the build accepts the value on the other side of the boundary too, so a learner who rounds along the way is not marked wrong; you need do nothing about it.

**Matrix.** One `column:` line per column and one `row:` line per row: `row: <statement> => <column>` (the column text exactly as written). By default each row has exactly one answer. For "select all that apply" grids, write `multi: yes` and separate several columns with `;`. Rows stay in your order; write them so that position gives nothing away. Typical uses: observation or interpretation; rock to its setting; structure to the stress that makes it; feature to "erosion / deposition"; change to "strengthens / weakens / no change"; forcing, feedback or response; cloud to its level; process to its timescale; evidence to "supports / contradicts / does not bear on" a claim.

**Cloze.** `cloze:` holds the sentence (or two) with `{1}`, `{2}` where the drop-down lists go, numbered in order. Each `blank:` line lists 3–5 options separated by ` | `, the correct one starting with `*`: `blank: *increases | decreases | does not change`. Options are plain text: no math, no emphasis, no `|` inside an option. Write the sentence so that grammar does not give the answer away.

**Highlight.** `passage:` is a short document (60–160 words): a page of field notes, a drill log's remarks, a forecast discussion, a paragraph of a report, a public comment, a news story, all written by you for the problem. It has 6–12 parts in double brackets; 2–5 of them start with `*`. Every bracketed part is a complete statement a learner could reasonably select; unbracketed text is connecting words. Keep each part on one line, and do not nest brackets. The best ones ask for observations among interpretations, for the sentences a data set does not support, or for the hazards in a plan.

**Order.** 3–7 `entry:` lines in the correct order. Use only sequences with one defensible order (the events a cross-section records, the stages of a storm, the steps of a data reduction, a chronology, materials by a stated property), never lists where two orders are both acceptable.

**Expressions (`expr`).** In the courses that derive (A1–A4, A9, A11, S7–S9, G1–G6), a derivation can end in a formula the learner types: at most two such items in a lesson.

```
@practice expr
prompt: Air at temperature $T$ is in hydrostatic balance, $dp/dz = -\rho g$, and obeys $p = \rho R T$. Find $dp/dz$ in terms of $p$, $g$, $R$ and $T$. Put a denominator with more than one factor in parentheses, as in a*b/(c*d).
vars: p, g, R, T
lead: $dp/dz =$
answer: -p*g/(R*T)
check: lambda p, g, R, T: nderiv(lambda z: p*exp(-g*z/(R*T)), 0)
domain: p: 200..1000; g: 9..10; R: 280..300; T: 220..300
hint: Solve the gas law for the density and put it into the hydrostatic equation.
solution: $\rho = p/(RT)$, so $dp/dz = -pg/(RT)$: pressure falls fastest where it is already high and where the air is cold.
```

`vars:` lists the symbols the learner may use (single letters, or names such as `rho`, `theta`, `Omega`, `k_x`); `answer:` is written in calculator syntax (`*`, `/`, `^`, `sqrt()`, `exp()`, `ln()`, `sin()`, `pi`); `check:` is a Python lambda of the same variables that computes the same quantity another way (`nderiv(f, x)` differentiates, `quad(f, a, b)` integrates), which the validator compares with the answer at random values; `domain:` restricts those values where the formula needs it. Any algebraically equal answer is accepted, so do not ask for "the simplified form". **The grader reads bP/RT as (bP/R)T**: tell the learner to put a denominator of several factors in parentheses.

**Cases (`@case`).** A `@case` section holds the exhibits of a small investigation: `title:` and `exhibit:` fields. An exhibit's first line is the tab name, a word or two for what the learner is looking at: Situation, Geologic map, Cross-section, Borehole log, Field notes, Water levels, Pumping test, Water analysis, Grain sizes, Isotope data, Seismograms, Surface map, 500 hPa map, Sounding, Radar, Station data, Core record, Site plan, Report. The following lines are the exhibit, in markdown (paragraphs, tables, drawings). Items join a case with `case: <n>` (the cases in a file are numbered 1, 2, … in order). An item can add to the exhibits with `update: <tab name>` followed by new lines (a second borehole, the next map in a series, the laboratory's result); the update is shown for that item and every later item of the case. A full case has four to six items that follow the way a scientist works through it (what is observed, what it means, what to compute, what to conclude, what to check next), in a mix of formats, with a hotspot on one of its drawings where that is natural; a short one has three. Case items are shown alone in practice sessions and exams, always with the exhibits, so each prompt must stand on its own with them. The exhibits must contain everything the items need, and nothing in an item may contradict them; like real data, they may contain facts that do not matter. Exhibits are invented: never copy a real report, a published map, a real well log or a released examination item.

**Keep the case out of the rest of the lesson.** A lesson's article and worked examples never use the lesson's own case: not its place, its wells or its numbers. An article that works through the case answers its items before the learner reaches them. After the validator, run `python3 tests/record_reuse_audit.py CODE` and `python3 tests/tolerance_audit.py --all CODE`, and fix what they find before reporting.

**What an auto-graded item may test.** An auto-graded item must have one best answer that a careful scientist would defend from the facts and the data given: a computed value, a place on a map, a classification by a stated rule, the order of events a section records, what a sounding or a map implies by the lesson's reasoning. Questions where competent people could differ (which of two origins fits an outcrop better, what a town should do about a floodplain, how to weigh cost against risk) go in `self` items whose model answers set out the considerations, or the prompt must state what to assume. Never ask for a date, a name or a number from memory as the whole of an answer.

### Numbers (`num` items)

- `answer:` is a plain number in ordinary or scientific notation (`2.45`, `-285.8`, `1.8e-5`, `6.0e24`), with no `%`, units or commas. Learners may type `1.8e-5`, `1.8x10^-5`, `1.8*10^-5` or `0.000018`; the page shows them how their entry reads.
- Units in plain text: `unit: km`, `unit: m³/s`, `unit: W/m²`, `unit: °C`, `unit: hPa`, `unit: mm/yr`, `unit: Ma`, `unit: MPa`, `unit: ‰`, `unit: %`. Leave `unit:` out for a pure number (a Froude number, a factor of safety, a magnitude, a count). Give the unit you want in the prompt as well.
- **Say how to report every answer, and set the tolerance to match.** The audit holds you to these:
  - *An answer of ordinary size, to decimal places* (a temperature, a depth in meters, an age in Ma, a factor of safety): "to two decimal places", "to the nearest 0.1 °C", "to the nearest meter". `tol:` is half a unit of the last place asked for (two decimal places → `tol: 0.005`) when the answer comes straight from the data in one step, and **one whole unit of it (`tol: 0.01`) whenever a learner who rounds along the way, or uses a four-figure logarithm, could land on the neighboring value**, which is most answers that take more than one step. Never more than one unit. Write `answer:` to one more decimal place than you ask for (`answer: 8.296` for a question "to two decimal places"). `python3 tests/tolerance_audit.py --all CODE` prints an `EDGE` line for every answer whose unrounded value (what `check:` computes) lies within 0.15 of a unit of a rounding boundary while the tolerance is half a unit; clear every one, by widening `tol:` to one unit or by changing the data.
  - *An answer in significant figures* (a seismic moment, a conductivity, a viscosity, a flux in kg/yr, anything in scientific notation): "to three significant figures" with `tol: 1%`. Ask for two significant figures only when the data have two, with `tol: 5%`; four take `tol: 0.1%`. Write `answer:` to at least one more figure than you ask for.
  - *A value read off a graph, map or chart*: say "read from the graph" and give a tolerance as wide as a careful reader needs (`tol: 5` on a graph with grid lines every 20), and say in the prompt how close to read ("to the nearest 5 hPa").
  - *A count* (layers, half-lives passed, orders of streams): a whole number with no `tol:`.
  - `unit: %` for a percent (`5.25`, not `0.0525`).
- `check:` is ONE Python expression that computes the expected result independently from the problem statement: redo the arithmetic (`9.81 * 1.2 * 3.4`) or call the site's module, never retype the answer. Available: `math`, `cmath` and `np` (numpy) by name; `round`, `min`, `max`, `sum`, `abs`, `sorted`, `zip`; `sqrt`, `log` (natural, also `ln`), `log10`, `log2`, `exp`; the trigonometric functions **in radians** with `radians()` and `degrees()` to convert; `floor`, `ceil`, `comb`, `erf`, `gamma`, `Fraction`, `statistics`; numerical helpers (`quad(f, a, b)` integrates, `root(f, lo, hi)` solves, `nderiv(f, x)` differentiates, `ivp(f, y0, t0, t1)` steps an equation in time, `lin(A, b)`, `eig(A)`, `det(A)`); `run(program)` (what a Python program prints); and **`earth`, the site's module** (`earth.theis(1200, 350, 2e-4, 60, 0.5)`, `earth.lcl(28, 19, 980)[0]`, `dict(zip(*earth.data('co2')))[2020]`; every function is listed under code items). No imports and no files. Python's `round` rounds halves to the nearest even number: avoid data that land exactly on a half at the rounding place. Only when an item truly cannot be computed, write `nocheck: <reason>` (at most six per course).
- **Compute with the constants your prompt prints.** If the prompt says to use $g = 9.81$ and $R_\mathrm{d} = 287$, the check uses 9.81 and 287, not the module's more exact values, unless the difference is far inside the tolerance.
- **Computing values while you write.** `python3 /home/claude/earth/toolkit/calc.py "<code>"` computes with the same module (it starts with `import math`, `import earth` and `from earth import *`): `python3 /home/claude/earth/toolkit/calc.py "round(geostrophic(0.0012, 42), 1)"`; `python3 /home/claude/earth/toolkit/calc.py "help(earth.cape)"` explains a function.

### `code` items

```
@practice code
prompt: Write `airborne_share(rise_ppm, emissions_gtc)` that returns the share of a year's carbon emissions that stayed in the air, using 2.12 Gt C for each part per million, and raises `ValueError` when the emissions are not positive.
starter:
```python
def airborne_share(rise_ppm, emissions_gtc):
    pass
```
tests:
```python
assert abs(airborne_share(2.5, 10.6) - 0.5) < 1e-9
assert abs(airborne_share(0.0, 11.0)) < 1e-12
assert abs(airborne_share(5.0, 10.6) - 1.0) < 1e-9
assert raises(ValueError, airborne_share, 2.5, 0.0)
```
model:
```python
def airborne_share(rise_ppm, emissions_gtc):
    """Share of the carbon emitted in a year that is still in the air at its end."""
    if emissions_gtc <= 0:
        raise ValueError('emissions must be positive')
    return 2.12 * rise_ppm / emissions_gtc
```
hint: Turn the rise in ppm into billions of tonnes of carbon first.
solution: The rise in ppm times 2.12 is the carbon the air gained, in Gt C. Dividing by what was emitted gives the airborne share. Emissions of zero have no share, so the function refuses them instead of dividing by zero.
```

- `starter:` (optional) is the code the editor starts with: usually the function header and `pass`. It must compile and must **fail** the tests. `model:` is your complete reference solution. Each of `starter`, `tests`, `model`, `stdin`, `stdout` holds exactly one fenced block.
- `tests:` is Python run after the learner's code, in the same namespace. Each top-level `assert` is one test: the learner sees a ✓ or ✗ beside each one. Write 3–6 asserts: the main case, edge cases and one case a typical wrong solution gets wrong. For a program that prints, give `stdout:` (the exact expected output) and, if it reads input, `stdin:`; give two `stdin:`/`stdout:` pairs so a program that ignores its input cannot pass. **Tests that use a module import it themselves** (`import earth` on their first line): a learner may write a program that does not need it. An assert inside a loop is not seen as a test of its own, so write the cases out.
- **Floating point.** Compare computed floats with a tolerance, never with `==`; for a quantity that spans powers of ten, a relative test (`assert abs(m0 / 3.0e19 - 1) < 1e-6`). **The built-in `sum` of floats differs** between the browser and CPython in the last digits: never print or test the exact result of `sum` over floats; round it, or use `math.fsum`.
- **Print numbers with f-strings, never with the `%` operator.** In the browser's Python, `'%.3e' % x` and `'%g' % x` print very small and very large numbers wrongly; `f'{x:.3e}'` and `format(x, '.3g')` are right. The validator refuses `%e` and `%g` formatting.
- **The site's `earth` module** (`import earth`; every function has a docstring, so `help(earth.theis)` works in the page). Angles in and out are in degrees. The units are in each docstring: read `help()` before you use a function.
  - *Constants*: `GRAVITY` (9.80665 m/s²), `G_NEWTON`, `EARTH_RADIUS` (6371 km), `EARTH_MASS`, `OMEGA`, `STEFAN_BOLTZMANN`, `SOLAR_CONSTANT` (1361 W/m²), `R_DRY`, `R_VAPOR`, `CP_AIR`, `EPSILON`, `KAPPA`, `LATENT_VAPORIZATION`, `LATENT_FUSION`, `GAS_CONSTANT`, `ZERO_CELSIUS`, `GTC_PER_PPM` (Gt of carbon for each ppm), `YEAR` (seconds), `U238_U235`, `TIDES` (periods in hours); `DECAY` holds decay constants per year by name (`earth.DECAY['Rb87']`).
  - *Time*: `decay_constant(half_life)`, `half_life`, `fraction_left(time, half_life)`, `decay_age(daughter_parent, decay_constant, branch)`, `potassium_argon_age`, `radiocarbon_age(fraction_modern)`, `isochron(parent, daughter, decay_constant)`, `concordia(age)`, `age_206_238`, `age_207_235`, `age_207_206`, `when(age_ma)`.
  - *Grains and flow*: `phi`, `grain_mm`, `wentworth(mm)`, `folk_ward(p5, …, p95)`, `stokes`, `settling_velocity`, `bed_shear(depth, slope)`, `shields`, `manning(n, R, slope)`, `froude`, `stream_power`.
  - *Structure*: `apparent_dip`, `true_dip`, `true_thickness`, `three_point`, `pole`, `plane_of_pole`, `intersection`, `angle_between`, `rotate_line`, `fold_axis(planes)`, `mean_line`, `stereonet`, `mohr(s1, s3, theta)`, `principal`, `coulomb_strength`, `failure_s1`, `byerlee`, `creep_rate`, `infinite_slope(...)`.
  - *Plates and quakes*: `distance`, `bearing`, `plate_velocity(lat, lon, pole_lat, pole_lon, rate)`, `seismic_moment`, `moment_magnitude`, `moment_of`, `quake_energy`, `sp_distance`, `locate(stations)`, `b_value`, `snell`, `refraction_depth`, `reflection_coefficient`, `prem(depth_km)`.
  - *Gravity and heat*: `normal_gravity(lat)`, `free_air_correction`, `bouguer_slab`, `bouguer_anomaly`, `gravity_sphere`, `isostatic_root`, `flexural_rigidity`, `flexural_parameter`, `geotherm`, `cooling_plate`, `seafloor_depth`.
  - *Water*: `darcy(K, gradient, area)`, `seepage_velocity`, `effective_conductivity`, `well_function(u)`, `theis(Q, T, S, r, t)`, `cooper_jacob_T`, `thiem_T`, `hvorslev`, `retardation`, `ogata_banks`, `curve_number_runoff`, `reference_evapotranspiration`, `return_period`, `risk(T, years)`, `log_pearson(peaks, T)`, `gumbel(values, T)`.
  - *Resources*: `npv(rate, flows)`, `oil_in_place`, `archie`.
  - *Air*: `saturation_vapor_pressure`, `dew_point`, `relative_humidity`, `mixing_ratio`, `virtual_temperature`, `air_density`, `potential_temperature`, `lcl(T, Td, p)`, `cloud_base`, `equivalent_potential_temperature`, `moist_lapse_rate`, `moist_adiabat`, `parcel`, `wet_bulb`, `cape(pressures, temperatures, dew_points)`, `thickness`, `standard_atmosphere`, `brunt_vaisala`, `heat_index`, `wind_chill`.
  - *Wind and rotation*: `coriolis(lat)`, `beta(lat)`, `geostrophic(gradient, lat)`, `geostrophic_height`, `gradient_wind`, `thermal_wind`, `rossby_number`, `rossby_wave_speed`, `deformation_radius`, `ekman_transport`, `wind_stress`, `potential_vorticity`.
  - *Sunlight and radiation*: `blackbody_flux`, `blackbody_temperature`, `planck_radiance`, `wien_peak`, `planet_temperature(flux, albedo, layers)`, `solar_declination(day)`, `noon_sun`, `day_length`, `insolation(lat, solar_longitude, …)`, `transmission`.
  - *Radar and smoke*: `reflectivity_dbz`, `rain_rate`, `nyquist`, `max_range`, `plume_spread`, `plume(...)`.
  - *The sea*: `seawater_density(S, T, p)`, `sound_speed`, `wavelength(period, depth)`, `wave_speed`, `group_speed`, `tide(t, constituents)`, `carbonate(T, S, dic=, ta=, ph=, pco2=)`.
  - *Climate*: `co2_forcing(ppm)`, `one_layer(forcing, feedback, heat_capacity)`, `two_layer(forcing, feedback)`, `airborne_fraction(years)`.
  - *Numbers from data*: `mean`, `stdev`, `median`, `percentile`, `t_critical`, `f_critical`, `confidence_interval`, `linear_fit(xs, ys)`, `autocorrelation`, `effective_n`, `trend(ts, ys)` (with an error that allows for persistence), `running_mean`, `mann_kendall`, `sen_slope`, `periodogram`, `interpolate`, `eigen`, `least_squares`, `rk4`, `brier`, `skill`, `normal_quantile`, `round_sig`, `solve(f, lo, hi)`.
  - *Real records*: `records()`, `about(name)`, `data(name)`. *Pictures*: `earth.plot(x, y, title=, xlabel=, ylabel=, label=, kind='line'|'points'|'bars', new=False to add a curve)` and `earth.world_map(lat, lon, size=, title=)` draw under the program's output.
  Learners compute a quantity themselves when a lesson is about it (a decay age, a geostrophic wind, a trend) and use the module for the heavy lifting afterward.
- **Files.** `write_file(name, text)` and `read_file(name)` set up and inspect files in memory (so `csv` exercises work); `output()` returns the text printed since the tests began; `raises(ExcType, func, *args)` is True when the call raises that exception.
- **Randomness.** Tests never check specific random values. For simulation exercises, pass a `random.Random` instance or a seed and test properties.
- **Keep the work small.** The model plus the tests must finish in well under a second in the browser, which runs Python about 20–50 times slower than CPython: no loops of a million steps. No timing-based tests.
- `solution:` explains the approach in words. **The site shows your `model:` code right after the solution**, so do not paste the whole model again.
- Good code: idiomatic, readable, PEP 8, docstrings for public functions, small helper functions where they clarify.
- **What the browser's Python can run.** It is Brython, implementing Python 3.14, and the model also has to pass under CPython 3.13, so use features common to both: the whole core language and most of the standard library (`math`, `random`, `statistics`, `itertools`, `functools`, `collections`, `fractions`, `string`, `re`, `json`, `csv`, `copy`, `operator`, `dataclasses`). **Not available**: `math.lcm`, NumPy, SciPy, pandas, matplotlib, xarray, Cartopy, ObsPy and every other third-party package, threads, networking. Name such packages when a lesson says how scientists do this at scale, and say that they do not run here.
- **How many.** In the programming courses (C7, A13 and G6, profile P), every lesson has at least two `code` items among its practice and quiz items, usually three, plus `num`, `table` and `self` items on interpretation. In technical (T) courses, use a `code` item where a short computation illuminates the idea (a decay curve, a trend in a real record, a model of one box), at most one per lesson; the other courses rarely need one.

## The Earth and climate tools

The site's tools compute in the browser, show each formula with its numbers, a table and a chart or a picture, and copy Python that reproduces the result with the `earth` module. A lesson links to them with a markdown link, for example `[Open the stereonet](#tools-stereonet)`:

| Link | Tool | What learners can do |
|---|---|---|
| `#tools` | All the tools | Choose one |
| `#tools-time` | Geologic time | Name the period and epoch of any age, place events on the time scale, and shrink Earth's history to one year |
| `#tools-dating` | Dating rocks | An isochron with its age and initial ratio from pasted data, uranium–lead ages against the concordia curve, radiocarbon |
| `#tools-stereonet` | Stereonet | Plot planes and lines, read poles and intersections, find a fold axis from bedding readings |
| `#tools-stress` | Stress and failure | A Mohr circle, the stress on any plane, a failure line, and what pore pressure does |
| `#tools-slope` | Slope stability | The factor of safety of a long slope against its angle, the soil's strength and the height of the water |
| `#tools-quakes` | Earthquakes | Find an epicenter from three stations' P and S times; magnitude, moment and energy from the size of a fault and its slip |
| `#tools-plates` | Plate motion | The speed and direction of a plate at any place from its pole of rotation, on a map |
| `#tools-survey` | Seismic and gravity surveys | The travel-time graph of a two-layer refraction survey and the depth it gives; the gravity of a buried body |
| `#tools-rivers` | Rivers and sediment | Depth to velocity and discharge by Manning's equation, Froude number, shear on the bed, the largest grain that moves, settling speed |
| `#tools-floods` | Floods | Return periods from a list of yearly peaks, with log-Pearson III and Gumbel fits, and the chance of a flood in a number of years |
| `#tools-wells` | Wells | Drawdown around a pumped well over distance and time by the Theis equation, and transmissivity from test data |
| `#tools-plume` | Contaminants in groundwater | Travel time and a breakthrough curve with dispersion, sorption and decay |
| `#tools-air` | Moist air | Relative humidity, dew point, wet bulb, mixing ratio, the height of cloud base, heat index and wind chill |
| `#tools-sounding` | Soundings | A skew-T diagram with a lifted parcel, its condensation and free convection levels, and its buoyant energy |
| `#tools-wind` | Wind | Geostrophic, gradient and thermal wind, and the Rossby number |
| `#tools-smoke` | Smoke plumes | Concentration downwind of a stack for each stability class |
| `#tools-sun` | Sunlight | Day length, noon Sun and daily sunlight at any latitude and date, and how the orbit changes them |
| `#tools-waves` | Waves and tides | Wavelength and speed at any depth, tsunamis included, and a tide built from its constituents |
| `#tools-sea` | Seawater and carbon | Density from salinity, temperature and pressure; the carbonate system from any two of its measures |
| `#tools-climate` | A small climate model | Emissions to carbon dioxide to forcing to warming, in the air and the deep ocean, against the real record |
| `#tools-records` | The real records | Plot any record, smooth it, fit a trend with an honest error, and read values |

Lessons may send learners to a tool, but every item states its own data: never write an item whose answer depends on reading a tool, because items appear alone in exams. An item about a learner's own exploration is a `self` item.

## Writing for each level

- **Kindergarten to grade 12 except H15, and C8–C16, E1–E3.** These courses are reused from other schools; you will not write them.
- **High school (H15, profile L).** Articles 400–700 words in plain, exact sentences for a ninth to twelfth grader: a real place or event first, then the idea, then what the evidence shows. A picture in at least nine lessons and a hotspot in at least four; a `num` or `table` item in at least six; a case in at least two; a real record in at least two. Mathematics no harder than Algebra I, every formula explained in words.
- **The introductory college courses (C1–C7).** Articles 500–900 words (the validator refuses an article under 180 words and warns above 1,200; the figures here are what to aim for, and a week carrying two syllabus topics may run to the warning): a concrete question first (a road cut, a storm, a rising tide gauge), then the concept with its evidence, then a worked example, then a limit or a connection. C1, C2 and C6 are field, maps and materials (F) courses; C3, C4 and C5 are technical (T) with algebra and a little calculus explained as it comes; C7 is programming (P) on real records: every lesson has at least two code items, and at least eight lessons read a record with `earth.data`.
- **The bachelor's degree (S1–S12, A1–A14).** Articles 600–1,000 words, with the precision of a strong upper-level course: a concrete problem first (a well that is losing its water, a front that is late, a core that must be dated), then the concept and the method with its equation or principle, then a worked example, then a check, a limit of validity or a connection to the next idea. Derive the central equations of the T courses; do not merely quote them.
- **Licensing exam review (R1, R2).** Articles 500–900 words, written as an experienced licensed geologist coaching a candidate: what the domain covers, how to recognize what a question is asking, the standard calculations and patterns to have at hand, common traps, and how to reason through an unfamiliar question. Items are exam-style, original and realistic, with full rationales: `mc` with **exactly four choices** and one best answer, as the exams have, with `num` and `hotspot` items for practice in depth. R1 is at the level of a graduating student; R2 at the level of a working geologist (what to do next at a site, what a boring log or a test means for a design, what the public is owed), with U.S. units beside SI. Never reproduce or paraphrase an ASBOG question, a question from its study materials or a commercial review question. State the exam's facts only as they are given below, with their year; about how questions are written, only general advice.
- **First-year graduate courses (G1–G6).** Articles 700–1,100 words, at the level of a first-year graduate course: the argument and the derivation, not only the result; the classic paper or experiment behind an idea, named and dated; where current understanding is incomplete or contested, said plainly. Items ask for analysis: derive and interpret, scale and simplify, judge a model against data, find the flaw.
- **The research apprenticeship (G7, profile E).** How to read the literature critically, prepare for a qualifying exam, choose a question, design and write a research proposal and defend it: `self` items with model answers and rubrics, `highlight` and `order` items on documents you write, and items on what a proposal, a review or a defense requires.

**Teach the standard names.** Explain an idea in plain words first, and then give its standard name in bold at the place where it is taught ("a bowl that ice has cut into the mountainside, a **cirque**"). Whoever opens a textbook, sits an exam or talks to a geologist, a forecaster or an oceanographer needs the names, and a lesson that explains something without naming it leaves the learner unable to look it up. Use the name again in a question or a solution of the lesson. `python3 /home/claude/earth/tests/terms_audit.py <CODE>` lists standard words of the subject that the course never uses. Bring in every one that belongs to your weeks, with a clause or a sentence that says what it means, and leave out only those that another course of the path teaches or that your topics do not need. The list is not complete: ask of every page what the index of a good textbook would have for it.

**What each profile needs** (the validator counts once all twelve lessons exist):

| Profile | Courses | Lessons, of 12, that must have … |
|---|---|---|
| F field, maps and materials | C1, C2, C6, S1–S5, S11, S12 | a drawing 10, a hotspot 6, a `num` or `table` 6, a case 4 |
| T technical and theory | C3–C5, S6–S10, A1–A12, G1–G5 | a `num` or `table` 8, a drawing 9 (graduate 6), a hotspot 4 (graduate 2) |
| L laboratory and skills | H15 | a drawing 9, a hotspot 4, a `num` or `table` 6, a case 2 |
| P programming | C7, A13, G6 | two code items in every lesson, a `num` or `table` 6, a drawing 4 |
| R licensing review | R1, R2 | a drawing 9, a hotspot 6, a `num` or `table` 6, a case 4 |
| W reading and writing | A14 | a drawing 4, a `num` or `table` 3, a hotspot 1, at least three auto-graded items in every lesson |
| E research practice | G7 | at least three auto-graded items in every lesson |

Real records (a `record` in a drawing or `earth.data` in Python) in at least this many lessons: C7 and A13 eight; A12 six; C5 five; A11 four; H15, C4 and A10 two; A6 and G3 one. Every course may use more, and any lesson about climate, sea level, ice or earthquakes should look for one before inventing a curve.

**Courses that feed the practice exams.** The site's two timed licensing practice exams draw their questions from C2, C6, S1–S12, R1 and R2, and only from `mc`, `num` and `hotspot` items: a lesson in one of those courses needs at least four such items among its practice and quiz items, and they should be good exam questions: self-contained, one best answer, workable in about two minutes.

## Safety, integrity and honesty (every course)

- **Nothing here is a forecast, a warning or a professional opinion.** Say so where a lesson could be mistaken for one. For real weather and hazards people follow their national service (in the United States the National Weather Service, the U.S. Geological Survey, the tsunami warning centers and local emergency managers); a real slope, foundation, well or contaminated site needs a licensed professional who has seen it.
- **When a lesson is about a hazard, say once what to do**, in the words the U.S. agencies use: earthquake, "Drop, Cover, and Hold On"; strong or long shaking on a coast, go to high ground at once without waiting for a warning; thunder, go indoors and wait 30 minutes after the last thunder; flood water, "Turn Around, Don't Drown" (about 6 inches of moving water can knock an adult down and 1 to 2 feet can carry most vehicles away); tornado, the lowest floor in a small inside room away from windows; heat stroke is an emergency, call 911. Do not add rules of your own.
- **Field work is taught, not assigned.** No lesson sends a learner to a cliff, a road cut, a quarry, a mine or cave, a flooded river, thin ice, surf, a storm or an active volcano. Lessons on field method teach permission to enter, never working alone, telling someone the plan, weather, water, sun, traffic, falling rock and when to turn back, and say that real field work is learned with an instructor. Projects can be done at a desk, or outdoors in a safe public place in fair weather.
- **Never help with harm.** Dispersion, blasting, uranium and toxic-element topics are taught for safety, cleanup and resources: no guidance for releasing a poison, making or handling explosives, or concentrating radioactive material.
- **People live in these stories.** Describe real disasters with respect: what happened, what was learned, no spectacle. Give a death toll only when it is well established, rounded and dated, and only where the lesson needs it. If a lesson touches suicide or self-harm, say that in the United States a person can call or text 988.
- **Settled and open.** Teach as established what the evidence has established: Earth's age, evolution, plate tectonics, and that human activities, chiefly the burning of fossil fuels, have caused the warming of the last century and a half (the IPCC's 2021 report calls human influence on the warming unequivocal). Say as plainly what is uncertain: the size of climate sensitivity, cloud feedbacks, the pace of ice-sheet loss, regional rainfall, the future of the Atlantic overturning. When a lesson takes up a common doubt, test it with data, respectfully, without mocking anyone; treat religious belief with courtesy and teach the science.
- **Policy is not a right answer.** How to weigh cutting emissions, adapting, energy sources, nuclear power, mining, dams, water rights, coastal retreat or geoengineering is a question of values as well as facts. Present the main views and the strongest case for each, in fair and equal terms, say which parts are factual, and never mark one position correct. Describe laws and agreements with dates and neutrally; recommend no policy, party or vote. No lesson tells a learner how to feel.
- **Quotation and copyright.** Quote only texts first published before 1929; paraphrase everything else. Never reproduce a published map, figure, table or examination item.
- **No credit.** Scores here award no credit, degree, license or certificate, and count toward no agency's requirement; the site says so.

## Standards and facts

- **You have no web searches for this job**: the lead has a fixed budget for them. Rely on the facts below, on `work/facts.md` and on well-established textbook knowledge. When a statement depends on something that changes and is not there, leave it out or word it so that it stays true ("check the current map"), and list in your report anything you would want checked, with its lesson.
- **Give numbers, do not demand them.** A learner cannot be expected to recall the density of basalt, a half-life or a roughness coefficient. Teach what governs the value and give the values a problem needs in the prompt or the case.
- **Supply the data, test the judgment.** An item may turn on what the lesson teaches (which way a fault moved, which air mass is behind a front), and such an item is sound even though its answer is not printed in its prompt. What must always be printed or drawn is the data the judgment is applied to. Trivia is never the answer.
- **Attribution.** Name a discovery, a scale, a law or a study only when you are sure, and never invent a figure, a study, a citation or a date. Where an interpretation is disputed or was revised, say so.

**Facts you may rely on (as of December 27, 2026).**

- *Geologic time* (International Chronostratigraphic Chart, v2026/06), base of each in Ma: Holocene 0.0117, Pleistocene 2.58, Pliocene 5.333, Miocene 23.04, Oligocene 33.9, Eocene 56.00, Paleocene and Cenozoic 66.00, Cretaceous 143.1, Jurassic 201.4, Triassic and Mesozoic 251.902, Permian 298.9, Carboniferous 358.86 (Pennsylvanian 323.4), Devonian 419.62, Silurian 443.1, Ordovician 486.85, Cambrian and Phanerozoic 538.8, Ediacaran about 635, Cryogenian about 720, Proterozoic 2,500, Archean 4,031, Hadean 4,567. `earth.when(age)` names any age. The Anthropocene was voted down as a formal epoch in 2024; the word is used informally. The oldest dated mineral grains are zircons of about 4.4 Ga from Western Australia, the oldest rocks about 4.03 Ga from Canada; Earth is 4.54 billion years old within about 1%.
- *Decay constants* per year: uranium-238 1.55125 × 10⁻¹⁰, uranium-235 9.8485 × 10⁻¹⁰ (present 238U/235U 137.818), potassium-40 5.543 × 10⁻¹⁰ in all, of which 10.48% gives argon; rubidium-87 1.3972 × 10⁻¹¹ (older books 1.42 × 10⁻¹¹), samarium-147 6.524 × 10⁻¹². Carbon-14 has a half-life of about 5,700 years; conventional radiocarbon ages use the Libby mean life of 8,033 years and are then calibrated.
- *Inside Earth*: crust about 7 km thick under oceans and 25 to 70 km under continents (about 35 on average); mantle discontinuities near 410 and 660 km; core–mantle boundary at 2,891 km; inner core boundary at about 5,150 km; radius 6,371 km; center near 364 GPa (`earth.prem`). Mean heat flow about 65 to 70 mW/m² on continents and a little over 100 on the seafloor.
- *Earthquakes* (USGS magnitudes): Chile 1960 M 9.5; Alaska 1964 M 9.2; Sumatra–Andaman 2004 M 9.1; Tohoku, Japan 2011 M 9.1; Kamchatka 2025 M 8.8; Maule, Chile 2010 M 8.8; San Francisco 1906 M 7.9; Northridge 1994 M 6.7; Haiti 2010 M 7.0; Türkiye and Syria, February 6, 2023, M 7.8 and 7.5. The world has about 13 to 14 earthquakes of M 7 and more a year, and on average a little less than one of M 8 or more.
- *Volcanoes*: Mount St. Helens May 18, 1980 (explosivity index 5); Pinatubo June 15, 1991 (6), whose roughly 15 to 20 million tonnes of sulfur dioxide cooled the globe by about 0.5 °C for a year or two; Tambora 1815 (7); Krakatau 1883 (6); Hunga, Tonga, January 15, 2022, which put an unusual amount of water vapor into the stratosphere.
- *Scales*. Wentworth: gravel over 2 mm, sand 2 to 0.0625 mm, silt to 0.0039 mm, clay below. Unified Soil Classification: gravel 75 to 4.75 mm, sand 4.75 to 0.075 mm (No. 4 to No. 200 sieve), fines below. Rock quality designation: the length of core pieces of 10 cm (4 inches) or more, over the length of the run. Hurricanes (Saffir–Simpson, one-minute wind in mph): 74–95, 96–110, 111–129, 130–156, 157 and more for categories 1 to 5. Tornadoes (Enhanced Fujita, estimated three-second gust in mph): 65–85, 86–110, 111–135, 136–165, 166–200, over 200 for EF0 to EF5. A U.S. severe thunderstorm has hail of 1 inch or more, wind of 58 mph or more, or a tornado; a watch means conditions are favorable, a warning means it is happening or about to.
- *Air*: dry air is 78.08% nitrogen, 20.95% oxygen, 0.93% argon and about 0.043% carbon dioxide; dry adiabatic lapse rate 9.8 °C/km; mean tropospheric lapse rate 6.5 °C/km; standard sea-level pressure 1013.25 hPa.
- *Water*: the ocean covers 71% of Earth, has a mean depth of about 3,700 m and a mean salinity near 35; the Challenger Deep is about 10,900 m deep. About 97% of Earth's water is in the sea; of the fresh water about 69% is ice and 30% groundwater.
- *Energy budget* (IPCC 2021, W/m², rounded): sunlight in 340, reflected 100, absorbed 240 (80 in the air, 160 at the surface); heat up from the surface 398, back radiation down 342; evaporation 82, sensible heat 21; imbalance about 0.7.
- *Climate assessment* (IPCC AR6 Working Group I, 2021): human-caused warming 1.07 °C (likely 0.8 to 1.3) for 2010–2019 against 1850–1900; effective radiative forcing in 2019 against 1750 of 2.72 W/m² (carbon dioxide 2.16, methane 0.54, aerosols −1.1 with a wide range); doubling carbon dioxide 3.93 W/m²; net feedback −1.16 W/m² per °C; equilibrium climate sensitivity 3 °C (likely 2.5 to 4); transient response 1.8 °C (likely 1.4 to 2.2); about 0.45 °C for each 1,000 Gt of $\mathrm{CO_2}$ emitted (1.65 °C for each 1,000 Gt of carbon). Warming in 2081–2100, best estimates: SSP1-1.9 1.4, SSP1-2.6 1.8, SSP2-4.5 2.7, SSP3-7.0 3.6, SSP5-8.5 4.4 °C. Sea level in 2100 against 1995–2014, likely ranges: 0.28 to 0.55 m (SSP1-1.9), 0.63 to 1.01 m (SSP5-8.5), with more possible if ice sheets respond in ways not yet understood.
- *The latest measured figures* (sources in `work/facts.md`): carbon dioxide 427.35 ppm at Mauna Loa in 2025, about 278 in 1750; fossil emissions 38.2 Gt $\mathrm{CO_2}$ and all human emissions 43.3 Gt in 2026 (Global Carbon Budget 2026); in 2016–2025 about 48% of emissions stayed in the air. Global temperature above 1850–1900 (World Meteorological Organization): 1.46 °C in 2023, 1.55 in 2024 (the warmest full year so far), 1.43 in 2025; the 2026 figure was not yet out. A very strong El Niño was under way at the end of 2026. Sea level by satellite about 103 mm higher in 2024 than in 1993. Arctic sea ice minimum 4.60 million km² in 2026; record 3.39 in 2012.
- *Climate institutions*: the IPCC's Sixth Assessment (2021–2023) is the latest full one; the seventh cycle is under way. Paris Agreement: adopted December 2015, in force November 2016; the United States left on November 4, 2020, rejoined on February 19, 2021, and left again on January 27, 2026. State these dates without comment.
- *The licensing exams* (National Association of State Boards of Geology, ASBOG): Fundamentals of Geology (FG), 140 multiple-choice questions, and Practice of Geology (PG), 110, each four hours, by computer at test centers, in a spring and a fall administration. Eight content domains, with their share of the FG and of the PG in the September 2026 candidate handbook: A general geology and field investigations 17 and 17%; B mineralogy, petrology and geochemistry 12 and 5; C sedimentology, stratigraphy and paleontology 11 and 5; D geomorphology, surficial processes and Quaternary geology 14 and 8; E structure, tectonics and seismology 12 and 9; F hydrogeology 13 and 22; G engineering geology 12 and 18; H economic geology and energy resources 9 and 16. Scores are scaled and 70 passes, which is not 70% of the questions; there is no penalty for guessing. State boards decide who may sit and who is licensed, and not every state licenses geologists. State no fee and no pass rate.
- *Regulatory limits, datums, satellites, software and forecast models change*: name them as examples, give a limit as "the limit used in this problem", and tell the learner to check the current one. The U.S. National Geodetic Survey is replacing the NAD 83 and NAVD 88 datums: say only that a map names its datum and that mixing datums misplaces points.

## project.txt

The week 13–14 file has `@project` (a brief with `title:`, `overview:` (one or two sentences, the first paragraph of the page), `goal:`, `step:` ×3–8, `material:`, `deliverable:` ×2 or more, `rubric:` ×3–6, `safety:` where the work needs a word about it, and, when the project has definite answers, `key:`), `@review` (a review guide in markdown: a numbered "Week by week" section with a line or two of the substance of each of the twelve weeks — the terms, equations, patterns and distinctions a learner needs at hand — then a self-check and a list of the mistakes this material invites. At least 120 words, and in practice several hundred; it is the page a learner revises from, not a table of contents), and `@exam` (2–4 items, in a mix of types, each with `solution:`; cases are allowed and use the same `@case` format as lessons). These few items are the hardest, most cumulative work in the course: each should pull together several weeks. The site builds the course's final exam by drawing on every lesson's quiz pool as well, so `@exam` supplies the capstone items, not the whole paper.

The project is the course's real deliverable: a map and section interpreted, a site investigated on paper, a forecast argued, a record analyzed, a model built and tested, a report a non-specialist could act on. It must be something a learner can do with a pen, a calculator, this site and free sources, without a laboratory or a field camp: every data set it needs is supplied in `material:` fields (one per item, after the steps), written by you, or is one of the page's real records. **Never put an answer, a value or a conclusion in any other line of the project (overview, goal, step, material, deliverable, rubric or `tutor:` question): the page prints all of them from the start.** A rubric line says what good work looks like ("the section honors every surface dip and every contact in the borehole"), not what the result is. Definite answers go in one `key:` field, in markdown, with a sentence or two on the evidence that decides each; the page keeps it folded away until the learner opens it. Check that the materials really lead to the key: work the project yourself.

## Workflow

1. Read your course JSON, the example lesson and the parts of `work/facts.md` that touch your course.
2. Write the lessons in order, one file per week, following the syllabus topics exactly.
3. Compute every number with `python3 /home/claude/earth/toolkit/calc.py "<code>"` or in a `check:`; never state a computed value you have not checked, and never state a value from a real record without reading it from the record.
4. After every lesson or two, run `python3 /home/claude/earth/toolkit/validate.py <CODE>` and fix every error it reports. The validator checks the format, the item rules, the TeX, every drawing and hotspot, the `check:` expressions, the code items (in CPython and in the browser's Python), and the course-level requirements.
5. Run `python3 /home/claude/earth/toolkit/drawview.py <CODE> <week>` for every lesson and open the pictures it names. Fix what looks wrong. Do this for every drawing, not a sample. Where letters or numbers name beds, places or lines, also run `python3 /home/claude/earth/toolkit/labels.py <CODE> <week>`: it prints which shape lies under each word, and a letter on the wrong bed passes every other check.
6. When all thirteen files validate with no errors and no warnings, run `python3 /home/claude/earth/tests/audits.py <CODE>`. It runs every audit and says in a line what each one looks for: a lesson that works through its own case, a printed key that is not the rounded value of its check, a tolerance that is too wide or that accepts the very mistake the solution warns about, a printed sum whose left side does not give its right side, standard words the course never uses, hotspots whose prompt or labels mislead, a model answer longer than its prompt allows, temperatures no atmosphere can have, and more. Read every line it lists and fix what stands: an audit only points at a place, and some of what it lists is harmless (the pairs under `giveaway` and the letters under `letters` most often). If the course has programs, run `python3 /home/claude/earth/tests/speed_test.py <CODE>` as well: it lists the programs that take more than 1.5 s in the page's own Python (`statistics.stdev` is about ten times slower there than `earth.stdev`). Then you are done.

Report briefly: the validator's last line, what the audits say, every item you marked `nocheck:` and why, every statement you would want checked (with its lesson), and anything in the brief, the validator or the drawing language that got in your way. Learners never see this brief: no lesson may mention it, the validator, the writer or the lead.
