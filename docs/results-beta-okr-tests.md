# Beta OKRs — test results (2026-12-01)

**Method.** Measured at the desk against carrier coverage filings, public
speed-test data and a terrain line-of-sight model; app behaviour checked in the
Android emulator with set locations. Two independent references for "real
signal bars":

- **Measured:** Ookla open speed-test data, 2025-Q3 to 2026-Q2 (~600 m tiles where
  phones actually got a cellular connection). Strong where it exists; nearly empty
  in the backcountry (0 tests all year at Whitney Portal, Rae Lakes, Mineral King).
- **Physics:** clear sight line from the phone to an OpenStreetMap communication
  tower (AWS terrain, earth curvature). Agrees with measured signal at 73% of 150
  rural spots, so it under-calls signal (OSM is missing towers).

Fred's side: `packages/geo` coverage + route engine on the CA map files
(coverage pack as of 2025-12-31), and the UX test app.

**Values carried forward:** B-KR1 7 of 8 dead-zone starts reach signal (5 of 8
within ~12 km); B-KR2 83% match (a 12-spot test passes ~68% of the time); B-KR3
~2.5% battery per hour of typical use, 88% for 6 h with the screen on. Rounds
1-3 below are the starting point; rounds 4-7 are the fixes that got there.

## B-KR1 — direct a user to signal: mechanics pass, outcome unproven, likely short

- 50 well-known CA backcountry spots probed; only **8 show "no service"** on Fred's map.
- From all 8, Fred gave a direction (2.4–4.3 km) and planned a walking route
  (1.7–9.7 km, 1–3.3 h, up to 500 m of climb). Planning took under a second total.
- **Reaching signal: 0 of 8 confirmed.** No measured signal and no tower sight line
  at any route end. Not proof of failure (both stand-ins are blind out there), but
  nothing supports 4 of 6 either.
- Routes are mostly **off-trail** (e.g. Trinity Alps 3.5 of 3.5 km, Sykes 2.5 of 2.8 km).
- Target = centre of the nearest *reported* cell, i.e. the edge of the carrier's
  model, where the FCC data is weakest. Most targets have **one carrier only**
  (AT&T 4/8, Verizon 4/8, T-Mobile 3/8): on the wrong carrier you arrive to "SOS only".
- "Head for the highest point within 3 km" found a sight line in 2 of 8, Fred's
  route ends in 0 of 8. Small edge, not a fix.
