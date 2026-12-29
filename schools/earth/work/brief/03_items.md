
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
