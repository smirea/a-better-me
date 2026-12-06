# Adjustable bench: curls, triceps, hip thrusts and bridges, wrist work, Copenhagen planks, neck

53 exercises that all use the canonical `adjustable-bench` (flat, 45° or near-upright) plus free weights or nothing: wrist curls and extensions (9), seated, incline, prone, supine and arm-pad curls (14), lying, pullover and overhead triceps extensions and bench dips (12), hip thrusts and feet-elevated bridges (11), Copenhagen planks (4) and plate-weighted neck work (3). They fall into 15 families. No machine is missing; every gap is a prop handle or an engine capability: the hand cannot open to let a bar roll down the fingers (3 finger-flexion curls), dumbbells, kettlebells and plates have no handles where these lifts hold them (heads, horns, rims: 7 exercises), contacts on the bench's edge whose push turns with the body (hip thrusts), a fat-grip sleeve (2), and a fixed bench spine that leaves little room for a Copenhagen plank's bottom leg. What is hard: hip thrusts (a rolling upper-back pivot on a pad edge and a bar resting on the hips), the Copenhagen planks (side-lying, three contacts at three heights, the adductors holding the body up), the Zottman pair (four waypoints with a forearm turn at each end) and every pose that keeps a 0.33 m dumbbell off the thighs, the bench and the head.

Engine facts this dossier relies on (checked in `src/body.ts`, `src/machines/anchors.json`, `src/muscles.ts`):

