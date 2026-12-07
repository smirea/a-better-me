# Barbell bench work: bench + rack presses, Olympic incline bench, decline bench

38 exercises in 9 families. Most of the group (25) are barbell presses that differ from the built `barbell-bench-press.ts` only in settings: grip width, bench angle, where the bar touches, a pause or a dead stop on the safeties, and tempo. They should come from one shared builder (`_barbell-press.ts`, a generalisation of `barbell-bench-press.ts`). The rest are three decline dumbbell presses (the `_dumbbell-press.ts` builder on the decline bench), six decline crunches and sit-ups (new: trunk flexion with the shins held by the decline bench's rollers), two seated barbell overhead presses, the JM press (a triceps hybrid with its own path), and a barbell Bulgarian split squat (the dumbbell rep's builder with a bar on the back). Every machine the group needs is modelled, so nothing is blocked on new equipment. What is hard: (1) the Olympic incline bench as modelled puts its uprights where the bar has to travel and its J-hooks on the far side of them, so the 45° presses should use the adjustable bench in the power rack, which is what all their reference photos show; (2) the decline bench holds the upper shins between two rollers, where the catalog says the front of the ankles go under a foot pad; (3) a pin press's dead stop needs the bar's weight to move from the hands to the safeties, which `loads` cannot express today; (4) a tempo bench press lowers in about 4 s, which the shared `controlled-lowering` check (1.5 to 3 s) rejects; (5) a hand-held weight plate has no handles to grasp.

Unless a row says otherwise, numbers about this rig (heights, positions) are my estimates from the GLB anchors in `src/machines/anchors.json` and the 1.78 m body, not solved poses: confirm them with `batch-qa.ts --explain` before trusting them to the centimetre. Joint angles quoted from built specs are marked "(built)".

## Sources

- **[Catalog]** The app catalog's instructions for each slug, read with `bun exercise-motion/scripts/exercise-brief.ts --concise`, and its reference photos (16 of the 38 have them). Every "Catalog" quote below comes from there.
- **[Form doc]** `exercise-motion/docs/form/presses.md` and `squats.md`: the measured bench, incline and overhead press points this group inherits (grip at 1.5 shoulder widths, 45 to 75° flare, ANSUR II biacromial breadth 40.5 cm as `BIACROMIAL`).
- **[Madsen 1984]** Madsen N, McLaughlin T. Kinematic factors influencing performance and injury risk in the bench press exercise. Med Sci Sports Exerc 16(4):376-381. https://pubmed.ncbi.nlm.nih.gov/6493018/ — bar touches the lower chest and arcs back over the shoulders; experts keep it closer to the shoulders.
- **[Barnett 1995]** Barnett C, Kippers V, Turner P. Effects of variations of the bench press exercise on the EMG activity of five shoulder muscles. J Strength Cond Res 9(4):222-227. https://www.bisp-surf.de/Record/PU199603106332 — sternocostal pec more active flat than decline; clavicular pec less active on the decline; triceps long head more active on flat and decline and with a narrow grip; a 200% biacromial grip raises pec and lowers front delt and triceps against a biacromial grip.
- **[Lehman 2005]** Lehman GJ. The influence of grip width and forearm pronation/supination on upper-body myoelectric activity during the flat bench press. J Strength Cond Res 19(3):587-591. https://pubmed.ncbi.nlm.nih.gov/16095407/ — narrowing the grip raises triceps and lowers sternal pec; a supinated (reverse) grip raises clavicular pec and biceps.
- **[Saeterbakken 2017]** Saeterbakken AH, Mo DA, Scott S, Andersen V. The effects of bench press variations in competitive athletes on muscle activity and performance. J Hum Kinet 57:61-71. https://pmc.ncbi.nlm.nih.gov/articles/PMC5504579/ — in competitive benchers pec, delts and triceps were alike across narrow, medium and wide grips and flat, incline and decline; only biceps and triceps changed.
- **[Saeterbakken 2021]** Saeterbakken AH et al. Effects of grip width on 6RM bench press and muscle activation in novice and trained men. Int J Environ Res Public Health 18:6444. https://pmc.ncbi.nlm.nih.gov/articles/PMC8296276/ — wide grip lowers triceps against medium and narrow; biceps rises with width.
- **[Noteboom 2024]** Noteboom L et al. Effects of bench press technique variations on musculoskeletal shoulder loads. https://pmc.ncbi.nlm.nih.gov/articles/PMC11224528/ — loads on the acromioclavicular joint climb past 1.5 biacromial widths; retracted blades spread the shoulder's load.
- **[Green & Comfort 2007]** The affect of grip width on bench press performance and risk of injury. https://salford-repository.worktribe.com/output/1804489/the-affect-of-grip-width-on-bench-press-performance-and-risk-of-injury — same 1.5× threshold.
- **[Trebs 2010]** Trebs AA, Brandenburg JP, Pitney WA. An electromyography analysis of 3 muscles surrounding the shoulder joint during the performance of a chest press exercise at several angles. J Strength Cond Res 24(7):1925-1930. https://pubmed.ncbi.nlm.nih.gov/20512064/ — clavicular pec highest at 44°, above 0° and 28°; 56° no higher than 44°.
- **[Rodríguez-Ridao 2020]** Effect of five bench inclinations on the EMG activity of the pectoralis major, anterior deltoid and triceps brachii. Int J Environ Res Public Health 17(19):7339. https://pmc.ncbi.nlm.nih.gov/articles/PMC7579505/ — upper pec peaks near 30°; past 45° the front delt takes over; at 0° and −15° the lower pec leads.
- **[Lauver 2016]** Lauver JD, Cayot TE, Scheuermann BW. Influence of bench angle on upper extremity muscular activation during bench press exercise. Eur J Sport Sci 16(3):309-316. https://pubmed.ncbi.nlm.nih.gov/25799093/ — −15° decline to 45° incline: the incline raises clavicular pec and front delt, the decline does not raise lower pec over flat.
- **[Glass & Armstrong 1997]** Glass SC, Armstrong T. Electromyographical activity of the pectoralis muscle during incline and decline bench presses. J Strength Cond Res 11(3):163-167. Known only through citations in [Rodríguez-Ridao 2020] and [Saeterbakken 2017]: at −15° the lower (sternocostal) pec is more active than at +30°; upper pec alike at both.
- **[Muyor 2019]** Muyor JM et al. Evaluation and comparison of electromyographic activity in bench press with feet on the ground and active hip flexion. PLoS ONE 14(6):e0218209. https://pmc.ncbi.nlm.nih.gov/articles/PMC6568408/ — feet off the floor (hips and knees at 90°) raised every measured muscle at 60% 1RM, including rectus abdominis and rectus femoris.
- **[Pallarés 2014]** Pallarés JG et al. Imposing a pause between the eccentric and concentric phases increases the reliability of isoinertial strength assessments. J Sports Sci 32(12):1165-1175. https://pubmed.ncbi.nlm.nih.gov/24575723/ — the standard 2 s bottom pause of strength testing.
- **[Wilk 2019]** Wilk M et al. The effects of eccentric cadence on power and velocity of the bar during the concentric phase of the bench press movement. J Sports Sci Med 18(2):191-197. https://www.jssm.org/jssm-18-191.xml-Fulltext — tempo bench notation; a 6 s lowering (6/0/X/0) against 2 s (2/0/X/0).
- **[Martínez-Cava 2019]** Range of motion and sticking region effects on the bench press load-velocity relationship. J Sports Sci Med 18(4):645-652. https://pmc.ncbi.nlm.nih.gov/articles/PMC6873133/ — full, 2/3 and 1/3 range bench presses (the midpoint and lockout pin presses' ranges); 1RM rises as the range shrinks.
- **[Massey 2004]** An analysis of full range of motion vs. partial range of motion training in the development of strength in untrained men. https://pubmed.ncbi.nlm.nih.gov/15320644/ — partials stopped 5 to 13 cm short of lockout.
- **[Coratella 2022]** Coratella G et al. Front vs back and barbell vs machine overhead press: an electromyographic analysis. Front Physiol 13:825880. https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2022.825880/full — behind-the-neck raises side and rear delts (and partly front); the front press raises pec major; upper traps alike.
- **[Padovan 2025]** High-density surface electromyography excitation in front vs. back overhead press prime movers. J Hum Kinet. https://jhk.termedia.pl/High-Density-Surface-Electromyography-Excitation-in-Front-vs-Back-Overhead-Press,205466,0,2.html — front press: more front delt and pec on the way up; back press: more rear delt, upper traps and triceps on the way down.
- **[Saeterbakken & Fimland 2013]** Effects of body position and loading modality on muscle activity and strength in shoulder presses. https://pubmed.ncbi.nlm.nih.gov/23096062/ — seated press with upright back support (already cited for the seated dumbbell press).
- **[Escamilla 2006]** Escamilla RF et al. Electromyographic analysis of traditional and nontraditional abdominal exercises. Phys Ther 86(5):656-671. https://pubmed.ncbi.nlm.nih.gov/16649890/ — crunch and bent-knee sit-up: rectus abdominis and obliques lead; rectus femoris works in the sit-up, little in the crunch.
- **[Sit-up 2015]** Effect of traditional vs. modified bent-knee sit-up on abdominal and hip flexor muscle electromyographic activity. https://pubmed.ncbi.nlm.nih.gov/25970493/ — more rectus femoris and hip flexion in a traditional sit-up; more rectus abdominis and trunk flexion when the trunk curls.
- **[Four ab exercises]** Electromyographic analysis of four popular abdominal exercises. https://pubmed.ncbi.nlm.nih.gov/16558218/ — crunch-type exercises' rectus abdominis and oblique activity.
- **[Helme 2022]** Is the rear foot elevated split squat unilateral? An investigation into the kinetic and kinematic demands. J Strength Cond Res. https://pubmed.ncbi.nlm.nih.gov/32796420/ — the front leg carries most of the load (about 70 to 85% by secondary summaries; not confirmed in the full text).
- **[Mackey & Riemann 2021]** Biomechanical differences between the Bulgarian split-squat and back squat. Int J Exerc Sci. https://pmc.ncbi.nlm.nih.gov/articles/PMC8136570/ — rear support at patella height; hip-dominant compared with the back squat.
- **[JM press]** Blakley JM (the inventor), How to perform the JM press. EliteFTS. https://elitefts.com/blogs/training/how-to-perform-the-jm-press-a-step-by-step-guide-from-the-inventor — no peer-reviewed study of the JM press exists; this and the catalog are the only sources.
- **[Guillotine]** Bodybuilding.com, Barbell guillotine bench press. https://bodybuilding.com/exercises/barbell-guillotine-bench-press ; BarBend, Guillotine press. https://barbend.com/guillotine-press/ — bar lowered to the neck or collarbone, wide grip, elbows flared; no peer-reviewed study found.
- **[Decline benches]** Manufacturer decline press benches: Magnum MG-A80 15°, https://cdn.shopify.com/s/files/1/0549/5000/2877/files/Magnum_Olympic_Decline_Bench.pdf ; Body-Solid SODB250 −18°, https://bodysolid.com/home/SODB250/Pro_Clubline_Decline_Olympic_Bench/Tech%20Specs ; Bandit CF-3177 −15°, https://banditfitness.com/cdn/shop/files/CF-3177-Spec-Sheet.pdf — real stations decline 15 to 18°; the model's 20° is in the catalog's 15 to 30° range.