- Emulator walk (Upper Kern): the app's text matched the harness exactly
  ("about 2.5 km south-east"). After walking the route, the advice did **not**
  update (the map kept the first position); a fresh app start at the target showed
  the right text ("T-Mobile reports no coverage here. Other carriers do…").
  Emulator quirk or real gap: check on a phone. Note: this test build predates
  the automatic route-to-signal suggestion (#234).

<img src="beta-okr-tests/01-start-upper-kern.png" alt="Start of the Upper Kern walk: no carrier here, nearest coverage about 2.5 km south-east" width="320">

*Upper Kern, start (emulator, set location): the map sheet gives the distance
and direction to the nearest reported coverage.*

**Prediction:** below 4 of 6 in the field unless the target favours high ground with
a sight line toward the covered area, and the test counts "SOS only" separately from bars.

## B-KR2 — map matches real bars: passes in towns, fails where it matters

- Fred's map calls **96% of California covered** (71,478 of 74,411 cells).
- Where phones measured signal, the map agrees **99.97%** (77,198 of 77,219 spots).
  Flattering: a map that says "covered" almost everywhere will always agree there.
- The other direction is the risk: Mineral King, Rae Lakes, Lost Coast, Whitney
  Portal, Desolation, Glen Aulin and ~35 more show **covered**; physics finds no
  tower sight line at 34 of the 42 "covered" checkpoints. Even allowing for the model
  under-calling signal by about a quarter, many are likely real no-bar spots.
- Root cause in code: `toCoverageIndex` marks a ~5 km² cell covered if *any*
  of its ~49 small FCC cells is covered — on purpose, but on top of carrier
  filings that are already optimistic.
- Finding 4+ "no service" checkpoints by car will be hard: only 4% of CA is
  marked that way.

**Prediction:** about 90%+ match at checkpoints with bars; most real no-bar
checkpoints will show "covered" → overall under 80% once 4+ are true dead zones.

## B-KR3 — 6 h hike on 5,000 mAh: depends entirely on the screen

- Tracking is **foreground only** (no background permission or task; navigating
  keeps the screen awake). So "Fred + tracking" today means screen on.
- Measured on Ryan's phone: quick answer ~10 J, written ~135 J, app idle screen on
  0.93–1.35 W. 36 questions in 6 h = **2.5% of battery**. Questions don't matter.

| 6 h hike | low | mid | high |
|---|---|---|---|
| A. tracking with screen on (today) | 56% | **88%** | 132% (dies) |
| A2. same, airplane mode | 55% | 84% | 122% |
| B. screen off between looks (today; track has gaps) | 14% | 22% | 33% |
| C. if tracking ran with screen off | 18% | **27%** | 41% |

GPS, map drawing, outdoor brightness and no-signal radio search are typical
figures, not measured on this phone; cold weather would cut capacity further.

**Prediction:** marginal-to-fail as built; comfortable pass if tracking runs screen-off.

## Suggested next steps

1. One 30-minute unplugged map-follow run on Ryan's phone, outdoors, to replace
   the assumed numbers in B-KR3.
2. Decide whether B-KR2's "no-service zones" means Fred's zone or a real no-bars spot.
3. Field-test sheet column: bars / SOS only / none, and carrier.

Files: `~/fred-runs/beta-okr-sim/` (harness, results JSON, screenshots).

---

# Round 2 (same day)

## B-KR2, stricter: Fred's coarse map vs the FCC's own fine map (`kr2_strict.py`)

The raw FCC files (fine cells, ~0.1 km², 49 per Fred cell) are cached in
`~/fred-maps/.fcc-work`, so the aggregation itself could be tested.

| | Fred map (res 7, "any small cell") | FCC fine map (res 9) |
|---|---|---|
| share of CA called covered | 96.1% | 85.9% |
| measured-signal spots it covers | 99.97% | 99.8% |

- Random points inside Fred-"covered" land (120 each), sight-line signal:
  fine-claimed **60%**, fine-unclaimed **14%**. The ~10% of CA that only the coarse
  map fills in is mostly dead ground.
- 6,795 Fred-covered cells have under half their fine cells claimed; 1,552 under 10%.
- 18 of 42 "covered" checkpoints are not claimed at the fine level (Mineral King,
  Rae Lakes, Glen Aulin, Golden Trout, Emigrant, Ventana Pine Valley, Joshua Tree
  Hidden Valley, …).
- Fix: keep finer data or a per-cell "patchy" share (2 bits per cell is enough to
  draw "likely / patchy / none").

## B-KR1, follow Fred until it says "covered" (`follow.ts`, `score_follow.py`)

8 starts × 3 carriers, re-asking Fred after every leg and walking its route.

| | Fred today | what-if: fine map |
|---|---|---|
| runs ending with Fred saying "covered" | 22/24 (2 "no route") | 22/24 |
| signal (either stand-in) anywhere on the walk | 3/24 | 5/24 |
| signal where Fred stops | **0/24** | 1/24 |
| starts where any carrier reaches signal | 1/8 (Evolution Basin; the "tower" is an unlabelled park mast, so likely 0/8) | 3/8 |

Walks are long when the carrier is missing too: T-Mobile up to 19 km.

### In the real app (emulator, `emulator/drive.py`, Upper Kern, T-Mobile SIM)

Fake GPS moved only by the app's own on-screen advice, re-asked at every stop:

| stop | walked | Fred said |
|---|---|---|
| 1 | 0 km | No carrier here. Nearest reported coverage about 2.5 km south-east (T-Mobile 8.9 km west) |
| 2 | 2.5 km | T-Mobile reports none; T-Mobile about 11.1 km west |
| 3 | 13.6 km | T-Mobile about 2.5 km north (straight compass walking missed the cell) |
| 4 | 16.1 km | **T-Mobile reports coverage here** |

- Neither stand-in shows signal at any point of the 16 km walk.
- At the final stop T-Mobile itself claims only **2 of 49** fine cells in that Fred
  cell, and not the spot itself: the coarse map caused the "covered".
- Following the 911 line first cost 4.7 km over going straight for T-Mobile (8.9 km).
- "Find me" refreshed the advice at 1 of 3 stops; the misses look like the emulator
  holding the old fake position, not an app bug.

<img src="beta-okr-tests/02-final-stop.png" alt="Final stop: T-Mobile reports coverage here" width="320">

*Stop 4, after 16.1 km: Fred says "T-Mobile reports coverage here". The blue
dot sits in a cell the coarse map counts as covered, though T-Mobile claims
only 2 of its 49 fine cells. This is what rounds 3-4 fixed.*

## B-KR3: an hour of on-and-off use (`hourly.py`)

5,000 mAh = 69,300 J; 1% = 50 mAh. A "look" = wake, ask, read, lock.

| per hour | low | mid | high | mid mAh |
|---|---|---|---|---|
| light: 2 looks, 1 question each | 0.8% | 1.5% | 2.5% | 75 |
| typical: 4 looks, ~1.5 questions, map half the time | 1.6% | **2.5%** | 3.8% | 125 |
| heavy: 8 looks, 2 questions + map each time | 3.5% | 5.1% | 7.4% | 257 |
| typical, airplane mode | 1.3% | 1.7% | 2.2% | 86 |

Typical hour: screen 39%, radio hunting for signal 31%, answers 16%, standby 7%,
map+GPS 3%, cold starts 2%. Excludes the phone's own background use (other apps).

## Round 3: what-if fixes (`follow.ts res7maj`)

Map cell counted as covered only when carriers claim >= 25 of its 49 fine cells:

| | today (any 1/49) | 13/49 | 25/49 |
|---|---|---|---|
| CA called covered | 96.1% | 91.2% | 86.9% |
| measured-signal spots kept | 99.96% | 99.94% | 99.88% |
| checkpoints "no service" (of 50) | 8 | 16 | 23 |
| checkpoints agreeing with sight-line | 14 | 22 | 27 |

Follow loop at 25/49: signal somewhere on the walk 18/24 (today 3/24), first leg 15/24,
where Fred stops 8/24; 7/8 starts reach signal for some carrier (6/8 without the
Evolution Basin mast). Cost: walks of 6-48 km; within 12 km, 4/8 starts.

## Round 4: built (PR #298, tickets #296 #297, test-app iteration 12)

- #296: cell covered only at >= 25 of 49 claimed FCC cells. All 52 state packs rebuilt in
  `~/fred-runs/coverage-296/` (612 KB vs 552 KB); CA 96.1% -> 86.1% covered. Not published.
- #297: `planRoute` returns check spots (high points + every 2 km); signal routes draw them
  and say "Check for bars at the N marked spots. Signal often comes before the pin."
- Re-run with the real pack and engine (`follow2.ts`): signal at a check spot or pin on
  16/24 walks (pins alone 10/24); starts 7/8 (6/8 without the Evolution mast); within ~12 km 5/8.
- Emulator, Upper Kern: Fred now says nearest coverage ~10.4 km south-west; 15 km route
  with 7 check spots, shown on the chat map and the full map (`~/fred-runs/ux-iterations/12/`).

<img src="beta-okr-tests/03-route-check-spots.png" alt="Route to signal with 7 check spots" width="320">

*Upper Kern after #296/#297: a 15 km route to the nearest coverage, with the
"stay put" advice first and 7 marked spots to check for bars on the way.*

## Round 5: B-KR2 measured a new way (`kr2v2/`)

Spots: 8,838 CA trailheads, passes, peaks, backcountry camps (OSM). Balanced sample per map:
30 "covered" + 30 "no service" per kind (240 per map). Evidence: speed tests within ~1 km
first, then tower sight line; "probably none" = no tests within ~3 km and no sight line.

| | old map | new map |
|---|---|---|
| "covered" spots with signal evidence | 59/116 (51%) | 74/119 (62%) |
| "no service" spots with no sign of signal | 101/119 (85%) | 99/119 (83%) |
| corrected for sight line missing 27% of signal: covered / no-service right | 61% / 79% | 77% / 77% |
| 12-checkpoint test (8 covered + 4 none), average | 62-67% | 69-77% |
| chance a 12-checkpoint test reaches 80% | 9-18% | 22-47% |

New map by kind, covered right / no-service right: trailheads 19/30, 26/30; passes 16/30, 23/30;
peaks 29/30, 21/30; camps 10/30, 29/30. Errors: "covered" low spots (camps, passes in valleys).

## Round 6: low-ground warning (#299, PR #300 merged)

Rule from terrain only: spot >= 80 m below the average ground on a 2 km ring (Fred's contours,
agrees with the test terrain at 223/232 spots). Tuned on 232 spots, graded on 240 held-out spots:
covered right 62-78% -> 71-86%; 12-checkpoint match 69-78% -> 75-83%; chance a 12-spot test
reaches 80%: 23-48% -> 38-68%; camps 10/30 -> 17/30. Emulator: Whitney Portal shows the line.
Found: "do i have signal here" misses the coverage answer (new issue).

<img src="beta-okr-tests/04-chat-low-ground.png" alt="Chat reply with the low-ground warning and route map" width="320">

*A signal question in chat after #299: distance and direction in Fred's own
words, the low-ground warning, and the route map under the reply.*

## Round 7: state-edge fix (PR #303) and #301 (PR #302), both merged

Edge cells judged on their in-state part. All 52 packs rebuilt in `~/fred-runs/coverage-edges/`
(620 KB): DC drops 2 cells (was 15), RI 10 (was 76), 93.7% of old cells kept; CA 86.2% covered,
measured signal shown covered 99.89%; 1 of 461 graded B-KR2 spots changes label. OKR values stand.
#301: "do I have signal here" and similar now get the map answer. Packs still unpublished.