- `wrist.flex` is limited to **−85..80°** in `body.ts` (AUTHORING.md says −70..80; the code wins). Positive is flexion (palm toward the forearm), negative extension. `forearm.pron` +85 overhand, 0 neutral, −85 underhand.
- `neck` is a ball joint: `neck.flex` −60..50 (+ chin toward chest), `neck.bend` −40..40 (**+ is a left bend**: left ear toward left shoulder), `neck.twist` −75..75. The muscle model has neck flexion about 18 N·m and extension about 30 + 10 N·m per side actuator, side bend about 12 + 12 + 10 N·m per side (`muscles.ts` lines 215–228, from Vasavada et al. 2001).
- Segments: upper arm 0.331 m, forearm 0.26 m, grip anchor 0.092 m from the wrist joint along the hand, thigh 0.436 m, shin 0.438 m, hip joints ±0.088 m, shoulder joint about 0.49 m above the hip joint along the trunk. `BIACROMIAL` (`_form.ts`) is 0.405 m.
- `adjustable-bench`: seat and back pad tops at **y = 0.445 m** when flat; pads 0.29–0.30 m wide, 0.07 m thick; seat pad z 0.025..0.385, back pad z −0.015..−0.875 (head end at −Z); hinge at (0, 0.375, 0); spine tube 0.08 × 0.05 at y 0.235..0.285 along z −0.76..0.50; front foot bar 0.40 wide at z 0.45, rear foot bar 0.52 wide at z −0.70, both 0.06 high. Backrest 0–85° (the pivot's limit is 85°; the factory clamps at 90 but the node stops at 85), seat tilt 0–20° (defaults to 12° once the back passes 15°; set 0 explicitly as the incline curl does). At 45° the back pad's top end is about 1.04–1.06 m high; at 85° about 1.25 m.
- Plates (radius): 25 and 20 kg 0.225, 15 kg 0.20, 10 kg 0.16, 5 kg 0.115, 2.5 kg 0.095, 1.25 kg 0.08. Dumbbell mesh is one size (0.33 m long, head about 0.19 × 0.16 m, handle radius 0.016, length 0.13); kettlebell mesh 16 kg, handle radius 0.016 with one `grip` handle at its centre (grip style `hook`). Bars: `prop-barbell` 20 kg grip length 1.31; `prop-ez-bar` inner grips at ±0.155 (angled 28.5° from the bar line), outer at ±0.235.
- Rep tooling: `waypoints` with `"cycle"` and `isometric: true` exist in `Built` (`exercise.ts`); `LIFT_FIRST` / `LOWER_FIRST` in `_arms.ts`; `hypertrophyTempo` and `checkControlledLowering` in `_tempo.ts`.

Joint angles below are in the engine's conventions. Where a number comes from planar geometry on the rig's segment lengths rather than a source, it says "derived"; where it is a judgement, "unsourced".

## Sources

- **[Catalog]** The app's exercise catalog instructions for all 53 (`bun exercise-motion/scripts/exercise-brief.ts --concise <slug>`), and the reference frames in `app-ios/Assets/ExerciseImages/` for the 26 exercises that have them. Every exercise in the group has catalog instructions, so none needed an outside description of what it is; outside sources are used for measurable form and muscle activity.
- **[Contreras 2015]** Contreras B, Vigotsky AD, Schoenfeld BJ, Beardsley C, Cronin J. A comparison of gluteus maximus, biceps femoris, and vastus lateralis EMG activity in the back squat and barbell hip thrust exercises. *J Appl Biomech* 31(6):452–8. https://pubmed.ncbi.nlm.nih.gov/26214739/ — 13 trained women at estimated 10RM: the hip thrust drew higher mean and peak upper and lower gluteus maximus and biceps femoris activity than the squat; vastus lateralis alike (mean 99.5% vs 110%).
- **[Contreras 2016]** Contreras B, Vigotsky AD, Schoenfeld BJ, et al. A comparison of gluteus maximus, biceps femoris, and vastus lateralis EMG amplitude for the barbell, band, and American hip thrust variations. *J Appl Biomech* 32:254–60. https://bretcontreras.com/wp-content/uploads/A-Comparison-of-Gluteus-Maximus-Biceps-Femoris-and-Vastus-Lateralis-Electromyography-Amplitude-for-the-Barbell-Band-and-American-Hip-Thrust-Variations-copy.pdf — barbell hip thrust set-up (upper back on a bench, bar over the hip crease) and the same three muscles across variants.
- **[Collazo García 2020]** Collazo García CL, et al. Differences in the electromyographic activity of lower-body muscles in hip thrust variations. *J Strength Cond Res* (2020). https://pubmed.ncbi.nlm.nih.gov/30335717/ — moving the feet away from the body and changing the direction of the push changed the activity of most lower-body muscles (abstract); only gluteus medius was unchanged. Read as: foot placement decides how much the knee muscles share the work, so the rep should fix it.
- **[Contreras, bench height]** Contreras B. How to hip thrust / Introducing the Hip Thruster. https://bretcontreras.com/how-to-hip-thrust/ and https://bretcontreras.com/introducing-the-hip-thruster/ — preferred back-rest height about 16 in (0.41 m), tibial tuberosity as the upper limit; knees about 90° and torso parallel to the floor at the top. Human Kinetics excerpt (https://us.humankinetics.com/blogs/excerpt/barbell-glute-hip-thrust) gives 12–16 in (0.30–0.40 m).
- **[Serner 2014]** Serner A, Jakobsen MD, Andersen LL, Hölmich P, Sundstrup E, Thorborg K. EMG evaluation of hip adduction exercises for soccer players: implications for exercise selection in prevention and treatment of groin injuries. *Br J Sports Med* 48(14):1108–14. https://test01.ku.dk/:obvius/pureproxy/3974268/en/publications/emg-evaluation-of-hip-adduction-exercises-for-soccer-players-impl — 40 elite players, eight adduction exercises: the Copenhagen adduction peaked at 108% nEMG in adductor longus, the highest tested.
- **[Schaber 2021]** Schaber M, et al. The neuromuscular effects of the Copenhagen adductor exercise: a systematic review. *Int J Sports Phys Ther* (2021); PubMed https://pubmed.ncbi.nlm.nih.gov/34631242/ https://pmc.ncbi.nlm.nih.gov/articles/PMC8486394 — eccentric adductor strength rose in all four training studies; adductor EMG 108% in the dominant leg.
- **[Harøy 2019]** Harøy J, Clarsen B, Wiger EG, et al. The Adductor Strengthening Programme prevents groin problems among male football players: a cluster-randomised controlled trial. *Br J Sports Med* 53(3):150–7. https://bjsm.bmj.com/content/53/3/150.info and protocol https://www.isrctn.com/ISRCTN98514933 — one exercise in three levels: side-lying adduction of the bottom leg, Copenhagen adduction with a shorter lever (support at the knee), and the full long-lever Copenhagen adduction; groin problems 13.5% vs 21.3%.
- **[McKenzie 2022]** McKenzie A, Crowley-McHattan Z, Meir R, Whitting J, Volschenk W. Bench, bar, and ring dips: do kinematics and muscle activity differ? *Int J Environ Res Public Health* 19(20):13211. https://pmc.ncbi.nlm.nih.gov/articles/PMC9603242/ — the bench dip needs the most shoulder extension of the three and the lowest peak triceps activity (0.83 vs 1.04–1.05 mV).
- **[Oliveira 2009]** Oliveira LF, Matta TT, Alves DS, Garcia MA, Vieira TM. Effect of the shoulder position on the biceps brachii EMG in different dumbbell curls. *J Sports Sci Med* 8(1):24–9. https://pmc.ncbi.nlm.nih.gov/articles/PMC3737788/ — standing and incline curls load the biceps across the whole range, peaking near the top (up to 95% of max RMS); the preacher curl only near the start (80%); lowering reads well below lifting.
- **[ACE 2014]** Porcari J, et al. (ACE-sponsored, University of Wisconsin–La Crosse). ACE study reveals best biceps exercises. https://www.acefitness.org/education-and-resources/professional/prosource/august-2014/4933/ace-study-reveals-best-biceps-exercises/ — 16 subjects, 8 curls: the concentration curl drew significantly more biceps activity than the rest and less anterior deltoid. Not peer reviewed.
- **[Kleiber 2015]** Kleiber T, Kunz L, Disselhorst-Klug C. Muscular coordination of biceps brachii and brachioradialis in elbow flexion with respect to hand position. *Front Physiol* 6:215. https://pmc.ncbi.nlm.nih.gov/articles/PMC4526813/ — biceps alike in supinated and neutral grips; brachioradialis takes more as the forearm pronates.
- **[Marcolin 2018]** Marcolin G, Panizzolo FA, Petrone N, et al. Differences in electromyographic activity of biceps brachii and brachioradialis while performing three variants of curl. *PeerJ* 6:e5165. https://pubmed.ncbi.nlm.nih.gov/30013836 — dumbbell, straight-bar and EZ-bar curls all work both muscles through the full range.
- **[Maeo 2023]** Maeo S, Wu Y, Huang M, et al. Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position. *Eur J Sport Sci* 23(7):1240–50. https://pubmed.ncbi.nlm.nih.gov/35819335/ — overhead extension grew the long head 1.5× more than a pushdown.
- **[Kholinne 2018]** Kholinne E, Zulkarnain RF, Sun YC, et al. The different role of each head of the triceps brachii muscle in elbow extension. *Acta Orthop Traumatol Turc* 52(3):201–5. https://pubmed.ncbi.nlm.nih.gov/29503079/ — long head leads with the arm at the side, the medial head from 90° of elevation up; every head works in every position.
- **[Single-leg bridge 2017]** A modified single-leg bridge with the knee at 135° vs the traditional 90°. https://pmc.ncbi.nlm.nih.gov/articles/PMC5534144 — the traditional single-leg bridge drew the most hamstring activity (about 40% MVIC); opening the knee to 135° kept gluteal activity high and lowered the hamstrings.
- **[Platform bridge 2025]** Single-leg bridge on 20, 40 and 60 cm platforms. *Int J Sports Med* 46(6):430–6. https://www.thieme-connect.de/products/ejournals/html/10.1055/a-2537-6350 — heel on a platform at 20° of knee flexion; on 40–60 cm platforms semitendinosus and biceps femoris exceeded 90% MVIC at maximal speed. Our bench is 44.5 cm.
- **[Wrist ROM]** Wrist goniometry in a mixed sample: flexion 74 ± 13°, extension 67 ± 14°. https://pmc.ncbi.nlm.nih.gov/articles/PMC6535937/ ; functional ROM (40 subjects): daily tasks need 54° flexion, 60° extension. https://mayoclinic.elsevierpure.com/en/publications/functional-ranges-of-motion-of-the-wrist-joint/
- **[ACE wrist curl]** ACE exercise library, dumbbell wrist curl (flexion). https://www.acefitness.org/resources/everyone/exercise-library/30/dumbbell-wrist-curl-flexion/ — forearms supported, wrists just past the support, only the wrist moves. No electromyography study of the free-weight wrist curl or extension turned up in search; the muscles section says so.
- **[Youdas 1992]** Youdas JW, Garrett TR, Suman VJ, et al. Normal range of motion of the cervical spine: an initial goniometric study. *Phys Ther* 72(11):770–80. https://experts.umn.edu/en/publications/normal-range-of-motion-of-the-cervical-spine-an-initial-goniometr/ — healthy young adults reach roughly 50–65° flexion, 60–85° extension and about 45° side bend (ranges as commonly quoted from this study; I could not open the full text). The rig's limits (50 / 60 / 40) sit inside them, so the rig, not the source, bounds the neck reps.
- **[Thoomes-de Graaf 2020]** Normative values of cervical range of motion for both children and adults: a systematic review. https://epublications.regis.edu/facultypubs/98 — the review to check exact adult values against.
- **[Conley 1997]** Conley MS, Stone MH, Nimmons M, Dudley GA. Specificity of resistance training responses in neck muscle size and strength. *Eur J Appl Physiol* 75(5):443–8 (secondary summary: https://bretcontreras.com/neck-training-101/; I could not open the paper) — 12 weeks of added head-extension training added 13% neck muscle cross-section and 34% extension strength; whole-body training alone did neither.
- **[Wilk 2021] [Schoenfeld 2015]** As cited in `docs/form/arms.md`: a slower lowering than lift, 0.5–8 s per rep. https://pmc.ncbi.nlm.nih.gov/articles/PMC8310485/ ; https://pubmed.ncbi.nlm.nih.gov/25601394/
- **[Soucie 2011]** Soucie JM et al. Range of motion measurements: reference values and a database for comparison studies. Haemophilia 17(3):500–507, 2011 (CDC normal joint range of motion study). https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html — normal elbow flexion (about 140–145°) and forearm rotation ranges, used as in `docs/form/arms.md`.

## Equipment

**No canonical machine is missing.** The group file lists `missing: []` for all 53. The catalog's support labels (Seated bench, Flat bench, Adjustable bench, Hip thrust bench, Preacher curl bench for the Scott curl) all collapse to `adjustable-bench`; resistance is `prop-barbell` + plates, `prop-ez-bar` + plates, `prop-dumbbell`, `prop-kettlebell`, plates alone, or bodyweight. One bench model covers every exercise; what changes is its angle, its yaw under the lifter, and which face or edge he uses.

The bench's 0.445 m pad height is 3–4 cm above Contreras's preferred 0.41 m hip-thrust back-rest and at the catalog's 18 in (0.46 m) "typical flat bench" for the Copenhagen planks. Keep it: Contreras's upper limit is the tibial tuberosity (about 0.47–0.50 m on a 1.78 m man), and the catalog asks for a flat bench.

### Bench states and placements by family

| Family | `backAngleDeg` / `seatTiltDeg` | Bench yaw under the lifter (lifter faces +Z) | What he touches |
|---|---|---|---|
| Seated forearm-on-thigh wrist work | 0 / 0 | 90° (sits across the pad, as in the photos) | Sit bones on the pad's centre line; feet on the floor |
| Kneeling single-arm wrist work | 0 / 0 | 90° (long side in front of him) | Forearm across the 0.29 m pad width, wrist just past the far edge; free forearm and hand on the pad; knees on the floor |
| Seated dumbbell curls; seated overhead extensions | 0 / 0 | 0° (sits on the seat end, bench running behind him) | Sit bones 0.20–0.25 m up the seat from its hinge end (pelvisBottom near z 0.23–0.28); feet flat in front of the front foot bar |
| Concentration curls | 0 / 0 | 90° (across the pad, photos) | Sit bones on the pad; elbow on the inner thigh |
| Back-on-bench curls | 45 / 0 (incline), 0 / 0 (lying) | 0° (incline: as `incline-dumbbell-biceps-curl.ts`); 0° lying with the head at the head end | Seat, back pad, head (incline); back pad, sacrum, feet (lying) |
| Spider curl | 45 / 0 | 180° (he faces the backrest's top end, straddling the seat) | Chest and belly on the back pad; balls of the feet on the floor |
| Scott curl | 85 / 0 (pivot limit) | 0°, he stands behind the backrest (the strut side) | Chest on the backrest's rear face; working upper arm's back on its padded front face; free hand on its top edge |
| Skull crushers, pullovers | 0 / 0 | 0°, head end toward −Z | As `ez-bar-skull-crusher.ts`: sacrum, upper back, occiput on the back pad, feet on the floor |
| Bench dips | 0 / 0 | 90° (long side behind him) | Heels of both hands on the pad's near long edge |
| Hip thrusts | 0 / 0 | 90° (long side behind him) | Lower shoulder blades on the pad's near long edge |
| Feet-elevated bridges | 0 / 0 | 90° (long side in front of him) | Heels on the pad 4–8 cm in from its near edge; upper back, head and arms on the floor |
| Copenhagen planks | 0 / 0 | 0° (pad running along Z, across the body line) | Inner ankle (long lever) or inner knee and shin (short lever) of the top leg on the pad; bottom forearm on the floor |
| Neck | 0 / 0 | 0° prone or supine with the head past the head end; side bend 0° with the armpit at the head end | Chest (extension), shoulder blades (curl), lower shoulder (side bend) at the pad's −Z end |

### Prop handles that don't exist yet

These are additions to existing props, not new machines. Each blocks a closed grasp where the catalog asks for one.

| Gap | Real thing and size | Exercises | Recommended fix | Interim depiction |
|---|---|---|---|---|
| Plate rim handles | A hand pinching a plate's rim either side, thumbs on the face: rim thickness 12–19 mm (5–20 kg) | the three neck exercises | Add `rim_L`, `rim_R` (and `rim_top`) `HandleSpec`s to each `prop-plate-*` in `build_machines.py`: on the rim at ±0.9 r, axis tangent, radius = half the plate thickness, grip `pinch` | Hands open (`grips: "open"`) laid flat on the plate's face near its rim; the plate placed from head anchors in `propState`; no grasp |
| Kettlebell horns | The two vertical sides of the handle, about 0.10–0.12 m apart on a 16–24 kg bell, 33–35 mm thick | kettlebell-hip-thrust, single-leg-kettlebell-hip-thrust | Add `horn_L`, `horn_R` to `prop-kettlebell` (axis vertical in the bell's frame, ±0.05–0.06 m, radius 0.016, grip `neutral`) | Both hands open on the bell's body; or one hand (`hook`) on `grip` and the other open on the bell |
| Dumbbell head as a handle | Palms cupping the inner face of the top head, thumbs and index fingers crossed round the handle (the "diamond") | seated-dumbbell-overhead-triceps-extension | Add `head_top` to `prop-dumbbell`: a palm-contact surface on the inner face of one head, used with `braceHandOnSurface`-style goals on a moving prop | Both hands on the vertical handle with `keepGraspSpan` and the grasps 0.03 m apart; the hands overlap the 0.13 m handle, so expect a grasp-overhang warning |
| Dumbbell resting on the hips | Ends of the dumbbell on the upper thighs and hip bones, palms pressing the heads down | dumbbell-hip-thrust, single-leg-dumbbell-hip-thrust | None needed for the weight (place it from `pelvisFront` in `propState`); hands need a palm-on-prop contact | Palms open on the heads' outer faces; the load sits on the pelvis, the hands carry nothing |
| Fat grip sleeve | Fat Gripz: 57 mm (2.25 in) outer diameter, about 0.11 m long, rubber | seated-fat-grip-dumbbell-biceps-curl, seated-fat-grip-dumbbell-hammer-curl | A `prop-fat-grip` sleeve GLB carried with the dumbbell, and a grasp radius of 0.0285 m | Pass the dumbbell `grip` handle with `radius: 0.0285` to `graspProp` (the finger wrap follows the radius); the sleeve itself won't show |
| Hip thrust pad | A 0.40–0.45 m foam sleeve, about 0.10 m across, round the bar's middle | barbell-hip-thrust | Optional `prop-bar-pad` | Leave it out (the catalog calls it optional); allow the bar 3 cm of soft-tissue press on the pelvis |

Product reference for the fat grip: Fat Gripz original 2.25 in diameter (https://www.fatgripz.com/). Kettlebell horn spacing is a judgement from competition and cast-iron bell drawings (unsourced; check against the canonical bell's own handle width before adding anchors).

## Families

### Family: Seated forearm-on-thigh wrist curls and extensions (6 exercises; nearest existing builder or spec: none; take the bench seat from `_bench.ts` `sitOnSeat`/`lieOnBench` and dumbbell clearance from `_dumbbells.ts`)

**Movement.** Sit across the flat bench (yaw 90°, the photos), feet flat about hip width (heels ±0.12–0.15 m), shins near vertical, knees 85–95°. Lean forward at the hips until the forearms lie along the tops of the thighs with the wrists 3–6 cm past the front of the knees (catalog "slightly in front of your knees"). The trunk leans 35–45° from vertical in the photos with a rounded upper back. Only the wrists move; forearms, elbows, trunk and legs stay still.

| Joint | Start (stretched) | End (contracted) | Note |
|---|---|---|---|
| root.pitch | +30..+35 | same | derived from the photos |
| hip.flex | 105..115 | same | thighs near level on a 0.445 m seat; the rest of the lean is spine (hip.flex limit is 125) |
| lumbar.flex / thoracic.flex | 8..15 / 12..20 | same | rounded upper back, photos |
| knee.flex / ankle.dorsi | 88..95 / 0..8 | same | |
| shoulder.elev / plane | 30..40 / 85..95 | same | upper arms angled down-forward to the thighs |
| elbow.flex | 75..95 | same | forearms on the thighs |
| forearm.pron | curl −75..−85 (underhand); extension +75..+85 (overhand) | same | catalog grip |
| wrist.flex | curl −60..−70; extension +55..+70 | curl +55..+70; extension −45..−60 | [Wrist ROM] flexion 74 ± 13°, extension 67 ± 14°; under load a trained lifter's end range sits near the mean |

Bar or dumbbell path: an arc about the wrist joint of radius 0.09–0.10 m (the grip anchor's reach) through 115–135°, rising about 0.15 m, in the sagittal plane of each forearm. Barbell grip: hands at ±0.15–0.19 m (about knee width; the photos show the hands over the knees). Dumbbells: one in each hand at ±0.13–0.17 m, handles across (along X).

**Engine notes.**
- Support `seated`, `passive: ["hip", "knee", "ankle", "lumbar", "thoracic", "neck"]`; required contacts: `pelvisBottom` on `adjustable-bench.back_pad` (sitting across the pad, use whichever pad the sit bones land on), soles flat (`solesOnFloor()`), and each forearm on its thigh: `forearmMid_L/R` within 1.5 cm of `thighFront_L/R` every frame. A forearm resting on a thigh is a contact between two body parts; the engine has no body-on-body contact force, so the forearm's weight and the load's reaction at the elbow must come from shoulder and elbow muscles unless `support.passive` lists `shoulder` and `elbow` too. Recommend listing both as passive: the catalog says the forearms rest on the thighs and only the wrists work. Without it the elbow flexors and shoulders will out-work the wrist flexors (`muscle-mismatch`).
- Grasps: barbell `graspProp(side, "bar", propHandles("prop-barbell").grip)` at `{ at: ±0.17 }` with `keepGraspSpan`, `support.bars: [["grip_L", "grip_R"]]`; dumbbells `graspProp(side, "db"+side, …grip)`. Grip `hang` (the bar sits in the fingers at the start of a curl); `bar` for extensions.
- Loads: `{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }` for the bar; `{ anchor: "grip_side", share: 1 }` per dumbbell.
- Two-key rep. Wrist curl and extension: start at the stretch, end at the contraction, `LIFT_FIRST` (1.3 s lift, 2 s lower).
- **Finger-flexion variants (engine gap).** The bar rolls from the palm to the middle finger bones at the bottom (catalog: "should no longer be fully contacting the palm side of your knuckles"), about 3–4 cm toward the fingertips, and the fingers curl closed as it rises. The rig's fingers are presets set by the grasp, and a grasp's handle offset is fixed for the rep, so the roll can't be shown. Recommended: an engine option for a grasp to blend between two grips (`hook` with the handle 0.035 m further out along the fingers, to `bar`) across the rep. Until then these three depict as the plain wrist curl with a 5° deeper start; see "Not feasible as a two-pose rep".

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Forearms on thighs | "keeping your forearms resting on your thighs": `forearmMid` within 1.5 cm of `thighFront`, every frame | catalog |
| Wrists past the knees | "wrists situated slightly in front of your knees": wrist joint 2–7 cm ahead of `kneeFront` along the thigh | catalog |
| Load clear of the legs | "the bar should not be contacting your legs": bar/dumbbell colliders ≥1 cm from the shins and knees every frame | catalog |
| Only the wrists move | "All motion should come from your wrists": elbow.flex and shoulder.elev each span ≤5° while wrist.flex spans ≥100° | catalog |
| Stretch (curl) | "palms … facing forward": wrist.flex ≤ −55 at the start | catalog, [Wrist ROM] |
| Contraction (curl) | "palms should be angled back toward you": wrist.flex ≥ +50 at the end | catalog |
| Mid-point (curl) | "palms facing straight up when your hands are aligned with your forearms": passes wrist.flex 0 mid-rep (implied by the two ends) | catalog |
| Stretch (extension) | "palms … directed at an angle down and back": wrist.flex ≥ +50 at the start | catalog |
| Contraction (extension) | "palms should be angled forward": wrist.flex ≤ −40 at the end | catalog |
| Grip | curl underhand forearm.pron ≤ −70; extension overhand ≥ +70, every frame | catalog |
| Controlled lowering | lower ≥1.5 s and slower than the lift (`checkControlledLowering`) | catalog "in a controlled manner"; [Wilk 2021] |
| Feet | soles flat and still (`feetFlatCheck`) | photos |

**Muscles.** Curls: catalog primary forearms (palmaris longus, flexor carpi radialis and ulnaris, flexor digitorum superficialis and profundus, flexor pollicis longus); finger-flexion versions add gripping. Extensions: forearms (extensor carpi radialis longus and brevis, extensor carpi ulnaris, extensor digitorum, indicis, digiti minimi). No electromyography study of a free-weight wrist curl or extension turned up; the model's wrist strengths (`muscles.ts`: flexion 24 N·m, extension 14 N·m per side) set what loads are sensible. Expected: forearms lead by far; nothing else should be more than ticking over once the forearms and upper arms rest as passive.

**Clipping and realism risks.**
- Dumbbell inner heads at the start of the curl hang in front of the knees and between them: with hands at ±0.15 and the handle across, inner heads reach ±0.0 to ±0.02, so the two dumbbells touch each other and the inner knees. Real lifters angle the handles slightly (thumbs out) or set the hands at ±0.17–0.20. Keep heads ≥1 cm apart and off the knees with `dumbbellsClearOfBody`.
- The bar at the bottom of a curl hangs 0.09–0.10 m below the wrists, just in front of the shins; with the wrists only 2 cm past the knees it touches the patellae. Wrists 4–6 cm past.
- Forearms sinking into the thighs: soft-tissue press ≤2–3 cm; add `keepApart` on `forearm_*` vs `thigh_*` capsules at contact depth.
- Sitting across a 0.29 m pad, the backs of the thighs leave its front edge after 0.10–0.15 m; keep `thighBack` off the edge (≤1.2 cm into it), as `lieOnBench` does.

**Variants.**

| slug | Differs from base (exact settings) | Default load (80 kg trained, ~10 reps) | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| seated-barbell-wrist-curl | barbell, underhand, hands ±0.17 | 30 kg total (bar + 5 kg/side) | `LIFT_FIRST` | — | none |
| seated-barbell-finger-flexion-wrist-curl | as above, bar rolls to the fingers at the start (engine gap) | 30 kg total | `LIFT_FIRST` | — | depict-only until grip blending exists |
| seated-dumbbell-wrist-curl | two dumbbells, underhand, hands ±0.17 | 12 kg perSide | `LIFT_FIRST` | — | none |
| seated-dumbbell-finger-flexion-wrist-curl | as above with finger roll (engine gap) | 12 kg perSide | `LIFT_FIRST` | — | as above; photo frame 2 shows the handles angled with thumbs out |
| seated-barbell-wrist-extension | barbell, overhand (pron +80), start flexed +60, end extended −50 | 20 kg total (empty bar; catalog warns 20 kg is a lot for most) | `LIFT_FIRST` | — | catalog suggests the dumbbell version may suit better; follow the catalog's bar |
| seated-dumbbell-wrist-extension | two dumbbells, overhand | 8 kg perSide | `LIFT_FIRST` | — | none |

### Family: Kneeling single-arm wrist work on the bench (3 exercises; nearest existing builder or spec: none; the kneeling hint `POSTURE_HINTS.kneeling`)

**Movement.** Kneel beside the flat bench's long side (bench yaw 90°, long axis along X in front of the lifter), working forearm laid across the pad's 0.29 m width, palm up (curl) or down (extension), elbow on the near half of the pad and the wrist just past the far edge (forearm 0.26 m + pad 0.29 m: elbow 2–5 cm in from the near edge, wrist joint 0–3 cm past the far edge). Sit the hips back toward the heels and incline the trunk until the elbow rests comfortably; the free forearm lies on the pad too with that hand gripping the far edge. Only the working wrist moves. The catalog's "Alternative names" call it the *kneeling* single-arm version; there are no photos.

| Joint | Value (held) | Note |
|---|---|---|
| knee.flex | 110..130 | hips back toward the heels, not sitting on them (derived) |
| hip.flex | 60..80 | |
| ankle.dorsi / toes | −30..−40 (plantarflexed, insteps on the floor) | knees and instep on a mat; `instep` anchors exist |
| root.pitch | +40..+55 | trunk inclined toward the bench |
| lumbar.flex / thoracic.flex | 0..8 / 0..10 | |
| shoulder.elev / plane (working) | 50..70 / 85..95 | arm reaching forward-down to a pad 0.445 m high |
| elbow.flex (working) | 5..25 | catalog sets up with a straight elbow, then sits back "until your elbow is comfortably supported" |
| forearm.pron (working) | curl −80; extension +80 | |
| wrist.flex (working) | curl −60..−70 → +55..+70; extension +55..+70 → −45..−60 | as the seated family |
| free arm | elbow 60..90, forearm on the pad, hand curled over the far edge | `braceHandOnSurface` on the pad top near the far edge, `grips: "flat-floor"` (no grasp on a pad edge exists) |

**Engine notes.** Support `supported` (the knees and the pad carry him) or `planted` with contacts: both knees (`kneeFront_L/R` and the instep anchors, normal up), the working forearm on the pad (`forearmMid_side`, `elbowTip_side`), the free palm (`palmContact`). Passive: the working elbow and shoulder are on the pad, so list `shoulder` and `elbow` on the working side only if the engine accepts per-side passive joints (it lists joint families, not sides: an engine gap; listing `elbow` passive for both is harmless since the free elbow does no work). One grasp: `graspProp(side, "db", grip)`; the free hand holds nothing. Load: `{ anchor: "grip_side", share: 1, grip: "hang" }`. Two-key, `LIFT_FIRST`. Laterality `unilateral`: the right hand works, the left braces, `mirrored` off.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Forearm and elbow supported | "keep your forearm and elbow supported on the bench": `forearmMid` and `elbowTip` within 1.5 cm of the pad top every frame | catalog |
| Wrist off the edge | "wrist hanging just off the edge": wrist joint 0–4 cm past the pad's far edge | catalog |
| Dumbbell clear of the bench | "If the dumbbell touches the bench … scoot your forearm forward": dumbbell collider ≥1 cm off the pad every frame | catalog |
| Wrist only | "exclusively through wrist motion": working elbow.flex and shoulder.elev each span ≤5° | catalog |
| Ends (curl) | start "knuckles below your wrist", wrist.flex ≤ −55; end "knuckles higher than your wrist", ≥ +50 | catalog, [Wrist ROM] |
| Ends (extension) | start wrist.flex ≥ +50 ("knuckles below your wrist"); end ≤ −40 ("wrist cocked back and your knuckles higher than your forearm") | catalog |
| Shoulder relaxed | "keep your shoulder relaxed": working clavicle.elev ≤ 10 | catalog |
| Controlled lowering | `checkControlledLowering`, lowering ≥1.5 s | catalog |

**Muscles.** As the seated family. The free arm's muscles should stay quiet.

**Clipping and realism risks.** The dumbbell head at the curl's start hangs 0.09–0.10 m below the far edge and right against the pad's end face and the bench spine below it (spine top 0.285 m; dumbbell bottom at about 0.445 − 0.10 − 0.08 ≈ 0.27 m): the head will sit on or in the spine if the wrist is not 3+ cm past the edge. Keep the dumbbell's handle along the bench (neutral to the edge) so its heads straddle the hand, not point into the pad. The knees under the near long edge: the pad overhangs nothing at the side, but the front/rear foot bars (0.40–0.52 m wide at z ±0.45/−0.70 in the bench's frame) sit at the ends; kneel in the middle of the long side.

**Variants.**

| slug | Differs from base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| single-arm-dumbbell-wrist-curl | underhand, curl | 14 kg | `LIFT_FIRST` | right hand works; left forearm braced on the pad | no photos; catalog support "Adjustable bench / Flat bench" |
| single-arm-dumbbell-finger-flexion-wrist-curl | as above with the finger roll (engine gap); catalog: "Your fingertips should remain wrapped around the handle" | 14 kg | `LIFT_FIRST` | as above | depict-only until grip blending exists |
| single-arm-dumbbell-wrist-extension | overhand, extension | 8 kg | `LIFT_FIRST` | as above | none |

### Family: Seated dumbbell curls on a flat bench (7 exercises; nearest existing builder or spec: `_standing-curl.ts` (standing curls) and `incline-dumbbell-biceps-curl.ts` for the bench seat)

**Movement.** Sit on the seat end of a flat bench facing away from it (photos), trunk upright, feet flat in front, arms hanging at the sides with straight elbows. Curl by bending the elbows only; upper arms stay at the sides; lower under control. What changes between variants is the forearm's turn and when it turns.

| Joint | Bottom (start) | Top (end) | Note |
|---|---|---|---|
| root.y / root.z / root.pitch | seat 0.445 + 0.07..0.09 / pelvisBottom 0.20–0.25 m up the seat from its hinge / −2..+3 | same | upright; "sit down … with an upright posture" |
| hip.flex / knee.flex / ankle.dorsi | 85..95 / 85..100 / 0..10 | same | heels ±0.18–0.22, 0.55–0.65 m in front of the seat's hinge end (in front of the front foot bar at z 0.45) |
| lumbar / thoracic / neck | 0 / 0 / 0..5 | same | |
| clavicle.elev / prot | −6..10 / −14..8 | same | `SHOULDERS_SET` (`_arms.ts`) |
| shoulder.elev / plane | 8..14 / 60..80 | 12..20 / 70..85 | the standing curl's values: 4–7° forward of plumb, up to ≈15° with the forearm up |
| shoulder.twist | held within ±5 of its start | | `steady` on `elbowHingeYaw` as in the incline curl |
| elbow.flex | 3..8 | ≥130 (fully flexed, forearm on the biceps) | [Soucie 2011] via `docs/form/arms.md` |
| forearm.pron | per variant | per variant | |
| wrist.flex / dev | −8..8 / −12..5 | same | "keep your wrists straight" |

**Engine notes.** Same set-up as `incline-dumbbell-biceps-curl.ts` with `backAngleDeg: 0`: `seated` support with `passive: ["hip", "knee", "ankle", "lumbar", "thoracic", "neck"]`, `benchContacts({ head: false })` but sit-only (no back contact on a flat bench: drop the sacrum and upper-back pad goals; the trunk balances on the seat and is held upright by a `lockAngle` on lumbar/thoracic). Grasps `graspProp(side, "db"+side, grip)`, loads `{ anchor: "grip_side", share: 1, grip: "hang" }` each. `effort: true`, `steady` elbow hinge yaw, `holdShouldersSet`, `dumbbellsOffTrunk` and `clearOfMidline` as in the incline curl. Plain, hammer and reverse curls are two-key reps with `LIFT_FIRST`. The two Zottman curls need four waypoints (`waypoints`, `"cycle"`), listed in the variants table. The fat-grip biceps curl turns the forearm between the keys (neutral at the bottom, underhand at the top), which a two-key rep does by itself.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Upright, feet flat | "sit down … with an upright posture and your feet flat on the floor": trunk lean ≤6° every frame; `feetFlatCheck` | catalog |
| Upper arms fixed | "keeping your upper arms fixed at your sides (rather than allowing your upper arms to swing forward)": upper arm ≤15° forward of plumb and swinging ≤15° (`upperArmForward`, as the incline curl) | catalog |
| Arms by the sides | "continue to keep your upper arms positioned by your sides": `upperArmOut` ≤20° | catalog |
| Full flexion | "After your elbows have fully flexed": elbow.flex ≥130 at the top | catalog, [Soucie 2011] |
| Full extension | "until your elbows have returned to an extended position": elbow.flex ≤8 at the bottom | catalog, [Oliveira 2009] |
| Grip held | per variant, forearm.pron inside its band every frame (or every frame of its phase for the Zottmans) | catalog |
| Shoulders set | `checkShouldersSet` (`SHOULDERS_SET`) | `docs/form/arms.md` |
| Wrists straight | `checkWristsNeutral(cue, SIDES, 20)` (fat grip: "Maintain a tight grip … with straight wrists", ≤15) | catalog |
| Controlled lowering | `checkControlledLowering`, ≥1.5 s | catalog, [Wilk 2021] |

**Muscles.** Catalog: biceps group (biceps long and short heads, brachialis, brachioradialis); reverse, Zottman and both fat-grip curls add forearms as secondary. Measured: supinated curls load the biceps across the range, peaking near the top, lowering well below lifting [Oliveira 2009]; neutral and pronated grips shift work to the brachioradialis, which the body map shows on the forearm [Kleiber 2015; Marcolin 2018]. The reverse curl's forearms reading above the biceps is expected (catalog: "may train your biceps somewhat less effectively"). Front delts tick over (the arm hangs 5–15° forward with the weight out front at mid-rep), as on the standing hammer curl.

**Clipping and realism risks.**
- **Dumbbells and thighs.** Seated, the hands hang at about 0.50 m, beside thighs whose tops are at about 0.60 m. An underhand dumbbell's handle runs across (along X), so its inner head reaches 0.165 m toward the midline from the grip, into the thigh. Real lifters hang the arms 10–20° out from the sides with the carrying angle taking the dumbbells past the hips, and the inner head sits beside or just over the outer thigh. Hold `upperArmOut` at 14–18° and `handAcross` −8..−3 as the incline curl does, and keep `dumbbellsOffTrunk` with `thigh_L/R` listed. Hammer and reverse grips run the handle fore–aft and clear easily.
- **Dumbbells and the bench.** Sitting at the seat end, the seat pad runs behind and under the hips; the dumbbells hang outside its 0.30 m width (±0.15) but their lower heads at the bottom are at about 0.42 m, below the pad top: keep them ≥3 cm outside the pad's side faces (`clearOfMidline(body, 0.18, 0.5, …)`).
- **Forearm into the biceps at the top**, and the dumbbell's inner head into the chest or shoulder at full flexion (underhand). `keepApart` forearm–upper arm at contact depth.
- **Heels and the bench's front foot bar** (0.40 m wide, 0.06 high at z 0.45 in the bench's frame): place heels in front of it or wider than ±0.22.

**Variants.**

| slug | Differs from base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| seated-dumbbell-biceps-curl | underhand throughout: forearm.pron −85..−60 | 14 kg perSide | `LIFT_FIRST` | — | none; photos show a flat bench, no back support |
| seated-dumbbell-hammer-curl | neutral throughout: forearm.pron −10..+10 | 16 kg perSide | `LIFT_FIRST` | — | none |
| seated-dumbbell-reverse-curl | overhand throughout: forearm.pron +70..+85 | 10 kg perSide | `LIFT_FIRST` | — | none |
| seated-dumbbell-zottman-curl | 4 waypoints, `"cycle"`: (0) bottom, pron −80, elbow 5; (1) top, pron −80, elbow ≥130 (curl 1.3 s); (2) top, pron +80 (turn 0.5 s); (3) bottom, pron +80 (lower 2.0 s); then back to (0) by turning to −80 at the bottom (0.5 s). Holds 0.15–0.3 s at each | 11 kg perSide | curl 1.3 s, lower 2 s | — | Catalog lists wrist extension as a secondary action: a pronated lowering loads the wrist extensors isometrically, not by wrist motion; keep wrists straight |
| seated-dumbbell-inverse-zottman-curl | 4 waypoints: (0) bottom pron 0; (1) top pron 0 (curl); (2) top pron −80; (3) bottom pron −80 (lower); turn back to 0 at the bottom | 12 kg perSide | as above | — | none; no photos |
| seated-fat-grip-dumbbell-biceps-curl | fat grip (grasp radius 0.0285); start pron 0 (neutral), end pron −80 (turns while curling, catalog "turning your palms to face up and then back toward you"); two keys, the turn rides the interpolation | 12 kg perSide | `LIFT_FIRST` | — | fat-grip sleeve GLB missing (interim: radius only). Check that the pronation turn doesn't make the forearm muscles flicker |
| seated-fat-grip-dumbbell-hammer-curl | fat grip; neutral throughout | 12 kg perSide | `LIFT_FIRST` | — | as above |

### Family: Concentration curls (2 exercises; nearest existing builder or spec: none; borrow the dumbbell helpers in `_dumbbells.ts`)

**Movement.** Sit across the flat bench (yaw 90°, photos) with the legs spread wide, feet flat. Lean forward at the hips, take the dumbbell from between the feet, sit back slightly until it hangs clear of the floor, and press the back of the working elbow against the inside of the same-side thigh, a hand's width above the knee. The whole arm points straight down. Curl by bending the elbow only; the rest of the body stays still. The free hand rests on the other thigh.

| Joint | Bottom (start) | Top (end) | Note |
|---|---|---|---|
| root.pitch | +30..+40 | same | photos |
| hip.flex / hip.abd / hip.rot | 105..120 / 25..35 / externally turned 10..20 | same | "legs spread wide apart"; heels ±0.35–0.45 m |
| knee.flex / ankle.dorsi | 80..95 / 0..10 | same | |
| lumbar.flex / thoracic.flex | 5..12 / 8..15 | same | |
| shoulder (working) elev / plane | 30..40 / 85..95 | same ±5 | arm plumb in the room: shoulder flexion ≈ the trunk's lean (derived) |
| shoulder.twist (working) | held ±5 | | |
| elbow.flex (working) | 3..8 | ≥130 | "fully straightened" / "fully bending your elbow" |
| forearm.pron (working) | curl −60..−85 (underhand, "palm angled forward and in"); hammer −10..+10 | same | catalog |
| free arm | palm on the opposite thigh above the knee, elbow 20..40 | same | `braceHandOnSurface` is for equipment; a palm on a thigh is a body-on-body contact (engine gap) — interim `grips: "flat-floor"` with a `pin` of `palm_side` to `thighFront` |

Dumbbell path: an arc of radius about 0.35 m (elbow to grip) from hanging plumb in front of the shin, between the feet, up to the front of the same shoulder (catalog "arcing motion"), in a plane angled 10–25° in toward the midline because the elbow sits on the inner thigh.

**Engine notes.** Support `seated`, passive hip/knee/ankle/lumbar/thoracic/neck. The elbow on the thigh: `upperArmBack_side` or `elbowTip_side` within 1.5 cm of `thighInner_side` every frame. This is a body-on-body contact the load model doesn't carry; the thigh's push is what stops the upper arm swinging, so without it the shoulder flexors and extensors hold the arm (small: the arm is plumb). Recommend no passive shoulder; check the front delts stay quiet (ACE 2014 measured them low). One grasp, `graspProp(side, "db", grip)`; load `{ anchor: "grip_side", share: 1, grip: "hang" }`. Two keys, `LIFT_FIRST`. Laterality `unilateral` (right arm works), `mirrored` off.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Elbow pinned | "keeping your elbow pinned against your inner thigh": `elbowTip`/`upperArmBack` within 1.5 cm of `thighInner` every frame | catalog |
| Arm plumb at the start | "your entire arm should be directed straight down toward the ground": upper arm within 10° of vertical at the start | catalog |
| Body still | "the rest of your body should remain stationary": root moves ≤1 cm, lumbar/thoracic span ≤3° | catalog |
| Full flexion / extension | elbow.flex ≥130 at the top, ≤8 at the bottom | catalog |
| Grip held | curl pron ≤ −55; hammer within ±12, every frame ("avoid rotating your palm") | catalog |
| Dumbbell off the floor | ≥3 cm above the floor at the bottom | catalog step 4 |
| Controlled lowering | "avoid letting the weight rapidly swing your forearm down": `checkControlledLowering` | catalog |

**Muscles.** Catalog: biceps group (long and short heads, brachialis, brachioradialis). Measured: the concentration curl drew the most biceps activity of eight curls and less anterior deltoid than the barbell curl [ACE 2014]; the hammer version moves work to brachioradialis [Kleiber 2015]. Expect biceps and brachialis to lead; front delts quiet; forearms clearly working on the hammer.

**Clipping and realism risks.** The dumbbell at the bottom hangs between the feet and close to the inner shin and the other knee; at the top its inner head comes to the chest and chin. The working forearm sweeps past the inner knee. The upper arm presses into the thigh (2–3 cm of soft tissue is real). The bench across under the hips: with legs wide, the inner thighs leave the pad's front edge within 0.1 m.

**Variants.**

| slug | Differs from base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| dumbbell-concentration-curl | underhand, pron −60..−85 | 14 kg | `LIFT_FIRST` | right arm works; left palm on the left thigh | none |
| concentration-hammer-curl | neutral, pron −10..+10 ("palm back toward you" with the arm hanging is neutral) | 16 kg | `LIFT_FIRST` | as above | no photos |

### Family: Back-on-bench curls: incline and lying (3 exercises; nearest existing builder or spec: `incline-dumbbell-biceps-curl.ts`)

**Movement.** Back on the bench, arms hanging behind the line of the trunk so the long head of the biceps starts stretched; curl with the elbow only, upper arms still.

- **Incline (45°):** exactly the incline curl's set-up: seat flat (`seatTiltDeg: 0`), `seatAlong` 0.13, heels ±0.20 at z 0.53, upper back and head on the pad, arms plumb (shoulder.elev ≈ 48, plane ≈ −75), elbow 3..9 → ≥125.
- **Lying (flat):** lie on the flat bench with the head at its −Z end, feet flat at shoulder width (heels ±0.18–0.20), knees over the feet. Tuck the chin (neck.flex +20..+30) and crunch the top of the upper back just off the pad (thoracic.flex +8..+15) without rounding the shoulders forward. Let the straight arms hang down behind the trunk's plane, spread slightly to clear the bench, until the dumbbells are just above the floor; hold the upper arms there and curl.

| Joint | Incline ER start / end | Incline hammer start / end | Lying start / end |
|---|---|---|---|
| root.pitch | −45 | −45 | −84..−88 |
| shoulder.elev / plane | 45..50 / −70..−80, held | same | 40..48 / −55..−70 (arm down and out), held |
| shoulder.twist | −45..−65 (external), held | ±5, held | ±5, held |
| elbow.flex | 3..9 / ≥125 | 3..9 / ≥125 | 3..9 / ≥120 |
| forearm.pron | −85..−75 | −10..+10 | −85..−65 |
| neck.flex | 5 | 5 | +20..+30 |
| thoracic.flex | 0 | 0 | +8..+15 (upper back just off the pad) |

Lying: how far the arm can hang is set by the floor, not the shoulder. With the shoulder joint about 0.53 m up and 0.60 m from shoulder to grip, the grip clears 0.08 m only for elevation ≤ 48° (derived; dumbbell head radius 0.045 + 0.0016 kg). Incline externally rotated: the forearm curls out to the side and back in, so the dumbbell travels "outward away from your sides before arcing in toward the sides of your shoulders" (catalog).

**Engine notes.** Copy the incline curl's goals (`lieOnBench`, `holdShouldersSet`, `dumbbellsOffTrunk`, `clearOfMidline`, `steady` elbow hinge yaw). Lying: `lieOnBench` with `flat: true` and `head: false` (head is up), plus a `restOnPlane` on `upperBack` that allows ≤3 cm lift-off at its top (`traps` off the pad by 1–3 cm, `upperBack` on it); support `lying`, passive lumbar/thoracic. Incline ER: `shoulder.twist` is what's held, which the existing `steady` hinge-yaw goal does; add an `angleWithin` on twist. Two keys, `LIFT_FIRST`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| On the bench | incline: "Keep your upper back and the back of your head in contact with the bench" (`stayOnBenchCheck`, ≤2 cm); lying: buttocks and lower back on the pad, upper-back top 1–3 cm off | catalog |
| Upper arms still | "without moving your upper arms" / "keeping your upper arms fixed": shoulder.elev span ≤8° | catalog |
| Arms rotated out (ER) | "rotate your arms to direct your palms and the front of your biceps out to the sides": shoulder.twist ≤ −40 every frame; "backside of your hands close to pointing straight out to the side" at the top | catalog |
| Neutral grip (hammer) | pron within ±12 every frame | catalog |
| Chin tucked (lying) | "Tuck your chin toward your chest": neck.flex ≥ +15 every frame | catalog |
| Dumbbells above the floor (lying) | ≥2 cm at the bottom ("barely above the ground") | catalog |
| Ends | elbow ≤8 / ≥125 (lying ≥120) | catalog, `docs/form/arms.md` |
| Shoulders set | incline: protraction ≤8 (no rolling forward off the pad); lying: "without rolling your shoulders forward" same band | catalog, `docs/form/arms.md` |
| Controlled lowering | `checkControlledLowering` | catalog |

**Muscles.** Catalog: biceps group; incline hammer lists the same as stretched. Measured: the incline curl loads the biceps across the range, highest near the top [Oliveira 2009]. Lying curl: the catalog says the shoulder flexors work statically ("you will have to perform a static front raise effort"): front delts clearly working is expected, not a mismatch (consider adding them to `src/measured.ts` expectations as "clearly works"). External rotation of the humerus (ER curl): the cuff (filed under upper back in this model) holds the twist; ticks over.

**Clipping and realism risks.** Incline: dumbbell inner heads into the hips and belly at mid-curl (the incline curl needed `dumbbellsOffTrunk` at 800); ER: the forearm swings out, so the dumbbell's outer head goes wide and its inner head toward the upper arm at the top. Lying: hands hang beside the bench's 0.29 m pad, below its top (0.445): the dumbbells pass within a few cm of the pad's side faces and of the bench spine's legs; the arm spread (plane −55..−70) is what clears it. Lying feet on the floor beside the bench's front foot bar.

**Variants.**

| slug | Differs from base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| incline-externally-rotated-dumbbell-biceps-curl | 45°, shoulder.twist −45..−65 held, pron −85..−75 | 7 kg perSide | `LIFT_FIRST` | — | "If you lack the mobility … rotate them as close … as you comfortably can": hold twist inside the rig's −100 limit with 10° to spare. Catalog asks for no "proud chest" either: clavicle.prot −8..+5 |
| incline-hammer-curl | 45°, neutral (pron ±10) | 10 kg perSide | `LIFT_FIRST` | — | none; reuses the incline curl nearly verbatim |
| lying-dumbbell-biceps-curl | flat, head end, chin tucked, upper back top off the pad, arms at elev 40..48 / plane −55..−70 | 6 kg perSide | `LIFT_FIRST` | — | No photos. Catalog's set-up starts with palms facing each other then "Point your palms backward to assume an underhand grip": with the arm hanging behind the body, "backward" is supinated; use pron −85..−65 |

### Family: Spider curl (1 exercise; nearest existing builder or spec: `incline-dumbbell-biceps-curl.ts` for the grasps and checks, `chest-supported-dumbbell-row-elbows-out.ts` for chest on an incline pad)

**Movement.** Backrest at 45° (catalog: near 45°; up to 60° makes no difference to the stimulus), seat flat. Straddle the seat facing the backrest's top end, chest on the pad with the sternum 0.10–0.15 m below the pad's top end so the shoulders and head are past it, toes on the floor behind. Arms hang straight down, palms forward. Curl with the elbows only, upper arms vertical in the room throughout.

| Joint | Bottom (start) | Top (end) | Note |
|---|---|---|---|
| root.pitch | +40..+48 | same | trunk along the pad |
| hip.flex / knee.flex | 15..35 / 10..30 | same | legs reaching back to the toes; derived |
| ankle.dorsi / toes.ext | 0..15 / 40..60 | same | `plantBothToes` (balls of the feet on the floor) |
| neck.flex | −10..0 | same | "neck near a neutral position" with the head over the pad's end |
| shoulder.elev / plane | 40..48 / 85..95 | same ±5 | arm plumb in the room = shoulder flexion equal to the trunk's angle from vertical (derived) |
| elbow.flex | 3..8 | ≥130 | |
| forearm.pron | −85..−65 | same | underhand |

**Engine notes.** Bench `backAngleDeg: 45, seatTiltDeg: 0`, yawed 180° so the backrest's top points the way the lifter faces. Support `supported` (pad under the trunk) with `passive: ["lumbar", "thoracic"]` and contacts: `chestFront`/`sternum` and `belly` on `adjustable-bench.back_pad`, both forefeet (`plantBothToes`). Hips straddle the seat without sitting (thighs either side of the 0.30 m seat; `thighInner` off the pad's sides by ≥1 cm). Two grasps, loads on the grips, `LIFT_FIRST`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Chest on the pad, toes down | "position the front of your torso on top of the bench with your chest at the head of the bench … keeping your toes on the ground": chest ≤2 cm off the pad; forefeet on the floor every frame | catalog |
| Upper arms vertical | "keeping your upper arms directed straight down toward the ground": upper arm within 8° of vertical in the room every frame | catalog |
| No elbow swing | "Avoid swinging your elbows forward": shoulder.elev span ≤8° | catalog |
| Ends | elbow ≤8 at the bottom, ≥130 at the top | catalog |
| Neck neutral | `checkNeutralNeck` (≤18° off neutral) | catalog |
| Controlled lowering | `checkControlledLowering` | catalog |

**Muscles.** Catalog: biceps group. No spider-curl study turned up. With the upper arm vertical the elbow's torque peaks with the forearm level, as in a standing curl; the shoulders hold nothing but the arm's own swing, so delts should be quiet.

**Clipping and realism risks.** Upper arms against the pad's top end face and its corners (pad 0.29 wide; arms at ±0.20): shoulders must sit past the top end by ≥5 cm. At the top the dumbbells come up toward the face and chin hanging over the pad: underhand heads at ±0.035 from the midline nearly touch each other and the jaw. The 45° bench's rear foot bar and ladder now sit in front of the lifter's feet (yaw 180°): the hanging dumbbells at 0.40–0.48 m are above them. Thighs and the strut/ladder under the backrest: the knees straddle the seat, the ladder runs along the spine below.

**Variants.**

| slug | Differs from base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| dumbbell-spider-curl | — | 10 kg perSide | `LIFT_FIRST` | — | catalog support lists only the adjustable bench; photo side view shows the steeper end of 45–60°: use 45 per the catalog's main cue |

### Family: Dumbbell Scott curl (1 exercise; nearest existing builder or spec: `plate-loaded-machine-preacher-curl.ts` for checks; equipment is the adjustable bench)

**Movement.** The catalog's Scott curl uses a *vertical* arm pad: a seated bench's upright backrest, top no higher than the armpit. Our adjustable bench at its 85° limit has the pad's top at about 1.25 m; the rig's armpit is at about 1.30–1.33 m standing (shoulder joint about 1.44 m), so the bench fits a 1.78 m lifter. Stand behind the backrest (the strut side) facing it, chest against the backrest's rear, and lay the working arm over the top so the back of the upper arm rests on the padded front face with the elbow roughly under the shoulder. Bend the knees and widen the stance until the pad's top sits just below the armpit and most of the upper arm is on the pad (catalog). Start at the top (elbow fully bent), lower until straight, curl back.

| Joint | Top (start) | Bottom (end) | Note |
|---|---|---|---|
| root.y / knee.flex | 0.86..0.89 / 20..30 | same | drops the shoulder 8–10 cm so the pad covers the upper arm (derived) |
| heel spread | ±0.22..±0.28, feet straddling the bench spine | same | catalog: "widening your stance and bending your knees" |
| root.pitch / lumbar / thoracic | 0..+8 / 0 / 0 | same | "keeping your torso upright" |
| shoulder.elev / plane (working) | 8..20 / 80..90 | same ±4 | upper arm just forward of plumb by the pad's thickness |
| elbow.flex (working) | ≥130 ("forearm contacting your biceps") | 3..8 | |
| forearm.pron (working) | −85..−65 | same | underhand |
| wrist.flex | −8..8 | same | "Keep your wrist straight" |
| free arm | hand over the pad's top edge | | `braceHandOnSurface` on the pad, `grips: "flat-floor"` |

**Engine notes.** `adjustableBenchMachine({ backAngleDeg: 85, seatTiltDeg: 0 })`. The padded face of the backrest (surface `back`, normal now about +Z) is where the triceps rest: required contact `upperArmBack_side` on `adjustable-bench.back_pad` every frame, `elbowTip_side` within 2 cm. The chest rests on the backrest's rear face (the same box's other face). Support `standing` with `support.contacts` both feet plus the arm pad contact (`{ kind: "rest", anchors: ["upperArmBack_R", "elbowTip_R"], normal: [0, 0, -1] }`, pointing back at the lifter) — the pad takes the arm's push so the shoulder doesn't. One grasp, load on the grip, `LOWER_FIRST` (the rep starts at the top). Laterality `unilateral`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Arm on the pad | "keeping your elbow and triceps in contact with the bench" / "snugly against the arm pad": `upperArmBack` ≤1.5 cm off the pad every frame | catalog |
| Pad under the armpit | "situates the top of the bench just below your armpit": pad top 2–8 cm below the shoulder joint | catalog |
| Elbow under the shoulder | "Your elbow should now be vertically situated under your shoulder": elbow within 6 cm (horizontal) of the shoulder joint | catalog |
| Torso upright, still | trunk lean ≤8°, root moves ≤1 cm | catalog |
| Ends | elbow ≥130 at the top ("forearm contacting your biceps"), ≤8 at the bottom ("fully straightened your elbow") | catalog |
| Wrist straight | ≤15° | catalog |
| Slow lowering | "lower the dumbbell in a slow and controlled manner": lowering ≥2 s | catalog |

**Muscles.** Catalog: biceps group. Measured preacher-style curls load the biceps mostly near the stretched start [Oliveira 2009]. With a vertical pad the opposite holds: torque is zero at the bottom (forearm hanging) and peaks with the forearm level, so expect the biceps to fade at the bottom. That is the correct physics for a vertical pad, not a fault.

**Clipping and realism risks.** The strut runs from the backrest's rear (about y 0.62 m, z −0.07) down to the ladder (y 0.31, z −0.32) on the bench's midline: it passes between the lifter's legs at thigh height — keep the feet straddling it and the pelvis behind it. The chest against the backrest's rear face and the working arm draped over its top: the upper arm wraps the pad's top edge, so the armpit presses into the top corner (allow 3 cm). The dumbbell at the bottom hangs in front of the pad at about 0.75 m, above the seat (0.445): clear. The forearm into the pad's top at full flexion.

**Variants.**

| slug | Differs from base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| dumbbell-scott-curl | — | 12 kg | `LOWER_FIRST` (2 s down, 1.3 s up) | right arm works; left hand on the pad's top | No photos. The catalog says "palm forward, resulting in an underhand grip" and later "with your palm facing inward throughout"; follow the underhand grip it sets up with. It warns adjustable benches upright are too tall "except for very tall lifters"; at 85° ours is 1.25 m, which fits the 1.78 m rig with 20–30° of knee bend. Catalog laterality "unilateral", support "Seated bench \| Preacher curl bench"; the `preacher-bench` canonical has a sloped pad, which this variant explicitly does not use |

### Family: Skull crushers (3 exercises; nearest existing builder or spec: `ez-bar-skull-crusher.ts`)

**Movement.** As the EZ-bar skull crusher (`docs/form/arms.md`): flat bench, head right by the −Z end (`root.z` ≈ −0.04, `root.pitch` −86, `root.y` 0.555), feet wide on the floor (heels ±0.30 at z 0.36, either side of the front foot bar), upper back, buttocks and head on the pad. Start at lockout over the shoulders, lower by bending the elbows only with the upper arms vertical, stop just before the forehead (bar) or beside the head just above the bench (neutral-grip dumbbells), press back.

| Joint | Lockout (start) | Bottom (end) | Note |
|---|---|---|---|
| shoulder.elev / plane | 88..92 / 85..92 | 92..98 / same | upper arms vertical "when viewed from the side" (`upperArmLean` within ±4–12°) |
| shoulder.twist | barbell +15..+25; dumbbells 0..+15 | same | |
| elbow.flex | 3..6 | bar 110..125 (3–7 cm before the forehead); neutral dumbbells 130..145 (beside the head, just above the pad) | the EZ spec reaches 115 at 3–7 cm from the forehead |
| forearm.pron | barbell +75..+85 (overhand); dumbbells −10..+40 (neutral to angled; catalog allows any in that range) | same | |
| wrist.flex | −20..+10 | same | "reasonably straight wrists"; bar on the heels of the palms (`press` grip) |
| legs | hip.flex 14, hip.abd 14, knee 82, ankle.dorsi 6 | same | the EZ spec's values |

Barbell grip: "near shoulder-width": hands ±0.20–0.23 m (1.0–1.1 × `BIACROMIAL`). The bar travels an arc of radius 0.35 m about the elbows (forearm + hand) from over the shoulders to 3–7 cm before the forehead.

**Engine notes.** Copy `ez-bar-skull-crusher.ts`: `restBackOnPad` + occiput `restOnPlane`, `plantBothFeet(body, 0.3, 0.36, …)`, `holdGrasp` with `press` style overhand, `keepGraspSpan`, `support.bars`, `LOWER_FIRST`. Barbell: `loadedBarbell("bar", kg)`, `graspProp(side, "bar", propHandles("prop-barbell").grip, "press")` held at `{ at: ±0.215 }`. Dumbbells: two `graspProp`s with `press` grip, loads `{ anchor: "press_side", share: 1, grip: "press" }`, no `bars`. Single arm: one grasp; the free hand rests on the belly or chest (`grips: "relaxed"`, catalog: "situate your free arm wherever is comfortable"). End goal: bar 0.03–0.07 m from `forehead` (barbell); dumbbells' near heads 0.03–0.06 m above the pad and ≥2 cm off `headSide_L/R` (neutral).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Upper arms vertical | "your upper arms remaining in a vertical position": lean ≤12° every frame | catalog, `docs/form/arms.md` |
| Elbows only | "Essentially all the motion should occur from your forearms": elbow span ≥70°, shoulder span ≤12° | catalog |
| Bottom | bar "just before it reaches your forehead": 3–7 cm; dumbbells "just before they reach your forehead or the bench" | catalog |
| Lockout | "elbows fully straightened as the bar is vertically above your shoulders": elbow ≤6°, grips within 3 cm of over the shoulders | catalog |
| Grip width (barbell) | "near shoulder-width": 0.9–1.15 × `BIACROMIAL` (`gripWidthCheck`) | catalog |
| Wrists | "avoid … wrists cocked back": wrist extension ≤20° | catalog |
| Feet still | feet planted every frame | catalog "You will keep them in this position" |
| Controlled lowering | "especially when the bar approaches your head": `checkControlledLowering(cue, false)` | catalog |

**Muscles.** Catalog: triceps (lateral, long, medial heads). Measured: with the arm at 90° of elevation the medial head leads and every head works [Kholinne 2018]. Front delts and lats tick over holding the arm vertical.

**Clipping and realism risks.** Bar or dumbbells into the forehead and face at the bottom (the cue's whole point); the barbell's 1.31 m sleeve-to-sleeve plates swing past the bench sides and shoulders — keep plates off the floor and pad. Neutral dumbbells beside the head: their heads pass within 2–3 cm of the ears and the pad's end. The upper arms brush the pad's sides at mid-rep (the EZ spec has a 0.9 cm warning there; `upperArmsOffPad` in `_bench.ts` handles it).

**Variants.**

| slug | Differs from base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| barbell-skull-crusher | straight barbell overhand, hands ±0.215, ends 3–7 cm before the forehead | 30 kg total (bar + 5 kg/side) | `LOWER_FIRST` | — | Catalog: elbows may flare or tuck; keep `shoulder.plane` 85–92 (tucked). Bar plates (5 kg, radius 0.115) clear the floor easily |
| dumbbell-skull-crusher | two dumbbells, neutral grip (pron 0..+20), ends beside the head just above the pad, elbow 130–145 | 12 kg perSide | `LOWER_FIRST` | — | Catalog allows neutral, overhand or between, and letting them rotate: pick neutral and hold it (photos show neutral). Catalog conflict with `docs/form/arms.md`'s coaching note: none |
| single-arm-dumbbell-skull-crusher | one dumbbell, neutral, right arm | 14 kg | `LOWER_FIRST` | right arm works; left hand rests on the chest/belly | Photos frame 3 shows the free arm resting on the belly |

### Family: Lying triceps extension pullovers (3 exercises; nearest existing builder or spec: `ez-bar-skull-crusher.ts` (lying set-up) plus the dumbbell pullover in g03's research if built)

**Movement.** Same lying set-up as the skull crusher, but with 5–10 cm of pad left behind the head (catalog option 1: "Lower the bar until it lightly taps the bench just behind your head"): `headTop` 0.06–0.10 m in from the pad's −Z end. Start at lockout over the shoulders. Lower behind the head by bending the elbows **and** moving them back (shoulder flexion), until the bar or dumbbells are 0–2 cm above the pad just past the head. Return by extending the elbows while arcing them forward.

| Joint | Lockout (start) | Bottom (end) | Note |
|---|---|---|---|
| shoulder.elev / plane | 88..92 / 85..92 | 135..155 / 85..95 | the upper arms swing back toward horizontal past the head (derived from the bar landing on the pad 5–10 cm past `headTop` with a 0.33 m upper arm) |
| shoulder.twist | +10..+25 | same ±8 | |
| elbow.flex | 3..6 | 85..110 | |
| forearm.pron | barbell +75..+85; EZ +45..+60 (inner grips, as the EZ skull crusher); dumbbells −10..+20 | same | |
| wrist.flex | −20..+10 | same | |
| clavicle.prot | −10..+5 | −15..+5 | |

Grip: barbell "near shoulder-width" overhand, hands ±0.20–0.23; EZ "about shoulder-width apart or mildly closer" on the inner grips (±0.155 is the EZ bar's own spacing, 0.77 × `BIACROMIAL`, which the EZ skull crusher already uses); dumbbells at ±0.15–0.20, "predominantly keep your elbows tucked in". Path: the bar travels from over the shoulders up and back over the face in an arc, then down behind the head to the pad: a combined elbow and shoulder arc, not the skull crusher's elbow-only arc.

**Engine notes.** As the skull crusher, with `end` key goals: bar centre 0–0.02 m above the back pad's surface and 0.04–0.10 m past `headTop` toward −Z; dumbbell lower heads the same. Grasps and loads as the skull crusher (`press` grip). `LOWER_FIRST`. Because the shoulder flexes 50–65°, add `support.passive: ["lumbar", "thoracic", "neck"]` and let the lats show as secondary. Head-to-bench-end distance is the setting that decides whether the bar lands on the pad: put the end goal on the pad, not in air.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Lands on the bench | "lightly taps the bench just behind your head": load 0–2 cm above the pad, past `headTop` | catalog (option 1) |
| Elbows and shoulders both move | "bending your elbows while simultaneously moving your elbows backward": elbow span ≥80°, shoulder.elev span 40–65° | catalog |
| Elbows tucked | "predominantly keep your elbows tucked in": elbows no wider than 1.2 × the grip width | catalog |
| Lockout | "elbows fully straightened as the bar is vertically above your shoulders": elbow ≤6, grips within 3 cm over the shoulders | catalog |
| Grip | barbell overhand near shoulder width (0.9–1.15 × `BIACROMIAL`); EZ semi-overhand at the inner grips | catalog |
| Wrists | extension ≤20° | catalog |
| Controlled lowering | `checkControlledLowering(cue, false)` | catalog |

**Muscles.** Catalog: triceps primary, lats secondary; actions elbow extension, shoulder extension, scapular downward rotation; description "assisted by your lat, teres major, and rear delt". With the arm overhead the long head is lengthened [Maeo 2023] and the medial head leads [Kholinne 2018]. No study of this hybrid turned up. Expect triceps to lead, lats and teres clearly working in the return, rear delts ticking over, pecs possibly working (shoulder extension from overhead also uses the sternal pec) — that would be a `muscle-mismatch` to judge, not to fix blindly.

**Clipping and realism risks.** Bar across the face and forehead on the way down and up (it passes about 10–15 cm above the face at mid-arc); barbell plates (20 kg + plates, radius ≥0.115) and the floor beyond the bench end — at the bottom the plates sit near pad height past the head, below them is the floor at 0.445 m: clear. The bar into the pad (end goal must stop at 0–2 cm). Elbows into the ears at the bottom (elevation 145–155° brings the upper arms beside the head).

**Variants.**

| slug | Differs from base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| lying-barbell-triceps-extension-pullover | barbell overhand, hands ±0.215 | 35 kg total (bar + 7.5 kg/side) | `LOWER_FIRST` | — | catalog option 2 (full pullover from the bench edge) is a different depiction; use option 1 |
| lying-dumbbell-triceps-extension-pullover | two dumbbells, neutral (pron −10..+20), hands ±0.15–0.18 | 14 kg perSide | `LOWER_FIRST` | — | photos show neutral grip, dumbbells tapping just behind the head |
| lying-ez-bar-triceps-extension-pullover | EZ inner grips, pron +45..+60 | 35 kg total | `LOWER_FIRST` | — | catalog lists it as "isolation" while the barbell/dumbbell versions are "compound": same movement, ignore |

### Family: Seated overhead triceps extensions (4 exercises; nearest existing builder or spec: `cable-rope-overhead-triceps-extension.ts` (arm position and checks), `seated-dumbbell-overhead-press.ts` / `_dumbbell-press.ts` (seated on a bench))

**Movement.** Sit on the seat end of a flat bench (photos; the catalog warns an upright backrest gets in the way), trunk upright, feet flat. Press the weight overhead; with the upper arms vertical beside the head, lower it behind the head by bending the elbows only, "until you have fully bent your elbows or can lightly tap the back of your shoulders" (dual), "your upper back" (single dumbbell, single arm) or "the base of your neck or your upper back muscles" (EZ); press back to straight.

| Joint | Lockout (start) | Stretch (end) | Note |
|---|---|---|---|
| root / legs | as the seated curls (upright, heels ±0.18–0.22) | same | |
| lumbar.flex / thoracic.flex | −5..0 / −5..0 | same | "lower back … near a neutral position" |
| neck.flex | 0..+10 | 0..+15 | EZ option 2 allows a mild chin tuck |
| shoulder.elev / plane | 150..165 / 60..90 | same ±6 | arms "vertical … by the sides of your head"; the cable overhead spec reached 144 with a 162 cap — aim 150–160 |
| shoulder.twist | 0..+20 | same | elbows "chiefly pointing forward" |
| elbow.flex | 3..8 (EZ, dual, single-arm); 10..20 (single dumbbell held by its head: catalog "finish … with a slight bend") | 125..145 | "Continue lowering … until you have fully bent your elbows" |
| forearm.pron | dual and single-arm dumbbell 0..+20 (neutral, palms in); EZ +45..+60 | same | |
| wrist.flex | −20..+10 | −20..+15 | |

Path: the load arcs behind the head about the elbows (radius 0.35 m), from above the shoulders to behind the neck. Dumbbells end 0–5 cm off the back of the shoulders; the single dumbbell's lower head 0–5 cm off the upper back; the EZ bar 0–5 cm behind the base of the neck.

**Engine notes.** Seated as the seated curls (flat bench, seat end, `seated` support, passive legs and spine). Grasps `press` style on the heels of the palms; loads on `press_side`. EZ: `loadedEzBar`, inner grips, `keepGraspSpan`, `support.bars`. Single dumbbell two hands: engine gap (head grasp; see Equipment) — interim both hands on the vertical handle 0.03 m apart, dumbbell vertical, load `{ anchor: "press_L", with: "press_R", share: 1 }` with `support.bars`. Single arm: one grasp; free hand on the thigh (photos), `grips: "flat-floor"` resting there. `LOWER_FIRST`. Elevation near 160° is where the shoulder's gimbal misbehaves (cable overhead spec caps at 162).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Upper arms vertical by the head | "your upper arms should remain in a vertical position by the sides of your head": shoulder.elev ≥140 every frame (as `arms-overhead`) and span ≤12° | catalog, `docs/form/arms.md`, [Maeo 2023] |
| Elbows only | elbow span ≥90°, shoulder span ≤12° | catalog |
| Elbows forward | "Point the back of your elbows forward": elbow out from the head's side by ≤ 1.3 × shoulder width | catalog |
| Deep stretch | elbow.flex ≥125 at the stretch, or the load within 5 cm of the shoulders/upper back/neck | catalog |
| Lockout | elbow ≤8 (single dumbbell ≤20), load over the shoulders within 5 cm | catalog |
| Dumbbells don't bump (dual) | "If the dumbbells bump into each other, you are flaring your elbows excessively": heads ≥1 cm apart | catalog |
| Upright, neutral back | trunk lean ≤8, lumbar −10..+5 | catalog |
| Controlled lowering | `checkControlledLowering(cue, false)` | catalog |

**Muscles.** Catalog: triceps (all heads). Measured: the overhead position lengthens the long head and grows it about 1.5× more than a pushdown [Maeo 2023]; from 90° of elevation up the medial head leads [Kholinne 2018]. Front and side delts hold the arms up (clearly working, not leading); traps/serratus tick over for the upward rotation.

**Clipping and realism risks.** Hands and load behind the head: dumbbells or the EZ bar into the occiput and neck at the stretch; the forearms into the ears and the upper arms into the head's sides (the arm at 150–160° sits right beside the head: `keepApart` upper arm vs head capsule at ≥0.5 cm); the two dumbbells into each other (dual, neutral grip: heads ±0.1 m apart). The single-dumbbell two-hand grip overhangs the 0.13 m handle.

**Variants.**

| slug | Differs from base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| seated-dual-dumbbell-overhead-triceps-extension | two dumbbells, neutral, elbows forward, ends "tap the back of your shoulders" | 12 kg perSide | `LOWER_FIRST` | — | photos: flat bench, no backrest |
| seated-dumbbell-overhead-triceps-extension | one dumbbell, vertical, both palms under its upper head (engine gap), lockout with 10–20° elbow bend, ends near the upper back | 25 kg total | `LOWER_FIRST` | — | head-cup grasp missing |
| seated-ez-bar-overhead-triceps-extension | EZ inner grips, semi-overhand, option 1 (upper arms vertical, elbows only), ends behind the base of the neck | 30 kg total | `LOWER_FIRST` | — | No photos. Catalog option 2 lets the elbows arc forward and down with a chin tuck: pick option 1 so the elbows-only check applies |
| seated-single-arm-dumbbell-overhead-triceps-extension | one dumbbell, right hand, neutral grip on the handle; elbow "forward and out to the side at an angle" (shoulder.plane 45..65); free hand on the left thigh | 12 kg | `LOWER_FIRST` | right arm works; left hand on the thigh | catalog asks for a "proud chest": clavicle.prot −12..0 |

### Family: Bench dips (2 exercises; nearest existing builder or spec: `seated-plate-loaded-machine-triceps-dip.ts` (form), `push-up.ts` (planted contacts with palms))

**Movement.** Stand in front of the bench's long side (bench yaw 90°) facing away from it, hands on its near edge about shoulder width with the knuckles forward and fingers wrapped over the edge, arms straight down; hips just off the bench, legs straight with the heels on the floor (or knees about 90° with the feet flat). Shoulder blades back and down. Lower by bending the elbows, kept tucked over the wrists, hips staying just in front of the bench; push back up to straight.

| Joint | Top (start) | Bottom (end) | Note |
|---|---|---|---|
| hands | heels of the palms on the pad top at ±0.18–0.21, 1–3 cm in from the near edge, fingers forward over the edge | same | catalog "approximately shoulder width"; `braceHandOnSurface` with `grips: "flat-floor"` |
| shoulder.elev / plane | 0..12 / −80..−95 | 60..75 / −80..−95 | arms vertical at the top; bottom shoulder extension 60–75° (derived; [McKenzie 2022] found the bench dip needs the most shoulder extension of bench, bar and ring dips) |
| elbow.flex | 0..6 | 85..95 | catalog "at least 90 degrees" is typical |
| clavicle.prot / elev | −20..−8 (retracted) / −8..+5 | same | "Pull your shoulder blades back and down … avoid letting your shoulders roll forward or shrug up" |
| root.pitch / lumbar / thoracic | −5..+5 / 0 / −5..0 | 0..+10 / 0 / −5..0 | "chest up" |
| hip.flex | straight legs 80..90; bent knees 80..95 | 95..110 | |
| knee.flex | straight 0..8; bent 80..100 | same ±5 | |
| feet | straight: heels at 0.85–1.0 m in front of the hands, toes up; bent: soles flat 0.50–0.60 m out | same | |

Path: the pelvis drops about 0.25–0.30 m nearly straight down 2–6 cm in front of the pad's edge (pelvisBottom from about 0.47 m to about 0.18–0.22 m above the floor; derived from the rig: elbow to 90° with 60–75° of shoulder extension). The elbows travel straight back, staying over the wrists from behind.

**Engine notes.** Support `planted`, contacts: `palmContact("L")`, `palmContact("R")` on the pad (normal up), plus heels (straight legs: `{ kind: "rest", anchors: ["heel_L"] }` and R — a heel-only contact, since the toes point up) or `footContact(side)` (bent knees). Hands hold nothing: `grips: "flat-floor"`; the fingers wrapping the edge aren't modelled (fingers stay flat on the pad's top; the knuckles 1–3 cm from the edge). Load: bodyweight, `defaultLoadKg: 0`, `loadUnit: "total"`. Two keys, start at the top, `LOWER_FIRST`. `effort: true` with the cues as ranges. Hold the pelvis's distance from the pad's edge (`within` on the sacrum's z) at 2–6 cm.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Hips by the bench | "Keep your hips just in front of the bench rather than letting them drift forward": sacrum 1–7 cm in front of the pad's edge every frame | catalog |
| Elbows tucked | "When viewed from behind, your elbows should remain aligned with your wrists": elbow x within 4 cm of the wrist x every frame | catalog |
| Depth | "elbows are bent by at least 90 degrees" (typical): elbow ≥85 at the bottom | catalog |
| Lockout | "fully straightened your elbows": ≤6 | catalog |
| Shoulders back and down | clavicle.prot ≤ −5, clavicle.elev ≤ 8 every frame | catalog |
| Weight on the heels of the hands | palm-heel anchors on the pad; knuckles within 1 cm of the pad | catalog "bearing weight mostly through the bases of your palms" |
| Legs still | knee span ≤6° | catalog |
| Slow near the bottom | lowering ≥1.5 s | catalog |

**Muscles.** Catalog: triceps primary, front delts secondary; description notes less pec and front-delt work than other dips and an emphasis on the lateral and medial heads. Measured: triceps peak 0.83 ± 0.34 mV on the bench vs 1.04 on the bar [McKenzie 2022]. Expect triceps to lead, front delts clearly working at the bottom (shoulder extension under load), pecs ticking over; bent knees lower all of it (the feet carry more).

**Clipping and realism risks.** Buttocks and lower back into the pad's edge and the bench's spine (y 0.235–0.285) as the hips go down: the sacrum stays 2–6 cm in front of the pad; at the bottom the pelvis is below pad height, right in front of the spine tube and the bench's front/rear leg — with the bench yawed 90°, its legs are off to the sides (±0.45/0.70 m along X) and the spine runs along X at 0.26 m behind the sacrum: keep `pelvisBottom` ≥5 cm in front of it. The elbows pass behind the trunk and close to the pad's edge at the bottom. The pelvis and the floor: at 90° elbows the buttocks are about 0.18–0.22 m up; deeper would touch.

**Variants.**

| slug | Differs from base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| bench-dip | legs straight, heels on the floor 0.85–1.0 m out, toes up | 0 (bodyweight, `total`) | `LOWER_FIRST` | — | Catalog offers fingers pointing out to the sides as an alternative (external rotation); use the standard knuckles-forward set-up. [McKenzie 2022] advise against frequent use for shoulder strain; the catalog limits depth by comfort, so keep depth at 85–95° |
| bench-dip-with-bent-knees | knees 80–100°, soles flat 0.50–0.60 m out | 0 | `LOWER_FIRST` | — | no photos |

### Family: Hip thrusts (7 exercises; nearest existing builder or spec: none; `push-up.ts` for a `planted` support with listed contacts, `_squat.ts`/`barbell-back-squat.ts` for a body-carried bar held with `holdGrasp`)

**Movement.** Sit on the floor with the lower shoulder blades against the bench's near long edge (bench yaw 90°), feet flat about shoulder width (heels ±0.15–0.20, toes out 0–15°), knees bent past 90°. The load sits in the hip crease (barbell, dumbbell across), on the pubic bone (kettlebell) or there is none. Brace, drive through the heels and squeeze the glutes until knee, hip and shoulder are in one line; lower under control until the buttocks or plates nearly touch the floor. The upper back pivots on the pad's edge; the feet don't move.

Geometry on the rig (derived, bench top 0.445 m, edge contact on the back's surface about 0.07 m below the shoulder joints):

| Quantity | Bottom (start) | Top (end) | Source |
|---|---|---|---|
| Shoulder joint height | ≈0.50 m | ≈0.52 m | derived |
| Hip joint height | 0.13..0.18 m | 0.50..0.53 m (level with the shoulders) | derived; catalog "straight line from your knee through your hip to your shoulder" |
| Heels in front of the pad edge | 0.90–0.95 m (feet don't move) | same | derived so the knees are 90° at the top [Contreras, bench height] |
| Trunk angle | 40–50° above horizontal, head up | level (±5°) | derived |
| root.pitch | −40..−50 | −85..−90 | supine conventions (head toward −Z) |
| hip.flex | 85..95 | −5..+5 | ROM about 90° |
| knee.flex | 90..100 | 85..95 | Contreras: "Ideally you want a 90 degree knee angle with the torso parallel with the ground" |
| ankle.dorsi | 0..10 | −5..+5 | shins near vertical at the top |
| lumbar.flex / thoracic.flex | 0..+8 / 0..+10 | −5..+5 / 0..+8 | "avoid arching your lower back excessively … ribs … pointing down toward your hip bones" |
| neck.flex | +15..+30 | +25..+40 | "Tuck your chin mildly toward your chest, and maintain this neck position" (eyes follow the trunk) |
| arms (barbell) | hands on the bar at ±0.30..±0.38 (wider than the hips), elbows 60–90 | same | catalog "hands are wider apart than your hips" |

**Engine notes.**
- Support `planted`. Contacts: `footContact("L")`, `footContact("R")`, and the upper back on the pad's edge: `{ kind: "rest", anchors: ["upperBack"] }`. **Engine gap:** a pad edge pushes square to the back, and that direction turns about 45° through the rep (from up-and-forward at the bottom to straight up at the top), but `Contact.normal` is fixed per spec. Recommend `normal` accept a function of the frame (or "square to the trunk": the pelvis-to-traps line's normal). Interim: `normal: [0, 1, 0]` and let friction (0.8) carry the forward component; at the bottom it needs tan 45° = 1.0 > 0.8, so the bottom frames may read slipping; a fixed normal of about [0, 0.87, −0.5] (30° back) sits inside the friction cone at both ends.
- The rolling pivot: `upperBack` must stay within 2 cm of the pad's near top edge line (distance to a line, not to a plane): a small custom goal; `restOnPlane` would hold it on the top face and slide it. Required contact `{ label: "Upper back", anchor: "upperBack", part: "adjustable-bench.back_pad" }`.
- Bar on the hips (barbell): a body-carried prop placed from `pelvisFront` in `propState` (bar axis 0.03–0.05 m in front of the anchor: bar radius 0.0145 + soft tissue), hands `holdGrasp` it with `{ at: ±0.34, style: "overhand" }`; load `{ anchor: "pelvisFront", share: 1 }` and nothing on the hands ("Avoid trying to lift the bar up or push it down with your hands"). Bar plates (100 kg = 20 + 2 × (25 + 15)) have radius 0.225: at the bottom the bar axis must be ≥0.225 m up, so the plates are within 0–3 cm of the floor (the catalog's "dead stop"); that, not the buttocks, ends the barbell's descent.
- Dumbbell: placed across the hips from `pelvisFront`, handle along X; hands open on the heads (see Equipment), `grips: "open"`; load at `pelvisFront`. Kettlebell: base on the pubic bone (`pelvisFront` lowered 0.05 m toward the thighs), handle up, hands on the horns (Equipment gap).
- Two keys, start at the bottom, `hypertrophyTempo("toEnd", 0.4)` (lift 1–1.3 s, pause 0.4 s at the top as the catalog allows "hold the full glute squeeze at the top for a moment", lower ≥1.5 s), and a dead stop at the bottom (≥0.3 s) for the barbell ("The bar should come to a dead stop on the ground after each rep").
- Single leg: `mirrored` off, `support.stance` irrelevant (supine); the free leg is a held posture (no contact), per variant. "Strive to keep your hip bones level": pelvis roll ≤5°.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Straight line at the top | "draw a straight line from your knee through your hip to your shoulder": the hip joint within 4 cm of the knee–shoulder line, and hip.flex −5..+8 at the top | catalog, [Contreras 2015] |
| Knees about 90° at the top | "position your feet far enough back that your knees will be bent by approximately 90 degrees at the top": knee.flex 80..100 at the top | catalog, [Contreras, bench height] |
| Ribs down | "avoid arching your lower back excessively": lumbar.flex ≥ −8 every frame | catalog |
| Chin tucked, held | neck.flex +15..+40 every frame | catalog |
| Feet planted | "the soles of your feet should remain fully planted": `checkFeetPlanted` | catalog |
| Upper back on the bench | "your upper back should remain firmly in contact with the bench": `upperBack` ≤2 cm from the edge every frame | catalog |
| Load in the crease | barbell: bar within 4 cm of `pelvisFront` every frame; kettlebell base on the pubic bone | catalog |
| Depth | bottom hip.flex ≥80, or (barbell) plates within 3 cm of the floor | catalog "full range … your hip mobility comfortably permits" |
| Pelvis level (single leg) | pelvis roll ≤5° every frame | catalog (single-leg dumbbell) |
| Controlled lowering | lowering ≥1.5 s, slower than the lift | catalog "actively control the descent" |

**Muscles.** Catalog: glutes (upper and lower gluteus maximus) primary, quads secondary (hamstring bridge family differs). Measured: at 10RM the barbell hip thrust drew more upper and lower gluteus maximus and biceps femoris activity than the back squat, and similar vastus lateralis [Contreras 2015]; foot placement shifts work between quadriceps and hamstrings [Collazo García 2020]. Expect glutes to lead, quads and hamstrings clearly working, adductor magnus clearly working at the bottom (it gains leverage with hip flexion, as `muscles.ts` models), lower back ticking over. A lower back working harder than the glutes means the lumbar is arching to finish the lift.

**Clipping and realism risks.** The upper back sliding up the pad or sinking over its edge (fix the line goal); the head into the pad at the top (the head rests past the far side, neck flexed); barbell plates through the floor at the bottom and into the thighs/shins (plates at ±0.4–0.5 m outside the hips: clear of the legs); the bar sinking into the belly or groin (keep it at the crease); the hands holding the bar clipping the thighs; the dumbbell's heads (0.33 m long) resting on the thighs either side of the crease — keep them ≥0.5 cm off the thigh capsules but touching; the kettlebell's handle into the belly at the top. The bench's front/rear feet and legs (yaw 90°: they're at ±0.45/−0.70 along X) clear the shoulders. Single leg with a straight free leg: the free heel into the floor at the bottom.

**Variants.**

| slug | Differs from base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| barbell-hip-thrust | barbell on the hips, hands ±0.34 overhand, plates' dead stop at the bottom | 100 kg total | lift 1.2 s, top 0.4 s, lower 1.8 s, bottom dead stop 0.4 s | — | Photos show the bench across and a pad-less bar; pad optional per catalog |
| bodyweight-hip-thrust | no load; arms crossed on the chest or upper arms out to the sides (photos of the single-leg version: fists by the chest, elbows out): shoulder.elev 60–80, plane 10–30, elbow 110–130, `grips: "fist"` | 0 (`total`) | as above, no dead stop | — | none |
| dumbbell-hip-thrust | one dumbbell across the hip crease, handle horizontal, palms on the heads | 30 kg total | as above | — | hands-on-heads grasp missing (interim open palms). Catalog support lists "Hip thrust bench" first: same bench |
| kettlebell-hip-thrust | kettlebell base on the pubic bone, handle up, both hands on the horns, palms in | 24 kg total | as above | — | horn handles missing; bell mesh is 16 kg (colliders follow the load). No photos |
| single-leg-bodyweight-hip-thrust | right foot planted under the knee (heel ±0.08 off the midline: "hip-width" is the dumbbell version; BW version allows shoulder width — use ±0.10); left leg straight with its thigh in line with the right thigh (catalog's straight-knee option: left hip.flex = right hip.flex ±5, left knee 0–10); arms as the bodyweight version | 0 | as above | right leg works; left leg held straight, aligned | Photos show the free leg lifted higher than the working thigh (foot well above); catalog says "leaving that side's thigh aligned with the thigh of your other leg": follow the catalog. Neck: this one's catalog says "neutral" rather than chin tucked: neck.flex +10..+30 |
| single-leg-dumbbell-hip-thrust | right foot planted hip width (±0.09), toes forward, knee a little past 90; dumbbell centred across both hips (catalog's horizontal option) with both hands; left thigh marched up and held (hip.flex 85–100, knee 80–100) | 16 kg total | as above | right leg works; left thigh held up, knee bent | Catalog offers the dumbbell on the working thigh alone with one hand and the other hand across the bench: depict the centred option. No photos |
| single-leg-kettlebell-hip-thrust | as the kettlebell version, right foot hip width; left knee straightened, foot off the floor (left hip.flex = right ±10, knee 0–10) | 16 kg total | as above | right leg works; left leg straight | horn handles missing; no photos |

### Family: Feet-elevated bridges (4 exercises; nearest existing builder or spec: none; `POSTURE_HINTS.supineFloor`)

**Movement.** Lie on the floor, head and arms down by the sides, heels up on the bench (yaw 90°, long side across in front of the body; heels 4–8 cm in from the pad's near edge so the foot rests on the pad, not its corner). Glute bridges keep the knees at about 90°; hamstring bridges keep them straight. Drive the heels down into the pad and lift the hips until the body is straight from the knees (glute) or the heels (hamstring) to the shoulders; lower until the buttocks lightly touch the floor.

Geometry on the rig (derived; heel at 0.445 + 0.07 = 0.515 m, hip joint 0.10 m up when the buttocks touch):

| Quantity | Glute bridge bottom | Glute bridge top | Hamstring bridge bottom | Hamstring bridge top |
|---|---|---|---|---|
| hip.flex | 85..92 (thigh near vertical) | −5..+5 | 22..30 | −5..+5 |
| knee.flex | 88..95 | 85..95 (it hardly changes) | 0..10 (catalog allows "slightly bent": up to 20) | same |
| ankle.dorsi | −10..+10 | −20..0 | −30..−15 | −30..−15 |
| heel horizontally from the hip joint at the bottom | 0.42..0.47 m | — | 0.82..0.86 m | — |
| body line at the top | shoulder → knee rises about 45–50° (knee about 0.75–0.80 m up, hip about 0.45 m up) | | shoulder → heel straight, about 18–22° | |
| root.pitch | −88 | −40..−45 | −88 | −65..−72 |
| thoracic.flex / neck.flex | 0 / 0..+10 | +10..+20 / +25..+40 (head stays down, weight on the upper back) | 0 / 0..+10 | +5..+10 / +10..+20 |
| arms | shoulder.elev 10–25, plane −10..+10 (down by the sides), palms on the floor | same | same | same |

**Engine notes.** Support `planted`; contacts: the upper back and shoulders on the floor (`{ kind: "rest", anchors: ["upperBack", "traps"] }`, normal up), the back of the head (`occiput`) while it stays down, both palms (`palmContact`), and the heels on the pad (`{ kind: "rest", anchors: ["heel_L"] }` and R, normal up; for the glute bridge the catalog also allows "the middle of your soles on the corner": use heels on top). Hands hold nothing: `grips: "flat-floor"`. Bodyweight, `defaultLoadKg: 0`, `total`. Two keys, start at the bottom, `hypertrophyTempo("toEnd", 0.4)` (the catalog allows a held squeeze at the top). Glute bridge at the top is steep: the neck reaches +40 of its +50 limit if the head stays down; allow `occiput` to lift (contact fades) or hold neck.flex ≤ 42 and accept the upper back bearing the load. Single leg: `mirrored` off; the free leg is a held posture.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Straight line at the top | glute: "a straight line from your knee through your hip to your shoulder" (hip within 4 cm of the knee–shoulder line); hamstring: "a straight line from your thighs through your hips to your torso" (hip.flex −5..+5) | catalog |
| Knees ≥90 when set (glute) | "knees bent by at least 90 degrees": knee.flex ≥85 at the bottom | catalog |
| Knees straight (hamstring) | knee.flex ≤10 (≤20 for the "slightly bent" modification) every frame | catalog |
| Ribs down | lumbar.flex ≥ −8 every frame | catalog |
| Buttocks touch lightly | `pelvisBottom` 0–2 cm off the floor at the bottom | catalog |
| Heels on the bench | heels within 1.5 cm of the pad every frame | catalog |
| Pelvis level (single leg) | pelvis roll ≤6° | implied by the straight-line cue on the working side |
| Controlled lowering | ≥1.5 s | catalog "actively control the descent" |

**Muscles.** Glute bridges: catalog glutes primary, adductors secondary (description: "may be assisted by your adductor magnus and piriformis"). Hamstring bridges: hamstrings (semitendinosus, semimembranosus, biceps femoris long head) and glutes primary. Measured: a single-leg bridge with the knee at 90° reached about 40% MVIC in the hamstrings, and opening the knee to 135° (knee.flex 45 in our terms) lowered them while keeping the glutes high [Single-leg bridge 2017]; a heel on a 40–60 cm platform with the knee near straight drove semitendinosus and biceps femoris above 90% MVIC at speed [Platform bridge 2025]. Expect glutes to lead the glute bridge with hamstrings clearly working; hamstrings and glutes co-lead the straight-knee hamstring bridge, calves ticking over.

**Clipping and realism risks.** Heels sliding off the pad's near edge (pad only 0.29 wide; heel 4–8 cm in); the calves against the pad's near edge in the glute bridge (the shin passes over it); the knees and the pad's top at the top of the glute bridge (knee 0.30 m above the pad: clear); the hamstring bridge's legs lying over the bench's edge; the head into the floor (neck flexion as the trunk rises); the free leg (single leg) into the bench at the bottom when held straight "a little above the elevated surface" (5–10 cm above the pad).

**Variants.**

| slug | Differs from base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| feet-elevated-bodyweight-glute-bridge | both heels on the pad ±0.15–0.20, knees ≈90 | 0 | lift 1.2 s, top 0.4, lower 1.8 | — | No photos |
| foot-elevated-single-leg-bodyweight-glute-bridge | right heel on the pad, ±0.10; left thigh marched up and held (left hip.flex 80–95 relative to the trunk, knee 80–100) | 0 | as above | right leg works; left thigh held up, knee bent | Catalog's other option: left knee straight just above the bench; either is fine, the bent knee clears the bench |
| feet-elevated-hamstring-bridge | both heels on the pad ±0.15–0.20, knees 0–10 | 0 | as above | — | ROM is small (hip.flex about 26 → 0, derived); the lift is about 0.25 m at the hips |
| foot-elevated-single-leg-hamstring-bridge | right heel on the pad, knee 0–10; left leg straight, held 5–10 cm above the pad, parallel to the right | 0 | as above | right leg works; left leg straight, hovering | The catalog's "near mid-thigh height" object is taller than our 0.445 m bench (mid-thigh ≈ 0.65 m on the rig); keep the bench, note the smaller ROM |

### Family: Copenhagen planks (4 exercises; nearest existing builder or spec: none; side-lying is new — `root.roll` +90 lies on the right side)

**Movement.** Lie on the right side beside the flat bench (yaw 0°: the pad runs along Z, across the body line, which runs along X with the head at −X and the feet at +X). Right forearm on the floor, elbow under the shoulder, bent about 90°, upper arm vertical. Top (left) leg on the pad: long lever — the inner ankle and foot, knee straight; short lever — the inner knee and shin, knee bent about 90° with the shin lying along the pad. Bottom (right) leg under the top one. Lift the bottom hip and leg by driving the top leg down into the pad until head, navel and the point between the knees are in line (seen from the front), and heel or knee, hip and shoulder are in line seen from above. Static: hold there. Dynamic: lower until the bottom leg lightly taps the floor, lift again.

Geometry on the rig (derived): elbow on the floor, upper arm vertical puts the right shoulder joint about 0.36–0.40 m up; pad top 0.445, so the top leg's support point is 0.49–0.50 m up (inner ankle) or 0.50–0.52 m (inner knee).

| Joint | Bottom (dynamic start) | Top (dynamic end, static hold) | Note |
|---|---|---|---|
| root.roll | +80..+90 | +88..+92 | on the right side |
| root.pitch / yaw | 0 / 0 | 0 / 0 | facing +Z |
| top (left) hip joint height | 0.28..0.33 m (below the top foot or knee) | 0.48..0.52 m (level with the top foot or knee) | catalog "top hip becomes approximately level with your top foot" |
| hip.flex both | −5..+10 | −5..+5 | "Avoid letting your buttocks drift backward … bending your hips" |
| hip.abd left (top) | +12..+20 (the leg rises from the hip to the pad) | −3..+3 | derived from the drop |
| hip.abd right (bottom) | −12..−20 (adducted under, thigh level) | −3..+3 | "Keep your bottom thigh close to parallel to the ground"; thighs together at the top |
| knee.flex left | long 0..5; short 85..95 | same | |
| knee.flex right (bottom) | long and short: 0..5 if the bench leaves room, else 80..95 (see risks) | same | catalog: straight if the object has space under it |
| lumbar.bend / thoracic.bend | sagging toward the floor: −8..−15 total (derived) | −3..+3 | "line through the midline … viewed from the front" |
| shoulder (right, on the floor) elev / plane | 85..95 / 0..10 | same ±5 | the upper arm vertical in the room with the trunk on its side: about 90° of abduction (catalog "Shoulder Abduction" as a secondary action) |
| elbow.flex right | 85..95 | same | |
| left arm | resting along the side, elbow straight (catalog's first option) | same | |
| neck.bend | 0..+10 (head in line) | 0 | |

**Engine notes.**
- Support `planted`, contacts: right forearm (`{ kind: "rest", anchors: ["elbowTip_R", "forearmMid_R"] }`, normal up; the catalog's fist on its little-finger side: `grips: "fist"`), the top leg on the pad (long lever: the inner ankle; short: the inner knee and shin) with normal up, and at the dynamic bottom the bottom foot/knee lightly on the floor (it should carry next to nothing — the catalog says "lightly taps"). **Anchor gap:** the inner ankle and inner knee have no anchors (`ankleCuff`, `thighInner`, `kneeFront/Back`, `shinFront/Back` exist). Add `ankleInner_L/R` (medial malleolus) and `kneeInner_L/R` (medial femoral condyle) to `body.ts`; interim use `ankleCuff_L` and `thighInner_L` with a 2–3 cm allowance.
- Static: `isometric: true`, one key at the top. Dynamic: two keys, start at the bottom, `hypertrophyTempo("toEnd", 0.3)`, lowering "Slowly" ≥2 s.
- `effort: true` should find the adductors holding the body up: the top hip's adduction torque is what lifts the pelvis. If least effort instead hangs the pelvis on the lumbar side-benders, hold `lumbar.bend` within ±4 at the top as the cue says.
- Laterality: the catalog says "asymmetrical": one side at a time. Depict right side down, left leg on the bench (the left adductors lead).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Straight from the front | "a straight line from your head through your belly button to the center point between your knees": lumbar.bend + thoracic.bend within ±6 at the top; neck.bend within ±10 | catalog |
| Straight from above | "a straight line from your heel (knee) through your hip to your shoulder": hip.flex −5..+5 every frame | catalog |
| Top hip level with the support | "your top hip becomes approximately level with your top foot (knee)": within 5 cm vertically at the top | catalog |
| Elbow under the shoulder | "Your elbow should be close to being stacked directly underneath your shoulder": horizontal offset ≤6 cm; upper arm within 10° of vertical | catalog |
| Thighs together at the top | knee-to-knee ≤ 0.20 m (centres) at the top | catalog "thighs (which should be close together)" |
| Bottom knee level with the bottom hip | "Your bottom knee should remain essentially level with your bottom hip throughout": height difference ≤5 cm every frame | catalog (dynamic) |
| Taps at the bottom | bottom leg 0–2 cm off the floor at the bottom | catalog (dynamic) |
| No hip sag (static) | top-hip height changes ≤2 cm over the hold | catalog (static) |
| Slow lowering | ≥2 s | catalog "Slowly reverse the movement" |

**Muscles.** Catalog: adductors primary (adductor magnus anterior, longus, brevis, minimus, gracilis, quadratus femoris); side delts, lower back and obliques secondary. Measured: the Copenhagen adduction drew about 108% nEMG in adductor longus, the highest of eight adduction exercises [Serner 2014; Schaber 2021]; the short-lever version is the lighter progression and the support's distance from the hip is what sets the adductor load [Harøy 2019 protocol]. Expect the top leg's adductors to lead, obliques and quadratus lumborum (lower back) clearly working, the bottom shoulder's deltoid clearly working; the bottom leg's abductors tick over.

**Clipping and realism risks.**
- **The bottom leg and the bench.** The bench's spine tube (0.08 × 0.05, top at 0.285 m) runs along the pad's centre line underneath. At the top the bottom ankle hangs about 0.31 m up (top ankle 0.49 − the legs' 0.176 m spacing) right under the pad (pad underside 0.375 m). Put the top inner ankle 3–5 cm in from the pad's near long edge: the bottom ankle then sits about 3 cm clear of the spine's near face (spine face 0.105 m in from the edge). The short lever's bottom leg, if straight, runs 0.44 m further along X and crosses the spine at 0.26–0.36 m height: bend the bottom knee (80–95°, shin back along −Z under the pad edge) — the catalog's own alternative for "objects [that lack] space for your lower foot". Note it as a catalog conflict for the bench's geometry.
- The bottom shoulder and forearm on the floor: shoulder joint 0.36–0.40 m up; the arm vertical; no sinking.
- The top leg's inner ankle or knee pressing into the pad: allow 2–3 cm.
- The dynamic bottom: the bottom leg taps the floor; the bottom hip (outer thigh) shouldn't touch first.

**Variants.**

| slug | Differs from base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| static-long-lever-copenhagen-plank | inner ankle on the pad, top knee straight; one pose, `isometric: true` | 0 | hold (loop a 3–4 s still pose) | left (top) leg works; right side down | No photos. "asymmetrical" laterality |
| static-short-lever-copenhagen-plank | inner knee and shin on the pad, top knee 85–95; bottom knee bent 80–95 to clear the spine | 0 | hold | as above | bottom knee bent against the catalog's "keep your knee straight" for benches with space, because ours has a spine tube there |
| dynamic-long-lever-copenhagen-plank | inner ankle; bottom → top as the table | 0 | lift 1.3 s, top 0.3, lower 2.0, tap 0.2 | as above | none |
| dynamic-short-lever-copenhagen-plank | inner knee; bottom knee bent | 0 | as above | as above | as the static short lever |

### Family: Plate-weighted neck work (3 exercises; nearest existing builder or spec: none; lying set-ups from `_bench.ts`)

**Movement.** The trunk lies on a flat bench with the head and neck off its −Z end, a plate held against the head by the hands; only the neck moves.

- **Extension (prone).** Chest on the head end of the pad (`chestFront` 0–5 cm from the −Z end), legs together along the bench with the feet off the seat end (photos) — the catalog's alternative straddles with the toes on the floor. Plate flat on the back of the skull (`occiput`), held at its rim by both hands. Start chin to the collarbone, lift the head through its range to face forward, lower slowly.
- **Curl (supine).** Shoulder blades on the head end of the pad, head and neck off it, knees bent with the feet flat on the floor (photos). Plate on the middle of the forehead. Start with the chin near the chest, lower the head back until the face points backward, nod back up.
- **Side bend (side-lying).** Lie on the right side with the right armpit at the head end of the pad and the right arm hanging down to the floor (catalog's first option), legs along the bench or knees bent slightly forward. Plate against the left side of the skull a bit above the ear, held by the left hand. Lower the head toward the right shoulder, then lift it past neutral toward the left shoulder.

| Joint | Extension start → end | Curl start → end | Side bend start → end |
|---|---|---|---|
| root.pitch / roll | +86..+90 / 0 | −84..−88 / 0 | 0 / +88..+92 |
| neck.flex | +40..+48 → −45..−55 | +35..+45 → −45..−55 | 0 (±8) throughout |
| neck.bend | 0 | 0 | +25..+35 (left, top) → −30..−38 (right, toward the floor) |
| neck.twist | 0 | 0 | 0 (±5): "Keep your face directed straight ahead" |
| thoracic.flex / lumbar.flex | 0..+5 / 0 | 0..+5 / 0 | 0 / 0 |
| shoulder.elev / plane (holding arms) | 130..150 / 30..60, elbows 110..135 | 100..130 / 40..70, elbows 110..130 | left: elev 150..170 / plane 0..30, elbow 100..130 |
| legs | hip.flex 0..10, knee 0..15 (feet off the end) | hip.flex 40..60, knee 80..100, feet flat | hip.flex 10..30, knee 10..40 |

The rig's limits (neck.flex −60..50, neck.bend ±40) sit inside healthy ranges [Youdas 1992], so keep 5–10° short of each limit: QA warns when a joint sits at its limit for most of the rep, and the catalog says "Do not exceed the range of motion that is comfortable".

**Engine notes.**
- Support `lying` (extension, curl) or `supported` (side bend: the pad under the trunk's side), `passive: ["lumbar", "thoracic"]` plus the legs. Required contacts: extension `chestFront`/`sternum` and `belly` on the back pad; curl `upperBack` (shoulder blades) and `sacrum` on the pad, soles on the floor; side bend `shoulderTop_R`/the right ribs on the pad (a side contact: `chestFront` won't do; recommend a `ribSide_L/R` anchor, interim `upperArmBack_R` near the armpit).
- The plate: a prop placed from the head every frame in `propState` (`occiput`, `forehead` or `headSide_L`), plate face square to the head's surface there. Loads: `{ anchor: "occiput" | "forehead" | "headSide_L", share: 1 }`. The hands only keep it there (catalog: "without using your arms to lift the weight"): no load on the hands. Grasps: none until plate rim handles exist (Equipment), so `grips: "open"` with the palms pinned to the plate's rim points; QA has nothing to measure the hands against — an honest gap, flag it.
- Two keys, `LOWER_FIRST` for the curl and side bend (their first phase is the lowering), `LIFT_FIRST` for extension (its first phase is the lift). The catalog calls these "intentionally slow": lift 2 s, lower 2.5 s.
- Neck strength in the model (`muscles.ts`): flexion ≈36 N·m both sides together, extension ≈80, side bend ≈34 per side (summing the listed actuators). With the head's 4.5 kg at about 0.13 m and the plate at 0.17–0.19 m from the neck joint, the defaults below load extension about 28%, flexion about 42%, side bend about 40% (derived). An `overload` there means the load or its anchor is wrong, not the muscle.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Only the neck moves | "the rest of your body should remain stationary" / "Continue keeping your chest on the bench": root moves ≤1 cm, thoracic span ≤4° | catalog |
| Range (extension) | start "chin toward your collarbone": neck.flex ≥+38; end "your face should be angled forward": ≤ −40 | catalog |
| Range (curl) | top "chin is very close to touching the collarbone": ≥+35; bottom "face … directed primarily backward": ≤ −40 | catalog |
| Range (side bend) | bottom ear toward the bottom shoulder: neck.bend ≤ −28; top "the top of your head should be higher above the ground than your jaw": `headTop` above `mouth` (bend ≥ +15) | catalog |
| No rotation (side bend) | neck.twist within ±8 every frame | catalog "Keep your face directed straight ahead" |
| Plate on the skull, not the neck | extension: plate centre within 4 cm of `occiput`, plate rim ≥2 cm off the neck capsule; curl: within 4 cm of `forehead`; side bend: within 4 cm of `headSide_L` | catalog |
| Head and neck off the bench | the neck capsule ≥1 cm clear of the pad's end every frame | catalog |
| Slow | lift ≥1.5 s and lower ≥2 s | catalog "This is an intentionally slow exercise" |

**Muscles.** Extension: catalog neck (splenius, semispinalis, cervical erectors, multifidus, levator scapulae …). Curl: neck (sternocleidomastoid, longus capitis and colli, rectus capitis anterior). Side bend: neck (scalenes, sternocleidomastoid, levator scapulae, cervical erectors, upper traps per the description). Measured: 12 weeks of head-extension training grew the neck's cross-section 13% and extension strength 34% where general training did nothing [Conley 1997]; no electromyography of these plate exercises turned up. Expect the neck to lead in all three; the holding arms' muscles (front delts, triceps) will read working because they hold the plate's position, so keep the hand load at zero and check they stay below the neck.

**Clipping and realism risks.** The plate's rim into the upper back and traps at full extension (a 10 kg plate's radius 0.16 m reaches past the neck; the catalog warns large plates "may limit the range … by contacting the back of your neck"): stop extension where the rim meets the traps or use a smaller plate. The plate into the chin and chest at full flexion (curl). The forearms into the face (extension, curl: hands either side of the plate). The neck against the pad's end edge (the head hangs off it). Side bend: the head toward the bottom shoulder hits the shoulder and the hanging arm; the plate's lower rim toward the bench end.

**Variants.**

| slug | Differs from base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| plate-weighted-neck-extension | prone, plate on the occiput, both hands | 10 kg (plate, `total`); the model's 10 kg plate is 0.32 m across | lift 2 s, top 0.3, lower 2.5 s | — | Catalog suggests 1.25–2.5 kg to learn and warns big plates limit range: if the rim clips the traps at −45°, use 5 kg (0.23 m) |
| plate-weighted-neck-curl | supine, shoulder blades on the pad's end, plate on the forehead | 5 kg | lower 2.5 s first, then lift 2 s | — | none |
| plate-weighted-neck-side-bend | side-lying on the right, plate on the left side of the head, left hand | 5 kg | lower 2.5 s first, then lift 2 s | the left side works (laterality listed "bilateral" in the catalog, but the set trains one side) | catalog laterality says bilateral; the instructions train one side per set — follow the instructions and mark it `unilateral`. No photos |

## Not feasible as a two-pose rep

No exercise in the group is locomotion or ballistic. These are not a plain two-key rep:

| slug | Why | Recommended depiction |
|---|---|---|
| seated-dumbbell-zottman-curl | The forearm turns at both ends: curl up underhand, turn overhand at the top, lower overhand, turn back underhand at the bottom | Four `waypoints` with `"cycle"`: (1) bottom underhand (forearm.pron −80, elbow 5), (2) top underhand (elbow ≥130), (3) top overhand (forearm.pron +80, elbow unchanged; 0.5 s), (4) bottom overhand, then back to (1) with the turn (0.5 s). Lowering overhand ≥2 s. See the Seated dumbbell curls family |
| seated-dumbbell-inverse-zottman-curl | The forearm turns at both ends: curl up with neutral (hammer) hands, turn underhand at the top, lower underhand, turn back to neutral at the bottom | Four waypoints as in the Seated dumbbell curls family table: (1) bottom forearm.pron 0, (2) top pron 0, (3) top pron −80 (0.5 s), (4) bottom pron −80, then back to (1) with the turn (0.5 s) |
| static-long-lever-copenhagen-plank, static-short-lever-copenhagen-plank | Holds, no rep | `isometric: true`, one key at the top (posture in the Copenhagen planks family); the loop plays a 3–4 s still hold |
| seated-barbell-finger-flexion-wrist-curl, seated-dumbbell-finger-flexion-wrist-curl, single-arm-dumbbell-finger-flexion-wrist-curl | The bar or dumbbell rolls down the open fingers to the fingertips and is curled back into the fist before the wrist flexes: a three-stage path whose middle stage the engine can't draw (fingers are a fixed grip pose; a prop can't roll out of a grasp) | **Leave out** until the engine has a grip blend (fist → hook → open fingers along a frame) and a grasp point that slides from the palm to the fingertips. If shipping something is preferred, the three-waypoint version is: (1) wrist extended, bar at the fingertips (`grips: "hook"`), (2) bar rolled into the fist, wrist still extended, (3) wrist flexed. Without the finger stage it is the plain wrist curl, which already exists in the same family, so it adds nothing but a duplicate |

## Coverage check

All 53 slugs in `g04-bench-arms-hips.json`, each in exactly one family (cross-checked against the variants tables):

| # | slug | Family |
|---|---|---|
| 1 | seated-barbell-finger-flexion-wrist-curl | Seated forearm-on-thigh wrist curls and extensions |
| 2 | seated-barbell-wrist-curl | Seated forearm-on-thigh wrist curls and extensions |
| 3 | seated-dumbbell-finger-flexion-wrist-curl | Seated forearm-on-thigh wrist curls and extensions |
| 4 | seated-dumbbell-wrist-curl | Seated forearm-on-thigh wrist curls and extensions |
| 5 | single-arm-dumbbell-finger-flexion-wrist-curl | Kneeling single-arm wrist work on the bench |
| 6 | single-arm-dumbbell-wrist-curl | Kneeling single-arm wrist work on the bench |
| 7 | concentration-hammer-curl | Concentration curls |
| 8 | dumbbell-concentration-curl | Concentration curls |
| 9 | dumbbell-scott-curl | Dumbbell Scott curl |
| 10 | dumbbell-spider-curl | Spider curl |
| 11 | incline-externally-rotated-dumbbell-biceps-curl | Back-on-bench curls: incline and lying |
| 12 | incline-hammer-curl | Back-on-bench curls: incline and lying |
| 13 | lying-dumbbell-biceps-curl | Back-on-bench curls: incline and lying |
| 14 | seated-dumbbell-biceps-curl | Seated dumbbell curls on a flat bench |
| 15 | seated-dumbbell-hammer-curl | Seated dumbbell curls on a flat bench |
| 16 | seated-dumbbell-inverse-zottman-curl | Seated dumbbell curls on a flat bench |
| 17 | seated-dumbbell-reverse-curl | Seated dumbbell curls on a flat bench |
| 18 | seated-dumbbell-zottman-curl | Seated dumbbell curls on a flat bench |
| 19 | seated-fat-grip-dumbbell-biceps-curl | Seated dumbbell curls on a flat bench |
| 20 | seated-fat-grip-dumbbell-hammer-curl | Seated dumbbell curls on a flat bench |
| 21 | feet-elevated-bodyweight-glute-bridge | Feet-elevated bridges |
| 22 | foot-elevated-single-leg-bodyweight-glute-bridge | Feet-elevated bridges |
| 23 | dynamic-long-lever-copenhagen-plank | Copenhagen planks |
| 24 | dynamic-short-lever-copenhagen-plank | Copenhagen planks |
| 25 | static-long-lever-copenhagen-plank | Copenhagen planks |
| 26 | static-short-lever-copenhagen-plank | Copenhagen planks |
| 27 | barbell-hip-thrust | Hip thrusts |
| 28 | bodyweight-hip-thrust | Hip thrusts |
| 29 | dumbbell-hip-thrust | Hip thrusts |
| 30 | feet-elevated-hamstring-bridge | Feet-elevated bridges |
| 31 | foot-elevated-single-leg-hamstring-bridge | Feet-elevated bridges |
| 32 | kettlebell-hip-thrust | Hip thrusts |
| 33 | single-leg-bodyweight-hip-thrust | Hip thrusts |
| 34 | single-leg-dumbbell-hip-thrust | Hip thrusts |
| 35 | single-leg-kettlebell-hip-thrust | Hip thrusts |
| 36 | plate-weighted-neck-extension | Plate-weighted neck work |
| 37 | plate-weighted-neck-curl | Plate-weighted neck work |
| 38 | plate-weighted-neck-side-bend | Plate-weighted neck work |
| 39 | seated-barbell-wrist-extension | Seated forearm-on-thigh wrist curls and extensions |
| 40 | seated-dumbbell-wrist-extension | Seated forearm-on-thigh wrist curls and extensions |
| 41 | single-arm-dumbbell-wrist-extension | Kneeling single-arm wrist work on the bench |
| 42 | barbell-skull-crusher | Skull crushers |
| 43 | bench-dip | Bench dips |
| 44 | bench-dip-with-bent-knees | Bench dips |
| 45 | dumbbell-skull-crusher | Skull crushers |
| 46 | lying-barbell-triceps-extension-pullover | Lying triceps extension pullovers |
| 47 | lying-dumbbell-triceps-extension-pullover | Lying triceps extension pullovers |
| 48 | lying-ez-bar-triceps-extension-pullover | Lying triceps extension pullovers |
| 49 | seated-dual-dumbbell-overhead-triceps-extension | Seated overhead triceps extensions |
| 50 | seated-dumbbell-overhead-triceps-extension | Seated overhead triceps extensions |
| 51 | seated-ez-bar-overhead-triceps-extension | Seated overhead triceps extensions |
| 52 | seated-single-arm-dumbbell-overhead-triceps-extension | Seated overhead triceps extensions |
| 53 | single-arm-dumbbell-skull-crusher | Skull crushers |

Totals: 15 families. Seated forearm-on-thigh wrist curls and extensions 6, Kneeling single-arm wrist work on the bench 3, Seated dumbbell curls on a flat bench 7, Concentration curls 2, Back-on-bench curls 3, Spider curl 1, Dumbbell Scott curl 1, Skull crushers 3, Lying triceps extension pullovers 3, Seated overhead triceps extensions 4, Bench dips 2, Hip thrusts 7, Feet-elevated bridges 4, Copenhagen planks 4, Plate-weighted neck work 3 = 53.
