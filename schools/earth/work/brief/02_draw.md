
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