## Equipment

Nothing in the group file is `missing`: every exercise maps onto `adjustable-bench`, `power-rack`, `olympic-incline-bench` or `decline-bench`, plus `prop-barbell` (loaded with `loadedBarbell`), `prop-dumbbell` and the plate props. What follows is the state each family needs and four problems in the existing models.

### Adjustable bench + power rack (flat, low, 45°, high incline, seated)

The flat barbell press's setup (`barbell-bench-press.ts`, built): `adjustableBenchMachine({ backAngleDeg: 0 })`, `powerRackMachine({ hookY, safetyY, pos: [0, 0, -0.2575], yawDeg: 180 })`. Turned 180°, the rack's J-hooks (local z +0.3525) stand at the head end and the bar's whole path toward the feet is inside the rack over the safeties. Its floor crossbar `base_back` (0.075 deep, 6 cm high, 1.2 m wide, local z −0.45) then lies across the floor at world z = rackZ + 0.45.

| Setting | Flat | Low incline | 45° | High incline | Seated OHP | Behind-the-neck |
|---|---|---|---|---|---|---|
| `backAngleDeg` | 0 | 20 (sibling `low-incline-dumbbell-press`; catalog "up to 30°") | 45 (catalog "30 to 60°") | 70 (catalog "at least 60 but less than 90") | 90 (catalog), `seatTiltDeg: 0` | 0: sit on the flat bench (catalog lists "Flat bench and power rack") |
| Shoulder joint, estimate (y, z) m | built: bar locks out at underside 1.14 | (0.72, −0.51) | (0.90, −0.31) | (0.98, −0.06) | (1.00, 0.15) | (1.00, ~0.20, sitting at the seat end) |
| Bar underside at lockout, estimate | 1.14 (built) | ~1.32 | ~1.50 | ~1.58 | ~1.66 (overhead) | ~1.66 |
| Bar underside at the bottom, estimate | 0.685 (built) | ~0.86 (mid chest) | ~1.02 (upper chest) | ~1.10 (upper chest/collarbone) | ~1.07 (upper chest; smith OHP's `BOTTOM_BAR` 1.08 is the bar centre) | ~1.20 (on the traps) |
| Rack yaw, z | 180, −0.2575 | 180, ≈ −0.14 | 180, ≈ +0.04 | 180, ≈ +0.26 | 180, ≈ +0.40 (hooks' front edge ≈ 5 cm toward the head from the locked-out bar) | 180, ≈ +0.45 to +0.55 (hooks' front edge ≥ 3 cm toward the head from the bar on the traps) |

Set `hookY` and `safetyY` with `rackHeightsFor(lockoutUnderside, bottomUnderside, 0.05)` from the solved rep, as the flat press does: the catalog wants the locked-out bar "close to 2in (5cm) above the top of the J-hooks" and the safeties "slightly under the lowest point". The rack's hooks should stand a few centimetres toward the head from the shoulders ("your shoulders to be a little in front of the J-hooks' front edges"). Watch `base_back` under the feet: on the 45° and high incline the rack sits far enough toward the feet that the crossbar lands near the heels (≈ z 0.49 and 0.71); keep the soles in front of or behind it, never on it.

### Olympic incline bench (`olympic-incline-bench`): do not use it for these reps yet

Modelled: seat top 0.50 m tilted 10°, back pad 0.30 × 0.84 at a fixed 45°, uprights at x ±0.58, z −0.17 (to y 1.52), a crossbar at y 1.46, J-cradles at y 1.18 (fixed) and 1.36 (node `jhook_L/R`, but `OlympicInclineBenchState` is empty so nothing can move it) at z −0.095, catch horns at y 0.97 spanning z −0.15 to +0.13. Source: `scripts/machines/machines.py:170`.

Problem: a lifter sitting back on this pad has his shoulder joints near z −0.31 to −0.36 (0.55 to 0.6 m up a 45° back from sit bones at z ≈ 0). The bar locks out over them and touches the upper chest near z −0.20 to −0.24. The uprights stand at z −0.21 to −0.13 and, at x ±0.58, inside the bar's collars (±0.655): the shaft passes within about 2 cm of their faces at the bottom of the rep, and the J-cradles open on the feet side of the uprights, so the bar is pressed on the head side of posts it is racked on the far side of. On real Olympic incline benches the uprights rise beside or behind the head and the cradles sit over the face. The cradle heights are also low: a locked-out bar's underside is about 1.50 m here, so a cradle near 1.45 m is what the "5 cm under lockout" cue needs, against the modelled 1.36 and 1.18.

Recommendation: build the four 45° presses on `adjustableBenchMachine({ backAngleDeg: 45 })` + `powerRackMachine` as above. The catalog lists "Adjustable bench and power rack" for each of them, and all seven of their reference photos (3 + 2 + 2) show exactly that. Separately, whoever owns the machines should move the Olympic incline's uprights to about z −0.55 to −0.65 with the cradles toward the lifter at y ≈ 1.45 and 1.30, and give the state a `hookY` (copy `powerRackMachine`'s `slideY` nodes), before any rep uses it. I could not verify a real bench's numbers: the spec sheets found give overall size only.

### Decline bench (`decline-bench`): usable, with two caveats

Modelled (`scripts/machines/machines.py:1154`): back pad 0.30 × 0.94 declined 20° head-down toward −Z, its surface passing through the hip point (0, 0.56, 0) and dropping to y ≈ 0.24 at the head end (z ≈ −0.88). Seat pad 0.30 × 0.34 rising 28° toward +Z from (0, 0.56, 0.02). Two leg rollers (capsules r 0.056, 0.30 wide, x-axis): `roller_0` at (y 0.808, z 0.423) and `roller_1` at (y 0.628, z 0.523), stacked across the line of the seat at 0.47 m along it, 9.3 cm apart surface to surface. Uprights at x ±0.56, z −0.74 (to y 1.26), cross bar at y 1.20; J-cradles at y 1.12, z −0.665, nodes `jhook_L/R` but the state is empty (they cannot move and have no collider parts). Contacts allow `back_pad`, `seat_pad` and `roller_*` against the shins and thighs.

- **Legs.** The rollers clamp the upper shins just below the knees: thighs up the seat, knees bent about 90 to 110° past the seat's end, the front of the upper shin (`shinFront_L/R`) under `roller_0` and the back of the calf (`shinBack_L/R`) on `roller_1`, the feet hanging free. The catalog instead says "snugly positioning the front of your ankles and the top of your feet under the foot/ankle pad", and its "Decline Bench" photo (equipment `1a05c6f170d88000a11ac56d284582a9`) is an ab bench with an ankle roller pair at the high end. One model can serve both labels if the depiction holds the shins, which is what this rig's rollers allow; note the conflict in each spec rather than changing the machine. If a later pass wants ankles, move `roller_1` to about 0.38 m down the shin (z ≈ 0.62, y ≈ 0.45) and let the front of the ankle sit under it.
- **Angle.** Fixed 20°. Catalog: sit-ups and crunches "an angle near 30 degrees is an appropriate starting point, but you can effectively perform this exercise with a range of decline angles"; dumbbell presses 15 to 30°, "approximately 15 degrees ... if you are new"; real decline press stations are 15 to 18° ([Decline benches]). 20° is inside every range; leave it.
- **J-cradles.** Shoulders sit near z −0.52, y 0.46; the locked-out bar is over them at about (z −0.52, underside ≈ 1.07). The cradle at (z −0.665, y 1.12) is 14 cm toward the head and about 5 cm above that, where the catalog wants it 5 cm below the locked-out bar ("the bar should now be reasonably close to being above your eyes"). The rep never racks, so this only shows as a cradle hovering just above the bar's top position; check it in the render and, if it reads wrong, lower the cradles to ≈ 1.00 to 1.02 in the builder (or add `hookY` to the state).
- **Bar clearance.** At lockout the bar (z ≈ −0.52) is 18 cm clear of the uprights (z −0.74); at the lower-chest touch (z ≈ −0.35) further. No clip risk from the frame.

### Props

