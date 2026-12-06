# Smith machine (alone, with adjustable bench, with decline bench)

42 exercises that use the canonical `smith-machine`, alone (standing, hinging, rowing under it), with the `adjustable-bench` (flat, low/45°/high incline, hip-thrust support, chest support, rear-foot support), with the `decline-bench`, or with the Smith bar locked low as a fixed support (inverted rows; optionally a padded roller for the free-weight Bulgarian split squats, which default to the aerobic step). They fall into **14 families**: Smith bench presses (8), JM press (1), bent-over Smith rows (5), incline chest-supported Smith pulls (2), inverted rows on a locked bar (3), Smith shrugs (2), Smith upright row (1), Smith hinges (2), Smith hip thrusts (2), Smith calf raises (2), Smith squats (2), bar-on-back split stances and lunges (5), single-leg Smith squat (1), and free-weight Bulgarian split squats (6), whose rear foot goes on the aerobic step by default (the Smith bar is the catalog's preferred roller but needs the missing pad). Seven of the 42 already have a close sibling in the library (`smith-machine-bench-press`, `-back-squat`, `-split-squat`, `-romanian-deadlift`, `-good-morning`, `-shrug`, `dumbbell-bulgarian-split-squat`), so most families are settings on an existing spec. What is hard: (1) the **bar locked as a fixed support** (inverted rows; the optional rear-foot roller) — no spec has done this, and support `hold` contacts are unused so far; (2) the **hip thrust**, which needs a bar resting on the pelvis and the upper back resting on a bench's side edge; (3) a **front rack** on the Smith bar, where the engine's wrist extension limit (−70°) rules out a clean grip; (4) the **isometric holds** and the **alternating reverse lunge**, which use `isometric` / `waypoints`, both unused by any spec today; (5) no **bar pad** prop, which the catalog asks for on the hip thrusts and on the bar used as a split-squat roller.

Web tools were available. Every number is sourced unless marked *unsourced* (an engineering estimate for the 1.78 m rig, or geometry computed from `src/machines/anchors.json`).

## Sources

- **[Catalog]** The app's exercise catalog, read with `bun exercise-motion/scripts/exercise-brief.ts --concise <slug>`, and its reference photos (`app-ios/Assets/ExerciseImages/<catalogId>_{a,b,c}.webp`); 23 of the 42 have photos and all were inspected. 3 have no instructions: `incline-chest-supported-smith-machine-row`, `incline-chest-supported-smith-machine-kelso-shrug`, `single-leg-smith-machine-squat`. Quoted cues below are from the catalog.
- **[Repo]** `docs/form/presses.md`, `squats.md`, `hinges.md`, `pulls.md`, `shoulders-core.md`; `src/exercises/_smith.ts` and the seven Smith specs; `src/machines/anchors.json` (every equipment dimension quoted); `docs/research/g03-bench-press-row-shoulders.md`, `g20-upper-machines-new.md`, `g22-props-new.md` (sibling dossiers: bench angle conventions, the split-squat stand, bumper plate sizes).
- **[2010 Schick]** Schick E.E. et al., A comparison of muscle activation between a Smith machine and free weight bench press, J Strength Cond Res 24(3):779–784. https://pubmed.ncbi.nlm.nih.gov/20093960/ — chest and front delt alike on Smith and free bar; side delt lower on the Smith.
- **[2011 Saeterbakken]** Saeterbakken A.H., van den Tillaar R., Fimland M.S., J Sports Sci 29(5):533–538. https://read.qxmd.com/read/21225489 — Smith 1-RM ~14% above dumbbells; Smith vs free bar EMG.
- **[2005 Lehman]** Lehman G.J., The influence of grip width and forearm pronation/supination on upper-body myoelectric activity during the flat bench press, J Strength Cond Res 19(3):587–591. https://pubmed.ncbi.nlm.nih.gov/16095407/ — a narrow grip raises triceps and lowers sternocostal pec activity.
- **[2021 Saeterbakken]** Saeterbakken A.H. et al., Effects of grip width on muscle strength and activation in the lying, seated and standing bench press, IJERPH / PMC8296276. https://pmc.ncbi.nlm.nih.gov/articles/PMC8296276 — the wide grip shows lower triceps activity than medium and narrow.
- **[2020 Rodríguez-Ridao]** Effect of five bench inclinations on the EMG activity of the pectoralis major, anterior deltoid and triceps brachii, IJERPH 17(19):7339. https://pmc.ncbi.nlm.nih.gov/articles/PMC7579505/ — the clavicular pec peaks near 30°; past 45° the front delt takes over.
- **[2016 Lauver]** Lauver J.D., Cayot T.E., Scheuermann B.W., Influence of bench angle on upper extremity muscular activation during bench press exercise, Eur J Sport Sci 16(3):309–316. https://pubmed.ncbi.nlm.nih.gov/25799093/ — −15° decline to 45° incline; the decline favours the lower (sternocostal) pec.
- **[1997 Glass & Armstrong]** Glass S.C., Armstrong T., Electromyographical activity of the pectoralis muscle during incline and decline bench presses, J Strength Cond Res 11(3):163–167 (via the reviews in PMC5504579, https://pmc.ncbi.nlm.nih.gov/articles/PMC5504579) — lower pec more active at −15° than at +30°.
- **[2019 Muyor]** Muyor J.M. et al., Evaluation and comparison of electromyographic activity in bench press with feet on the ground and active hip flexion, PLoS ONE 14(6):e0218209. https://pmc.ncbi.nlm.nih.gov/articles/PMC6568408 — feet off the floor (hips and knees flexed) raised pec, front delt and triceps activity.
- **[JM Blakley / EliteFTS]** How to perform the JM press, a step-by-step guide from the inventor. https://elitefts.com/blogs/training/how-to-perform-the-jm-press-a-step-by-step-guide-from-the-inventor — bar to the chin/throat line, elbows held high, the range ends when the forearms meet the biceps. No EMG study of the JM press was found.
- **[2009 Fenwick]** Fenwick C.M., Brown S.H., McGill S.M., Comparison of different rowing exercises: trunk muscle activation and lumbar spine motion, load, and stiffness, J Strength Cond Res 23(2):350–358. https://pubmed.ncbi.nlm.nih.gov/19197209/ — the inverted row gave the highest lat, upper-back and hip-extensor activity with low lumbar load; the standing bent-over row gave the largest lumbar load and broad symmetric back activity.
- **[2013 Snarr & Esco]** Snarr R.L., Esco M.R., Electromyographic comparison of traditional and suspension push-ups / inverted rows, J Exerc Physiol Online 16(6). https://www.asep.org/asep/asep/JEPonlineDecember2013_Snarr_Esco.pdf — inverted row on a **Smith machine bar** vs suspension straps: lat, middle trap and rear delt alike; biceps higher on the bar.
- **[2016 Youdas]** Youdas J.W. et al., Surface electromyographic activation patterns and elbow joint motion during a pull-up, chin-up, or perfect-pullup / inverted row, J Strength Cond Res 30(7):1933–1941. https://pubmed.ncbi.nlm.nih.gov/26422610/ — pronated vs supinated inverted row: lat differs in the two-foot condition (p = 0.001); lat, upper/middle/lower trap and biceps all at strengthening levels.
- **[2021 Giancotti]** Giancotti G.F. et al., body inclination and ground reaction force in suspension rows, J Strength Cond Res. https://ricerca.unich.it/bitstream/11564/842538/1/Giancotti%20G.F.%20et%20al.%202021_JSCR.pdf — the closer to horizontal, the more of the body's weight the hands carry.
- **[2013 McAllister]** McAllister M.J. et al., Effect of grip width on electromyographic activity during the upright row, J Strength Cond Res 27(1):181–187. https://pubmed.ncbi.nlm.nih.gov/22362088/ — 50/100/200% biacromial grips; wider grips raise deltoid and trapezius activity and lower biceps.
- **[2015 Contreras]** Contreras B. et al., A comparison of gluteus maximus, biceps femoris, and vastus lateralis EMG activity in the back squat and barbell hip thrust, J Appl Biomech 31(6):452–458. https://pubmed.ncbi.nlm.nih.gov/26214739/ — upper glute max mean 69.5% vs 29.4% MVIC; biceps femoris higher; vastus lateralis no different.
- **[2021 Neto]** Neto W.K. et al., A comprehensive biomechanical analysis of the barbell hip thrust, PLoS ONE 16(3):e0249307. https://pubmed.ncbi.nlm.nih.gov/33780488/ (PMC8006986) — 70% 1-RM: hip extensor demand far above knee and pelvic-trunk; ankle negligible.
- **[2020 Collazo García]** Differences in the electromyographic activity of lower-body muscles in hip thrust variations, J Strength Cond Res. https://pubmed.ncbi.nlm.nih.gov/30335717/ — foot position and push direction change the muscle pattern.
- **[2009 Gullett]** Gullett J.C. et al., A biomechanical comparison of back and front squats in healthy trained individuals, J Strength Cond Res 23(1):284–292. https://pubmed.ncbi.nlm.nih.gov/19002072/ — front squat: same overall muscle recruitment, lower knee compression and knee extensor moment.
- **[2015 Yavuz]** Yavuz H.U. et al., Kinematic and EMG activities during front and back squat variations in maximum loads, J Sports Sci 33(10):1058–1066. https://pubmed.ncbi.nlm.nih.gov/25630691/ — less trunk lean in the front squat; vastus medialis higher on the way up.
- **[2009 Gutierrez]** Gutierrez & Bahamonde, Kinematic analysis of the traditional back squat and Smith machine squat (ISBS). https://ojs.ub.uni-konstanz.de/cpa/article/view/3199/3001 — less trunk flexion on the Smith; feet forward of the bar.
- **[2020 Helme]** Helme M., Emmonds S., Low C., Is the rear foot elevated split squat unilateral? JSCR 36(7). https://eprints.leedsbeckett.ac.uk/id/eprint/6750/ — front leg ~84% of vertical force from a 40 cm block.
- **[2015 Schellenberg]** Exercise specific loading conditions of squats, lunges, good mornings and deadlifts (ISBS). https://isbs2015.sciencesconf.org/57232/2015_ISBS_Biomechanical_analysis_of_different_strength_exercises_Revision.pdf — split squat and lunge joint moments, step length 70–85% of leg length.
- **[2015 Riemann/JAT]** Comparison of hip and knee moments in forward lunge, reverse lunge and single-leg squat, J Athl Train 50(10):1011 (PMC4641539). https://pmc.ncbi.nlm.nih.gov/articles/PMC4641539 — hip moments higher in the forward than the reverse lunge (p = .003).
- **[2016 ISBS lunges]** Comparative analysis of lunge techniques: forward, reverse, walking lunge. https://ojs.ub.uni-konstanz.de/cpa/article/view/6941 — the reverse lunge had the lowest peak knee moment and shear with high glute/quad activity.
- **[2008 Farrokhi]** Farrokhi S. et al., Trunk position influences the kinematics, kinetics, and muscle activity of the lead lower extremity during the forward lunge, JOSPT 38(7):403–409. https://pubmed.ncbi.nlm.nih.gov/18591759/ — a forward trunk raises hip-extensor impulse; an upright trunk keeps the quads in charge.
- **[2015 Vigotsky]** Vigotsky A.D. et al., Effects of load on good morning kinematics and EMG activity, PeerJ 3:e708. https://peerj.com/articles/708 — knee flexion rises with load; hip and lumbar angles stay.
- **[2009 Paoli]** Paoli A., Marcolin G., Petrone N., The effect of stance width on the EMG activity of eight superficial thigh muscles during back squat, J Strength Cond Res 23(1):246–250. https://pubmed.ncbi.nlm.nih.gov/19130646/ — only glute max rose with the widest stance; adductor and hamstring EMG unchanged (squat, used here by analogy for the wide-stance good morning).
- **[2002 Kennedy / 2012 Hébert-Losier]** Selective recruitment of the triceps surae with changes in knee angle (https://pubmed.ncbi.nlm.nih.gov/12173959/); Influence of knee flexion angle and age on triceps surae activity during heel raises (https://pubmed.ncbi.nlm.nih.gov/22190157/) — knee straight: gastrocnemius leads; knee flexed: soleus.
- **[2017 Hébert-Losier]** Updated reliability and normative values for the standing heel-rise test in healthy adults, Physiotherapy 103(4). https://pubmed.ncbi.nlm.nih.gov/28886865/ — heel-rise protocols on a 10° incline, 5 cm minimum rise.
- **[Pendlay]** BarBend, Pendlay row guide. https://barbend.com/pendlay-row/ — torso parallel to the floor, a dead stop on the floor each rep, explosive pull.
- **[Bodybuilding.com BTB shrug]** https://www.bodybuilding.com/exercises/smith-machine-behind-the-back-shrug and Motra https://motra.com/exercises/smithMachineBehindBackShrug — bar at mid-thigh, face away from the machine, overhand grip behind, arms straight.
- **[Kelso]** Paul Kelso's shrug variations (1986), https://ditillo2.blogspot.com/2008/05/shrug-variations-paul-kelso.html; EliteFTS chest-supported shrugs 45°, https://elitefts.com/education/exercise-index/chest-supported-shrugs-45-degree; That Fit Friend, Kelso shrugs on a Smith machine, https://thatfitfriend.com/kelso-shrugs/ — chest on a ~45° bench, arms long, pull the shoulder blades **back** (not up), 1 s squeeze; the bench too close to the bar cuts the range.
- **[RitFit Smith seal row]** https://www.ritfitsports.com/blogs/article/seal-rows-smith-machine — bench lengthwise under the Smith bar, chest on the pad, pull the bar toward the lower ribs.
- **[Single-leg Smith squat]** Bodybuilding.com Smith machine pistol squat, https://www.bodybuilding.com/exercises/smith-machine-pistol-squat (working foot ~30 cm / 12 in in front of the bar, other leg held off the floor in front); RitFit, https://www.ritfitsports.com/blogs/article/pistol-squats-smith-machine; Fitwill, Smith single-leg chair squat, https://fitwill.app/exercise/8804/smith-single-leg-chair-squat/.
- **[Life Fitness / Hammer Strength]** Smith machine product pages, https://www.lifefitness.com/en-us/catalog/strength-training/benches/smith-machine and https://www.lifefitness.com/en-eu/catalog/strength-training/plate-loaded/plate-loaded-vertical-smith-machine — 30 lb (13.6 kg) starting resistance, 13 racking positions; Precor Vitality, https://shop.app/products/9047555014898/precor-vitality-smith-machine — 7° bar path, hooks every 3.6 in (9 cm), 11 lb counterbalanced bar.
- **[Rogue bumpers]** https://www.roguefitness.com/kg-rogue-bumpers — 450 mm diameter; a 20 kg bumper is 52–72 mm thick (via g03).
- **[ACSM 2009 / Schoenfeld 2015]** Tempo floors already used in `_tempo.ts` (`hypertrophyTempo`, `checkControlledLowering`), cited in `docs/form/presses.md`.
- **[ANSUR II]** Biacromial breadth 40.5 cm (`BIACROMIAL` in `src/exercises/_form.ts`), as `docs/form/presses.md`.

## Equipment

No canonical id in the group is listed as `missing`. What exists and the state each family needs:

### `smith-machine` (existing)

From `anchors.json`: rails at x = ±0.62 m in the plane z = 0 (vertical, which the catalog allows: "If your Smith machine has purely vertical sliding rails, you can perform the same movement regardless of which direction you face"); four posts 0.075 m square at x = ±0.80, z = ±0.36, 2.10 m tall, joined only at the top (y 2.21). **No floor beams**, so the floor between and around the posts is free for benches and steps. Bar: r 0.0145 m, 1.15 m long (x ±0.575), node `carriage`, rest height 1.30 m, travel −1.05/+0.72 m, i.e. **bar centre 0.25–2.02 m**. Safeties `safety_L/R` 0.20–1.40 m. The carriage shows no plates. `_smith.ts` drives the bar height as extra 0 (`smithCarriage`), seats it on the traps (`barOnBack`), and grasps it with `barGrasp` (`orient: false`).

State per family (heights are bar centre):

| Family | Bar | Safeties | Notes |
|---|---|---|---|
| Bench presses / JM | Driven; bottom per variant (below) | 6 cm under the lowest bar | `yawDeg: 180` like `smith-machine-bench-press` |
| Bent-over rows | Driven; 0.30–0.50 m at the bottom, Pendlay rests at the 0.25 m stop | 0.20 (fully down) | "Fully lower the Smith machine's safety stops" |
| Incline chest-supported pulls | Driven; hang 0.45–0.60 m | 0.20 | Bench under the bar, see below |
| Inverted rows | **Locked** at 0.95–1.00 m (hip height) | at the bar | No drive; a static `barY` |
| Shrugs, upright row | Driven; 0.70–0.75 m hang (front), 0.60–0.68 m (behind the back) | 10 cm under the hang | |
| Hinges | Driven, as the RDL / good morning specs | RDL 0.20, GM bottom − 0.08 | |
| Hip thrusts | Driven; 0.25–0.30 m bottom, ~0.65 m top | 0.20 | Bench yawed 90° behind the rails |
| Calf raises | Driven; ~1.44 m (+0.10–0.17 m rise) | 10 cm under the bottom | |
| Squats, split stances | Driven, as `smith-machine-back-squat` / `-split-squat` | bottom − 0.10 | |
| Free-weight BSS | Not used by default (aerobic step); optional: **locked** with a pad at centre ≈ 0.30 m (see the family) | at the bar | Rear-foot roller only once `prop-bar-pad` exists; at knee height (0.38–0.45) the rear kneecap can't reach the floor |

**Locked bar.** For a fixed bar, build `smithMachineMachine({ pos, yawDeg, safetyY, barY })` with no `drive` (or a drive returning a constant), and have no extra. Grasps through `barGrasp` still work because the handle is on the `carriage` node. The bar then behaves like a fixed handle: support contacts of kind `hold` on `grip_L/R` (unused in any spec today; see the inverted row family).

**Angled rails** (7° on many commercial machines, [Precor]) are not modelled; `hinges.md` already decided against a slanted rail mode. Every catalog setup below has a vertical-rail branch, which is the one to follow.

### `adjustable-bench` (existing)

Seat top 0.445 m, pads 0.29–0.30 m wide, back pad 0.86 m, seat 0.36 m, hinge at (0, 0.375, 0), backrest 0–85°, seat tilt default 12° when the back is ≥ 15°. Spine and feet span z −0.875…+0.50 (1.38 m). States:

| Use | `backAngleDeg` | `seatTiltDeg` | Placement |
|---|---|---|---|
| Flat presses, JM, feet-up | 0 | 0 | As `smith-machine-bench-press`: bench at origin, machine `pos [0,0,RAIL_Z]`, `yawDeg 180` |
| Low incline | 20 (catalog "up to 30°"; `presses.md` uses 20 for the dumbbell low incline) | 12 | Rail plane over the **middle** chest |
| 45° incline | 45 | 12 | Rail plane over the **upper** chest |
| High incline | 75 (catalog "an incline of approximately 75 degrees often helps") | 12 | Rail plane over the upper chest / collarbone |
| Hip thrust support | 0 | 0 | `yawDeg 90`: long axis along X, the side edge of the pads facing the lifter, behind the rail plane (see the family) |
| Incline chest-supported pulls | 45 | 0 | Lifter faces the backrest; bench along Z between the rails, the backrest's top edge just short of the rail plane |
| Smith Bulgarian split squat | — | — | Not used: the family recommends the aerobic step (a 0.445 m bench stops the kneecap tap, per `dumbbell-bulgarian-split-squat.ts`); if the bench is chosen anyway, its end ~0.62–0.68 m behind the rail plane |

### `decline-bench` (existing, fixed 20°)

"Decline Bench Press Station": back pad tilted 20° head-down toward −Z, seat at +Z, two leg rollers at (z 0.42, y 0.81) and (z 0.52, y 0.63), r 0.056; its own uprights with J-hooks at x ±0.56, z −0.74, 1.12 m. The catalog wants "a decline angle near 15–30 degrees" and "a decline bench with a foot/ankle pad"; 20° and the rollers fit. Placement: put the Smith rail plane over the lower chest, about **z −0.36 m in the bench's frame**, bottom bar about **0.68 m** *(unsourced geometry: lower chest 0.30 m from the back-surface origin along the pad toward the head, chest 0.22 m thick)*. The station's uprights at z −0.74 sit 0.38 m behind the rail plane and 0.24 m inside the Smith's rear posts in x, so nothing intersects, but the J-hooks are redundant scenery; a plain decline bench model (the station without uprights) would read better. Optional, not blocking.

### Props

- `aerobic-step` (existing, 0.92 × 0.36 m deck, **0.15 m** fixed) stands in for every "deficit" / "step" / "bumper plate" / "calf raise block" support. The map already routes "aerobic steps, deadlift blocks, calf raise block" to it. Catalog heights: deficit RDL "under 4in (10cm)", a 20 kg iron plate "near 1.5in (3.8cm)", FFE split squat "near four inches (10cm)", deficit rows "a 45lb (20kg) bumper plate or aerobic step". 0.15 m is a little taller than all of them; acceptable, say so in each spec. A flat plate as a platform is not available: `prop-plate-*` are visual-only (no collider, no surface anchor).
- `prop-dumbbell`, `prop-kettlebell` (existing) for the free-weight Bulgarian split squats.
- **Missing: a bar pad.** The catalog asks for "a hip thrust pad or a squat pad around the middle of the bar" (hip thrusts) and "a Smith machine bar with a squat/hip thrust pad on it" (rear-foot support). Real pads: foam sleeves ~0.40 m long, 0.09–0.10 m outer diameter *(unsourced; common product sizes)*. Recommended: `prop-bar-pad`, a padded cylinder (`mat_pad`) of r 0.045–0.05 m, length 0.40 m, carried on the carriage (state = the carriage's) with its own collider and a `contacts` allowance for the pelvis and the instep (soft tissue ~3 cm). Without it, the hip thrust bar must sit 1.5 cm off the pelvis skin and the rear foot lies on a 29 mm bar, both of which read wrong.
- `split-squat-stand` (canonical id, not built). The catalog photos for the free-weight BSS show this roller stand, not the Smith bar. `g20` and `g22` recommend not building it. The catalog lists the Smith bar as an option ("A Smith machine bar with a squat/hip thrust pad on it ... high-quality cylindrical options that you can position to knee height"), but this dossier defaults the free-weight BSS to the aerobic step, as `dumbbell-bulgarian-split-squat.ts` does: at knee height the rear kneecap can't tap the floor, and a bare bar without the pad looks wrong. The locked, padded bar at ≈ 0.30 m is the optional upgrade.

## Families

Conventions for every family: angles in the engine's terms (`src/body.ts`; `shoulder.elev` from the arm along the trunk, `shoulder.plane` 0 to the side / 90 forward / −90 back, both trunk-relative), positions in metres in the world frame (lifter faces +Z, left is +X) unless said "bench frame". Grip widths are **hand-centre spacing / `BIACROMIAL` (0.405 m)**, as `gripWidthCheck` measures. Loads are for an 80 kg trained lifter, about 10 controlled reps, matched to the library's existing Smith loads (bench 60, back squat 60, RDL 60, shrug 80, OHP 40, good morning 40, split squat 40) and are *unsourced* coaching norms unless a source is named. The Smith bar's own weight is counted in the logged load (`total`).

### Family: Smith bench presses (8 exercises; nearest existing spec: `src/exercises/smith-machine-bench-press.ts`)

**Movement.** Lying on a bench (flat, 20°, 45°, 75°, or the 20° decline station) under the bar, feet planted (except feet-up), shoulder blades pulled back, a mild arch. Start: arms locked over the touch point (`elbow.flex` 2–8° as the base spec; `presses.md` lockout for free weights is 12.5–14°, the Smith base uses ≤ 12). Lower vertically on the rails until the bar lightly taps the chest at the variant's touch point; forearms near vertical seen from the side; press back. What stays still: pelvis, head, upper back on the pad, feet, scapulae (`clavicle.prot` −14 to −11, `clavicle.elev` −8 to 0 as the base). Base hints (from the existing spec): start `shoulder.elev 78, plane 30, twist −10, elbow 8, forearm.pron 80, wrist.flex −15`; bottom `shoulder.elev 60, plane 0, twist 40, elbow 95`. Trunk-relative arm angles hold on an incline too, since the hints are relative to the thorax.

**Engine notes.** `support: { kind: "lying", rail: true, passive: ["lumbar","thoracic","neck","clavicle"] }` (flat, low, 45°, decline); high incline `kind: "seated"` with `passive` adding `hip, knee, ankle` as `smith-machine-overhead-press`. Grasps `barGrasp(machine, side, "press")`, `holdGrasp(..., { at: alongBar(machine, ±GRIP), style: "overhand" })`. Load `{ anchor: "press_L", with: "press_R", share: 1, grip: "press" }`. One extra (bar height), `barNear` seeds. Two-key rep; pause variant adds a bottom hold. Feet `plantBothFeet` (`STANCE_X 0.27, HEEL_Z 0.38` flat); decline: insteps under the lower roller, backs of the knees over the upper roller (contacts on `decline-bench.roller_0/1`). Bench rail placements (bench frame, head toward −Z; machine `yawDeg 180`):

| Bench | Touch point (catalog) | Rail plane z | Bottom bar centre y | Notes |
|---|---|---|---|---|
| Flat 0° | lower chest | −0.33 (existing) | 0.70 (existing) | |
| Low 20° | "middle chest" | ≈ −0.28 *(unsourced geometry)* | ≈ 0.80 | |
| 45° | "upper chest" | ≈ −0.16 | ≈ 0.93 | |
| High 75° | "upper chest or collarbone" | ≈ +0.05…+0.15 | ≈ 1.00 | Nose stays ~9 cm behind the rail plane; bar clears the face |
| Decline 20° (`decline-bench`) | "near your lower chest" | ≈ −0.36 | ≈ 0.68 | root.pitch ≈ supine − 20° (head down) |

The incline numbers assume the lifter's hips at the hinge, the touch point 0.36 (low), 0.45 (45°) and 0.48 m (75°) up the back from the hinge and a 0.22 m chest thickness; fit them with `batch-qa.ts --explain` (the bar-to-chest gap at the bottom).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Grip, base | "hands moderately outside shoulder width" = 1.4–1.6 × biacromial (existing check) | Catalog; `presses.md` |
| Grip, close | "hands near shoulder width apart" → 0.9–1.15 × | Catalog |
| Grip, wide | "around two times your shoulder width, with a bit of leeway" → 1.8–2.2 × | Catalog |
| Touch | Bar ≤ 2 cm off the named chest point, never into it (existing `touch-lower-chest` gap −0.5…2 cm) | Catalog |
| Flare at the bottom (0° tucked, 90° T) | Base, incline, decline 45–75°; close grip "close to 30-45-degree"; wide "reasonably close to 75-degree" → 65–85° | Catalog |
| Forearms | "close to vertical": ≤ 20° lean every frame (existing check) | Catalog |
| Wrists | "reasonably straight": ≤ 30° bend every frame | Catalog |
| Scapulae | Retracted every frame (`clavicle.prot` ≤ −8°) | Catalog ("Maintain this chest position throughout your set") |
| Five points | Head, upper back, buttocks ≤ 2 cm off the pad; feet flat (not for feet-up) | Catalog |
| Feet-up | Both feet off the floor every frame, knees straight (≤ 10°), legs together (ankles ≤ 15 cm apart) | Catalog ("straighten your knees with your legs close together") |
| Pause | Bar still on the chest 1–2 s ("e.g., 1-2 seconds") | Catalog |
| Lockout | Elbows ≤ 12° at the top | Catalog |
| Tempo | Lower 1.5–3 s, ≥ the lift (`checkControlledLowering`, "toStart") | `presses.md`, ACSM 2009 |

**Muscles.** Flat, close, wide, pause, feet-up: catalog primary chest (both heads), secondary triceps, front delts (close grip: primary **triceps** and chest, secondary front delts). Low incline: primary chest; 45°: primary chest + front delts; high incline: primary **front delts**, secondary triceps, chest; decline: primary chest, secondary triceps, front delts. Measured: Smith and free bench alike for pec and front delt, side delt lower on the Smith [2010 Schick]; narrow grip raises triceps, lowers sternal pec [2005 Lehman]; wide grip lowest triceps [2021 Saeterbakken]; clavicular pec peaks near 30°, front delt rises past 45° [2020 Rodríguez-Ridao; 2016 Lauver]; decline raises the lower pec [1997 Glass & Armstrong]; feet off the floor raises pec, delt and triceps [2019 Muyor].

**Clipping and realism risks.** The bar against the face on the high incline (keep the rail plane over the chest, check `mouth`/`forehead` clearance every frame); upper arms sinking into the backrest's 0.29 m edges at the bottom on inclines (`upperArmsOffPad`, `_bench.ts`); the wide grip's hands near the plates/rails (hands at ±0.40, rails at ±0.62: fine); feet-up legs sliding off the bench or hanging into the bench's front foot (seat end at bench-frame z +0.50; the heels lie past it in the air, keep them above y 0.45); decline: shins through the rollers, head below the pad edge; the decline station's J-hooks behind the head in the camera.

**Variants.**

| slug | Differs from the base (exact settings) | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| close-grip-smith-machine-bench-press | `GRIP` ±0.20 (0.99 ×); flare 30–45°; touch lower chest | 50 kg total | base | — | Primary triceps: the press must still load the triceps first; check `measured.ts` |
| wide-grip-smith-machine-bench-press | `GRIP` ±0.40 (1.98 ×); flare 65–85° | 55 kg total | base | — | — |
| pause-smith-machine-bench-press | Base settings | 50 kg total | 1.5 s pause on the chest (`bottom: 1.5`), lower 2 s, press 1.5 s | — | — |
| feet-up-smith-machine-bench-press | Legs straight and together along the bench, hips 0–10° flexion, knees 0–10°, feet off the floor; contacts: thighs on `seat_pad` | 50 kg total | base | — | Calves "may or may not" rest on the bench: the bench ends at z +0.50, so heels in the air. Muyor's feet-up had hips/knees flexed, not straight; follow the catalog |
| low-incline-smith-machine-press | `backAngleDeg 20`, rail ≈ −0.28, bottom ≈ 0.80, touch middle chest | 55 kg total | base | — | Catalog "up to 30°"; 20 keeps parity with `low-incline-dumbbell-press` |
| 45-deg-incline-smith-machine-press | `backAngleDeg 45`, rail ≈ −0.16, bottom ≈ 0.93, touch upper chest | 50 kg total | base | — | — |
| high-incline-smith-machine-press | `backAngleDeg 75`, rail ≈ +0.05…+0.15, bottom ≈ 1.00, touch upper chest/collarbone; `seated` support | 40 kg total (as the Smith OHP) | base | — | Pattern "Vertical Push"; nearer `smith-machine-overhead-press` in pose |
| decline-smith-machine-press | `declineBenchMachine()`, rail ≈ −0.36 bench frame, bottom ≈ 0.68, touch near lower chest; legs locked under the rollers, no feet on the floor | 65 kg total | base | — | No photos; 15–30° asked, station is 20° fixed |

### Family: Smith JM press (1 exercise; nearest existing spec: `smith-machine-bench-press.ts`, `ez-bar-skull-crusher.ts` for the elbow-high arm)

**Movement.** Flat bench, near shoulder-width overhand grip, scapulae back, a "mostly flat back". Start: arms locked over the **throat/chin**. Lower "toward your throat or chin ... Keep your elbows higher than your chest ... flaring your elbows out about 45 degrees" until the elbows are fully bent or the bar nearly touches the chin/throat, forearms "closer to horizontal than vertical", wrists mildly curled. Press by straightening the elbows. Start hints: `shoulder.elev 85–90, plane 60–80, elbow 5–10, forearm.pron 80, wrist.flex 0…+10` (curled, not cocked back). Bottom: `elbow.flex 125–140` ("until your biceps contact your forearms"), `shoulder.elev 50–65, plane 45–60` (upper arm tilted 25–40° toward the hips from vertical, elbows still above the chest), `wrist.flex +5…+20` *(unsourced estimates from the cue geometry)*.

**Engine notes.** As the base bench press, with the rail plane moved headward to over the throat: bench frame z ≈ **−0.52 to −0.55** (lower chest −0.33, suprasternal notch ~0.18–0.20 m headward) and bottom bar centre ≈ **0.60–0.63 m** (neck front ~0.12 m above the 0.445 pad + bar radius + 2–3 cm air) *(unsourced geometry)*. `lying`, `rail: true`, scapulae passive. `GRIP` ±0.20 (1.0 ×). Two-key.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Grip | "near shoulder-width overhand" → 0.9–1.15 × | Catalog |
| Bar line | Bottom bar within 3 cm above the chin/throat, never touching (`mouth` and a neck-front point) | Catalog; [JM Blakley] |
| Elbows high | Elbow joints above the shoulder joints' height (y) and above the chest front at the bottom | Catalog ("Keep your elbows higher than your chest") |
| Forearm angle at bottom | Forearm 0–45° above horizontal (wrist not below the elbow; not past 45°) | Catalog ("closer to horizontal than vertical ... If your forearms angle beyond horizontal ...") |
| Flare | ~45° (35–55°) | Catalog |
| Depth | `elbow.flex` ≥ 120° at the bottom | Catalog ("until you have fully bent your elbows"); [JM Blakley] |
| Lockout | ≤ 12° | Catalog |
| Wrists | Not extended past neutral (`wrist.flex` ≥ −5) | Catalog ("Avoid letting your wrist cock back") |
| Five points, scapulae | As the bench family | Catalog |

**Muscles.** Catalog: primary triceps (lateral, long, medial); secondary chest, front delts. No EMG study found; expect triceps ≫ pec, front delt low (the shoulder moves ~25–40° against ~120° at the elbow).

**Clipping and realism risks.** Bar into the chin/nose/throat at the bottom (the main risk; keep a 1–3 cm gap); forearms into the upper arms at full bend (soft-tissue limit, `elbow.flex` ≤ 140); hands over the face. With the shoulder flexed only 50–65° the elbow passes near the bench edge — fine.

**Variants.**

| slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| smith-machine-jm-press | Above | 40 kg total | base bench tempo | — | Catalog says vertical rails: "situate your chin or throat directly under the bar" |

### Family: Bent-over Smith rows (5 exercises; nearest existing spec: `smith-machine-romanian-deadlift.ts` for the hinge and bar, `_rows.ts` for the row checks)

**Movement.** Standing (floor, or the 0.15 m `aerobic-step` for the deficit rows) in a near hip-width stance, bar just in front of the legs. Hinge "as far as your flexibility comfortably permits" with soft knees and vertical shins, then hold the hinge still while the arms row: "Pull the bar up toward your upper abdomen by driving your elbows simultaneously backward and upward as you pull your shoulder blades back together ... All the movement should occur from motion at your shoulders, shoulder blades, and elbows while your lower body remains stationary." Lower until "your arms are directed down toward the ground with straight elbows". Held hinge (whole rep): take the RDL spec's bottom, which is the model's hamstring end range: `hip.flex` 90–98, `knee.flex` 12–20 (Pendlay 20–32), `root.pitch` 70–76, torso (hips→shoulders) 65–75° from vertical, `lumbar.flex`/`thoracic.flex` −2, `neck.flex` 2–4. Arms at the start (bottom of the row, hanging plumb): `shoulder.elev` ≈ torso angle (70–75), `plane 85–90`, `elbow 3–8`, `clavicle.prot` +10…+15 (blades apart). End (bar at the upper abdomen): overhand `shoulder.elev 50–60, plane −20…−40, twist +10…+30, elbow 95–110, clavicle.prot −15…−20`; underhand `shoulder.elev 40–50, plane −70…−90, elbow 100–115, forearm.pron −80` *(unsourced estimates; let least effort settle inside the cue ranges)*. Bar heights: floor rows hang at the bottom ≈ 0.31 m (the RDL spec's bottom; the carriage stop is 0.25 so it never touches, as "without letting the bar contact the bottom of the machine" asks); deficit rows ≈ 0.46 m (same pose 0.15 m higher); Pendlay rests on the **0.25 m stop**, which with a near-parallel torso is where a 1.78 m lifter's straight arms reach (shoulders ≈ 0.87 m) *(geometry)*. Top: bar ≈ 0.25–0.30 m higher, touching or 0–3 cm off the upper abdomen (`belly`).

**Engine notes.** `smithCarriage({ pos: [0, 0, RAIL_Z], safetyY: 0.20 })`, extra 0 = bar height. `RAIL_Z` ≈ 0.01 (bar over the midfoot / just in front of the shins, as the RDL spec: `HEEL_Z −0.12`, `STANCE_X 0.12`). Deficit rows: `aerobicStepMachine({ pos: [0, 0, −0.05] })` under the feet with `plantBothFeet` on its top surface (y 0.15); the deck is 0.36 m deep, so heels at z −0.12 and toes at +0.13 fit. `support: { kind: "standing", rail: true }` (the bar hangs plumb, so `leanOnRails` is not needed; no `leans` mid-rep). Load `{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }` plus `support.bars: [["grip_L","grip_R"]]`. Grasps `barGrasp(machine, side)`, `style: "overhand"` (pron +80) or `"underhand"` (pron −80). Two-key rep, the row being the moving part (start = arms hanging, end = bar at the abdomen); `PULL_TEMPO` / `controlledReturn` (`_rows.ts`). Pendlay: the bar sits on the carriage's stop at the start key (weight carried by the machine: a "dead stop") — the engine has no way to say a load is off the hands for part of the rep; depict with the bar at 0.25 m and a 0.5 s bottom hold, load on the hands throughout (honest enough: the hands still hold the bar). Keep the hip and knee angles locked (`lockAngle` within ±3°) so the trunk doesn't heave.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Stance | Near hip width: heel centres 0.20–0.28 m apart; Pendlay "hip width to shoulder width" up to 0.36 m | Catalog |
| Grip, overhand | "slightly outside shoulder width" → 1.1–1.35 × | Catalog |
| Grip, underhand | "near shoulder-width" → 0.9–1.15 × | Catalog |
| Hinge | Torso ≥ 60° from vertical (Pendlay ≥ 75°, "torso parallel") held within ±3° all rep | Catalog; [Pendlay]; coaching 40–60° above horizontal is the shallow end |
| Knees | Soft, 8–32° every frame (`softKnees`), shins vertical within 5 cm (`shinsVertical`) | Catalog; `hinges.md` |
| Lower body still | Hip and knee angles change ≤ 5° through the rep | Catalog ("lower body remains stationary") |
| Top | Bar ≤ 3 cm from `belly` / upper abdomen; elbows at or behind the torso (`elbowsReachTorso`) | Catalog |
| Flare | Overhand ~45° (30–60°) at the top; underhand "tucked fairly close": ≤ 30° | Catalog |
| Bottom | Elbows ≤ 10°, blades apart (`bladesApart`) | Catalog |
| Bar clear of the stop | Floor and deficit rows: bar ≥ 0.27 m (above the 0.25 stop) every frame; Pendlay: bar at the stop (≤ 0.26) at the start | Catalog |
| Spine, neck | `checkFlatBack`, `checkNeutralNeck` | Catalog |
| Feet | Soles planted every frame (`solesPlanted`, on the step surface for the deficit rows) | Catalog |
| Tempo | Lowering ≥ the pull, 1.5–3 s; Pendlay: pull 0.6–1.0 s ("Explosively"), lower 0.6–1.0 s ("very quick tempo"), 0.5 s stop | Catalog |

**Muscles.** Catalog for all five: primary lats, rear delts, upper back (lat, rhomboids, teres major, posterior delt, upper/middle/lower trap); secondary forearms, biceps, lower back, upper traps. Measured: the standing bent-over row gives broad, symmetric back activity and the largest lumbar load [2009 Fenwick] — so erectors must work (catalog: "statically training your erector spinae"). Underhand: the catalog moves horizontal extension to secondary and keeps shoulder extension primary (more lat, less rear delt/mid trap) — consistent with tucked elbows; no row-specific grip EMG study found (pulldown work shows pronated ≥ supinated for lats, Lusk 2010).

**Clipping and realism risks.** Bar against the thighs/knees (hinged, the bar must pass 2–5 cm in front of the knees and thighs as it rises — keep `barLead` 0.02–0.07 m as the RDL spec); forearms into the belly/thighs at the top of an underhand row; the bar into the step's front edge on the deficit rows (step front edge at z +0.13, bar at z +0.01 is above the deck: at the bottom bar 0.46 vs deck 0.15 — clear); elbows into the rails (rails at x ±0.62, elbows at ≤ ±0.40 — fine); hands' knuckles into the thighs at the bottom.

**Variants.**

| slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| smith-machine-row | Floor, overhand 1.2 ×, bottom bar ≈ 0.31 | 60 kg total | `PULL_TEMPO` | — | — |
| underhand-grip-smith-machine-row | Floor, underhand 1.0 ×, elbows tucked | 60 kg total | `PULL_TEMPO` | — | No photos |
| smith-machine-deficit-row | On the 0.15 m step, overhand 1.2 ×, bottom bar ≈ 0.46; "middle of the bar above the middle of your feet" (RAIL_Z ≈ 0.02 over the midfoot) | 55 kg total | `PULL_TEMPO` | — | Catalog supports "Weight plate / Deadlift block"; step 0.15 m vs a 20 kg bumper ~0.05 m. In the model the hinge depth is hamstring-limited, so the deficit only lifts everything 0.15 m; it doesn't deepen the torso |
| underhand-grip-smith-machine-deficit-row | Step, underhand 1.0 ×, tucked | 55 kg total | `PULL_TEMPO` | — | No photos |
| smith-machine-pendlay-row | Floor, overhand 1.2 ×, stance 0.28–0.34 m, torso 75–90° from vertical, knees 20–32°, bar from the 0.25 m stop to the upper abdomen | 70 kg total | Pull 0.8 s, top 0.2 s, lower 0.8 s, 0.5 s dead stop | — | No photos. "Dead stop" (load off the hands) isn't expressible; see engine notes |

### Family: Incline chest-supported Smith pulls (2 exercises; nearest existing spec: `chest-supported-dumbbell-row-elbows-out.ts` for the bench and body, `_smith.ts` for the bar)

**Movement.** No catalog instructions for either. From [RitFit Smith seal row], [Kelso] and the catalog's alternative name "Incline Smith Machine Seal Row": an adjustable bench sits lengthwise between the rails, its backrest inclined with the top edge just short of the bar's plane; the lifter stands or straddles at the seat end, lies chest-down on the backrest with the head and upper chest past its top edge, and holds the bar hanging below the shoulders. **Row:** pull the bar up "toward the lower ribs" until it meets the pad's top edge / lower sternum, elbows behind the torso, blades together; lower to straight arms with blades apart. **Kelso shrug:** arms stay straight; "pull the shoulder blades together rather than lifting the shoulders toward the ears" [Kelso], a 1 s squeeze, then let them spread. Hints (45° bench): trunk prone at 45°, i.e. `root.pitch ≈ +45`, hips ~0–10° flexion, knees 10–30° (feet on the floor behind). Hanging arms: `shoulder.elev ≈ 45`, `plane 90` (a plumb arm on a 45° prone trunk is 45° of flexion, `g03` rule). Row end: `shoulder.elev 20–35, plane −40…−70, elbow 95–110, clavicle.prot −18…−22`. Kelso: start `clavicle.prot +12…+18` (protracted, "stretched"), end `−18…−24`, elbows 0–8°, `clavicle.elev` −5…+8 (not a vertical shrug) *(unsourced estimates)*.

**Engine notes.** `adjustableBenchMachine({ backAngleDeg: 45, seatTiltDeg: 0, yawDeg: 180 })` as the chest-supported row; the backrest's top edge is at 0.375 + 0.86·sin45 ≈ **0.98 m** high and ≈ 0.61 m from the hinge *(anchors geometry)*. Put the Smith rail plane **0.05–0.08 m beyond the pad's top edge** (toward the head), so the rising bar passes just in front of it. With the chest on the upper pad and the shoulders at the edge, the hanging bar sits ≈ 0.40–0.50 m high; the row ends with the bar ≈ 1–3 cm under/before the pad edge, ≈ 0.75–0.85 m. Bench width 0.29 m fits between the rails (±0.62) and clears the posts. `support: { kind: "supported", rail: true, passive: ["lumbar","thoracic"] }` with the chest resting on `adjustable-bench.back_pad` (as the dumbbell chest-supported row) and both feet planted; load `{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }`, `bars`. Two-key rep. The 30° bench of the existing dumbbell row also works for the row; use 45° for the Kelso as [Kelso, EliteFTS] state, and the same 45° for the row so both share one placement.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Chest on pad | `chestFront` ≤ 2 cm off the back pad every frame (`chestOnPad`, `_rows.ts`) | [RitFit]; standard chest-supported cue |
| Grip | Overhand, ~1.2–1.5 × (row); 1.3–1.6 × (Kelso) | *Unsourced* (no instructions); coaching norm |
| Row top | Bar within 3 cm of the pad's top edge / lower sternum; elbows at or behind the torso | [RitFit] ("pull it toward your lower ribs") |
| Row bottom | Elbows ≤ 10°, blades apart | Standard |
| Kelso arms | Elbows ≤ 10° every frame (`elbowsStraight`) | [Kelso] |
| Kelso motion | Blades retract ≥ 25° of `clavicle.prot` from bottom to top; `clavicle.elev` change ≤ 10° (back, not up) | [Kelso]; [boxrox/thatfitfriend] |
| Kelso hold | 1 s at the top | [Kelso, That Fit Friend] |
| Neck | Neutral | Standard |
| Tempo | Lowering ≥ the pull | Standard (`PULL_TEMPO`) |

**Muscles.** Row (catalog): primary lats, rear delts, upper back; secondary forearms, biceps, upper traps — no lower back, since the chest is supported ([RitFit]; Fenwick 2009 for the unsupported row's lumbar load). Kelso (catalog): primary upper traps and upper back (rhomboids, upper/middle/lower trap); secondary forearms; joint action **scapular retraction** only. No EMG study of either exists (`g03` reached the same conclusion for the Kelso).

**Clipping and realism risks.** Bar into the pad's top edge (the row's end point is exactly there: stop 1–3 cm short); the face/chin over the edge and the rising bar (the head is past the edge, the bar comes up in front of the chest, under the chin; keep `mouth` ≥ 5 cm from the bar); forearms brushing the backrest's sides (pad 0.29 m wide, hands at ±0.25–0.30); knees into the seat or the bench's front foot when the feet are behind it.

**Variants.**

| slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| incline-chest-supported-smith-machine-row | 45° bench, overhand 1.3 ×, row to the pad's edge | 50 kg total | `PULL_TEMPO` | — | No instructions or photos. Bench angle unspecified (30–45° both seen); 45° chosen to share with the Kelso |
| incline-chest-supported-smith-machine-kelso-shrug | 45° bench, overhand 1.5 ×, arms straight, retraction only, 1 s squeeze | 60 kg total | lift 1 s, top 1 s, lower 1.5 s | — | No instructions or photos |

### Family: Inverted rows on a locked Smith bar (3 exercises; nearest existing spec: none — `push-up.ts` for `planted` support, `_rows.ts` checks)

**Movement.** Bar locked "approximately to the height of your hips while standing": **0.95–1.00 m** for the 1.78 m rig. The lifter hangs under it facing up, hands on the bar, "walk your feet forward until you can fully extend your knees with the back of your heels on the ground", body bridged straight ("a straight line from your knees through your hips to your shoulders"). Pull "your chest toward the bar by driving your elbows simultaneously downward and backward ... aiming for your chest to reach the bar"; lower to straight arms. The body pivots about the heels: with the arms vertical at the start the shoulder joints are ≈ 0.62 m under the bar (≈ 0.35 m high) and the body line is ≈ **12–15° above horizontal**; with the chest at the bar the shoulders are ≈ 0.85 m high and the line ≈ **32–36°** *(geometry: heel-to-shoulder ≈ 1.40 m)*. Head toward −Z (behind the bar), heels toward +Z at z ≈ +1.25…+1.35 from the rail plane. Hints: `root.pitch ≈ −75…−78` (supine, feet low) at the start; `hip.flex 0…5`, `knee.flex 0…5`, `ankle.dorsi −20…−30` (toes up, heels as the pivot), `lumbar.flex 0`, `neck.flex 5`. Arms start: `shoulder.elev 85–95, plane 90` (perpendicular to the trunk), `elbow 3–8`, `clavicle.prot +10`. End (chest at bar): overhand `shoulder.elev 30–45, plane −20…−50, elbow 95–115`; underhand `shoulder.elev 20–35, plane −70…−90, elbow 110–125, forearm.pron −80`; wide `shoulder.elev 60–75, plane 0…−20, elbow 85–95` *(unsourced estimates)*.

**Engine notes.** Smith with **no drive** and `barY` fixed (no extra). `support: { kind: "planted", contacts: [{ kind: "hold", anchors: ["grip_L"] }, { kind: "hold", anchors: ["grip_R"] }, { kind: "rest", anchors: ["heel_L"] }, { kind: "rest", anchors: ["heel_R"] }], bars: [["grip_L","grip_R"]] }`. `hold` contacts are declared in `Contact` but **no spec uses them yet** — this family is their first user; if the balance solve misbehaves, fall back to `kind: "hanging"` with heel `rest` contacts added. No `loads` (bodyweight; `defaultLoadKg: 0`, `loadUnit: "total"`). Grasps `barGrasp` with `holdGrasp`, style overhand/underhand. Required contacts: `heel_L/R` at `surfaceY: 0` (the back of the heel; `allowSlide: true` since the heel rolls as the body pivots). Keep the body straight with `within` on the knee–hip–shoulder line (±3 cm), and `lockAngle` hip/knee/lumbar. Two-key rep; `progress` = chest height.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Bar height | 0.95–1.00 m, fixed | Catalog ("height of your hips while standing") |
| Grip | Overhand "slightly outside of shoulder width" 1.1–1.35 ×; underhand "approximately shoulder-width" 0.9–1.15 ×; wide "clearly outside" 1.6–2.0 × | Catalog |
| Body line | Knee, hip and shoulder joints within 3 cm of one straight line every frame; knees ≤ 8° | Catalog ("bridged position, which you will maintain throughout") |
| Feet | Heels on the floor, soles off and facing forward (`toe` y > 3 cm) | Catalog |
| Top | `chestFront` within 3 cm of the bar | Catalog ("aiming for your chest to reach the bar") |
| Bottom | Elbows ≤ 10°, blades apart | Catalog ("Fully return ... with your arms outstretched") |
| Flare | Overhand natural 40–75°; underhand "tucked close to your sides" ≤ 35°; wide "flare out ... rather than trying to keep them tucked" ≥ 65° | Catalog |
| Tempo | Lowering ≥ the pull ("actively resist the descent") | Catalog |

**Muscles.** Overhand and underhand (catalog): primary lats, rear delts, upper back; secondary forearms, biceps, upper traps. Wide (catalog): primary rear delts, upper back (no lat); secondary lats, biceps, forearms. Measured: highest lat and upper-back activity of the rows tested, low lumbar load, hip extensors active [2009 Fenwick]; on a Smith bar the lat, mid trap and rear delt match a suspension row, biceps higher [2013 Snarr & Esco]; pronated vs supinated changes lat activity (two-foot condition) [2016 Youdas]. The hands carry roughly 60–70% of body weight at these angles (more the flatter the body) [2021 Giancotti, trend only].

**Clipping and realism risks.** Face and nose under the bar at the top (the chest, not the face, must reach it: bar plane over the lower sternum, `mouth` stays ≥ 8 cm below/behind the bar); the rails at x ±0.62 vs the wide grip's hands at ±0.40 (fine) and the elbows at ±0.55–0.60 at the top of the wide row (tight against the 0.016 m rails: check); the body passing between the front posts (z +0.36, x ±0.80: body half-width ≈ 0.25, clear); heels sliding (contact must pivot, not slide).

**Variants.**

| slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| barbell-inverted-row | Overhand 1.2 × | 0 (bodyweight) total | `PULL_TEMPO` | — | Catalog photo 1 shows a portable rack; group key is the Smith |
| underhand-grip-barbell-inverted-row | Underhand 1.0 ×, elbows tucked | 0 | `PULL_TEMPO` | — | — |
| wide-grip-barbell-inverted-row | Overhand 1.8 ×, elbows flared | 0 | `PULL_TEMPO` | — | Wide grip ends with the upper arms near 90° abduction: watch the shoulders' rotation limits |

### Family: Smith shrugs (2 exercises; nearest existing spec: `smith-machine-shrug.ts`)

**Movement.** Base (existing): stand tall, bar hanging in front of the thighs at ≈ 0.72 m, elbows straight, `clavicle.elev` from −9…−4 at the bottom ("a little lower than where they are normally situated") to 28…34 at the top, body still. **Behind-the-back:** the lifter stands with his back to the bar, "near shoulder-width overhand grip such that your palms are facing backward" behind him; the bar hangs behind the buttocks/upper hamstrings at ≈ 0.62–0.70 m; arms straight, angled slightly back (`shoulder.elev 12–22, plane −90`, `forearm.pron +80`, `elbow 3–8`); shrug straight up; "If your buttock obstructs the upward movement of the bar ... position yourself slightly farther away". **Cheat shrug:** start in a shallow hinge, bar at mid-thigh: `hip.flex 20–30`, `knee.flex 15–25`, torso 15–25° forward, shoulders depressed (`clavicle.elev −9…−4`); "Forcefully thrust your hips forward while straightening your knees ... Simultaneously shrug your shoulders upward", ending upright (`hip.flex 0–6`, `knee 3–9`, `clavicle.elev 28–34`); lower the shoulders "in a controlled manner ... while keeping your torso upright and legs stationary", then re-hinge. The cheat shrug is a 3-stage rep: hinge-and-drive up (fast), lower the shoulders with the body upright (slow), re-hinge (quick). Two keys capture it if the lowering is upright: start = hinged + depressed, end = upright + shrugged, and the tempo's `raise` short; the re-hinge then happens during `lower` at the same time as the shoulder drop, which the catalog doesn't want. Use 3 waypoints (hinged-depressed → upright-shrugged, 0.6 s → upright-depressed, 2 s → back to hinged, 0.6 s) if waypoints are adopted; otherwise accept two keys.

**Engine notes.** As the base: `smithCarriage`, extra = bar height, `support: { kind: "standing", leans: grips on the thighs }`, load `grip hang with`, `bars`. Behind-the-back: rail plane **0.12–0.16 m behind the hip joints** (glute surface ≈ 0.11–0.13 m behind them) so the rising bar clears the buttocks; `leans` against the back of the thighs (anchor `grip_*` on `hip_*`, `within` ≈ 0.13 m behind) only if the bar actually rests there at the bottom — otherwise none. Cheat shrug: `leans` on the thighs, bar `barLead` 0.02–0.05 m in front of the thighs on every frame (the hinge carries the bar along the thighs).

**Form points.**

| Point | Form | Source |
|---|---|---|
| Grip | Overhand near shoulder width: 1.0–1.25 × (base uses "slightly outside", 1.1–1.35 ×) | Catalog |
| Elbows | ≤ 8° every frame (`elbowsStraight`) | Catalog ("keeping your elbows extended") |
| Range | Bottom `clavicle.elev` ≤ −4 (stretched), top ≥ 28 | Catalog; `hinges.md` (shrug) |
| BTB bar clear of the body | Bar ≥ 1 cm behind the buttocks/hamstrings every frame | Catalog |
| BTB body still | Hip/knee/spine change ≤ 4° | Catalog (base cue) |
| Cheat: hip drive | Hip flexion goes from ≥ 15° to ≤ 6° during the lift; knees straighten | Catalog |
| Cheat: no lean back | Shoulders not behind the hips at the top (`stackedTop`) | Catalog ("Refrain from leaning back") |
| Cheat: lowering | Body upright (hip ≤ 6°) while the shoulders lower | Catalog |
| Neck | Neutral (`checkNeutralNeck`) | Catalog |
| Tempo | BTB `hypertrophyTempo("toEnd")`; cheat: lift 0.5–0.8 s, lower 1.5–2.5 s | Catalog |

**Muscles.** Catalog (both): primary upper traps, levator scapulae; secondary forearms, upper back. Cheat adds knee, hip and trunk extension as secondary joint actions, so glutes/quads/erectors should show working at the start of the lift. No study measures either variation; [2014 Pizzari, via g03] shows the upper trap leads in shrugs at 0° and 30° abduction.

**Clipping and realism risks.** BTB: bar into the glutes and the backs of the thighs (the main risk; the catalog itself names it), hands into the buttocks, wrists bent back; the arms' shoulder extension at the bottom hitting the joint's limit. Cheat: bar sliding through the thighs during the hinge (keep `barLead` ≥ 0.02), knees into the bar when they bend.

**Variants.**

| slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| smith-machine-behind-the-back-shrug | Bar behind, rail 0.14 m behind the hips, overhand 1.1 ×, bottom bar ≈ 0.65 | 60 kg total | `hypertrophyTempo("toEnd")` | — | — |
| smith-machine-cheat-shrug | Hinge + shrug, overhand 1.1 ×, bar mid-thigh ≈ 0.60 at the start → ≈ 0.82 at the top | 100 kg total | lift 0.6 s, top 0.3, lower 2 s, re-hinge 0.5 | — | Two keys merge the re-hinge into the lowering; waypoints are the faithful version |

### Family: Smith upright row (1 exercise; nearest existing spec: `smith-machine-shrug.ts` for the stance and bar, `standing-dumbbell-lateral-raise.ts` for the arm)

**Movement.** Stand tall, near hip-width stance, overhand grip "mildly outside shoulder-width", arms straight, bar hanging in front of the thighs. "Lift the bar upward by driving your elbows upward and out to your sides ... until their elbows are near shoulder height"; "keep the rest of your body stationary"; optional slight forward lean. Start: `shoulder.elev 10–15, plane 70–85, twist +20…+40, elbow 3–8, forearm.pron 80`. Top: `shoulder.elev 80–90` (elbow at shoulder height), `plane 20–40` (elbows out, slightly forward), `twist +40…+60` (internal), `elbow.flex 100–125`, `wrist.flex +10…+30` (wrists below the elbows, flexed under the bar), `clavicle.elev +10…+20` (upward rotation and some shrug) *(unsourced estimates)*. Bar top ≈ 1.20–1.30 m (lower sternum to nipple line).

**Engine notes.** `smithCarriage`, extra = bar height; **the vertical rail plane has to sit in front of the chest**, not against the thighs: the chest front is ≈ 0.12–0.14 m ahead of the hip joints while the thigh front is ≈ 0.08 m ahead, so a bar that grazes the thighs at the bottom runs into the chest at the top. Put the rail ≈ **0.16–0.18 m in front of the hip joints**; at the bottom the arms then angle 6–10° forward and the bar hangs ≈ 0.08 m off the thighs (the catalog's angled-rail branch even says "stand with the middle of your feet under the bar to leave a bit of space"; the vertical branch says "just in front of your legs" — follow the clearance, note the conflict). `support: { kind: "standing", rail: true }`, load `grip hang with`, `bars`. Two-key.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Grip | "mildly outside shoulder-width" → 1.1–1.35 × | Catalog |
| Height | Elbows within 10 cm below to 5 cm above the shoulder joints at the top | Catalog ("elbows being near shoulder height") |
| Elbows lead | Elbow joints above the wrists at the top | Catalog ("driving your elbows upward and out") |
| Body still | Hips, knees, spine change ≤ 5°; trunk lean 0–10° held | Catalog |
| Bar off the body | Bar ≥ 1 cm from the chest/chin every frame | Catalog ("your torso can restrict the bar path") |
| Bottom | Elbows ≤ 10° | Catalog |
| Tempo | `hypertrophyTempo("toEnd")` ("actively control the descent") | Catalog |

**Muscles.** Catalog: primary side delts, upper traps (lateral deltoid, supraspinatus); secondary front delts. Measured: deltoid and trapezius activity rise and biceps fall as the grip widens from 50% to 200% biacromial [2013 McAllister] — at the catalog's ~1.2 × expect lateral delt and upper trap to lead, biceps working (elbow flexion) but below them.

**Clipping and realism risks.** Bar into the chest/chin at the top; fists into the chin; upper arm past shoulder height (internal rotation at 90° abduction is the classic impingement position — keep `shoulder.elev` ≤ 95); wrists cocking; shoulder `twist` at its limit (QA flags joints held at a limit).

**Variants.**

| slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| smith-machine-upright-row | Overhand 1.2 ×, rail 0.17 m ahead of the hips, elbows to shoulder height | 35 kg total | `hypertrophyTempo("toEnd")` | — | No photos; vertical-rail cue "just in front of your legs" collides with the chest at the top |

### Family: Smith hinges (2 exercises; nearest existing specs: `smith-machine-romanian-deadlift.ts`, `smith-machine-good-morning.ts`)

**Movement.** *Deficit RDL:* the existing Smith RDL, standing on a step: hip width, overhand ~1.1 ×, bar just in front of the legs, hinge with soft knees (9–20°) and vertical shins to the hamstrings' end range (`hip.flex` 92–98, torso 72–74°), then hips forward to a stacked top. *Wide-stance good morning:* the existing Smith good morning (bar on the upper back, hinge to ~45° of torso with knees 4–28°) with the feet "clearly outside shoulder width" and "toes moderately to mildly pointing outward": `hip.abd 15–22`, `hip.rot` (external) 15–25, knees tracking over the toes.

**Engine notes.** *Deficit RDL:* `aerobicStepMachine` under the feet (deck top 0.15); all the RDL spec's bar heights rise 0.15: top ≈ 0.87, bottom ≈ 0.46; safeties at 0.20 (bar never reaches them). The model's hinge is hamstring-limited, so the deficit doesn't make the rep deeper relative to the feet; if the passive range allows, let the bottom go to 14–18 cm below the knee (2 cm deeper than the floor RDL). `required`: soles on the step's top (`part: "aerobic-step.deck"`). *Wide GM:* base spec with `STANCE_X` 0.29–0.32 (heel centres 0.58–0.64 m apart = 1.45–1.6 ×), toe-out 25° (`plantBothFeet` angle), `RAIL_Z`/`HEEL_Z` as the base (the base already finds 45° torso the limit; a wide stance doesn't change the vertical-rail geometry). Both two-key with `hypertrophyTempo("toStart")`.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Deficit height | Step 0.15 m (catalog: < 0.10 m recommended initially, a 20 kg plate 0.038 m) | Catalog |
| Feet on the step | Every sole point ≤ 12 mm off the deck every frame | Catalog ("feet fully planted on the sturdy elevated surface") |
| RDL depth | Bar below the knees ("at least below their knees"); hip ≥ 85°, torso ≥ 65° | Catalog; `hinges.md` |
| Knees / shins | 8–32° (`softKnees`); shins within 5 cm of vertical | Catalog; `hinges.md` |
| Bar to the legs | 2–7 cm in front of the shins/thighs | Catalog ("close to one inch (2.5cm)") |
| Stance, wide GM | Heel centres ≥ 1.4 × biacromial apart; toes out 15–35° | Catalog ("clearly outside shoulder width ... toes moderately to mildly pointing outward") |
| Knees over toes | Knee within 3 cm of the foot line (`kneeOffFootLine`) | Standard; catalog (avoid caving) |
| GM depth | Torso ≥ 43° (base check) | `hinges.md` |
| Top | Stacked (`stackedTop`); bar on the back (`barStaysOnBack`) | Catalog |
| Spine, neck | `checkFlatBack`, `checkNeutralNeck` | Catalog |

**Muscles.** Catalog (both): primary hamstrings, glutes, adductors (adductor magnus anterior/posterior); secondary forearms, lower back, upper back (RDL) / lower back (GM). Measured: good morning hamstring and erector activity rise with load, hip and lumbar angles don't [2015 Vigotsky]; a wider stance raises glute max (squat data) but not adductor or hamstring EMG [2009 Paoli].

**Clipping and realism risks.** Deficit: bar into the step's front edge at the bottom (bar 0.46 m vs deck 0.15: clear) and toes past the deck's front edge (deck 0.36 m deep: keep the whole foot on it); wide GM: knees into the rails? (feet at ±0.32, rails at ±0.62: clear), feet into the posts (none on the floor), hands on the bar at the plates.

**Variants.**

| slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| smith-machine-deficit-romanian-deadlift | RDL spec on a 0.15 m aerobic step | 55 kg total | `hypertrophyTempo("toStart")` | — | Catalog support "Deadlift block / Weight plate"; step is 5–11 cm taller than those |
| wide-stance-smith-machine-good-morning | GM spec, `STANCE_X` 0.30, toe-out 25°, hip abduction 15–22° | 40 kg total | `hypertrophyTempo("toStart")` | — | Base limit of 45° torso stands |

### Family: Smith hip thrusts (2 exercises; nearest existing spec: none — `smith-machine-back-squat.ts` for a body-carried driven bar, `push-up.ts` for `planted` support)

**Movement.** Bench (knee height, 0.445 m) behind the bar, "the length of the bench parallel to the length of the bar". Sit on the floor, "the lower part of your shoulder blades against the edge of the bench", bar across the hip crease (with a pad), feet flat about shoulder width, "knees will be bent by approximately 90 degrees at the top". Rep: from the bottom (bar at the rails' bottom stop, buttocks just off the floor), drive the heels and squeeze the glutes until "a straight line from your knee through your hip to your shoulder"; ribs down (no lumbar arch); chin mildly tucked; upper back stays on the bench and pivots on its edge. Top pose: `hip.flex −5…+5` (hip in line with the trunk), `knee.flex 80–95`, shins near vertical (`ankle.dorsi` 0…+10), torso horizontal (`root.pitch ≈ −90`), `lumbar.flex −5…0`, `neck.flex +15…+30` (chin tucked toward the chest, gaze forward). Bottom pose: `hip.flex 80–100`, `knee.flex 110–130`, torso pitched ~30–40° head-up off horizontal about the bench edge (`root.pitch ≈ −55…−60`), pelvis 0.05–0.10 m above the floor *(unsourced geometry, consistent with [2021 Neto]'s hip-dominant pattern)*. Hands overhand on the bar, wider than the hips, "avoid trying to lift the bar up or push it down".
Heights: hip joint at the top ≈ 0.50–0.55 m (the trunk horizontal off the 0.445 m pad edge); bar centre on the crease ≈ 0.62–0.68 m (pelvis front ≈ 0.08–0.10 m above the hip joint + pad r 0.05); bottom: the bar on the carriage's **0.25 m stop** if the hips can reach it with the buttocks off the floor, otherwise the lowest the body allows (≈ 0.28–0.32). Single leg: the working foot at the midline-ish (x ±0.10), the free leg lifted "with a straight knee or a bent knee"; recommended bent knee (`hip.flex 80–100` on the free side at the top, `knee.flex 80–90`, foot 0.20+ m off the floor) since it stays clear of the floor at the bottom.

**Engine notes.** Bench `adjustableBenchMachine({ backAngleDeg: 0, yawDeg: 90 })` so its long axis runs along X; its pad side edge faces +Z at **z ≈ −0.40…−0.45** (the lower scapula-to-hip-crease distance at the top, ≈ 0.42 m, puts the crease under the rail plane z 0); the bench spans x −0.43…+0.95 (or mirrored) and clears the Smith's rear posts (x ±0.80, z −0.36 ± 0.04) by ~2–5 cm in z — check. The bar is **body-carried and driven**: a new `_smith.ts` helper `barOnHips(body, railZ, weight)` like `barOnBack`, seating the bar centre at `pelvisFront` + (pad radius + bar radius) along the pelvis's front normal, in the rail plane, at the extra's height. `support: { kind: "planted", rail: true, contacts: [footContact("L"), footContact("R"), { kind: "rest", anchors: ["upperBack"], normal: [0, 0.55, 0.83] }] }` (the bench edge pushes up and forward; single leg drops the free foot's contact), `passive: ["neck"]`. Load `{ anchor: "pelvisFront", share: 1, grip: "rest" }` (the bar weight on the pelvis); hands `holdGrasp` the bar through `ctx.live` (body-carried bar, as the back squat) with no load share. Required: soles on the floor; `upperBack` on `adjustable-bench.back_pad`/`seat_pad` (`allowSlide: true`, the back rolls on the edge). **Needs the `prop-bar-pad`** (see Equipment); without it, the bar sits 2 cm off the skin. Two-key rep, `hypertrophyTempo("toEnd")` with a 0.4–1 s top squeeze ("you can hold the full glute squeeze at the top for a moment").

**Form points.**

| Point | Form | Source |
|---|---|---|
| Lockout | Knee, hip and shoulder joints within 4 cm of one line (≈ ±5° hip) at the top | Catalog |
| Knee at top | 80–100° | Catalog ("approximately 90 degrees at the top") |
| No arch | `lumbar.flex` ≥ −8° at the top (ribs down) | Catalog ("avoid arching your lower back excessively") |
| Upper back on bench | `upperBack` ≤ 3 cm off the pad edge every frame | Catalog |
| Feet | Soles planted every frame | Catalog |
| Bar on the crease | Bar centre within 4 cm of the hip crease (`pelvisFront`) every frame | Catalog ("bar is on the crease of your hips") |
| Depth | Bar at the rails' bottom (≤ 0.27 m) or hip ≥ 75° at the bottom | Catalog ("tap the bar lightly against the bottom of the machine") |
| Chin | `neck.flex` ≥ +10 (mildly tucked) every frame | Catalog |
| Single leg: pelvis level | Pelvic tilt ≤ 4° every frame | Catalog ("keep your right and left hip bones level") |
| Single leg: free foot | Free foot ≥ 5 cm off the floor every frame | Catalog |
| Tempo | Lowering ≥ the lift ("avoid simply letting gravity pull the bar down abruptly") | Catalog |

**Muscles.** Catalog: primary glute max (upper and lower); joint actions hip extension (primary), knee extension (secondary); the description adds "training your quads to a lesser degree". Measured: hip thrust glute max mean 69.5% vs 29.4% MVIC in the squat, biceps femoris higher, vastus lateralis alike [2015 Contreras]; hip extensor moment dominates, knee and ankle small [2021 Neto]; foot position shifts the pattern [2020 Collazo García]. Expect glutes ≫ hamstrings > quads.

**Clipping and realism risks.** Bar into the belly or groin (keep it on the crease); the back sinking through the bench edge (a sharp 0.07 m pad edge: the contact must sit on the edge, `allowSlide`); the head hitting the bench's far side when the torso pitches up at the bottom; hands on the bar into the thighs; the bench clipping the rear posts; buttocks into the floor at the bottom; the free leg's foot into the floor (single leg); plates/bar ends near the knees (bar ends at x ±0.575).

**Variants.**

| slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| smith-machine-hip-thrust | Feet shoulder width (heel centres 0.36–0.40 m), toes 0–20° out, hands ~1.6 × | 100 kg total | `hypertrophyTempo("toEnd", 0.8)` | — | Bar pad prop missing; first `planted` spec with a back-on-edge contact |
| single-leg-smith-machine-hip-thrust | Left foot under the left hip (x ≈ +0.08), right leg lifted bent (hip 80–100, knee 80–90) | 40 kg total | `hypertrophyTempo("toEnd", 0.8)` | Left works; right leg held up, foot ≥ 5 cm off the floor | The catalog lets either free-leg shape; bent chosen for clearance |

### Family: Smith calf raises (2 exercises; nearest existing specs: `standing-dumbbell-calf-raise.ts` for the feet and ankle range, `smith-machine-back-squat.ts` for the bar on the back)

**Movement.** Bar on the upper back (high-bar, as the back squat: `ARM` hints of `smith-machine-back-squat.ts`, grip ±0.39), standing straight: knees 0–5°, hips 0–5°, trunk upright and still. *On the ground:* "Raise your heels into the air through the available range of motion of your ankles while keeping your knees straight and your trunk upright", lower to "tap the ground lightly with your heels". `ankle.dorsi` 0…+6 at the bottom → −36…−42 at the top (the dumbbell spec's range), bar rise ≈ 0.09–0.11 m (heel-to-ball ≈ 0.19 m × sin 30–40°) *(geometry)*. Stance "approximately a shoulder-width stance": `STANCE_X` 0.17–0.20. *On a step:* "balls of your feet close to its back edge", hip-width, toes straight; lower the heels "as far as you can below the balls of your feet" — `ankle.dorsi` +15…+25 with the knee straight (the gastrocnemius limits it) → top −36…−42; bar rise ≈ 0.15–0.18 m.

**Engine notes.** `smithCarriage` with `barOnBack` (extra = bar height ≈ 1.44 m at the bottom, + the rise), `support: { kind: "standing", rail: true, contacts: [...] }` with the balls of the feet as the contacts at the top (AUTHORING: "the balls of the feet in a calf raise"). Ground: `plantFootOnToeBreak` per foot as the dumbbell calf raise (heels lift, balls stay). Step: `aerobicStepMachine` with **its rear edge under the rail plane** (catalog: "with its rear edge centered under the bar"): deck centre z ≈ +0.18; `plantFootOnEdge` with the balls 2–4 cm in from the edge, heels hanging behind; `required` balls on `aerobic-step.deck`. The traps sit over the balls of the feet, so no `leanOnRails`. Two-key, `hypertrophyTempo("toEnd")`; on the step add a 0.4 s stretch at the bottom ("avoid quickly dropping down and trying to bounce").

**Form points.**

| Point | Form | Source |
|---|---|---|
| Knees straight | ≤ 6° every frame | Catalog |
| Trunk upright | Lean ≤ 8°, spine still | Catalog |
| Top | Plantarflexion ≥ 30° (`ankle.dorsi` ≤ −30); ankle joints rise ≥ 7 cm (ground) / ≥ 12 cm (step) | Catalog ("through the available range of motion of your ankles"); dumbbell spec |
| Bottom, ground | Heels ≤ 1 cm off the floor ("tap the ground lightly") | Catalog |
| Bottom, step | Heels below the balls: `ankle.dorsi` ≥ +12 | Catalog ("lower your heels as far as you can below the balls of your feet") |
| Balls planted | Balls of the feet don't slide (step: stay on the deck, ≤ 2 cm off its edge line) | Catalog |
| Bar on back | ≤ 8 mm off the traps every frame | Catalog |
| Stance | Ground: foot centres 0.34–0.44 m apart; step: 0.20–0.28 m, toes straight (≤ 10°) | Catalog |

**Muscles.** Catalog (both): primary calves (medial and lateral gastrocnemius, soleus); step lists them plus plantaris as stretched. Measured: with the knee straight the medial gastrocnemius is most active and the soleus is targeted best with the knee bent [2002 Kennedy; 2012 Hébert-Losier]; gastrocnemius ≈ 45% of plantarflexion torque with the knee extended. Expect gastrocnemius ≥ soleus; quads and hip muscles quiet.

**Clipping and realism risks.** Heels into the step's edge (the step's rear edge under the arch: heels must hang behind it, ≥ 1 cm clear of the deck at the bottom); toes past the deck's front (deck 0.36 m deep, feet 0.26 m: put the balls 0.03 m in from the rear edge); the bar riding up the neck as the body rises (keep `barStaysOnBack`); hands/elbows into the rails (hands ±0.39).

**Variants.**

| slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| standing-on-ground-smith-machine-calf-raise | Floor, `STANCE_X` 0.18, toes 0–12° out | 80 kg total | `hypertrophyTempo("toEnd")` | — | Catalog support list ("Bumper plate") is for the step version; ground variant uses none |
| standing-on-step-smith-machine-calf-raise | 0.15 m step, rear edge under the bar, `STANCE_X` 0.12, toes straight, bottom dorsiflexion +15…+25 | 70 kg total | `hypertrophyTempo("toEnd", 0.4)` + 0.4 s at the stretch | — | No photos |

### Family: Smith squats (2 exercises; nearest existing spec: `smith-machine-back-squat.ts`)

**Movement.** *Pause squat:* the back squat (high bar on the traps, grip "somewhat wider than shoulder-width", heels "slightly in front of the bar", feet near shoulder width with toes "somewhat out", hips and knees break together, depth to the mobility limit with a flat back and heels down), plus "Once you reach the bottom of your squat, pause in that position, remaining completely stationary for a brief period (e.g., about two seconds) while staying tight". Bottom pose as the base spec (bar 0.98 m, `knee.flex` ≈ 110–125, `hip.flex` ≈ 100–115). *Front squat:* bar "on the front of your shoulders just in front of the base of your neck ... resting on your front delts ... and the outer portions of your collarbones"; "lift your elbows up until your upper arms are parallel to the ground ... The bony prominence on the back of each elbow should now be pointing straight forward"; "Position your heels approximately under the bar with your feet near shoulder-width apart, and your toes pointing mildly out"; squat "while keeping your chest and elbows up"; torso "mostly upright", leaning "mildly forward". Arms (cross-arm grip): `shoulder.elev 85–95, plane 85–100` (forward), `twist` −10…+10, `elbow.flex 135–150`, `clavicle.prot +5…+15`; the hand of each arm rests on top of the bar over the opposite shoulder, palm down, `wrist.flex` 0…+20. Trunk: torso 10–20° forward at the top, **20–35° at the bottom** (a front squat is more upright than the back squat's ≈ 35–45° [2015 Yavuz; 2009 Gullett]); `knee.flex` 110–130 at the bottom, `hip.flex` 90–105, `ankle.dorsi` +25…+33 (more knee travel than the back squat). Bar height: the `frontRack` anchors sit 0.265 m above the thoracic origin, 0.095 in front of it — at the 80 kg rig's standing height that puts the bar centre ≈ 1.38–1.42 m at the top and ≈ 0.95–1.02 m at the bottom *(estimate; read it from the rig)*.

**Engine notes.** *Pause squat:* the back-squat spec with `hypertrophyTempo("toEnd", 2)` (a 2 s `bottom` hold) and a bottom-stillness check (joints change ≤ 2° across the pause); `secondary` gains `upper_back`. Cheapest of the group: one constant and one check. *Front squat:* needs a new `_smith.ts` helper **`seatOnFrontRack(body, railZ)`** like `seatOnBack`: bar centre at the midpoint of `frontRack_L`/`frontRack_R` plus `BAR_SEAT` along the thorax's forward-up normal, in the rail plane; `barOnFrontRack` / `barStaysOnFrontRack` checks; `support: { kind: "standing", rail: true }`; load `{ anchor: "frontRack_L"/"frontRack_R", share: 0.5, grip: "rest" }`. Rail plane over the midfoot-to-heel: heels at z ≈ −0.02…+0.03 relative to the bar ("heels approximately under the bar"), with the catalog's note that "the middle of your feet a bit in front of the bar" helps depth. Hands: `holdGrasp` the bar with `orient: false`, hands crossed — the left hand at x ≈ −0.15 (over the right shoulder), right at +0.15, with forearms crossing in front of the throat; the arms must not interpenetrate (QA self-collision) — put one forearm 2–3 cm above the other. **Clean grip is not buildable**: hands slightly outside the shoulders with the bar on the delts needs ≈ 80–90° of wrist extension, and the rig's `wrist.flex` stops at −70 (it would hold the wrists at the limit and still miss the bar by 3–5 cm). The cross-arm grip is a catalog option, so pick it.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Pause | Bottom held ≥ 1.5 s, joints change ≤ 2° | Catalog ("about two seconds ... completely stationary") |
| Depth | Thighs near parallel or deeper: hip joint no more than 5 cm above the knee joint at the bottom | Catalog ("at least until their thighs are close to being parallel"); `squats.md` |
| Heels | Soles planted every frame | Catalog |
| Knees track toes | Knee within 3 cm of the foot line (`kneeOffFootLine`) | Catalog ("aligned with the second toe ... or the third toe") |
| Flat back | `checkFlatBack` | Catalog |
| Front: elbows up | Upper arms within 15° of horizontal every frame | Catalog ("avoid dropping your elbows") |
| Front: upright | Torso ≤ 35° forward at the bottom; ≤ the back squat's at the same depth | Catalog ("maintain a mostly upright torso"); [2009 Gullett] |
| Front: bar on the shelf | Bar centre ≤ 1 cm off the front delts every frame, not into the throat (≥ 2 cm from the neck surface) | Catalog |
| Back: bar on back | `barStaysOnBack` | Catalog |
| Stance | Heel centres 0.34–0.44 m apart; toes out 10–30° | Catalog |
| Tempo | Lowering ≥ 1.5 s (`checkControlledLowering`) | Catalog ("in a controlled manner") |

**Muscles.** Catalog (both): primary glutes, quads, adductors; secondary upper back (pause) / lower back and upper back (front). Measured: front and back squats give similar quad and hamstring EMG, with lower compressive knee force and less trunk lean in the front squat [2009 Gullett]; the front squat had similar or higher quad and lower erector demand at a lighter load [2015 Yavuz]. Expect quads ≥ glutes in the front squat; for the pause squat, the same mix as the back squat (sticking-region demand rises after the pause, but no EMG source states a shift).

**Clipping and realism risks.** Front: bar into the throat or chin, forearms crossing through each other, elbows into the knees at the bottom (elbows sit in front of the knees: keep ≥ 4 cm), hands off the bar, wrists bent back; the bar riding up onto the neck as the trunk leans. Pause: the hold sitting on joint limits (QA flags held limits; the pause makes any limit-holding visible for 2 s).

**Variants.**

| slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| smith-machine-pause-squat | Back-squat spec + 2 s bottom pause | 50 kg total | `hypertrophyTempo("toEnd", 2)` → bottom 2 s | — | — |
| smith-machine-front-squat | Cross-arm grip, bar on `frontRack`, heels under the bar, stance 0.38 m, toes 15° out | 50 kg total | `hypertrophyTempo("toEnd")` | — | Clean grip impossible (wrist −70 limit); needs `seatOnFrontRack` helper |

### Family: Bar-on-back split stances and lunges (5 exercises; nearest existing specs: `smith-machine-split-squat.ts`, `dumbbell-bulgarian-split-squat.ts`)

**Movement.** All five: bar on the upper back as the back squat (grip "somewhat wider/outside shoulder-width"), feet hip width apart side to side ("Strive to step backward in a straight line"), torso upright, hips level ("imagine that you have a basin of water filled to the brim on top of your hip bones"), knees over the feet, front sole fully planted, rear foot on its forefoot ("ball of your foot and bottom of your toes"), descend "until you are able to tap the ground gently with the kneecap of your rear leg" (holds: "just barely above the ground"), "your front leg's thigh should be close to parallel to the ground". Bottom pose (front leg L): front `hip.flex 85–100`, `knee.flex 95–110`, `ankle.dorsi +15…+25`; rear `hip.flex −10…+5`, `knee.flex 95–115`, `ankle.dorsi +25…+35` (toes extended); trunk lean 0–12°.
- *Smith BSS:* rear foot's laces on a support "near knee height ... behind the Smith machine's bar at a distance that is about twice the length of your feet" (stand with midfeet under the bar, step back toe-behind-heel twice). Rear knee more flexed at the bottom (`knee.flex` 110–125) and rear hip extended 5–15°.
- *FFE split squat and hold:* front foot fully on a step "near four inches (10cm) high" placed "far enough in front of the bar that you can keep your torso fairly upright"; "a fairly long step backward" with the other foot.
- *Lunge:* alternating reverse lunge: "step backward with the other leg ... lower ... Reverse the movement by progressively extending (straightening) your knees as you step forward with your rear leg ... with your feet symmetrically hip width apart and your torso fully upright", then the other side.
- *Lunge hold:* step back, descend, hold "completely stationary with your rear knee hovering", step forward.

**Engine notes.** Base on `smith-machine-split-squat.ts` (`smithCarriage`, `barOnBack`, `stance: "staggered"`, `feet` front + rear-ball contacts). Known issue in that spec: its front-foot share runs 52–55 %; the free-weight BSS gets ≥ 0.70 by moving the trunk over the front foot. Under a vertical Smith bar the bar (and the trunk carrying it) can't drift forward, so put the **rail plane over the front foot's midfoot-to-heel**, 0.05–0.10 m behind the front ankle, and let the rear foot reach back further: that lifts the share toward 65–70 % [2020 Helme found ≈ 70 % front in the BSS].
- *Smith BSS:* rear support. The catalog's Smith-BSS list is "Split squat roller stand | Flat bench | Plyometric box | Aerobic step"; the dumbbell BSS found that from a 45 cm bench "the rear kneecap only reaches the floor with that knee folded to its limit or the front knee past 140°" and chose the aerobic step. Use **`aerobicStepMachine`** (deck 0.15) behind the bar, front edge ≈ 0.50–0.55 m behind the rail plane (two foot lengths from the midfoot under the bar); rear `restOnPlane` toesTop as the dumbbell spec (`FOREFOOT_IN` 0.08). It reads lower than "knee height" — flag. Rear-foot contact: `{ kind: "rest", anchors: ["forefootTop_R"] }`.
- *FFE:* `aerobicStepMachine` under the front foot, deck centre ≈ 0.10–0.15 m in front of the rail plane (front heel ≈ 0.05–0.08 m in front of the bar line), `plantFootFlat` on the deck; rear ball ≈ 0.75–0.85 m behind the front heel. Step 0.15 vs the catalog's 0.10 (no 10 cm step exists; a 20 kg plate is 0.038 — too low, and plates are visual-only).
- *Holds:* `isometric: true` at the bottom pose with the kneecap 2–4 cm above the floor; the hold is the exercise, so a two-key rep with a long bottom hold is the fallback (`hold` of ≥ 3 s) — see "Not feasible as a two-pose rep".
- *Lunge:* the stepping is the movement: needs `waypoints` (stand → back foot lifted and travelling → rear ball lands → bottom → rise and step forward → stand) and then the mirror side. A two-pose rep (split stance top ↔ bottom) shows a split squat, not a lunge.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Depth | Rear `kneeFront` ≤ 3 cm off the floor at the bottom (holds: 1–5 cm, not touching) | Catalog |
| Front thigh | Hip joint within 8 cm above the knee joint at the bottom | Catalog ("close to parallel") |
| Front foot flat | Front sole ≤ 12 mm off the floor/deck every frame | Catalog ("the entirety (heel, inside of forefoot, and outside of forefoot)") |
| Rear forefoot | Rear ball on the floor (BSS: laces on the support) every frame | Catalog |
| Hips level | Pelvic tilt ≤ 5° every frame | Catalog ("basin of water") |
| Knees track | Front knee within 3 cm of its foot line; rear knee within 4 cm of its ankle in x | Catalog |
| Stance width | Foot centres 0.16–0.26 m apart in x | Catalog ("hip-width apart ... straight line") |
| Trunk | Lean ≤ 15° at the bottom | Catalog ("torso upright") |
| Weight on the front foot | Front share ≥ 65 % at the bottom | [2020 Helme]; dumbbell BSS spec |
| Bar on back | `barStaysOnBack` | Catalog |
| Hold stillness | Joints change ≤ 2° over the hold | Catalog ("completely stationary") |
| Lunge return | Feet hip width and symmetric at the top, torso fully upright | Catalog |

**Muscles.** Catalog (all five): primary glutes, quads, adductors; none secondary. Measured: front (stance) leg carries most of the work; the BSS front-leg share ≈ 70 %, quads and glutes dominant [2020 Helme]; a longer step and more trunk lean shift effort toward the glutes and hamstrings and away from the quads [PMC4641539; ISBS 2016]; front-foot elevation increases range at the hip and glute demand [2008 Farrokhi on the lunge trunk; inference for FFE].

**Clipping and realism risks.** Rear knee into the floor (tap, don't sink: ≤ 1 cm penetration); the rear toes curling through the floor; the rear foot sliding through the step's edge (BSS); the front heel off the step's edge (FFE: the deck is 0.36 m deep; keep the whole sole on it); the bar's fixed vertical path forcing the trunk forward when the feet are mis-placed relative to the rail (the catalog itself says the step can't go under the bar for this reason); feet into the rail-post bases (none on the floor here); the lunge's swinging foot through the floor.

**Variants.**

| slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| smith-machine-bulgarian-split-squat | Rear laces on a 0.15 m aerobic step 0.50–0.55 m behind the rail; front L | 40 kg total | `hypertrophyTempo("toEnd")` | Left front; rear R | Catalog wants "near knee height"; the dumbbell BSS found 45 cm can't reach the tap |
| smith-machine-front-foot-elevated-split-squat | Front L flat on a 0.15 m step ≈ 0.10 m ahead of the rail; rear ball ≈ 0.8 m back | 40 kg total | `hypertrophyTempo("toEnd")` | Left front | Step 0.15 vs catalog 0.10 |
| smith-machine-front-foot-elevated-split-squat-hold | As FFE; bottom held, kneecap 1–5 cm off the floor | 40 kg total | `isometric: true`, ≥ 20 s shown as a short hold loop | Left front | `isometric` unused by any spec yet |
| smith-machine-lunge | Alternating reverse lunge, step ≈ 0.75–0.85 m back | 40 kg total | Per side: step back + lower 1.5 s, bottom 0.2, rise + step forward 1.2 s | Alternating | Needs `waypoints` (unused yet); two-pose rep would show a split squat |
| smith-machine-lunge-hold | Split stance on the floor, bottom held | 40 kg total | `isometric: true` | Left front | `isometric` unused; the step back/forward is setup, not the hold |

### Family: Single-leg Smith squat (1 exercise; no catalog instructions; nearest existing spec: `smith-machine-back-squat.ts`)

**Movement.** *(No catalog instructions; web sources only — Bodybuilding.com, RitFit, Fitwill; weak.)* Bar on the upper back as the back squat; stand on one leg with the working foot ≈ 0.25–0.35 m **in front of** the rail plane (so the vertical bar path leaves the knee room and the shin stays fairly upright), the other leg held off the floor in front of the body (knee bent, `hip.flex 40–60`, `knee.flex 60–90`) — a "skater"/"Smith pistol-lite" shape; the hands keep the bar on the back. Squat down on the working leg to `knee.flex 90–100`, `hip.flex 85–100`, torso leaning back against the bar line ~10–20° forward, `ankle.dorsi +10…+20` (the foot far in front keeps the shin near vertical, like a Smith "hack squat"); drive up. Working-side pelvis level, knee over the second/third toe. Bar ≈ 1.44 m top → ≈ 1.02–1.08 m bottom *(geometry estimate)*.

**Engine notes.** `smithCarriage`, `barOnBack`, `leanOnRails: true` (the lifter leans back into the bar as in the base, which is what makes a single-leg Smith squat stable), `support: { kind: "standing", rail: true, feet: ["L"] }`; load on the back. The free (right) leg as a pose hint held through both keys with a `keepAbove` on its foot (≥ 0.10 m above the floor every frame). Needs the solver to balance on one foot with the bar taking the slack — the `leanOnRails` path already lets the trunk rest on the bar line. Two-key, `hypertrophyTempo("toEnd")`.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Free foot | ≥ 10 cm off the floor every frame | Web (unsourced in the catalog) |
| Working foot | Sole planted every frame | Web; standard |
| Depth | Working knee ≥ 85° at the bottom | Web ("thigh parallel"); unsourced numbers |
| Knee tracks | Working knee within 3 cm of its foot line | Standard squat cue |
| Pelvis level | ≤ 6° tilt | Standard single-leg cue |
| Bar on back | `barStaysOnBack` | Base spec |

**Muscles.** Catalog: primary glutes, quads, adductors; secondary abductors; joint actions knee and hip extension, hip abduction (secondary — the stance-side glute med stabilises the pelvis). No study measures this exercise; single-leg squats show high glute med and glute max activity [2015 Schellenberg; inference].

**Clipping and realism risks.** Free foot into the floor at the bottom (the hip drops ~0.4 m), the free leg into the working thigh, the working knee into the bar's travel (the foot is in front: clear), the body tipping sideways without a second foot (pelvis tilt), hands off the bar.

**Variants.**

| slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| single-leg-smith-machine-squat | Left foot 0.30 m ahead of the rail, right leg held forward, bent | 30 kg total | `hypertrophyTempo("toEnd")` | Left works; right held up | No catalog instructions; free-leg shape and foot placement from weak web sources |

### Family: Free-weight Bulgarian split squats (6 exercises; nearest existing spec: `dumbbell-bulgarian-split-squat.ts`)

**Movement.** As the dumbbell BSS: stand "with the back of your legs against the edge of the sturdy elevated object", step forward toe-behind-heel twice (two foot lengths; two and a half also fine), "placing the top surface (on the side of your shoe laces) of your rear foot on top of the elevated surface with that side's knee bent", torso "fairly upright", hips level, descend "until you are able to tap the ground gently with the kneecap of your rear leg", rise. The rear support the catalog prefers is "a padded cylindrical object positioned near knee height ... A Smith machine bar with a squat/hip thrust pad on it"; it lists the aerobic step and Smith machine among the options. What differs is the load:
- *Goblet:* kettlebell "right next to your chest with bent elbows, as your upper arms are slightly in front of your sides", held by the horns (or a dumbbell cupped by its top end). Arms: `shoulder.elev 25–40, plane 80–95`, `elbow.flex 125–140`, `forearm.pron` 0 (palms in), bell against the sternum.
- *Kettlebell:* one kettlebell in each hand at the sides, arms straight (as the dumbbell BSS).
- *Offset dumbbell / kettlebell:* one weight held at the side on the **rear-leg side** ("your front foot (which will be on the side not holding the weight)"); trunk stays upright, no side lean toward the weight.
- *Pause dumbbell:* dumbbells at the sides; descend "until your rear leg's kneecap is just barely above the ground", "pause ... completely stationary ... (e.g., about two seconds)".
- *Bodyweight:* no load; hands on the hips or the chest (the catalog doesn't place them; on the hips reads as "bodyweight" best).

**Engine notes.** Reuse the dumbbell BSS whole: aerobic step as the rear support (`STEP_EDGE_Z` −0.78, `FOREFOOT_IN` 0.08, `restOnPlane` toesTop), `frontShare` ≥ 0.66 check, `rearKneeOffFoot`, knee-tap check. **Rear support:** the brief's family placement suggests the Smith bar as the support. A locked Smith bar is an option, but (a) the bar pad prop doesn't exist and a bare 2.9 cm bar under the laces looks wrong, (b) at knee height (0.45–0.50) it hits the same "rear kneecap can't reach the floor" failure as the bench, and (c) a bar low enough (centre ≤ 0.30–0.33) works only with a pad. Default every variant to the **aerobic step**; offer the locked bar once `prop-bar-pad` exists, centre ≈ 0.30 m, pad top ≈ 0.36, rail plane ≈ 0.70–0.75 m behind the front heel. Per variant:
- Goblet: load anchors `grip_L`/`grip_R` share 0.5 each, grip `hold`; the kettlebell prop at the sternum (`kettlebellProp` if it exists; else the dumbbell prop held vertical by its top end — the dumbbell alternative the catalog describes).
- Kettlebell: as dumbbell BSS with kettlebell props.
- Offset: one prop in the right hand (rear leg R), load `{ anchor: "grip_R", share: 1, grip: "hang" }`; left arm relaxed at the side; check the trunk's side lean ≤ 5°.
- Pause: dumbbell BSS + `hypertrophyTempo("toEnd", 2)` and kneecap 1–5 cm above the floor (not tapping).
- Bodyweight: no loads; hands on the iliac crests (`grip_*` within 4 cm of the pelvis sides) via hints.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Rear foot | Laces on the support every frame | Catalog |
| Depth | Rear kneecap ≤ 3 cm off the floor (pause: 1–5 cm, no contact) | Catalog |
| Front foot flat | Sole ≤ 12 mm off the floor every frame | Catalog |
| Front share | ≥ 65 % at the bottom | [2020 Helme]; dumbbell spec |
| Hips level | Pelvic tilt ≤ 5° | Catalog |
| Knees track | Front knee within 3 cm of its foot line | Catalog |
| Trunk | "fairly upright": lean ≤ 25° at the bottom (BSS normally leans more than a split squat) | Catalog |
| Goblet: bell at the chest | Bell ≤ 4 cm from the sternum, elbows below it, every frame | Catalog |
| Offset: no side lean | Trunk lateral tilt ≤ 5° | Catalog (implied by "upright"); offset loading's point is anti-lateral-flexion |
| Pause | ≥ 1.5 s at the bottom, joints change ≤ 2° | Catalog |
| Weights hang | Arms straight and vertical within 10° (KB, offset, pause) | Catalog |

**Muscles.** Catalog: primary glutes, quads, adductors; secondary none (goblet, kettlebell, pause, bodyweight) / forearms and abductors (offset: the contralateral load raises stance-side glute med demand). Measured: front leg ≈ 70 % of the work, quads and glute max dominant, rear-leg rectus femoris stretched [2020 Helme]; contralateral (offset) loading increases stance-side glute med activity in single-leg work [inference from step-up and lunge studies; no BSS-specific EMG found].

**Clipping and realism risks.** As the dumbbell BSS: rear instep through the step's edge, rear knee through the floor, dumbbells into the thighs (clear 0.20–0.22 m); goblet: bell into the chest and elbows into the front thigh at the bottom (the front thigh rises toward the elbows: keep ≥ 3 cm); offset: the single weight into the rear thigh, trunk leaning to the loaded side; bodyweight: hands sinking into the hips.

**Variants.**

| slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| goblet-bulgarian-split-squat | Kettlebell at the chest by the horns | 24 kg total | `hypertrophyTempo("toEnd")` | Left front | Catalog prefers a padded cylinder at knee height; the step is the proven support |
| kettlebell-bulgarian-split-squat | Kettlebell in each hand at the sides | 16 kg perSide | `hypertrophyTempo("toEnd")` | Left front | Same support note |
| offset-dumbbell-bulgarian-split-squat | One dumbbell in the right hand (rear-leg side), front L | 24 kg total | `hypertrophyTempo("toEnd")` | Left front; load right | — |
| offset-kettlebell-bulgarian-split-squat | One kettlebell in the right hand, front L | 24 kg total | `hypertrophyTempo("toEnd")` | Left front; load right | — |
| pause-dumbbell-bulgarian-split-squat | Dumbbells at the sides, kneecap stops 1–5 cm off the floor | 14 kg perSide | `hypertrophyTempo("toEnd", 2)` | Left front | — |
| bodyweight-bulgarian-split-squat | No load, hands on the hips | 0 kg | `hypertrophyTempo("toEnd")` | Left front | Hand position not in the catalog |

## Not feasible as a two-pose rep

| slug | Why | Recommendation |
|---|---|---|
| smith-machine-lunge | The step back and the step forward are the exercise; two keys show a split squat. | Build with `waypoints` (stand → rear foot lifted and travelling back → ball lands → bottom → rise and step forward → stand), one side per cycle, the mirror for the other. `waypoints` is untested by any spec, so it ships as the first; otherwise leave it out rather than ship a split squat under the lunge name. |
| smith-machine-front-foot-elevated-split-squat-hold | Isometric: held "for your target duration". | `isometric: true` at the bottom (kneecap 1–5 cm off the floor). Untested mode. Fallback: two keys with a long `bottom` hold — misleading, since it shows a rep. |
| smith-machine-lunge-hold | Isometric. | As above. |
| smith-machine-pendlay-row | Feasible, but the dead stop on the floor (bar resting, grip reset each rep) can't be expressed: the carriage's 0.25 m stop stands in for the floor. | Two keys with a fast `raise` and a short `bottom`; note the gap. |
| smith-machine-cheat-shrug | Feasible as two keys, but the lowering is upright and the re-hinge follows it. | Two keys accepted; three waypoints if they're adopted for the lunge. |
| incline-chest-supported-smith-machine-kelso-shrug, incline-chest-supported-smith-machine-row | Feasible, but without catalog instructions; bench angle, rail offset and grip are from weak web sources. | Build after the owner confirms the setup, or leave out. |
| single-leg-smith-machine-squat | Feasible, but without catalog instructions; the free-leg shape is a guess. | Build with the forward bent free leg, or leave out. |

## Engine gaps (summary)

- **`prop-bar-pad`** (hip thrusts; free-weight BSS on a locked bar): a 0.40 m × r 0.045–0.05 pad on the carriage.
- **Body-carried bar helpers:** `barOnHips` (hip thrusts), `seatOnFrontRack` (front squat; the `frontRack_L/R` anchors exist in `src/body.ts`).
- **Locked bar as a handhold** (inverted rows): static carriage height and `hold` contacts, both unused so far.
- **`isometric: true`** and **`waypoints`**: unused by any spec; the holds and the lunge depend on them.
- **Front rack clean grip**: blocked by the `wrist.flex` −70 limit; use cross-arm.
- **Step height**: the only step is 0.15 m; the catalog's FFE and deficit steps are 0.04–0.10 m; plates are visual-only.
- **Pendlay dead stop** on the floor.
- **Angled rails**: not modelled; every family assumes vertical rails (the catalog says vertical rails don't care which way you face).
- **Decline station**: its own uprights and J-hooks sit inside the Smith frame; check for clashes.
- **Back-squat-based split stances** run a 52–55 % front share in the existing spec; the rail plane needs to move over the front foot.

## Coverage check

| # | slug | family |
|---|---|---|
| 1 | close-grip-smith-machine-bench-press | Smith bench presses |
| 2 | wide-grip-smith-machine-bench-press | Smith bench presses |
| 3 | pause-smith-machine-bench-press | Smith bench presses |
| 4 | feet-up-smith-machine-bench-press | Smith bench presses |
| 5 | low-incline-smith-machine-press | Smith bench presses |
| 6 | 45-deg-incline-smith-machine-press | Smith bench presses |
| 7 | high-incline-smith-machine-press | Smith bench presses |
| 8 | decline-smith-machine-press | Smith bench presses |
| 9 | smith-machine-jm-press | JM press |
| 10 | smith-machine-row | Bent-over Smith rows |
| 11 | underhand-grip-smith-machine-row | Bent-over Smith rows |
| 12 | smith-machine-deficit-row | Bent-over Smith rows |
| 13 | underhand-grip-smith-machine-deficit-row | Bent-over Smith rows |
| 14 | smith-machine-pendlay-row | Bent-over Smith rows |
| 15 | incline-chest-supported-smith-machine-row | Incline chest-supported Smith pulls |
| 16 | incline-chest-supported-smith-machine-kelso-shrug | Incline chest-supported Smith pulls |
| 17 | barbell-inverted-row | Inverted rows on a locked Smith bar |
| 18 | underhand-grip-barbell-inverted-row | Inverted rows on a locked Smith bar |
| 19 | wide-grip-barbell-inverted-row | Inverted rows on a locked Smith bar |
| 20 | smith-machine-behind-the-back-shrug | Smith shrugs |
| 21 | smith-machine-cheat-shrug | Smith shrugs |
| 22 | smith-machine-upright-row | Smith upright row |
| 23 | smith-machine-deficit-romanian-deadlift | Smith hinges |
| 24 | wide-stance-smith-machine-good-morning | Smith hinges |
| 25 | smith-machine-hip-thrust | Smith hip thrusts |
| 26 | single-leg-smith-machine-hip-thrust | Smith hip thrusts |
| 27 | standing-on-ground-smith-machine-calf-raise | Smith calf raises |
| 28 | standing-on-step-smith-machine-calf-raise | Smith calf raises |
| 29 | smith-machine-front-squat | Smith squats |
| 30 | smith-machine-pause-squat | Smith squats |
| 31 | smith-machine-bulgarian-split-squat | Bar-on-back split stances and lunges |
| 32 | smith-machine-front-foot-elevated-split-squat | Bar-on-back split stances and lunges |
| 33 | smith-machine-front-foot-elevated-split-squat-hold | Bar-on-back split stances and lunges |
| 34 | smith-machine-lunge | Bar-on-back split stances and lunges |
| 35 | smith-machine-lunge-hold | Bar-on-back split stances and lunges |
| 36 | single-leg-smith-machine-squat | Single-leg Smith squat |
| 37 | goblet-bulgarian-split-squat | Free-weight Bulgarian split squats |
| 38 | kettlebell-bulgarian-split-squat | Free-weight Bulgarian split squats |
| 39 | offset-dumbbell-bulgarian-split-squat | Free-weight Bulgarian split squats |
| 40 | offset-kettlebell-bulgarian-split-squat | Free-weight Bulgarian split squats |
| 41 | pause-dumbbell-bulgarian-split-squat | Free-weight Bulgarian split squats |
| 42 | bodyweight-bulgarian-split-squat | Free-weight Bulgarian split squats |