- `loadedBarbell("bar", kg)`: shaft radius 0.0145, collars at x ±0.655, sleeves to ±1.10, ring marks at ±0.405 (81 cm apart), knurl gap at the centre ±0.085.
- `dumbbellProp`: handle 0.13 long, r 0.016; heads r 0.081.
- **Gap: a hand-held weight plate.** `prop-plate-*` GLBs have no handles, so `graspProp` cannot hold one (weighted crunch and sit-up). Either add two rim handles to the plate props (`rim_L`/`rim_R` at ±0.7 r on the disc's face, axis tangent, `grip: "bar"`) or depict the plate as a body-carried prop placed from `chestFront` with relaxed hands resting on its rim and the plate's weight as a load at `chestFront`. The catalog allows "A weight plate, dumbbell, or kettlebell", so a `dumbbellProp` held vertically against the sternum by both hands around its upper head is a third option that needs no new prop but does need a two-hand grasp on a dumbbell head, which `propHandles("prop-dumbbell")` does not offer either.

## Families

Grip widths are between the middles of the hands, as a ratio of `BIACROMIAL` (0.405 m); "half grip" is the builder's `GRIP` constant (`at: ±half` in `holdGrasp`). The catalog's own rule for re-gripping is one hand-width per hand: close grip puts "your little finger on the bar where you would otherwise place your index finger", wide grip "your index finger ... where you would otherwise place your little finger". With a hand about 8.5 to 9 cm wide that moves each hand 9 cm, so from the standard 0.62 m (1.52×): close ≈ 0.44 m (1.09×) and wide ≈ 0.80 m (1.98×), matching the catalog's "near shoulder width" and "around two times your shoulder width".

Flare is the built `elbowFlareDeg` (upper arm to torso seen from above the bench: 0° tucked, 90° a T); for inclined benches measure it in the back pad's plane instead of world X-Z (the built function reads world X-Z, which only works flat).

Tempo is the engine's `{ lower, bottom, raise, top }` in seconds. For a bench rep that starts at lockout, `bottom` is the hold on the chest (or pins) and `top` the hold at lockout. The built bench press runs 1.8 s down, 1.5 s up ([Form doc]).

### Family: Flat barbell bench press variants (11 exercises; nearest existing: `src/exercises/barbell-bench-press.ts`)

**Movement.** Built setup: flat adjustable bench, rack turned 180° at z −0.2575, lifter supine with the bar over the mouth when racked ("your mouth is close to being directly underneath the barbell"), buttocks, upper back and back of the head on the pad, feet flat about shoulder width (stance `STANCE_X` 0.20, heels `HEEL_Z` 0.50 m toward the feet). Start = lockout over the shoulders; end = the touch; the bar arcs toward the feet on the way down and back over the shoulders on the way up. The trunk, pelvis, legs and head do not move; only the shoulder girdle stays retracted, the shoulders and elbows move.

Built hints (start / end), which every variant starts from:

| DOF | Lockout (start) | Touch (end) |
|---|---|---|
| root.y, root.z, root.pitch | 0.555, 0.08, −84 | same |
| hip.flex, hip.abd, knee.flex, ankle.dorsi | 12, 14, 80, 6 | same |
| lumbar.flex, thoracic.flex, neck.flex | −12, −6, 6 | same |
| clavicle.prot, clavicle.elev | −18, 0 | same (held −28 to −10) |
| shoulder.elev, .plane, .twist | 88, 80, 20 | 60, 30, 30 |
| elbow.flex | 4 | 95 |
| forearm.pron, wrist.flex, wrist.dev | 80, −15, 0 | 80, −20, 0 |

Per-variant changes to these, all to be confirmed by the solve:

- **Close grip** (half grip 0.22): at the touch the arms are tucked, so shoulder.plane ≈ 55 to 65, shoulder.elev ≈ 35 to 45, elbow.flex ≈ 105 to 115 (a narrower grip on the same chest needs more elbow bend; vertical forearms over elbows 22 cm out).
- **Wide grip** (half 0.40): at the touch shoulder.plane ≈ 10 to 20, shoulder.elev ≈ 75 to 85, elbow.flex ≈ 75 to 85; at lockout the arms cannot be vertical: with the hands 0.40 m off the midline and the shoulder joints about 0.19 m, the straight arms lean out about 19° from vertical.
- **Reverse grip** (half 0.325, forearm.pron −80): elbows tucked at the touch, shoulder.plane ≈ 60 to 70, shoulder.elev ≈ 30 to 40, shoulder.twist toward external; wrist.flex −20 to −35 (the catalog says the wrists must "somewhat cock back").
- **Guillotine** (half 0.40): touch at the collarbone with the upper arms near a T: shoulder.plane ≈ 0 to 10, shoulder.elev ≈ 85 to 95, elbow.flex ≈ 80 to 90; the bar path vertical over the shoulders.
- **Flat-back**: lumbar.flex −4 to +2 and thoracic.flex −2 to 0 instead of −12 / −6.
- **Feet-up**: legs straight and together: hip.flex 0 to 10, hip.abd 0 to 4, knee.flex 0 to 8, ankle.dorsi −10 to 0 (relaxed), heels about 0.45 to 0.5 m off the floor beyond the seat's end (z 0.385). The thighs rest on the seat pad; the calves overhang.

**Engine notes.** Support `lying` with `passive: ["lumbar", "thoracic", "neck", "clavicle"]`, `bars: [["press_L", "press_R"]]`, foot contacts (none for feet-up); one load `{ anchor: "press_L", with: "press_R", share: 1, grip: "press" }`; grasps `graspProp(side, "bar", handle, "press")` held `overhand` (reverse grip: `underhand`); the upper arms' contact allowance on `back_pad` (`PAD_RESTING.upperarm_*`) as built. Two-key rep. Pauses are only tempo: set `bottom`. Builder parameters: `grip` (half width), `style` (`overhand`/`underhand`), `touch` (a band in the thorax's frame), `flare` range, `pathShift` (bar arcs toward the feet by ≥ 4 cm, or stays vertical ±3 cm for the guillotine), `lumbar` range, `legs` (`"planted"` or `"up"`), `tempo`, `rack` heights. For feet-up drop the foot contacts and the `feet-planted` check, and put the legs' weight on the seat pad (`required` thighs on `adjustable-bench.seat_pad` via `thighBack_L/R`), with hip flexors holding the overhanging legs.

Touch bands in the thorax's frame (built `LOWER_CHEST` is y 0.06 to 0.13, z 0.142 to 0.145):

- Lower chest (standard, close, wide, pause, spoto, tempo, feet-up, flat-back): built `LOWER_CHEST`.
- "A little below your lower chest" / upper abdomen (reverse grip): about y −0.02 to 0.07 on the front of the ribcage (z ≈ 0.14), the band just below `LOWER_CHEST`. Estimate: measure the rig's xiphoid level and confirm.
- Collarbone (guillotine): the smith OHP's `UPPER_CHEST` point (0, 0.245, 0.13) up to the suprasternal notch; the bar must stop on the collarbone, not the throat (check the gap to `chestFront`/the neck collider ≥ 0).
- Spoto: the lower-chest band, but the bar's surface stops 1.5 to 4 cm off it ("approximately one inch (2.5cm) above your chest").

**Form points.** All of the built bench press's checks carry over (quoted cues are the same in every flat variant's catalog text):

| Point | Form (measurable) | Source |
|---|---|---|
| Grip | Ratio of `BIACROMIAL` between hand middles: standard 1.4 to 1.6; close 0.95 to 1.25 ("near shoulder width apart"); wide 1.8 to 2.2 ("near twice your shoulder width"); reverse 1.45 to 1.75 ("mildly wider apart than your grip for a standard bench press"); guillotine 1.8 to 2.2 ("about twice the distance of your shoulder width") | Catalog; [Form doc]; [Noteboom 2024] (wider than 1.5 raises AC-joint load: leave the wide variants failing-safe at the catalog's 2× and say so in the form doc) |
| Lockout | "You should finish with your elbows fully straightened and the bar situated above your shoulders": elbows ≤ 10° bent at the top, bar centre within ±6 cm (z) of the shoulder joints' midpoint | Catalog; built `lockout` |
| Touch | Gap from the bar's surface to the named band −1 to +1.5 cm at the bottom (spoto: +1.5 to +4 cm, every frame of the pause) | Catalog; built `touch-lower-chest` |
| Bar arc | Standard family: touch point ≥ 4 cm toward the feet of the lockout ("The bar will arc slightly back toward your face"); guillotine: |shift| ≤ 3 cm ("The bar should move straight down without any forward movement toward your lower chest") | Catalog; [Madsen 1984] |
| Flare at the bottom | Standard, pause, spoto, tempo, feet-up, flat-back: 45 to 75°; close and pause close: 30 to 45° ("close to 30-45-degree angles"); wide and pause wide: 65 to 85° ("reasonably close to 75-degree angles"); guillotine: 75 to 95° ("close to forming a 'T-shape' (i.e., 90-degree angles)"); reverse: 15 to 40° ("your elbows should be tucked closer toward your sides" than the standard's 45 to 75; the number is my estimate, the catalog gives none) | Catalog |
| Forearms | ≤ 15° off vertical seen from the side, every frame ("elbows stacked underneath your wrists") | Catalog; built `forearms-vertical` |
| Blades | clavicle.prot ≤ −8° every frame ("shoulder blades pulled back together") | Catalog; built `blades-back` |
| Wrists | Extension ≤ 30° every frame ("reasonably straight wrists"); reverse grip: 15 to 40° ("somewhat cock your wrists back rather than keeping them fully straight. However, you should avoid excessively cocking them back") | Catalog |
| Five points | Buttocks, upper back, head on the pad, both soles within 12 mm of the floor, every frame ("your feet should be firmly dug into the ground, while your buttocks, upper back, and head are firmly planted on the bench"); feet-up: three points on the pad, both heels ≥ 10 cm off the floor, knees ≤ 10° bent, ankles ≤ 12 cm apart ("lift your feet off the ground and straighten your knees with your legs close together") | Catalog |
| Flat back | lumbar.flex ≥ −6° every frame ("Maintain your lower back's natural curvature rather than arching it any further"); the standard rep arches to −12° | Catalog (flat-back) |
| Pause | Bar still (≤ 5 mm travel) for 1.8 to 2.4 s at the touch ("approximately two seconds"); pause close grip and spoto 1 to 2 s ("e.g., 1-2 seconds") | Catalog; [Pallarés 2014] |
| Tempo bench lowering | Lowering ≥ 3 s and ≥ 2× the lift ("Aim for your descent to take a few seconds ... clearly slower than your standard bench press"); lift ≤ 1.2 s ("explosively pressing the bar up") | Catalog; [Wilk 2019] (6 s vs 2 s lowerings). Needs a new check: `checkControlledLowering` caps the lowering at 3 s |
| Controlled lowering | Others: `checkControlledLowering(..., "toStart")` as built | Catalog; [Form doc] |

**Muscles.** Catalog: chest (both pec heads) primary, triceps and front delts secondary, for all but close grip and pause close grip (triceps and chest primary, front delts secondary). Measured: narrowing the grip raises triceps and lowers sternal pec [Lehman 2005; Barnett 1995]; a 2× grip raises pec and lowers triceps and front delt against 1× [Barnett 1995; Saeterbakken 2021]; in trained benchers the differences are small [Saeterbakken 2017]; the reverse grip raises clavicular pec and biceps [Lehman 2005]; feet up raises every muscle including rectus abdominis and rectus femoris [Muyor 2019]. Biceps reads above zero in the reverse grip by design: don't let `muscle-mismatch` push the grip back to overhand. Add the Lehman and Barnett rows to `src/measured.ts` for the close, wide and reverse grips.

**Clipping and realism risks.** (1) Upper arms against the back pad's edges as the elbows pass it: the built allowance plus `upperArmsOffPad` (`_bench.ts`) if the solve sinks them. (2) Close and reverse grips: forearms and hands pass close to the ribs and belly at the touch (hands 22 cm and 32 cm off the midline; the ribcage is about 16 cm half-wide), and the reverse grip's touch on the upper abdomen puts the wrists near the hips' line: keep the elbows' tuck within range rather than letting the hands sink into the trunk. (3) Wide and guillotine grips: the hands at x ±0.40 come within 20 cm of the uprights (±0.6) and the plates (inner face at x ±0.675) are clear; the elbows at a T sit far out over the pad's edge, so the upper arms drop past the bench: the arm can hang lower than the pad top only because the pad is 29 cm wide. (4) Guillotine: the bar's lowest point is right over the throat; the neck collider must stay clear, and the safeties must sit above the neck (the catalog's own warning). (5) Feet-up: heels and calves past the seat's end, about 0.45 m above the floor, clear of the rack's floor crossbar at z 0.19. (6) Lockout over the mouth: the bar passes about 20 cm over the face, no risk.

**Variants.**

| Slug | Exact settings beyond the base | Default load (80 kg trained, ~10 reps) | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| close-grip-bench-press | half grip 0.22 (1.09×), flare 30–45, touch lower chest, bar arcs ≥ 4 cm | 55 kg total | 1.8 / 0.3 / 1.5 / 0.4 | — | Photos show a flat bench in a rack, as built |
| wide-grip-bench-press | half grip 0.40 (1.98×), flare 65–85, touch lower chest | 55 kg total | 1.8 / 0.3 / 1.5 / 0.4 | — | 2× exceeds the 1.5× AC-joint threshold [Noteboom 2024]: follow the catalog, note it |
| pause-barbell-bench-press | standard (half 0.31) | 55 kg total | 1.8 / 2.0 / 1.5 / 0.4 | — | Catalog allows an optional exaggerated arch: keep the built −12° |
| pause-close-grip-bench-press | close grip as above | 50 kg total | 1.8 / 1.5 / 1.5 / 0.4 | — | — |
| pause-wide-grip-bench-press | wide grip as above | 50 kg total | 1.8 / 2.0 / 1.5 / 0.4 | — | Catalog text has no pause duration of its own beyond the family's "approximately two seconds"; use 2 s |
| spoto-press | standard grip; bottom = bar surface 2.5 cm (1.5–4) above the lower chest, no touch | 52.5 kg total | 1.8 / 1.5 / 1.5 / 0.4 | — | Alt name "Pause Just Above The Chest Bench Press" |
| tempo-bench-press | standard grip | 50 kg total | 4.0 / 2.0 / 1.0 / 0.5 | — | Pause is optional in the catalog ("typically included"); include it. Needs a slow-lowering check (see form points) |
| feet-up-barbell-bench-press | standard grip; legs straight and together, feet ~0.45 m off the floor; no foot contacts | 50 kg total | 1.8 / 0.3 / 1.5 / 0.4 | — | [Muyor 2019] measured hips and knees at 90° with feet up; the catalog wants knees straight: follow the catalog |
| flat-back-barbell-bench-press | standard grip; lumbar.flex −4..+2, thoracic −2..0 | 55 kg total | 1.8 / 0.3 / 1.5 / 0.4 | — | — |
| reverse-grip-bench-press | half grip 0.325 (1.6×), `underhand`, forearm.pron −80, wrists 15–40° extended, flare 15–40, touch just below the lower chest, bar arcs ≥ 4 cm ("track mildly forward") | 50 kg total | 1.8 / 0.3 / 1.5 / 0.4 | — | The catalog's re-grip rule (underhand index finger where the overhand little finger was) leaves the hands where they were; "mildly wider" → 1.6× |
| barbell-guillotine-press | half grip 0.40, touch the collarbone, vertical bar path, flare 75–95 | 35 kg total | 3.0 / 0.3 / 1.5 / 0.4 ("An intentionally slow descent is especially beneficial") | — | Safeties: the catalog accepts either full range with a spotter or pins "to the lowest point that is above your neck"; set `safetyY` just under the collarbone touch (the neck stays clear because the bar never goes lower). The 3 s lowering is at `checkControlledLowering`'s upper bound: keep it ≤ 3 s |

### Family: Flat pin presses (3 exercises; nearest existing: `src/exercises/barbell-bench-press.ts`)

**Movement.** The flat bench setup, standard grip (half 0.31, 1.52×), unrack to lockout over the shoulders, lower under control until the bar lands on the rack's safety arms, let it rest there about 2 s ("Allow the weight from the bar to transmit fully into the pins, and remain completely stationary"), press "with explosive intent" back to lockout. Start = lockout (as built), end = bar resting on the safeties. The safety height is the variant: it sets where the rep's bottom is. With the built rep's bar underside at 1.14 (lockout) and 0.685 (on the chest), so 0.455 m of travel:

| Variant | Catalog placement | `safetyY` (bar underside at rest) | Fraction of travel pressed | Estimated pose at the pins |
|---|---|---|---|---|
| low-pin-bench-press | "the lowest point that still situates the bar above your chest when the bar rests on them" | 0.70 to 0.71 (bar 1.5 to 2.5 cm off the lower chest) | ≈ 97% | as the bench press's touch: elbow.flex ≈ 90, flare 45–75 |
| midpoint-pin-bench-press | "near the midpoint of the lifting phase"; bar "above your middle-to-upper chest" | 0.91 | 50% ([Martínez-Cava 2019]'s 2/3-range lift stops in this region) | elbow.flex ≈ 55–65, bar over the mid-to-upper chest, part way back along the arc |
| lockout-pin-bench-press | "near the end (i.e., within the final third)"; "press the bar greater than one inch (2.5cm)" | 1.00 to 1.04 (10 to 14 cm below lockout) | ≈ 25% ([Martínez-Cava 2019]'s 1/3 range; [Massey 2004]'s partials stopped 5–13 cm short of lockout) | elbow.flex ≈ 35–45, bar still over the shoulders ("Lower the bar straight down") |

Set the hooks as built (`rackHeightsFor(1.14, …, 0.05).hookY`); `safetyY` is the value above, not `rackHeightsFor`'s "just under the lowest point".

**Engine notes.** Everything as the flat family, plus: the bottom key pins the bar's underside to the safeties' top (`within(bar.y − BAR_RADIUS − safetyY, 0, 0.003)` in `keyGoals.end`), and the bar centre over the safety arms (x ±0.5345 lies inside the hands for every grip here, so the shaft rests on both). Lockout pin: hold the bar path vertical (|z shift| ≤ 3 cm), not the lower-chest arc. Engine gap: during the 2 s dead stop the safeties carry the bar, but `loads` are constant through the rep, so the muscles read as if still holding the full weight. Recommended engine change: a per-frame load share, or a `restsOn` option on a hand-held bar's load that hands its weight to a named part (`power-rack.safety_L/R`) while the bar's underside is within 3 mm of it. Until then, build the rep with the constant load and say in the form doc that the pause's muscle numbers are overstated.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Dead stop | Bar underside within 3 mm of the safety tops and still (≤ 3 mm travel) for 1.8 to 2.4 s ("remain completely stationary with the bar resting on the pins for a brief period of time (e.g., approximately two seconds)") | Catalog |
| No crash | Bar speed in the last 3 cm before the pins ≤ 0.25 m/s ("you certainly should avoid crashing the bar into the pins in a jarring manner") | Catalog; the speed is my threshold |
| Explosive press | Lift time ≤ 1.2 s ("pressing the bar straight up with explosive intent") | Catalog |
| Pin height | Low: bar surface 1 to 3 cm above the lower-chest band at rest; midpoint: bar underside within 40–60% of the lockout-to-chest travel; lockout: bar pressed ≥ 2.5 cm and within the top third (underside ≥ 0.99) | Catalog |
| Lockout pin path | Bar's z within ±3 cm of over the shoulders all rep; elbows' "bony bump ... pointing straight out to the side": flare ≥ 60° at the pins | Catalog |
| Lockout, blades, wrists, forearms, five points | As the flat family | Catalog |

**Muscles.** Low and midpoint pin: chest primary; triceps, front delts secondary. Lockout pin: triceps primary; chest, front delts secondary. No EMG study of pin presses found; [Martínez-Cava 2019] measured loads and velocities only. Expect the lockout rep's pec reading low because the shoulders barely move: that is right for this lift.

**Clipping and realism risks.** The bar landing on the safeties: its shaft passes inside the safety arms' uprights, so check the bar's sleeves and plates (x ≥ 0.675) against the rack's uprights (x ±0.6, plates' inner face clear by 4 cm). Low pin: the bar 2 cm off the chest must not touch it during the pause. The hands stay closed on the bar through the dead stop.

**Variants.**

| Slug | Settings | Default load | Tempo (lower / pins / raise / top) | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| low-pin-bench-press | `safetyY` 0.705, touch band lower chest +1.5..2.5 cm | 55 kg total | 1.8 / 2.0 / 1.0 / 0.4 | — | The catalog warns that a rack's hole spacing may force a higher pin; our safeties slide continuously, so use the ideal height |
| midpoint-pin-bench-press | `safetyY` 0.91 | 65 kg total | 1.5 / 2.0 / 1.0 / 0.4 | — | — |
| lockout-pin-bench-press | `safetyY` 1.02, vertical bar path | 80 kg total | 1.5 / 2.0 / 1.0 / 0.4 | — | Catalog photos show the bar on high pins in a rack with a flat bench, matching. `checkControlledLowering` needs ≥ 1.5 s down over a 12 cm drop: fine, if slow |

### Family: Barbell incline presses, bench + rack (7 exercises; nearest existing: `src/exercises/barbell-bench-press.ts` for the bar, `src/exercises/_dumbbell-press.ts` + `45-deg-incline-dumbbell-press.ts` for the incline seat)

**Movement.** Adjustable bench at 20° (low), 45° or 70° (high), seat tilt 0 as the incline dumbbell presses use; the rack turned 180° with its hooks just toward the head from the shoulders (Equipment table). Buttocks on the seat, back and head on the pad, feet flat about shoulder width with the shins near vertical ("you can position your heels directly under your knees with vertical shins"). Start = lockout over the shoulders, arms vertical in the world; end = the touch: middle chest (low incline), upper chest (45°), upper chest or collarbone (high incline). The bar moves almost straight down with a small arc toward the feet at the bottom ("The bar will arc slightly back toward your face as you press it"), less than on a flat bench.

Starting hints (built `_dumbbell-press.ts` incline `bench` kind, which already solves on this seat): `root.pitch = −backAngle`, `root.y = seat.y + 0.10`, `root.z = seat.z + 0.13`, `hip.flex = 85 − backAngle`, lumbar −4, thoracic −2, neck 4, clavicle.prot −14 (−18 at the bottom); lockout shoulder.elev 80, plane 85, twist 0, elbow 8; bottom shoulder.elev 65, plane 20, twist −40, elbow 100. Change for a bar: forearm.pron 80 (overhand) throughout, wrist.flex −15; the bar's half grip sets the plane: standard 0.31, close 0.22, wide 0.40. The high incline at 70° sits between this and the seated `overhead` kind (lockout elev 165, plane 40); start from the bench kind and expect the solve to move toward the overhead one.

**Engine notes.** Support `seated` (the seat carries the pelvis) with `passive: ["lumbar", "thoracic", "neck", "clavicle"]` and the back pad's contacts, `bars: [["press_L", "press_R"]]`, foot contacts; one load at `press_L` with `press_R`; grasps as the flat press. Reuse `lieOnBench`/`benchContacts`/`stayOnBenchCheck` (`_bench.ts`) with `head: true`, and `upperArmsOffPad` for the backrest's edges. Two-key rep; pauses are `bottom`. Measure flare and forearm lean in the back pad's frame (the pad's `up` and `normal`), not world X-Z. The canonical machine in the group file for the four 45° presses is `olympic-incline-bench`; use the adjustable bench + rack instead (Equipment), and record in each spec that this is the catalog's "Adjustable bench and power rack" option.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Bench angle | Low 20° (catalog "a low incline with an angle up to 30 degrees"); 45° (catalog "greater than 30 degrees but less than 60 degrees"); high 70° (catalog "at least 60 degrees but less than 90 degrees") | Catalog; [Trebs 2010] (clavicular pec peaks at 44°); [Rodríguez-Ridao 2020] |
| Grip | Standard 1.4 to 1.6 ("around 1.5 times your shoulder width"); close 0.95 to 1.25 ("near shoulder width apart"); wide 1.8 to 2.2 ("around two times your shoulder width") | Catalog |
| Touch | 45° and high: bar surface −1 to +1.5 cm off an upper-chest band (thorax frame y ≈ 0.18 to 0.245, z ≈ 0.13–0.14; the smith OHP's `UPPER_CHEST` is its top) ("tap your upper chest lightly"); high incline may touch up to the collarbone ("tap your upper chest or collarbone lightly"); low incline: a middle-chest band (y ≈ 0.12 to 0.19) ("tap your middle chest lightly") | Catalog |
| Lockout | Elbows ≤ 10° bent, bar centre within ±6 cm of over the shoulder joints (horizontal distance in the world, since "above" is vertical) | Catalog |
| Flare at the bottom | Standard 45–75 ("approximately 45-75-degree angles"); close 30–45 ("close to 30-45-degree angles"); wide 65–85 ("reasonably close to 75-degree angles") | Catalog |
| Forearms, blades, wrists | As the flat family: forearms ≤ 15° off vertical seen from the side, clavicle.prot ≤ −8°, wrist extension ≤ 30° | Catalog |
| Five points | Buttocks on the seat, upper back and head on the pad, soles within 12 mm of the floor, every frame | Catalog |
| Pause | 45° pause: still 1 to 2 s ("e.g., 1-2 seconds"); low incline pause: 1.8 to 2.4 s ("approximately two seconds") | Catalog |

**Muscles.** Catalog: 45° standard, pause and wide: chest and front delts primary, triceps secondary; 45° close: triceps, chest, front delts all primary; low incline and low incline pause: chest primary, triceps and front delts secondary; high incline: front delts primary, triceps and chest secondary. Measured: the clavicular pec rises from flat to about 30–45° and the front delt keeps rising past 45° while pec falls [Trebs 2010; Rodríguez-Ridao 2020; Lauver 2016]; so the high incline should read front delt > pec, the 45° front delt ≈ pec, the low incline pec > front delt. Grip effects as the flat family [Lehman 2005; Barnett 1995].

**Clipping and realism risks.** (1) The bar passes the face on the way down at 45° and 70°: the bar comes down in front of the chin and nose with 5 to 10 cm to spare; on the high incline the chin must tuck slightly or the bar curve a few centimetres forward, as the smith overhead press found (it moved its rails 6 cm forward). (2) The backrest's edges under the upper arms as at the incline dumbbell presses (0.8 to 1.1 cm sink before `upperArmsOffPad`). (3) The rack's J-hooks: on the way up the bar must stay toward the feet of the hooks' lips (hooks at z ≈ shoulders − 5 cm); a lockout drifting toward the head hits them. (4) Floor crossbar under the heels (Equipment). (5) The seat's front edge under the thighs: with seat tilt 0 the thighs rest on it; `lieOnBench`'s thigh goal keeps them out of its edge.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| 45-deg-incline-barbell-press | 45°, half grip 0.31, upper chest, flare 45–75 | 50 kg total | 1.8 / 0.3 / 1.5 / 0.4 | — | Canonical `olympic-incline-bench` vs photos (bench in a rack): use the bench + rack |
| 45-deg-incline-close-grip-press | 45°, half grip 0.22, flare 30–45 | 45 kg total | 1.8 / 0.3 / 1.5 / 0.4 | — | Catalog places the nose, not the mouth, under the racked bar ("your nose to be directly under the barbell"): the hooks sit a little further toward the head |
| 45-deg-incline-pause-barbell-press | 45°, half grip 0.31 | 45 kg total | 1.8 / 1.5 / 1.5 / 0.4 | — | — |
| 45-deg-incline-wide-grip-press | 45°, half grip 0.40, flare 65–85 | 45 kg total | 1.8 / 0.3 / 1.5 / 0.4 | — | No photos; wide grip past 1.5× as the flat wide |
| low-incline-barbell-press | 20°, half grip 0.31, middle chest, flare 45–75, bar arcs toward the feet ≥ 3 cm ("track slightly forward toward your abdomen") | 55 kg total | 1.8 / 0.3 / 1.5 / 0.4 | — | 20° matches the low-incline dumbbell press; research favours ~30° for the upper chest [Rodríguez-Ridao 2020]; both are inside "up to 30°" |
| low-incline-pause-barbell-press | as above | 50 kg total | 1.8 / 2.0 / 1.5 / 0.4 | — | — |
| high-incline-barbell-press | 70°, half grip 0.31, upper chest/collarbone, flare 45–75 | 42.5 kg total | 1.8 / 0.3 / 1.5 / 0.4 | — | Group file pattern "Vertical Push"; photos show a steep (about 65–75°) bench in a rack |

### Family: Decline barbell presses (4 exercises; nearest existing: `src/exercises/barbell-bench-press.ts`)

**Movement.** On `declineBenchMachine()` (fixed 20°): sit on the seat, hook the legs in the rollers (Equipment: upper shins between `roller_0` in front and `roller_1` behind, knees ≈ 90–110°), lie back head-down with the buttocks, upper back and head on the pad. The bar starts at lockout over the shoulders and is lowered to the lower chest or lower breastbone ("Descend until you are able to tap your lower chest or lower breastbone lightly"), arcing toward the abdomen on the way down and back over the shoulders on the way up, as on the flat bench. "Above your shoulders" is vertical in the world: with the trunk 20° head-down the arms at lockout point 70° from the trunk's long axis toward the head, not 90°.

Starting hints: the flat press's with the trunk turned 20° more head-down and the legs on the seat: root.pitch ≈ −104 (the flat −84 minus 20), root.y ≈ 0.64, root.z ≈ −0.06 (pelvis on the pad's top end, just toward the head from the seat junction at (0, 0.56, 0)); hip.flex ≈ 10–20 (the thighs rise 28° up the seat against a trunk lying 20° down), knee.flex ≈ 95–110, ankle.dorsi ≈ −10 (feet hanging), hip.abd ≈ 0–6 (legs inside the 0.30 m rollers); lumbar −8 to −12, thoracic −6, neck 6, clavicle.prot −18; arms as the flat press, with shoulder.elev about 15–20 lower at lockout (≈ 70) because the arms point toward the head of the trunk's normal.

**Engine notes.** Support `lying` with `passive: ["lumbar", "thoracic", "neck", "clavicle"]`, `bars`, and the leg contacts: `required` `shinFront_L/R` on `decline-bench.roller_0` and `shinBack_L/R` on `decline-bench.roller_1`, `pelvisBottom` or `sacrum` on `decline-bench.back_pad`/`seat_pad`, `upperBack` and `occiput` on `back_pad`. Without a foot on the floor the rollers are what stop the lifter sliding head-first: list them as contacts the balance can push through (the 20° slope pulls about 0.34 × body weight along the pad). Load and grasps as the flat press. Two-key rep. The bench's J-cradles cannot move (Equipment). The leg hold is the catalog conflict to record (ankles under a foot pad vs shins in rollers).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Legs locked | Shins in contact with both rollers every frame, ≤ 1 cm slide along them ("Your legs should feel securely locked in place and not permit any sliding") | Catalog |
| Grip | Standard 1.4 to 1.6 ("around 1.5 times your shoulder width"); close 0.95 to 1.25; wide 1.8 to 2.2 ("near twice your shoulder width") | Catalog |
| Touch | Bar surface −1 to +1.5 cm off a band from the lower chest down to the lower breastbone (thorax frame y ≈ 0.02 to 0.13) | Catalog ("lower chest or lower breastbone") |
| Arc | Touch ≥ 4 cm toward the feet of the lockout | Catalog ("The bar will arc slightly back toward your face") |
| Lockout | Elbows ≤ 10°, bar within ±6 cm (world horizontal) of over the shoulders | Catalog |
| Flare | Standard and pause 45–75; close 30–45 (the catalog prints "reasonably close to 45-30-degree angles"); wide 65–85 ("reasonably close to 75-degree angles") | Catalog |
| Points on the bench | Buttocks, upper back, head on the pad every frame ("your buttocks, upper back, and head are firmly planted on the bench") | Catalog |
| Blades, forearms, wrists | As the flat family | Catalog |
| Pause | 1.8 to 2.4 s still ("approximately two seconds") | Catalog |

**Muscles.** Catalog for all four: chest primary, triceps and front delts secondary (also close grip, unlike the flat close grip). Measured: the decline lowers clavicular pec [Barnett 1995] and front delt against flat [Lauver 2016]; the lower (sternocostal) pec is at least as active as flat, more than incline [Glass & Armstrong 1997; Rodríguez-Ridao 2020 at −15°]; triceps long head is high on the decline [Barnett 1995]. Expect the front delts to read lower than on the flat press.

**Clipping and realism risks.** (1) Shins in the rollers: 9.3 cm between roller surfaces against a shin about 9–10 cm deep; the knee angle has to put the upper shin across both, not the knee joint itself (an over-straight knee pushes `roller_0` into the patella). (2) The head end: the head lies at y ≈ 0.30 near the pad's end (z ≈ −0.85): keep the occiput on the pad, not past it. (3) Bar over the face at lockout (bar above the eyes when racked); the cradles at z −0.665 are 14 cm toward the head of the locked-out bar, clear. (4) The pad is 30 cm wide: the upper arms pass its edges as on the flat bench.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| decline-barbell-press | half grip 0.31, flare 45–75 | 65 kg total | 1.8 / 0.3 / 1.5 / 0.4 | — | Photos show an adjustable decline bench inside a power rack (the catalog's "Decline bench and power rack"); the canonical decline station is fine |
| decline-close-grip-press | half grip 0.22, flare 30–45 | 60 kg total | 1.8 / 0.3 / 1.5 / 0.4 | — | Catalog lists chest primary (not triceps) here, unlike the flat close grip; follow it |
| decline-pause-barbell-press | half grip 0.31 | 60 kg total | 1.8 / 2.0 / 1.5 / 0.4 | — | — |
| decline-wide-grip-press | half grip 0.40, flare 65–85 | 60 kg total | 1.8 / 0.3 / 1.5 / 0.4 | — | — |

### Family: Decline dumbbell presses (3 exercises; nearest existing: `src/exercises/_dumbbell-press.ts`, `neutral-grip-dumbbell-bench-press.ts`)

**Movement.** On the decline bench, legs in the rollers as the decline barbell family, a dumbbell in each hand (or one). Start = lockout: dumbbells "situated vertically over your shoulders" with "arms ... directed straight up toward the ceiling", elbows straight; end = bottom: "elbows somewhat lower than their shoulders while keeping their forearms vertical", flare 45–75. Overhand grip with the handles across the body (forearm.pron ≈ 50–80 as the flat dumbbell press's 50; the catalog does not name a neutral grip). The free hand in the single-arm press rests on the torso.

Hints: the decline barbell family's body, with the `_dumbbell-press.ts` flat `bench` kind's arms (lockout shoulder.elev 80, plane 85, twist 0, elbow 8, forearm.pron 50, wrist −10; bottom elev 65, plane 20, twist −40, elbow 100, clavicle.prot −18), arms ≈ 20° further toward the head at lockout to stay vertical in the world.

**Engine notes.** Extend `dumbbellPress` (`_dumbbell-press.ts`) with a `decline: true` option (or a `machine` field) that builds `declineBenchMachine()` instead of `adjustableBenchMachine`, swaps `lieOnBench`'s feet-on-floor goals for the roller contacts, and keeps everything else (dumbbell carry, `dumbbellsClearOfBody`, depth and lockout checks). Lockout 12.5–14° short of straight as the built dumbbell presses settle (inside that the elbow's stop takes the load and the triceps flicker). Loads: one `{ anchor: "grip_X", share: 1, grip: "press" }` per hand (`loadUnit: "perSide"`). Single arm: one grasp and one load on the right hand; left hand free (`grips: "relaxed"`), its palm resting on the belly: there is no "hand on own body" primitive, so pin `palmFlat_L` to `belly` with a small offset along the trunk's normal and let it ride with the trunk; check it does not sink. Pause: `bottom`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Decline | Bench 15 to 30° ("Position an adjustable decline bench at a decline angle of 15-30 degrees"): the model's 20° | Catalog |
| Legs | Shins on both rollers every frame | Catalog ("Your legs should feel securely locked in place") |
| On the bench | Head, upper back, buttocks on the pad every frame ("Your head and upper back should now be in contact with the bench, along with your buttocks and feet") | Catalog |
| Top | Dumbbell handles within ±5 cm (world horizontal) of over the shoulder joints; elbows ≤ 15° bent | Catalog ("the dumbbells should be situated vertically over your shoulders") |
| Bottom | Elbow below the shoulder joint (world vertical) by 2–8 cm; forearms ≤ 15° off vertical | Catalog ("elbows somewhat lower than their shoulders while keeping their forearms vertical") |
| Flare | 45–75° at the bottom (`benchFlare`) | Catalog |
| Wrists | Extension ≤ 25° ("mostly straight wrists") | Catalog |
| Lowering | `checkControlledLowering` ("you should be actively controlling the entire movement") | Catalog |
| Pause | Still 1.8 to 2.4 s at the bottom ("approximately two seconds") | Catalog |

**Muscles.** Catalog: chest primary, triceps and front delts secondary. Measured: no decline dumbbell study; the decline barbell findings apply [Barnett 1995; Lauver 2016; Glass & Armstrong 1997]. The single-arm press also loads the trunk's rotators and obliques against the one-sided weight; they may show and are right.

**Clipping and realism risks.** (1) Dumbbell heads against the upper arms and chest at the bottom (`dumbbellsClearOfBody`, built). (2) Dumbbell heads against the pad's edges as the elbows drop below the shoulders. (3) Single arm: the free hand on the belly must not sink into it or float; the working dumbbell's inner head passes over the face at lockout. (4) Heads 16 cm across: at lockout the two dumbbells' inner heads come within a few centimetres of each other; keep them apart.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| decline-dumbbell-press | both hands, flare 45–75 | 26 kg perSide | 2.2 / 0.3 / 2.0 / 0.4 (as the built dumbbell presses) | — | No photos; catalog setup only |
| decline-pause-dumbbell-press | both hands | 24 kg perSide | 2.2 / 2.0 / 2.0 / 0.4 | — | — |
| decline-single-arm-dumbbell-press | right hand works; left palm rests on the belly | 26 kg perSide (one dumbbell) | 2.2 / 0.3 / 2.0 / 0.4 | Right works, left rests on the torso ("such as resting on your torso") | Catalog trains each side in turn; one side is the rep |

### Family: Decline crunches and sit-ups (6 exercises; nearest existing: none for the movement; `kneeling-cable-crunch.ts` and `machine-crunch-with-overhead-handles.ts` for trunk flexion checks, the decline bench's leg hold as in the decline barbell family)

**Movement.** Legs hooked in the decline bench's rollers, lying head-down on the 20° pad, back and head on it. Crunch: "Tighten your abdominal muscles to press your lower back down into the bench. Simultaneously lift your head and shoulder blades up off the bench by curling your middle back", stopping when "crunching up any further would require the lower half of your back to start lifting up off the bench". Sit-up: "lift your back and head up off the bench by curling your back. Bring your chest toward your thighs", until "you have fully rounded your back and cannot bring your chest closer toward your thighs"; "your back should progressively round rather than remain in a flat position". Both return "until you can lightly tap the bench with your shoulder blades" (crunch) or "tap the bench lightly with your upper back" (sit-up), abs still tense. The legs do not move; the arms hold one posture all rep.

Joint angles (estimates from the bench's geometry, the thigh rising 28° up the seat and the trunk lying 20° down; confirm by solve):

| DOF | Start (both) | Crunch end | Sit-up end |
|---|---|---|---|
| root.pitch | −106 to −110 (pelvis following the 20° pad, no arch) | −100 to −108 (pelvis rolls back a few degrees as the lower back flattens) | −50 to −60 |
| hip.flex | 10 to 15 | 12 to 20 | 58 to 70 |
| knee.flex, ankle.dorsi | 95–110, −10 | same | same |
| lumbar.flex | −5 to 0 | 0 to 10 (flattened into the pad) | 30 to 40 |
| thoracic.flex | 0 | 25 to 35 (the limit is 35) | 25 to 35 |
| neck.flex | 0 to 5 | 10 to 25 ("mildly tuck your chin" optional) | 10 to 25 |
| upperBack off the pad | 0 | 6 to 12 cm (shoulder blades clear) | whole back clear; sacrum stays on the pad/seat junction |

Arms, held the same all rep:

- **Hands behind head** ("Place the fingertips of each hand lightly in contact with the sides of the back of your head as your upper arms and elbows are directed out away from your sides"): shoulder.elev 100–120, shoulder.plane 0–20 (out to the sides), shoulder.twist toward external (−30 to −50), elbow.flex 130–145, fingertips on `headSide_L/R` behind the ears. No pull on the head.
- **Hands on shoulders** ("Cross your arms across your chest with bent elbows to position each hand on the front of the opposite shoulder"): shoulder.elev 35–50, shoulder.plane 100–120 (across the chest), elbow.flex 135–145, each `palmFlat` on the other side's `frontRack`/`shoulderTop`; one forearm crosses over the other (say the right on top).
- **Weighted** ("Hold the weight just above your chest with bent elbows as you firmly grasp each side of the weight", "Continue holding the weight close to your chest throughout your set"): a 10 kg plate (r 0.16) flat against the sternum, both hands on its rim at about x ±0.12, elbows bent ~110–130 and down by the ribs.

**Engine notes.** Support `lying` with the roller contacts (as the decline presses) and the pad under the pelvis; do not list the spine as `passive`: the abs must do the curling. The pad carries the upper back at the start (crunch: the lower back all rep). Least effort will prefer hip flexion to a curl in the sit-up, so write the catalog's "progressively round" as ranges on lumbar.flex and thoracic.flex at the end key and a `steady` trunk curl through the rise (lumbar + thoracic flexion ≥ 60% of its end value once the shoulders pass 45°: drive it with an extra if it pops). Two-key rep with the lift toward the end key: `hypertrophyTempo("toEnd")`. Gaps: (1) no primitive for a hand resting on the body: pin `fingertips_X` to `headSide_X` (behind head) or `palmFlat_X` to the other `frontRack` (on shoulders) with soft goals, `grips: "relaxed"`, and keep the head free of their force (no load between them); (2) no hand-held plate (Props): for the weighted pair, a body-carried plate placed from `chestFront` with a `loads` entry `{ anchor: "chestFront", share: 1 }` and relaxed hands on its rim until the plate prop gets rim handles.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Legs locked | Both shins on both rollers every frame | Catalog ("Your legs should feel securely locked in place and not permit any sliding") |
| Crunch: lower back down | `belly`/lumbar region within 2 cm of the pad every frame; lumbar.flex ≥ 0 at the top | Catalog ("press your lower back down into the bench"; "the lower half of your back should remain in contact with the bench") |
| Crunch: shoulder blades up | `upperBack` ≥ 5 cm off the pad at the top; thoracic.flex ≥ 20 | Catalog ("lift your head and shoulder blades up off the bench") |
| Sit-up: whole back up | `upperBack` and the lumbar region off the pad at the top; chest-to-thigh distance (`chestFront` to `thighFront` midpoint) ≤ 0.25 m | Catalog ("you will lift the entirety of your back up off the bench"; "Bring your chest toward your thighs") |
| Sit-up: back rounds | lumbar + thoracic flexion ≥ 50° at the top | Catalog ("your back should progressively round rather than remain in a flat position") |
| Tap at the bottom | Shoulder blades (crunch) / upper back (sit-up) within 1 cm of the pad at the bottom, never pressed in | Catalog |
| Arms held | Hand-to-head (or hand-to-shoulder, or plate-to-sternum) distance ≤ 2 cm every frame | Catalog ("Maintain this arm position throughout your set") |
| Controlled | Lowering ≥ the lift ("you should be actively controlling the entire movement") | Catalog |

**Muscles.** Catalog: crunches: abs primary, obliques secondary; sit-ups: abs primary, obliques and hip flexors secondary. Measured: crunch and bent-knee sit-up lead with rectus abdominis and the obliques; rectus femoris works in the sit-up and little in the crunch [Escamilla 2006; Sit-up 2015; Four ab exercises]. No study varies the decline angle itself. The sit-up's hip flexors should read clearly (they lift the trunk past ~45°); the crunch's should stay low.

**Clipping and realism risks.** (1) Elbows (hands behind head) against the pad's edges at the start: the elbows drop beside a 30 cm pad; at the bottom they must not sink into it. (2) Crossed forearms on the chest pass through each other unless one sits on top. (3) The chin against the crossed forearms or the plate when the neck tucks. (4) Sit-up: the chest approaching the thighs: the plate or crossed arms against the thighs at the top. (5) The pelvis at the junction of the 20° pad and 28° seat sits in a crease: keep `pelvisBottom` out of the seat's front edge. (6) Shins between the rollers as the decline presses.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| decline-crunch-with-hands-behind-head | crunch, hands behind head | 0 (bodyweight; catalog bodyweight fraction 0.344) | 1.5 / 0.4 / 2.0 / 0.3 (`hypertrophyTempo("toEnd")`) | — | Catalog wants ankles under a pad at ~30°; model: shins in rollers at 20° |
| decline-crunch-with-hands-on-shoulders | crunch, arms crossed | 0 | as above | — | as above |
| decline-sit-up-with-hands-behind-head | sit-up, hands behind head | 0 (fraction 0.542) | 1.5 / 0.4 / 2.0 / 0.3 | — | Photos: an adjustable decline ab bench, ankle rollers, the lifter sitting fully up and rounded at the top |
| decline-sit-up-with-hands-on-shoulders | sit-up, arms crossed | 0 | as above | — | — |
| decline-weighted-crunch | crunch, plate on the sternum | 10 kg total | as above | — | Plate prop has no handles (engine gap) |
| decline-weighted-sit-up | sit-up, plate on the sternum | 10 kg total | as above | — | Photos show a plate held to the chest; same gap |

### Family: Seated barbell overhead presses (2 exercises; nearest existing: `src/exercises/smith-machine-overhead-press.ts`)

**Movement.** Seated, feet flat about shoulder width, buttocks back on the seat. The front press: adjustable bench at 90°, seat flat, upper back against the backrest; bar from overhead lockout down to the upper chest ("tap near your upper chest lightly"), chin tucked back, the bar as vertical as the head allows ("Try not to move the bar any further in front of you than is required to clear your head"), elbows under the bar, between flared and tucked. The behind-the-neck press: on the flat bench (backAngle 0, the catalog's "Flat bench and power rack"), sitting upright on the seat end facing +Z; bar from overhead down behind the head "until it lightly contacts your upper back muscles just under the base of your neck", elbows pointing out to the sides and stacked under the bar, chin mildly tucked. The trunk stays upright in both ("Maintain an upright torso as you avoid arching your lower back excessively").

Hints, front press (built smith OHP): root.y = seat.y + 0.09, root.z = back.z + 0.12, root.pitch −4, hip.flex 84, knee.flex 80, lumbar −6, thoracic −4, neck −4, clavicle.prot 0; start {clavicle.elev 20, shoulder.elev 160, plane 45, twist −40, elbow 8}, end {clavicle.elev 4, shoulder.elev 85, plane 35, twist −60, elbow 115}; forearm.pron 80, wrist.flex −15. Behind-the-neck (estimates): root.pitch 0 to −4, lumbar −4 to 0; start {shoulder.elev 165–175, plane 0–20, twist −40, elbow ≤ 10, clavicle.elev 20}; end {shoulder.elev 80–95, plane −10 to 5 (upper arms in the frontal plane), twist −60 to −80 (strong external rotation), elbow.flex 90–100, clavicle.elev 5–10}; neck.flex 5–15.

**Engine notes.** Support `seated`, `passive: ["lumbar", "thoracic", "neck"]` for the front press (backrest), none of the spine for the behind-the-neck press (no backrest: the trunk is held by muscle). Free bar: `bars: [["press_L", "press_R"]]`, one load at `press_L` with `press_R`; no rails, so the bar's path is the solver's (unlike the smith rep, which pinned it to `RAIL_Z`). The rack turned 180° so its hooks stand just behind the bar's line (toward the head end of the bench): front press hooks' front edge ≈ 5 cm behind the lockout bar; behind-the-neck hooks' front edge ≥ 3 cm behind the bar at its lowest (on the traps), since that bar comes down behind the head. Safeties: front press just under the upper-chest touch ("placing the pins just below the height of your upper chest"); behind-the-neck "slightly below shoulder height". Why the flat bench for behind-the-neck: the adjustable bench's backrest at 90° reaches y ≈ 1.25, above the traps (≈ 1.10 to 1.15 seated), and its face lies where the bar has to land on them; the catalog says "a taller backrest can interfere with your bar path".

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Grip, front | Index fingers just outside the shoulders: 1.15 to 1.5 (rep 1.34, half 0.27, as the smith OHP) | Catalog ("Situating your index fingers directly outside the outer aspects of your shoulders"); [Form doc] |
| Grip, behind the neck | "at least moderately outside shoulder width", hands near the midpoint of the upper arm held out to the side: 0.30 m arm / 2 outside each acromion → about 0.70 m (1.73×); range 1.5 to 1.95, half 0.35 | Catalog |
| Bottom, front | Bar surface 0 to 2 cm off the upper chest (`UPPER_CHEST`) | Catalog |
| Bottom, behind the neck | Bar surface 0 to 2 cm off the `traps` anchor, behind the neck | Catalog ("lightly contacts your upper back muscles just under the base of your neck") |
| Lockout | Elbows ≤ 10° bent, bar over the shoulder joints ±6 cm (front) or over the back of the head (behind the neck) | Catalog ("pressing the bar up overhead until your elbows are fully straightened") |
| Bar path, front | Bar's forward bow at chin height ≤ 8 cm from the line between its ends | Catalog |
| Elbows under the bar | Forearms ≤ 15° off plumb (front: built `elbows-under-bar`, elbows may drift slightly forward at the bottom; behind the neck: elbows point out, upper arms within 15° of the frontal plane) | Catalog |
| Hips back | Pelvis within 2 cm of the seat's back (front: built `hips-stay-back`) | Catalog ("Keep your hip bones snugly against the bench") |
| Upright trunk | Thorax lean −5 to +8° every frame; lumbar.flex ≥ −10 | Catalog |
| Feet | Soles within 12 mm of the floor | Catalog |
| Head clear | Bar ≥ 1 cm from the face and the back of the head every frame | Catalog |
| Tempo | `checkControlledLowering`; behind the neck "In a slow and controlled manner": 2.2 s down | Catalog |

**Muscles.** Catalog: front press: front delts primary; side delts, triceps, upper traps, serratus secondary. Behind the neck: side and front delts primary; triceps, upper traps, serratus secondary. Measured: behind-the-neck raises side and rear delt (partly front) against the front press; the front press raises pec major; upper traps alike [Coratella 2022]; front: more front delt and pec on the way up, back: more rear delt, traps and triceps on the way down [Padovan 2025]. The built seated dumbbell press reads side delts above front delts (model limitation noted in the form doc); expect the same here.

**Clipping and realism risks.** (1) Front press: bar against the nose and chin passing the face; head against the backrest so it cannot move back (the smith rep's fix was a bar plane 6 cm forward). (2) Behind the neck: the bar against the back of the head on the way down and the neck at the bottom; the head must sit slightly forward of the bar's line (chin mildly tucked) with ≥ 1 cm to spare; strong external rotation (twist near −80) sits near the joint's limit for most of the rep: QA warns when a joint stays at its limit, so keep the grip wide enough. (3) Elbows against the rack's uprights: at the bottom the elbows of a 1.73× grip sit about 0.45 m out, inside the uprights (±0.6). (4) Plates against the uprights at lockout if the rack is too close.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| seated-barbell-overhead-press | bench 90°, seat flat, half grip 0.27, upper-chest touch | 40 kg total | 1.8 / 0.3 / 1.5 / 0.4 | — | Catalog prefers "a seated bench with a backrest that does not reach your head"; the model's backrest is full height, so the bar bows forward around the face as the catalog allows |
| seated-barbell-behind-the-neck-overhead-press | flat bench, sitting on the seat end; half grip 0.35; bar to the traps | 32.5 kg total | 2.2 / 0.3 / 1.5 / 0.4 | — | Catalog's first choice is a 90° bench "with a backrest that does not reach your head"; our full backrest collides with the bar, so the flat-bench option it also lists |

### Family: JM press (1 exercise; nearest existing: `src/exercises/barbell-bench-press.ts` for the setup, `ez-bar-skull-crusher.ts` for the elbow-led path)

**Movement.** Flat bench in the rack, set up as a close-grip press "without arching your back", "your eyes are close to being directly underneath the barbell" when racked, overhand grip "near shoulder width". Start = lockout over the shoulders. Lower "toward your throat or chin ... Keep your elbows higher than your chest (when viewed from the side) while flaring your elbows out about 45 degrees from your sides", until "you have fully bent your elbows or until the bar is just about to contact your chin or throat". At the bottom "your forearms should be closer to horizontal than vertical" but not past horizontal (wrists not below elbows); the wrists curl mildly. The bar moves a little toward the face as it descends.

Estimated angles at the bottom (no source gives them; confirm by solve): shoulder.elev 45–60 (upper arms tilted toward the feet, elbows above the chest), shoulder.plane 45–65, elbow.flex 115–135, wrist.flex +5 to +20 (flexed), forearm.pron 80; lumbar −2 to 0 (no arch). Lockout as the bench press. Bar travel from lockout: down ≈ 25–30 cm and toward the head 3–10 cm.

**Engine notes.** As the flat family (lying, bar in two hands, `bars`), half grip 0.20, lumbar flat. The end key places the bar 1.5 to 4 cm off the chin/throat (a band from `chestFront`'s top to the chin, along the neck's front) with the elbows' height above the chest's front plane. Two-key rep.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Grip | 0.9 to 1.15 (half 0.18–0.23) | Catalog ("hands near shoulder width") |
| Elbows above the chest | Each elbow ≥ 3 cm above the chest's front (`chestFront` height) at the bottom | Catalog |
| Flare | 35 to 55° at the bottom ("about 45 degrees") | Catalog |
| Forearm angle | 0 to 45° from horizontal at the bottom, wrist not below the elbow | Catalog ("closer to horizontal than vertical", "If your forearms angle beyond horizontal ... you are keeping your elbows excessively high") |
| Bottom | Bar surface 1 to 4 cm from the chin or throat, never touching | Catalog |
| Wrists | Flexed 0 to 25°, never extended past 10° at the bottom ("curl your wrists mildly") | Catalog |
| Lockout | Elbows ≤ 10°, bar over the shoulders ±6 cm | Catalog |
| Five points | As the flat family | Catalog |

**Muscles.** Catalog: triceps (all three heads) primary; chest and front delts secondary. No peer-reviewed EMG study; the inventor's own guide [JM press] describes it as a blend of a close-grip press and an extension. Expect triceps to lead clearly, pec and front delts well below the close-grip press.

**Clipping and realism risks.** The bar near the face and throat (≥ 1 cm from the chin and neck colliders); the forearms folding onto the biceps at full flexion (soft tissue, the catalog's own end range: "when your biceps contact your forearms"); the hands near the face.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| barbell-jm-press | half grip 0.20, flat back, bottom at the chin/throat, forearms near horizontal | 40 kg total | 2.0 / 0.3 / 1.5 / 0.4 | — | Traditional thumbless grip; the catalog allows a full grip for beginners: use the full grip (the engine's `press` grasp) |

### Family: Barbell Bulgarian split squat (1 exercise; nearest existing: `src/exercises/dumbbell-bulgarian-split-squat.ts` with the bar placement of `barbell-back-squat.ts`)

**Movement.** Bar on the traps in the high-bar position ("on the muscular shelf formed by your traps above your rear delts"), grip "somewhat outside shoulder-width"; feet hip-width apart, toes straight ahead, the rear foot's laces on the support behind, the front heel "about 'two foot lengths' in front of the object". Lower by bending both knees and the front hip, "keep your torso mostly upright, but you can allow your torso to lean forward mildly", the front sole flat, until the rear knee "lightly tap[s] the ground"; rise to "a slight bend in your front knee". Start from the dumbbell rep's hints (front left foot, rear right foot; `FOOT_X` 0.10, `STEP_EDGE_Z` −0.78, `FOREFOOT_IN` 0.08), arms instead holding the bar on the back (barbell-back-squat: shoulder abducted and externally rotated, elbows down and back).

**Engine notes.** Support `standing` with `contacts` (front sole and rear instep), the bar placed from `traps` in `propState` and held with `holdGrasp(..., { at: ±halfGrip, style: "overhand" })` (`AUTHORING.md`, Racks); load at the bar on the back. Rear support: the group file names the flat adjustable bench, but the dumbbell rep found that from a 0.445 m bench "the rear kneecap only reaches the floor with that knee folded to its limit or the front knee past 140°". The catalog lists "Power rack and aerobic step" too: use the aerobic step, as the dumbbell rep does, so the knee tap cue can pass; if the bench is wanted, end the rep with the knee 5–8 cm off the floor, which the catalog also allows ("some people may notice that their front leg's hip reaches the end of its mobility before the rear knee can tap the ground"). Rack: the catalog wants safeties under the bottom, so the lifter is inside the rack (default pos, yaw 0, hooks at z +0.35 in front, `rackHeightsFor(standing underside, bottom underside)`), front heel near z +0.15, the step wholly behind the rack's floor crossbar (z −0.45, 6 cm high), the rear knee tapping inside the rack near z −0.20. Two-key rep.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Stance | Feet 0.16 to 0.26 m apart side to side, toes forward | Catalog ("approximately hip-width apart, with your toes pointing straight ahead") |
| Front sole | Heel, inside and outside of the forefoot on the floor every frame | Catalog |
| Hips level | Pelvic tilt ≤ 5° every frame | Catalog ("the top of your hip bones level") |
| Trunk | Lean 0 to 20° every frame; back flat (lumbar.flex −5 to +10) | Catalog ("mostly upright ... lean forward mildly"; "keep your back flat and chest up") |
| Knee track | Front knee over the second toe ±5 cm from the front | Catalog |
| Bottom | Rear kneecap 0 to 2 cm off the floor (aerobic step) | Catalog ("lightly tapping the ground with the rear knee") |
| Top | Front knee 5 to 20° bent | Catalog ("a slight bend in your front knee") |
| Bar on the back | Bar within 1 cm of the traps every frame | Catalog ("Pull down on the bar to keep it positioned on your upper back") |

**Muscles.** Catalog: glutes, quads, adductors (magnus) primary. Measured: the front leg carries most of the load (about 70 to 85%) [Helme 2022]; more hip-dominant than the back squat [Mackey & Riemann 2021]. As in the dumbbell rep, least effort splits the weight evenly unless the front foot's share is written as a range: use the dumbbell rep's `frontShare` goal.

**Clipping and realism risks.** (1) The rear shin over the rack's floor crossbar at the bottom (estimate: 4 cm of clearance; check GLB clips). (2) The bar's plates against the rack's uprights (inside width 1.2 m, plates' inner faces at x ±0.675: the bar must stay centred within ±7 cm). (3) The rear instep on the step's edge, as the dumbbell rep. (4) Elbows against the trunk with the hands near the shoulders.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| barbell-bulgarian-split-squat | high-bar, grip about 1.4× (half 0.28; the squat's grip), left foot front, right foot on the aerobic step | 50 kg total | 2.0 / 0.3 / 1.5 / 0.4 (lower first) | Left leg works, right rests on the step ("asymmetrical") | Group file: adjustable bench; recommended: aerobic step (catalog option) for the knee tap |

## Not feasible as a two-pose rep

None. Every one of the 38 is a rep between two postures (pauses and dead stops are holds at the bottom key). What the reps leave out, as every built press does: the unrack and rerack, lying down on the bench, sitting up from the decline dumbbell press, and the walk-out of the split squat. Three things need engine or prop work before the rep can be fully right, but each can be built now with a stated shortfall:

- **Pin presses (3):** the bar's weight should pass to the safeties during the dead stop; build with the constant load and record the overstated muscle readings, or add a `restsOn` load option first.
- **Tempo bench press (1):** a 4 s lowering fails the shared `controlled-lowering` check; add a slow-lowering check (≥ 3 s, ≥ 2× the lift) for it.
- **Weighted crunch and sit-up (2):** a plate needs rim handles to be grasped; depict it body-carried with relaxed hands until then.

## Coverage check

| # | Slug | Family |
|---|---|---|
| 1 | decline-crunch-with-hands-behind-head | Decline crunches and sit-ups |
| 2 | decline-crunch-with-hands-on-shoulders | Decline crunches and sit-ups |
| 3 | decline-sit-up-with-hands-behind-head | Decline crunches and sit-ups |
| 4 | decline-sit-up-with-hands-on-shoulders | Decline crunches and sit-ups |
| 5 | decline-weighted-crunch | Decline crunches and sit-ups |
| 6 | decline-weighted-sit-up | Decline crunches and sit-ups |
| 7 | barbell-guillotine-press | Flat barbell bench press variants |
| 8 | 45-deg-incline-barbell-press | Barbell incline presses |
| 9 | 45-deg-incline-close-grip-press | Barbell incline presses |
| 10 | 45-deg-incline-pause-barbell-press | Barbell incline presses |
| 11 | 45-deg-incline-wide-grip-press | Barbell incline presses |
| 12 | close-grip-bench-press | Flat barbell bench press variants |
| 13 | decline-barbell-press | Decline barbell presses |
| 14 | decline-close-grip-press | Decline barbell presses |
| 15 | decline-dumbbell-press | Decline dumbbell presses |
| 16 | decline-pause-barbell-press | Decline barbell presses |
| 17 | decline-pause-dumbbell-press | Decline dumbbell presses |
| 18 | decline-single-arm-dumbbell-press | Decline dumbbell presses |
| 19 | decline-wide-grip-press | Decline barbell presses |
| 20 | feet-up-barbell-bench-press | Flat barbell bench press variants |
| 21 | flat-back-barbell-bench-press | Flat barbell bench press variants |
| 22 | lockout-pin-bench-press | Flat pin presses |
| 23 | low-incline-barbell-press | Barbell incline presses |
| 24 | low-incline-pause-barbell-press | Barbell incline presses |
| 25 | low-pin-bench-press | Flat pin presses |
| 26 | midpoint-pin-bench-press | Flat pin presses |
| 27 | pause-barbell-bench-press | Flat barbell bench press variants |
| 28 | pause-close-grip-bench-press | Flat barbell bench press variants |
| 29 | pause-wide-grip-bench-press | Flat barbell bench press variants |
| 30 | reverse-grip-bench-press | Flat barbell bench press variants |
| 31 | spoto-press | Flat barbell bench press variants |
| 32 | tempo-bench-press | Flat barbell bench press variants |
| 33 | wide-grip-bench-press | Flat barbell bench press variants |
| 34 | barbell-bulgarian-split-squat | Barbell Bulgarian split squat |
| 35 | barbell-jm-press | JM press |
| 36 | high-incline-barbell-press | Barbell incline presses |
| 37 | seated-barbell-behind-the-neck-overhead-press | Seated barbell overhead presses |
| 38 | seated-barbell-overhead-press | Seated barbell overhead presses |

Families: flat barbell variants 11, flat pin presses 3, barbell incline presses 7, decline barbell presses 4, decline dumbbell presses 3, decline crunches and sit-ups 6, seated barbell overhead presses 2, JM press 1, barbell Bulgarian split squat 1 = 38.
