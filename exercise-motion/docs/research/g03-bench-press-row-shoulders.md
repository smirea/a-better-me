# Adjustable bench with dumbbells/barbell: presses, flies, rows, pullovers, delt and upper-back raises

61 exercises that all use the canonical `adjustable-bench` (flat, 20–90° incline, or as a stand to brace a hand, rest the chest, kneel on or put the feet on) with dumbbells, kettlebells, a barbell, an EZ bar, a plate, two cables, or bodyweight. They fall into **16 families**: dumbbell bench/incline presses (10), squeeze presses (2), overhead and high-incline presses (5), dumbbell flies (3), bench cable flies (2), pullovers (4), seated upright raises and shrug (5), supine incline raises (3), chest-supported rows (4), chest-supported prone raises and Kelso shrug (6), seal rows (2), bench-supported one-arm rows (3), tripod rows (5), seated bent-over rear delt flies (2), single-arm lying delt raises (2), bench push-ups (3). Four existing files carry over almost one for one (`_dumbbell-press.ts`, `chest-supported-dumbbell-row-elbows-out.ts`, `single-arm-dumbbell-row-elbow-in.ts`, `push-up.ts`). What is hard: (1) four things the prop library can't hold yet: a dumbbell cupped by its head (dumbbell pullover), a plate held by its rim (plate pullover), a kettlebell in the rack grip with the bell on the forearm (kettlebell bench press), and two dumbbells squeezed against each other (squeeze presses); (2) two bench set-ups the bench factory can't make: a slight decline (bench pitched on a plate) and a seal-row height (bench raised about 0.5 m), for which the catalog photos actually show a dedicated seal-row bench; (3) motions that aren't two keys: the alternating press and the four-stage side-lying lateral raise (waypoints exist in `src/exercise.ts` but no shipped spec uses them yet); (4) shoulder angles in the prone and reclined set-ups, where "arms hanging" is 45–60° of flexion or extension relative to the trunk, not 0°. All joint angles below are in the engine's trunk-relative conventions (`AUTHORING.md`); where a world-frame description is clearer it is given too.

Web tools were available; every number is sourced unless marked **unsourced** (an engineering estimate for the 1.78 m rig, or geometry computed from `src/machines/anchors.json`).

## Sources

- **[Catalog]** The app's exercise catalog, read with `bun exercise-motion/scripts/exercise-brief.ts --concise <slug>`, and its reference photos (`app-ios/Assets/ExerciseImages/<catalogId>_{a,b,c}.webp`). Quoted cues below are from it. 38 of the 61 have photos; 2 (incline cable fly, lying cable fly) have no instructions.
- **[Repo]** `exercise-motion/docs/form/presses.md`, `pulls.md`, `shoulders-core.md` (the house rules already applied: flare measures, lockout at 12.5–14° of elbow bend, tempo, `BIACROMIAL` 40.5 cm). `src/machines/anchors.json` for every equipment dimension quoted.
- **[2020 Rodríguez-Ridao]** Rodríguez-Ridao D. et al., Effect of five bench inclinations on the electromyographic activity of the pectoralis major, anterior deltoid, and triceps brachii during the bench press exercise, IJERPH 17(19):7339. https://pmc.ncbi.nlm.nih.gov/articles/PMC7579505/ — clavicular pec peaks near 30°; past 45° the front delt takes over.
- **[2016 Lauver]** Lauver J.D., Cayot T.E., Scheuermann B.W., Influence of bench angle on upper extremity muscular activation during bench press exercise, Eur J Sport Sci 16(3):309–316. https://pubmed.ncbi.nlm.nih.gov/25799093/ — −15° decline to 45° incline; decline favours the sternal (lower) pec.
- **[2011 Saeterbakken]** Saeterbakken A.H., van den Tillaar R., Fimland M.S., A comparison of muscle activity and 1-RM strength of three chest-press exercises with different stability requirements, J Sports Sci 29(5):533–538. https://read.qxmd.com/read/21225489 — dumbbell press: pec and front delt like the barbell, triceps lower, biceps higher; dumbbell 1-RM ~14% below Smith.
- **[2020 Solstad]** Solstad T.E.J. et al., A comparison of muscle activation between barbell bench press and dumbbell flyes in resistance-trained males, J Sports Sci Med 19(4):645–651. https://pmc.ncbi.nlm.nih.gov/articles/PMC7675616 — at 6RM the bench press beat the fly by 8–81% in pec, front delt, triceps; the fly had 57–86% more biceps.
- **[2005 Welsch]** Welsch E.A., Bird M., Mayhew J.L., Electromyographic activity of the pectoralis major and anterior deltoid muscles during three upper-body lifts, J Strength Cond Res 19(2):449–452 (cited through Solstad 2020) — dumbbell fly and dumbbell press alike in pec and front delt.
- **[2019 Muyor]** Muyor J.M. et al., Evaluation and comparison of electromyographic activity in bench press with feet on the ground and active hip flexion, PLoS ONE 14(6):e0218209. https://pmc.ncbi.nlm.nih.gov/articles/PMC6568408 — feet off the floor (hips and knees flexed) raised pec, front delt and triceps activity.
- **[2013 Saeterbakken & Fimland]** Effects of body position and loading modality on muscle activity and strength in shoulder presses, J Strength Cond Res 27(7):1824–1831. https://pubmed.ncbi.nlm.nih.gov/23096062/ — seated vs standing, barbell vs dumbbell deltoid activity.
- **[2017 IJPHRD]** Arnold dumbbell press vs overhead dumbbell press surface EMG, Indian J Public Health Res Dev 8(4). https://indianjournals.com/article/ijphrd-8-4-111 — Arnold press higher anterior and medial deltoid activity (small sample; only study found).
- **[2020 Coratella]** Coratella G. et al., An electromyographic analysis of lateral raise variations and frontal raise in competitive bodybuilders, IJERPH 17(17):6015. https://pmc.ncbi.nlm.nih.gov/articles/PMC7503819 — front raise: front delt and pec lead; lateral raise with neutral grip: medial delt highest; internal rotation shifts to rear delt and upper trap.
- **[2011 Marchetti & Uchida]** Effects of the pullover exercise on the pectoralis major and latissimus dorsi muscles as evaluated by EMG, J Appl Biomech 27(4):380–384. https://doi.org/10.1123/jab.27.4.380 — pec major more active than lats in the barbell pullover, rising with the load's lever arm.
- **[Motriz pullover]** Comparison of electromyographic activity during the bench press and barbell pullover exercises, Motriz (Rio Claro). https://scielo.br/j/motriz/a/jbfGfJrRsXbfc9BrfXgVSPy/?lang=en — pullover: more triceps and lats than the bench press, less pec and front delt.
- **[2003 Ekstrom]** Ekstrom R.A., Donatelli R.A., Soderberg G.L., Surface electromyographic analysis of exercises for the trapezius and serratus anterior muscles, J Orthop Sports Phys Ther 33(5):247–258. https://pubmed.ncbi.nlm.nih.gov/12774999/ — prone horizontal abduction with external rotation (T) and prone overhead raise in line with the lower trap (Y) give the highest middle and lower trap activity.
- **[2004 Reinold]** Reinold M.M. et al., Electromyographic analysis of the rotator cuff and deltoid musculature during common shoulder external rotation exercises, J Orthop Sports Phys Ther 34(7):385–394. https://pubmed.ncbi.nlm.nih.gov/15296366/ — prone horizontal abduction with external rotation: posterior delt and infraspinatus high (already used in `shoulders-core.md`).
- **[2013 Schoenfeld]** Schoenfeld B.J. et al., The effect of hand position on muscle activation during the reverse fly (cited in `pulls.md`/`shoulders-core.md`). https://pubmed.ncbi.nlm.nih.gov/23302754/ — neutral grip activates the posterior delt more than a pronated grip.
- **[2014 Pizzari]** Pizzari T. et al., Modifying a shrug exercise can facilitate the upward rotator muscles of the scapula, Clin Biomech 29(2):201–205. https://pubmed.ncbi.nlm.nih.gov/24342452/ — shrug at 0° vs 30° abduction; upper trap leads in both.
- **[2009 Fenwick]** Fenwick C.M., Brown S.H., McGill S.M., Comparison of different rowing exercises: trunk muscle activation and lumbar spine motion, load, and stiffness, J Strength Cond Res 23(2):350–358. https://pubmed.ncbi.nlm.nih.gov/19197209/ — the one-arm row loads the trunk in torsion; bent-over rows load the lumbar spine most.
- **[2011 Ebben / Wurm]** Wurm B., VanderZanden T., Spadavecchia M., Durocher J., Bickham C., Petushek E., Ebben W., Kinetic analysis of several variations of push-ups (ISBS proceedings; also J Strength Cond Res 25(10):2891, 2011). https://ojs.ub.uni-konstanz.de/cpa/article/view/4457 — hands carry 64% of body mass in a standard push-up, 55% with hands on a 30.5 cm box, 41% on 61 cm; 70% with feet on 30.5 cm, 74% on 61 cm.
- **[2005 Cogley]** Cogley R.M. et al., Comparison of muscle activation using various hand positions during the push-up exercise, J Strength Cond Res 19(3):628–633 (cited in `presses.md`) — narrow base raises pec and triceps activity.
- **[ExRx incline cable fly]** https://exrx.net/WeightExercises/PectoralClavicular/CBInclineFly — "Sit on seat with stirrups in each hand (attached to low cable pulleys), then lie back on incline back support."
- **[ExRx lying cable fly]** https://exrx.net/WeightExercises/PectoralSternal/CBLyingFly — grasp two opposing low pulley stirrups, lie supine centred and perpendicular to both pulleys, elbows slightly bent, shoulders internally rotated.
- **[Muscle & Strength cable flies]** https://www.muscleandstrength.com/exercises/flat-bench-cable-flys.html and https://www.muscleandstrength.com/exercises/incline-cable-flys.html — pulleys as low as possible, bench centred between the columns, "hug a tree".
- **[Rogue seal row bench]** https://www.roguecanada.ca/rogue-seal-row-bench — 44.5 in (1.13 m) to top of pad, pad 47 × 12 × 2.5 in (1.19 × 0.30 × 0.064 m), footprint 53 × 60 in (1.35 × 1.52 m).
- **[Eleiko seal row bench]** https://eleiko.com/equipment/benches/workoutbenches/3085628-03-eleiko-seal-row-bench-black-pur — pad height adjustable 675–945 mm in 30 mm steps (a second listing says 570–870 mm).
- **[Revolve seal row bench]** https://cdn.shopify.com/s/files/1/0741/8773/5329/files/REVOLVE_Seal_Row_Bench_-_Spec_sheet.pdf — pad 120 × 30 cm.
- **[Rogue bumpers]** https://www.roguefitness.com/kg-rogue-bumpers — bumper plates 450 mm diameter; 20 kg is 52–72 mm thick depending on make (Rogue competition 55 mm).
- **[Kelso]** Paul Kelso's shrug variations (1986 article reposted): https://ditillo2.blogspot.com/2008/05/shrug-variations-paul-kelso.html — the original is a bent-over or bench-supported shrug that drives the shoulder blades back, elbows straight. No EMG study of it exists.
- **[Helms row]** https://www.thisiswhyimfit.com/?p=5062 — standing, chest on the end of an incline bench, torso near horizontal; credited to Eric Helms. Catalog instructions are the authority here.
- **[ROM norms]** AAOS normal shoulder flexion 180°, extension 60°, abduction 180° (American Academy of Orthopaedic Surgeons, Joint Motion: Method of Measuring and Recording, 1965); cited in `shoulders-core.md` for rotation.

## Equipment

The group file lists nothing missing: every exercise resolves to `adjustable-bench` plus props that exist. In practice four props need new grasp anchors, the bench needs two placements it can't make, and the two seal rows want a machine that doesn't exist. Built first, these unblock 9 exercises; everything else is buildable today.

### The adjustable bench as it is (`src/machines/anchors.json`)

| Part | Value |
|---|---|
| Seat pad | 0.30 × 0.07 × 0.36 m, top at y 0.445, spans z 0.025–0.385 (its front edge is the "end of the bench" the seated exercises sit on) |
| Back pad | 0.29 × 0.07 × 0.86 m, hinged at (y 0.375, z 0), flat it spans z −0.875 to −0.015 |
| Backrest range | 0–85° in the catalog doc, 0–90° in the factory (`clamp(…, 0, 90)`); the seat tilts 0–20° and defaults to 12° past 15° of back angle (pass `seatTiltDeg: 0` as `_dumbbell-press.ts` does) |
| Head end of the back pad (top surface) | 20°: y 0.74, z −0.79; 30°: y 0.87, z −0.71; 45°: y 1.03, z −0.56; 60°: y 1.16, z −0.40; 90°: y 1.24, z −0.07 (computed from the pivot, 0.86 m pad, 0.07 m thickness) |
| Base | spine 0.08 × 0.05 m at y 0.26 from z −0.76 to 0.50; feet: front 0.40 m wide at z 0.45, rear 0.52 m wide at z −0.70, both 0.06 m tall |
| Placement | `pos`, `yawDeg` only (no pitch or roll) |

### Settings each family needs

| Family | Back angle | Seat tilt | Placement and orientation |
|---|---|---|---|
| Dumbbell presses, squeeze, flies, pullovers, lying single-arm | 0 (flat), 20 (low incline), 45 | 0 | as `_dumbbell-press.ts` |
| Slight decline press | 0, bench pitched 2–3° head-down | 0 | **gap:** see below |
| Overhead presses | 90 (seated), 65–70 (high incline) | 0 | as `seated-dumbbell-overhead-press.ts` |
| Seated upright raises and shrug, seated rear delt fly | 0 (flat; the catalog's photos sit on the end of a flat bench, no back support) | 0 | lifter sits on the seat's front edge facing +Z |
| Supine incline raises | 45 (front, lateral); 30–45 (Y) | 0 | as the incline press |
| Chest-supported rows and prone raises | 30 (catalog "low incline near 30°"); 45 for the incline rear delt fly and lateral raise ("moderate incline near 45°") | 0 | `yawDeg: 180`, as `chest-supported-dumbbell-row-elbows-out.ts` |
| Helms row | 30–45 | 0 | `yawDeg: 180`, lifter standing behind the head end |
| Bench-supported one-arm rows | 0 | 0 | as `single-arm-dumbbell-row-elbow-in.ts` (`pos: [0.17, 0, 0]`) |
| Tripod rows | 0 (cheat row: 15–20° low incline, the head end ~0.70 m, "near hip height") | 0 | bench across the lifter's front, its head end in front of the free arm |
| Push-ups | 0 | 0 | incline: bench across (yaw 90) in front of the lifter; decline: bench behind the feet along Z |
| Cable flies | 0 (lying), 30–45 (incline) | 0 | between the columns of `dual-adjustable-pulley` (see the family) |
| Seal rows | flat, pad top 0.95–1.13 m | — | **gap:** seal-row bench |

### Gaps

**1. Seal-row bench (2 exercises: `barbell-seal-row`, `underhand-grip-barbell-seal-row`).** The catalog lists "Seal row bench" first and its six photos show one: a tall flat torso pad on a frame, a lower knee/shin pad behind it, and two bar uprights with J-hooks at the head end. The cluster mapped the exercises to the adjustable bench because "flat bench on bumper plates / steps / boxes" is also allowed, but the adjustable bench's pad sits at 0.445 m and the rep needs about 0.95 m.
- Height the rig needs (**unsourced**, geometry): shoulder joint about 0.10 m under the pad top for a 1.78 m lifter lying prone, shoulder-to-grip 0.63 m with the elbow straight, bar sleeve centre at a plate's radius (0.225 m for 20 kg and bumpers, 0.20 m for 15 kg) plus 2 cm floor clearance → pad top ≥ 0.98 m with 20 kg plates, ≥ 0.95 m with 15 kg. Rogue's fixed 1.13 m lets the plates hang 15 cm clear; Eleiko adjusts 0.675–0.945 m.
- Recommended canonical `seal-row-bench`: torso pad 1.20 × 0.30 × 0.065 m, top at 1.00 m (state `padY` 0.70–1.13); frame footprint 1.35 × 1.52 m (Rogue); bar uprights at x ±0.30 m just past the head end (pad end at z = +0.60 if the lifter faces +Z lying prone with head toward +Z), J-hook cradles at y 0.30–0.45 m (any height above the plate radius; the rep never re-racks). A knee pad 0.30 × 0.30 m at y ~0.55 m behind the torso pad is optional: the catalog allows either "one continuous flat pad" or a kneeling pad; one long pad is simpler (body straight, knees straight or bent).
- Moving parts: none. Contacts: chest and belly on the pad (`supported` with a `rest` contact on `chestFront`, `sternum`, `belly`), thighs on the pad, no foot contact. The bar is hand-carried (`loadedBarbell("bar", kg)` with `carryProp` and `keepGraspSpan`), never on the hooks during the rep.
- Interim depiction, if the canonical waits: the adjustable bench at `pos: [0, 0.52, 0]` standing on four stacks of bumper plates (two 450 mm plates lying flat under each foot are only 0.11 m: a real 0.52 m lift is 6–8 bumpers or two plyo boxes). Since the engine's `plyo-box` exists (0.51/0.61/0.76 m on its faces), two `plyo-box` at 0.51 m under the bench's feet is the closest honest stand-in, and the catalog names "flat bench and plyometric boxes" as an option. Their tops would have to carry the bench's 0.40 and 0.52 m wide feet at z 0.45 and −0.70; the box is 0.76 × 0.61 m, so one box under each foot, long side across. Bar then sits under the head end at z ≈ −0.80, which clears the rear foot (−0.735 to −0.665) by 6 cm.

**2. Slight decline (1 exercise: `slight-decline-dumbbell-bench-press`).** "Place a weight plate under the base of a flat exercise bench (on the end where you place your feet) … a plate with a thickness of approximately 1–2 in (2.5–5 cm)". The feet are 1.15 m apart (z 0.45 and −0.70), so a 2.5–5 cm lift is 1.2–2.5° of decline; the library's 20 kg plate is 3.8 cm thick (→ 1.9°), a 20 kg bumper 5.5 cm (→ 2.7°). Needs: a `pitchDeg` (rotation about X through the rear foot's floor contact) on `Placement` in `src/machines/core.ts`, or a `declineDeg` state on the bench that raises the front foot; plus a `prop-plate-20` lying flat (axis vertical) under the front foot at (0, 0.019, 0.45). Everything on the bench (pads, anchors, colliders) must ride the pitch. Below 3° the posture differs from flat by less than the solver's noise, so if the pitch is not built, the honest fallback is the flat bench with the plate drawn under its foot and the decline stated, not skipped.

**3. Dumbbell cupped by its head (1 exercise: `dumbbell-pullover`).** "Both of your palms are firmly contacting one end of the dumbbell with your thumbs crossed over each other … the dumbbell's handle should be vertical". `prop-dumbbell` has one handle anchor, `grip` (the bar). Needs a `cup` anchor on the inner face of one head: centre at x = ±0.065 m (head_L spans 0.065–0.161 m from the handle centre), normal along the handle axis, radius 0.081 m (hex flat), and a two-hand grip style with the palms flat against it, heels together, thumbs wrapped round the handle. Two grasps on one point need `keepGraspSpan`-like coupling with zero span. Interim (worse): two `graspProp` on `grip` stacked one above the other along the vertical handle, which shows a two-handed hammer hold instead of the cup.

**4. Plate held by its rim (1 exercise: `plate-pullover`).** "Firmly hold it … with both hands as your palms are facing in toward each other." Photos: hands on the left and right edges of a 20 kg plate. Plates have no anchors. Needs `rim_L` / `rim_R` handle anchors on `prop-plate-15/20` at ±(plate radius − 0.02 m) across the disc, axis tangent to the rim, radius half the plate's thickness (0.019 m for the 20 kg plate), grip `bar`; then two `graspProp` + `keepGraspSpan`, as a cable bar is held. Span: 0.41 m for the 20 kg plate (radius 0.225), 0.36 m for 15 kg.

**5. Kettlebell in the rack grip (1 exercise: `kettlebell-bench-press`).** "Palms facing in toward each other and the weights resting on your forearms … the handles … rest diagonally across your palms". `prop-kettlebell`'s only anchor, `grip` (style `hook`), has `palmNormal [0,-1,0]`: the palm faces the bell, as for a row. The rack grip needs the bell on the back of the forearm: a `rack` anchor at the same handle with `palmNormal [0,1,0]` (palm facing away from the bell) and the handle axis turned about 45° across the palm, plus a contact allowance letting the bell (radius 0.090 m, centre 0.14 m below the handle) rest on the forearm's dorsal surface. The one-size mesh (16 kg) is fine.

**6. Two dumbbells pressed together (2 exercises: `dumbbell-squeeze-press`, `incline-dumbbell-squeeze-press`).** Hex heads touching flat to flat put the two handle axes 0.162 m apart (twice the 0.081 m inscribed radius). `dumbbellsClearOfBody` (`src/exercises/_dumbbells.ts`) keeps the dumbbells off each other and must be switched off for the inner heads, and QA's prop-prop collision must allow head-to-head contact (~0 mm gap, as for a pad). The squeeze itself is an internal force between the hands; the engine can't declare one. Treat the two dumbbells as one rigid body (`support.bars: [["press_L", "press_R"]]`, which lets the hands push along the line between them) and, to show the cue's "intent to crush", a declared minimum inward push. There is no study of how hard lifters squeeze; **unsourced** 100–150 N per hand.

**7. Lateral trunk anchor (1 exercise: `side-lying-low-incline-dumbbell-lateral-raise`).** Lying on one side on a 30° backrest needs the ribcage side and the hip side on the pad. Body anchors have `shoulderTop`, `headSide`, `thighOuter` but no flank or greater-trochanter point. Recommend `flank_L/R` (lateral ribcage at the 8th rib) and `hipSide_L/R` (greater trochanter). Interim: `thighOuter` + `shoulderTop` + the down arm's `upperArmBack`.

**8. Waypoints (2 exercises: `alternating-dumbbell-bench-press`, `side-lying-low-incline-dumbbell-lateral-raise`).** `Built.waypoints` and `loopMode` exist (`src/exercise.ts` ~line 633) but no spec in `src/exercises/` uses them, so whether they work with `effort: true`, the tempo checks (`checkControlledLowering`) and the app's baked phases is unproven. Build one of these two first and fix what breaks.

**9. Cable flies need the bench and the dual pulley together (2 exercises).** Both exist (`dual-adjustable-pulley`: columns at x = ±0.80 m, pulley exit at z = 0.21 m, exit height 0.28–1.94 m, stack ratio 0.5). `composeExercise` takes N machines; no current spec composes two, so check that the bench's colliders and the tethers don't trip each other. The catalog labels these "Bodyweight only", which is wrong: they are cable exercises (see the family).

No other gaps: the barbell, EZ bar, dumbbell, kettlebell (hang grip), plates on a bar, `plyo-box` and the bench cover the rest.

## Families

Shared conventions for every family below:

- **Angles are trunk-relative** (`shoulder.elev` from the arm hanging along the trunk, `shoulder.plane` 0 out to the side, 90 forward, −90 back). On a reclined or prone trunk the arm hanging plumb is not 0°: reclined 45° it is 45° of extension (`elev 45, plane −90`); prone on a 30° bench it is 60° of flexion (`elev 60, plane 90`, as the existing chest-supported row's hints have it); prone on a 45° bench, 45° of flexion.
- **Tempo** follows `_tempo.ts` / `PULL_TEMPO`: lift 1.5–2 s, lower 2–2.2 s, never faster down than up, 0.3–0.4 s pauses. Every catalog entry here asks for a controlled lowering, so every spec carries `controlled-lowering` / `controlledReturn`.
- **Dumbbells** keep both heads off the trunk, thighs and bench spine with `dumbbellsClearOfBody` / `dumbbellsOffTrunk` (`_dumbbells.ts`); hex dumbbell: handle 0.13 m, head radius 0.081 m (flat) / 0.094 m (corner), head 0.096 m thick, centre 0.113 m out from the grip.
- **Default loads** are for the 80 kg trained lifter doing about 10 controlled reps, matched to what the library already uses (flat neutral press 22.5 kg/side, 45° press 20, seated press 16, lateral raise 8, chest-supported row 14, one-arm row 24). Load estimates are **unsourced** coaching norms unless a source is named.

### Family: Dumbbell bench and incline presses (10 exercises; nearest builder: `src/exercises/_dumbbell-press.ts`, `kind: "bench"`)

**Movement.** Lying (flat) or reclined (20–45°) on the bench, head, upper back and buttocks on the pads, feet flat about shoulder width under the knees, shoulder blades pinched back for the whole set. Start (top) = dumbbells over the shoulders, elbows 12.5–14° short of locked; end (bottom) = handles level with the upper chest, forearms vertical, upper arms 45–75° out from the torso seen square to the chest (the catalog's flare; the neutral-grip press near 30°). The press arcs "upward and inward": the hands travel from beside the chest at the bottom to over the shoulders, a few centimetres toward the feet of plumb at the top (the builder's 3–6 cm). Only the shoulders, shoulder blades (a few degrees) and elbows move.

| Joint | Top (start) | Bottom (end) |
|---|---|---|
| `shoulder.elev` | 80 | 65 (neutral grip: 40) |
| `shoulder.plane` | 85 | 20 (neutral grip: −10) |
| `shoulder.twist` | 0 | −40 |
| `elbow.flex` | 12.5–14 | 95–105 |
| `forearm.pron` | 50 (handles along the upper arms); neutral grip 0; kettlebell 0–20 | same, held |
| `wrist.flex` | −20 (cocked back so the handle sits in the heel of the palm over the forearm) | same, held within −25…0 |
| `clavicle.prot` | −14 | −18 (held in −28…−10) |
| `lumbar.flex` / `thoracic.flex` | −4 / −2 (natural arch) | same |
| `hip.flex` / `knee.flex` (flat) | 10 / 80 | same |
| `root.pitch` | −88 flat; −20 at 20°, −45 at 45° | same |

Bench and lifter placement: flat `seatAlong 0.10` (sacrum down the back pad), `heelZ 0.30`, `stanceX 0.20–0.30`; inclined `seatAlong 0.13`, `heelZ 0.53` (all as the shipped specs). Hand width at the bottom: the dumbbells sit just outside the chest, handle centres ~0.50–0.55 m apart (**unsourced**, from the 45–75° flare and 0.30 m upper arm).

**Engine notes.**
- Support `lying` (flat) or `seated` (inclined), `passive: ["hip", "knee", "ankle", "lumbar", "thoracic", "neck"]`; required contacts from `benchContacts` (sacrum or seat, upper back, occiput, soles).
- Grasps `graspProp(side, "dbX", handle, "press")`; loads `press_L/R`, `share: 1`, `grip: "press"`. `effort: true`, keys as in `_dumbbell-press.ts`.
- New builder options needed: `pause` (bottom hold), `legs: "feet-up"`, `sides: "both" | "left" | "alternating"`, `implement: "dumbbell" | "kettlebell"`, and a bench pitch for the decline.
- **Pause:** tempo `{ lower: 2.2, bottom: 2.0, raise: 2, top: 0.4 }`; "remain completely stationary": hand travel ≤ 1 cm across the hold.
- **Feet-up:** feet off the floor, legs straight and together. The rig's bench is 1.26 m of pad (z −0.875 to 0.385); with the head at the head end the knees land near z 0.32 and the calves overhang about 0.4 m. Drop `plantBothFeet` and the sole contacts; thighs rest on the seat pad (`thighBack_L/R` within −1.2…+1 cm of the seat); `knee.flex` 0–10, `hip.flex` 0–15, `hip.abd` −5…5. The overhanging shank would read as quadriceps work: put `knee` in `passive` (the extension stop holds it) or accept quads in `measured.ts` as "ticks over". Support stays `lying`.
- **Slight decline:** needs the bench pitch (Equipment gap 2). Hints as flat with `root.pitch` −88 − 2 (head down).
- **Kettlebell:** needs the `rack` anchor (gap 5). Load at the bell, which rides 8–10 cm behind the forearm (bell centre 0.14 m from the handle); loads at `press_L/R` with a handle offset understate the wrist's extensor moment, accept it. Catalog bottom: "elbows somewhat lower than their shoulders", i.e. hands a little lower than for the dumbbell press: aim the bottom key at elbows 2–6 cm below the shoulders rather than at chest level.
- **Single-arm (2):** one dumbbell, `mirrored` off; the free hand rests on the belly (photos) or thigh ("wherever you prefer, such as resting on your thigh or chest"): a `within` goal holding `palmFlat_L` 0–2 cm off the `belly` anchor, `grips: { L: "relaxed" }`. The off-centre load twists the trunk toward the dumbbell: `lockAngle` on `lumbar.twist`/`thoracic.twist` 0 ± 3°, and the bench's contacts keep the upper back on the pad.
- **Alternating:** needs `waypoints` (gap 8): W0 both up; W1 left down, right up; W2 both up; W3 right down, left up; `loopMode: "cycle"`, each segment 2.2 s down / 2 s up. "While keeping one arm stationary with a straight elbow": the waiting arm locks at 3–8° (on its stop), which is fine while it doesn't move; QA's lockout flicker rule only bites on an elbow that crosses the 3–12° band during motion.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Flare at the bottom | "upper arms form approximately 45–75-degree angles with your torso" → `benchFlare` 45–75° (±3) at the bottom; neutral grip "near 30-degree angles" → 20–40° | Catalog |
| Forearms vertical | "keep your forearms in a vertical position throughout the press" → forearm ≤ 15° off vertical every frame | Catalog |
| Handles | "handles of the dumbbells are parallel to your upper arms" → handle ≤ 25° off the upper arm at the bottom; neutral: "palms should face each other" → ≤ 25° off the body's length every frame | Catalog |
| Depth | "descend until their hands are at least level with their chest" → handle ≤ 2 cm above the upper chest at the bottom | Catalog |
| Top | "dumbbells should be situated vertically over your shoulders" → elbows ≤ 15° bent, hands ≤ 8 cm off plumb over the shoulder joint | Catalog |
| Blades back | "Pull your shoulder blades back together and keep them in this position" → `clavicle.prot` ≤ −6° every frame | Catalog; Noteboom 2024 in `presses.md` |
| Five points | "keep your feet flat on the floor and your buttocks, upper back, and head in contact with the bench" → pads ≤ 2 cm, soles ≤ 12 mm | Catalog |
| Wrists | "mostly straight wrists" → `wrist.flex` −25…0 | Catalog |
| Feet up | "keep your feet off the floor while keeping your buttocks, upper back, and head in contact" → lowest sole point ≥ 5 cm above the floor every frame; knees ≤ 10°; ankles ≤ 15 cm apart ("legs close together") | Catalog |
| Pause | "pause in this bottom position … (e.g., about two seconds)" → bottom hold 1.8–2.5 s, hand travel ≤ 1 cm | Catalog |
| Kettlebell bottom | "lower the weights until their elbows are somewhat lower than their shoulders" → elbows 2–8 cm below the shoulder joints at the bottom (in the room's vertical) | Catalog |
| Kettlebell top | "your wrists and elbows should be vertically aligned above your shoulders" → wrist and elbow each ≤ 6 cm off plumb over the shoulder | Catalog |
| Alternating | "keeping one arm stationary with a straight elbow" → the waiting arm's hand moves ≤ 2 cm and its elbow ≤ 10° while the other works | Catalog |
| Single arm | "the dumbbell should be situated vertically over your shoulder" plus trunk: chest turns ≤ 8° through the rep (**unsourced** threshold) | Catalog |
| Bench angle | 45°: "greater than 30 degrees but less than 60"; decline: plate 2.5–5 cm under the foot end → 1.2–2.5° | Catalog |
| Tempo | lower 2.2 s, lift 2 s (`controlled-lowering`) | `presses.md` (ACSM 2009) |

**Muscles.** Catalog: flat and decline presses primary chest, secondary triceps and front delts; 45° presses primary chest and front delts, secondary triceps. Measured: the dumbbell press matches the barbell bench in pectoralis major and anterior deltoid activity, has less triceps and more biceps [2011 Saeterbakken]; at 45° the clavicular pec and front delt rise and the sternal pec falls [2020 Rodríguez-Ridao; 2016 Lauver]; a −15° decline favours the sternal pec [2016 Lauver]; lifting the feet off the floor raised pec, front delt and triceps activity in Muyor 2019 (hips and knees at 90°, feet in the air: a different leg position from the catalog's straight legs on the bench, so use it only as "leads unchanged"). No study of the kettlebell, single-arm or alternating dumbbell press was found; expect the single-arm press to add trunk rotators/obliques on the free side as the only new muscle (the trunk resists the off-centre load), consistent with Fenwick 2009's torsion finding for one-arm rows.

**Clipping and realism risks.**
- Inner dumbbell heads sink into the chest and front of the shoulders at the bottom (the existing `dumbbellsOffTrunk`), and into each other at the top if the hands converge past the shoulders (keep the hands ≥ 2 cm outside the shoulder line, as the builder does).
- Upper arms brush the 29 cm backrest's edges as the retracted shoulders swing the elbows down: `upperArmsOffPad`.
- Feet-up: the backs of the knees and calves past the seat's front edge (z 0.385) – the thighs must not sink into the edge; heels must not drop below the seat top.
- Kettlebell: the bell rests on the forearm by design; it must not pass through the forearm (bell radius 0.090 m) or touch the chest at the bottom.
- Single-arm: the free hand on the belly sinks into it without a contact allowance (`palmFlat` within 2 cm, not inside).
- Alternating: the descending dumbbell passes 0.3 m under the locked arm's elbow; no clash, but the camera can hide one arm behind the other — open from past the feet and above (−25°, 40°).

**Variants.**

| slug | What differs (exact settings) | Load (80 kg lifter) | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `dumbbell-bench-press` | flat, `flare [45, 75]`, `forearm.pron` 50 | 24 kg perSide | 2.2 / 0.3 / 2 / 0.4 | — | none |
| `pause-dumbbell-bench-press` | as `dumbbell-bench-press` + bottom hold | 20 kg perSide | bottom 2.0 s | — | none |
| `feet-up-dumbbell-bench-press` | flat, legs straight together on the bench, feet in the air; knee passive | 22 kg perSide | default | — | Muyor 2019 tested bent legs in the air, not straight; calves overhang the rig's short bench by ~0.4 m (catalog allows "calves may or may not be resting") |
| `slight-decline-dumbbell-bench-press` | flat bench pitched 2° head-down (20 kg plate, 38 mm, under the front foot) | 24 kg perSide | default | — | needs bench pitch (gap 2); support label "Flat bench and weight plate" |
| `45-deg-incline-pause-dumbbell-press` | 45°, `flare [45, 75]`, bottom hold | 18 kg perSide | bottom 2.0 s | — | none |
| `45-deg-incline-neutral-grip-dumbbell-press` | 45°, `neutral: true`, `flare [20, 40]` | 20 kg perSide | default | — | catalog's primary action "Shoulder Flexion" (tucked) vs flared presses' horizontal flexion: consistent with the tuck |
| `kettlebell-bench-press` | flat, kettlebells in rack grip, `forearm.pron` 0–20 (palms in), bottom elbows 2–8 cm below shoulders | 16 kg perSide (the mesh's size) | default | — | needs `rack` anchor (gap 5) |
| `single-arm-dumbbell-bench-press` | flat, right hand only (`R` works, matching the existing one-arm row), left palm on the belly | 24 kg perSide | default | right works; left rests on the belly | photos show the free hand on the belly |
| `45-deg-incline-single-arm-dumbbell-press` | 45°, right hand only, left palm on the belly | 20 kg perSide | default | right works; left on the belly | none |
| `alternating-dumbbell-bench-press` | flat, waypoints W0–W3 above | 22 kg perSide | 2.2 down / 2 up per arm, 0.4 s at both-up | each side in turn, the other held up at 3–8° of elbow bend | catalog laterality "unilateral" though both hands hold weights; needs waypoints (gap 8) |

### Family: Squeeze presses (2 exercises; nearest builder: `_dumbbell-press.ts` with a new `squeeze` mode)

**Movement.** As the bench press setup (flat, or 45°), but the two hex dumbbells are held together, flat head against flat head, palms facing each other, "elbows tucked by your sides", squeezed inward the whole set. The pair moves as one block straight up and down over the lower chest; the forearms converge (hands 0.16 m apart, shoulders 0.40 m) instead of standing vertical.

| Joint | Top (start) | Bottom (end) |
|---|---|---|
| `shoulder.elev` | 85 | 35–45 |
| `shoulder.plane` | 90 | −20 … −40 (elbows beside and slightly below the ribs) |
| `shoulder.twist` | 0 | 0 … −10 |
| `elbow.flex` | 12.5–14 | 100–115 |
| `forearm.pron` | 0 (palms facing) | 0 |
| `wrist.flex` | −10 | −10 (mostly straight) |
| `clavicle.prot` | −14 | −18 |

Hand path: vertical over the lower sternum (flat) or upper sternum (45°), ≤ 3 cm fore-aft drift. Bottom: dumbbells "just above your torso … lightly touch your torso or just before" → lower face of the dumbbells 0–3 cm above the chest surface. "Let your elbows bend to the degree that keeps the ends of the dumbbells level with each other": each handle stays horizontal (its two heads within 2 cm of the same height) through the rep.

**Engine notes.** Support, contacts and loads as the bench press family. Gap 6: the inner heads must touch (≈0 mm, no penetration beyond 3 mm), `dumbbellsClearOfBody`'s dumbbell-to-dumbbell term off for this pair, the two dumbbells coupled as one body (`support.bars: [["press_L", "press_R"]]`) and a declared inward push (**unsourced** 100–150 N per hand) for the squeeze. Two-key rep.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Dumbbells together | "Bring the dumbbells together until they touch … Continue squeezing them together throughout the whole set" → inner head faces ≤ 3 mm apart every frame (handle axes 0.162 m apart ± 0.5 cm) | Catalog |
| Palms facing | "with your palms facing each other" → handle ≤ 15° off the body's long axis every frame | Catalog |
| Elbows tucked | "keeping your elbows tucked by your sides" → `benchFlare` 0–25° at the bottom | Catalog |
| Ends level | "keeps the ends of the dumbbells level with each other" → each handle's tilt off horizontal ≤ 10° every frame | Catalog |
| Bottom | "until they are just above your torso" → dumbbell underside 0–3 cm above the chest surface at the bottom | Catalog |
| Top | "straightened them with your arms directed up toward the ceiling" → elbows ≤ 15° bent | Catalog |
| Five points, blades | as the bench press family | Catalog |

**Muscles.** Catalog: primary chest; secondary triceps, front delts. No EMG study of the squeeze (hex) press was found. Narrowing the grip raises triceps and lowers sternal pec activity in the barbell bench [Lehman 2005, cited in `presses.md`]; the squeeze adds horizontal adduction (pec) isometrically. Expect pec ≥ triceps > front delt; biceps should stay quiet.

**Clipping and realism risks.** Head-to-head interpenetration (the solve will want to cross them); the dumbbells' lower heads into the sternum and upper abdomen at the bottom; forearms into the ribs as the elbows tuck (`keepApart` forearm–chest); at 45° the dumbbells' near ends into the chin at the top of the descent if the path drifts toward the face.

**Variants.**

| slug | What differs | Load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `dumbbell-squeeze-press` | flat bench, path over the lower sternum | 16 kg perSide | 2.2 / 0.3 / 2 / 0.4 | — | needs gap 6; squeeze force unsourced |
| `incline-dumbbell-squeeze-press` | 45°, path over the upper sternum | 14 kg perSide | same | — | as above |

### Family: Overhead and high-incline dumbbell presses (5 exercises; nearest builder: `_dumbbell-press.ts`, `kind: "overhead"`; `seated-dumbbell-overhead-press.ts`)

**Movement.** Seated against the backrest at 90° (high incline: 65–70°), feet flat about shoulder width under the knees, buttocks, upper back (and head, where the catalog says so) on the pads, "proud chest". Dumbbells from beside or in front of the shoulders, elbows 2–8 cm below the shoulders, forearms vertical, to straight arms with the dumbbells over the shoulders. The Arnold presses add a coupled rotation: palms toward the face with the elbows in front at the bottom, palms forward with the elbows out to the sides at the top. The standing Arnold press is the same arm path standing, no bench.

| Joint | Bottom (start) | Top (end) |
|---|---|---|
| Flared press (90°): `shoulder.elev` / `plane` / `twist` | 85 / 20 / −70 | 165 / 40 / 0 |
| Neutral grip, upper arms parallel in front: `shoulder.elev` / `plane` / `twist` | 80 / 80–90 / 0 | 165 / 70–85 / 0 |
| Arnold: `shoulder.elev` / `plane` / `twist` | 50–60 / 85–95 / 0…10 | 165–175 / 30–45 / −20…10 |
| `elbow.flex` | 100 (flared), 115–130 (neutral), 125–140 (Arnold) | 12.5–14 |
| `forearm.pron` | 80 (flared), 0 (neutral), −70…−85 (Arnold, palms to the face) | 60, 0, +60…+80 |
| `clavicle.prot` / `clavicle.elev` | −10 / 0…5 | −6 / 10–20 (upward rotation and shrug at lockout are natural) |
| `lumbar.flex` | −4 (natural arch), held | same |
| High incline: `root.pitch` | −(backAngle − 90): 20–25° reclined | same |

High incline geometry: arms "straight up toward the ceiling" on a 65–70° backrest are 20–25° forward of the trunk's long axis, so the top is `shoulder.elev` 155–160, `plane` 60–90 (trunk-relative). Arnold mid-rep (hands at forehead height): `forearm.pron` −30…+30 and flare (`overheadFlare`) 30–60°, so the turn tracks the height ("fluidly occur at the same rate").

**Engine notes.**
- Support `seated` with `passive: ["hip", "knee", "ankle", "lumbar", "thoracic", "neck"]`; standing Arnold: `standing`, `plantBothFeet(body, 0.17, …)` (shoulder width), no bench (`machines` empty), knees 0–5°, hips 0–5°.
- Grasps `press` style, loads at `press_L/R`.
- Arnold presses are two-key reps whose rotation must stay coupled to height: add a goal tying `forearm.pron` and `overheadFlare` to the hand's progress (a `within` on `pron − f(progress)`), otherwise least effort will turn the palms early or late. If that proves bistable, use three waypoints (bottom, forehead height, top) with `loopMode: "pingpong"`.
- Single-arm: right hand works, left hand rests on the left thigh (photo) — `palmFlat_L` 0–2 cm over `thighFront_L`, `grips: { L: "relaxed" }`; `mirrored` off; trunk `lumbar.bend`/`thoracic.bend` locked 0 ± 3° (the off-centre load leans the trunk away).
- The existing seated press's known model issue applies to all five: side delts read 58% vs front delts 27% though the study has the front delts leading (`presses.md`, "Left"). Expect the same `measured.ts` disagreement; don't fight it with pose.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Backrest | seated: "position it in the fully upright setting" → 90°; high incline "at least 60 degrees but less than 90" → 65–70° | Catalog |
| Flare (flared presses) | "about 60–75 degrees of elbow flare" → `overheadFlare` 60–75 (±3) at the bottom | Catalog |
| Neutral grip | "palms should be facing in toward each other as your upper arms are close to being parallel to each other in front of your body" → handle ≤ 25° off the body's long axis every frame; `overheadFlare` ≤ 20° at the bottom | Catalog |
| Forearms vertical | "your forearms should be in a vertical position throughout the press" → ≤ 15° off vertical every frame | Catalog |
| Depth | "which should result in your elbows being lower than your shoulders" → elbows ≥ 2 cm below the shoulder joints at the bottom | Catalog |
| Lockout | "dumbbells should be situated vertically over your shoulders" → elbows ≤ 15°, hands ≤ 8 cm off plumb over the shoulders | Catalog |
| Pads | "feet flat … buttocks, upper back, and head in contact with the bench" (Arnold: buttocks and upper back) → ≤ 2 cm every frame | Catalog |
| Arnold start | "elbows and upper arms in front of your torso, direct your palms straight backward as your wrists are in front of your shoulders" → `overheadFlare` ≤ 20°, `forearm.pron` ≤ −60 at the bottom; wrists 5–15 cm in front of the shoulder joints | Catalog |
| Arnold top | "bony bumps on the back of your elbows should be pointing out … palms should be facing forward" → `forearm.pron` ≥ 50 and olecranon pointing ≥ 60° out from straight forward at the top | Catalog |
| Arnold coupling | "outward elbow flare and palm rotation fluidly occur at the same rate at which you are driving your elbows upward" → at 50% of the hand's rise, `forearm.pron` within −30…+30 | Catalog |
| Standing Arnold | "keeping your knees and hips straightened … avoid … leaning your torso back via lower back arching" → knees ≤ 5°, torso lean change ≤ 5°, `lumbar.flex` ≥ −8 every frame | Catalog |
| Tempo | 2.2 s down, 2 s up | `presses.md` |

**Muscles.** Catalog: primary front delts; secondary side delts, triceps, upper traps, serratus (high incline: secondary triceps and chest). Measured: seated and standing, barbell and dumbbell overhead presses all have the front delt leading, with differences between conditions of the order of 10–15% [2013 Saeterbakken & Fimland]; the Arnold press showed higher anterior and medial deltoid activity than the plain dumbbell press in one small study [2017 IJPHRD]; a high incline (≥ 56°) makes the front delt the leader over the pec [2020 Rodríguez-Ridao, whose highest inclination was 56°; 2016 Lauver].

**Clipping and realism risks.** Dumbbell heads into the side of the head and the shoulders at the bottom of the flared press (catalog: "the dumbbells contacting the sides of your shoulders may also determine your end range"); neutral and Arnold bottoms put the dumbbells in front of the face — keep the inner heads ≥ 3 cm from the chin and nose; the Arnold's forearms pass in front of the face as they rotate; upper arms into the backrest's edges (0.29 m wide pad, `upperArmsOffPad`); standing Arnold: the dumbbells pass ~5 cm in front of the face at the bottom.

**Variants.**

| slug | What differs | Load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `high-incline-dumbbell-press` | backAngle 65–70, `kind: "overhead"`, `flare [60, 75]` | 18 kg perSide | 2.2 / 0.3 / 2 / 0.4 | — | the builder's `> 70°` branch picks the seated base; 65–70 falls in the incline branch, check the hints |
| `seated-neutral-grip-dumbbell-overhead-press` | 90°, `neutral: true`, `flare [0, 20]` | 16 kg perSide | same | — | none |
| `seated-single-arm-dumbbell-overhead-press` | 90°, right hand only, `flare [60, 75]`, left palm on the left thigh | 16 kg perSide | same | right works; left rests on thigh | catalog primary action "Shoulder Abduction" (flared) — consistent |
| `seated-arnold-press` | 90°, Arnold rotation, head contact not required | 14 kg perSide | same | — | photos show a fixed utility bench with a footrest; adjustable bench at 90° stands in |
| `standing-arnold-press` | no bench, standing, feet ~0.34 m apart (shoulder width) | 12 kg perSide | same | — | support labels name benches, but the exercise is standing: use no machine |

### Family: Dumbbell flies (3 exercises; nearest builder: none for dumbbells — `horizontal-cable-fly.ts` for the arm measures, `_dumbbell-press.ts` for the bench and body)

**Movement.** Lying flat or reclined (20–30° "low incline", 45° "moderate"), five points on the bench, blades pinched back and held. Start (top) = arms straight up, dumbbells over the shoulders, palms facing each other. Lower in a wide arc "out away from your sides" with a mild fixed elbow bend until the upper arms form a T with the torso, elbows level with or a little below the shoulders, dumbbells "clearly further out to the sides than your elbows", palms up. Return in a hugging arc. Only the shoulders move (horizontal abduction/adduction); the elbow angle stays put.

| Joint | Top (start) | Bottom (end, stretch) |
|---|---|---|
| `shoulder.elev` | 85 | 85–95 |
| `shoulder.plane` | 85–90 | −5 … −15 (upper arm 5–15° past the torso's frontal plane) |
| `shoulder.twist` | 0 | 0 … +10 (elbows point down/back) |
| `elbow.flex` | 15–25 (held) | 15–30 |
| `forearm.pron` | 0 (palms in) | 0 (palms up) |
| `wrist.flex` | 0 ± 10 ("wrists should be straight") | same |
| `clavicle.prot` | −14 | −18 … −22 |

The catalog allows either a fixed mild bend throughout or straightening at the top; use the fixed 15–25° bend, which keeps the elbow out of the 3–12° band where its stop takes over and the triceps flicker (`presses.md`). Hands at the bottom ~1.5–1.6 m apart (**unsourced**, geometry); at the top ≥ 10 cm apart ("no purpose of touching the dumbbells").

**Engine notes.** Support, contacts and bench placement as the bench press family (flat `seatAlong 0.10, heelZ 0.30`; inclined `seatAlong 0.13, heelZ 0.53`). Grasps `press` or `bar` style on the handle; loads `grip_L/R` share 1, `grip: "hang"`-equivalent (the load hangs straight down off the handle). Keep the elbow bend steady (`steady: [elbow angle]`) and the forearm in the arm's swing plane (`limbAlongForce` is wrong here: the forearm is deliberately off the load's line). Two-key, `effort: true`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Start | "arms are directed straight up toward the ceiling with your palms facing in" → hands ≤ 8 cm off plumb over the shoulders at the top, palms ≤ 20° off facing each other | Catalog |
| Mild bend | "allowing your elbows to bend mildly … notably less bent than when you are bench pressing" → `elbow.flex` 10–35° every frame | Catalog |
| Dumbbells outside elbows | "the dumbbells should be clearly further out to the sides than your elbows" → at the bottom each hand ≥ 10 cm further from the midline than its elbow | Catalog |
| T at the bottom | "your upper arms should form a 'T-shape' with your torso … elbows are level with their shoulders and often a little beyond" → upper arm 80–100° from the trunk's long axis, elbow 0–8 cm below the shoulder joint (trunk frame) | Catalog |
| No touch at top | "there is no purpose of touching the dumbbells" → inner heads ≥ 5 cm apart at the top | Catalog |
| Blades, five points, wrists | as the press family; wrists 0 ± 15° | Catalog |
| Bench angle | low incline "up to 30 degrees" (20 to match `low-incline-dumbbell-press`); moderate "greater than 30 but less than 60" → 45 | Catalog |
| Tempo | "slow and controlled arcing manner": lower 2.2 s, lift 1.8 s | Catalog; `shoulders-core.md` |

**Muscles.** Catalog: flat and low incline primary chest, secondary front delts; 45° primary chest and front delts. Measured: at 6RM the barbell bench press beat the dumbbell fly in pec, front delt and triceps by 8–81%, while the fly had 57–86% more biceps [2020 Solstad]; with fewer muscles measured, fly and dumbbell press were alike in pec and front delt [2005 Welsch]. Expect pec ≥ front delt > biceps (holding the bend, "clearly works") > triceps (quiet). The existing cable fly carries the same biceps reading (30%) as a `muscle-mismatch` warning; Solstad makes biceps an expected muscle here — add the study to `measured.ts` so it counts.

**Clipping and realism risks.** Upper arms sweep past the back pad's 0.29 m edges at the bottom (`upperArmsOffPad`); at 45° the dumbbells at the bottom pass beside the seat and the thighs — keep the hands ≥ 5 cm above the thigh capsules; on the flat bench the bottom puts the dumbbells about 0.45–0.55 m off the floor (clear). The dumbbells must not converge into each other at the top.

**Variants.**

| slug | What differs | Load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `dumbbell-fly` | flat | 12 kg perSide | 2.2 / 0.3 / 1.8 / 0.4 | — | none |
| `low-incline-dumbbell-fly` | 20° (catalog: up to 30°; research favours 30° for the clavicular pec) | 12 kg perSide | same | — | 20 vs 30: keep 20 for consistency with the low-incline press, as `presses.md` decided |
| `45-deg-incline-dumbbell-fly` | 45° | 10 kg perSide | same | — | none |

### Family: Bench cable flies (2 exercises; nearest builder: `horizontal-cable-fly.ts` (cables, D-handles, tethers) + the dumbbell fly above)

The catalog has **no instructions and no photos** for either, and labels the resistance "Bodyweight only", which is a data error: both are cable flies with a bench between two low pulleys. Descriptions: ExRx's cable incline fly ("Sit on seat with stirrups in each hand (attached to low cable pulleys), then lie back on incline back support") and cable lying fly ("grasp two opposing low pulley stirrup attachments … lie supine on the bench centred and perpendicular to both pulleys … elbows slightly bent"), and Muscle & Strength (pulleys as low as possible, bench centred between the columns, "hug a tree").

**Movement.** As the dumbbell fly (same joint table), but the load is the two cables, which pull each hand toward its pulley (down and out). Unlike a dumbbell, the cable keeps tension at the top: with the hands 8–10 cm apart over the chest the cables still run 40° off vertical toward the pulleys, so the "top" is loaded and the hands can meet ("hug").

**Engine notes.**
- Machines: `adjustableBenchMachine({ backAngleDeg: 0 | 30–45, seatTiltDeg: 0, pos })` and `dualAdjustablePulleyMachine({ pulleyY: 0.28 })` (its lowest exit: 1.148 − 0.868 m). Columns at x = ±0.80, pulleys at z = 0.21. Place the bench along Z so the shoulder joints sit on the pulleys' line: flat, shoulders ~0.25 m from the head end, so the bench's `pos.z` ≈ 0.21 + 0.60 = 0.81 (head end toward −Z, between the columns). Incline: shoulders at z 0.21 → bench `pos.z` ≈ 0.21 + 0.55 (30°) / + 0.45 (45°), **unsourced** geometry to tune with `--explain`.
- Props `cableAttachment("handleL", "prop-d-handle")` ×2, `cableTether` from `pulley_L/R`; loads `{ anchor: "grip_X", share: travelRatio (0.5), pulley: [±0.80, 0.28, 0.21] }` as `horizontal-cable-fly.ts`; pulley swivels follow the handles.
- Cable payout: hand-to-pulley ~0.25 m at the bottom, ~1.1 m at the top → 0.85 m of cable, 0.43 m of stack travel at ratio 0.5 (the stack travels 1.06 m: fits).
- Support `lying` / `seated` as the press family. Two-key, `effort: true`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Set-up | low pulleys, bench centred between them and perpendicular to the cables → pulley exit ≤ 0.35 m; shoulder joints within 5 cm of the pulleys' z line | ExRx; Muscle & Strength |
| Elbows | "elbows slightly bent", fixed → 15–30° every frame, range ≤ 10° | ExRx |
| Stretch | upper arms level with the torso or a little past → as the dumbbell fly's T (80–100° from the trunk axis, plane 0 … −15) | ExRx (fly pattern); catalog dumbbell fly by analogy |
| Finish | "hug a tree": hands meet over the chest → grips 10–20 cm apart at the top | Muscle & Strength |
| Cable clear | cables don't touch the body or the bench → tether clearance ≥ 2 cm (QA cable clip) | Bodybuilding.com advice to slide the bench until the cables run clear |
| Five points, blades back | as the press family | dumbbell fly catalog by analogy |
| Tempo | squeeze 1.8 s, return 2.2 s | `presses.md` (cable fly) |

**Muscles.** Catalog: incline primary chest and front delts; lying primary chest, secondary front delts. No study measures a bench cable fly in the same units; the horizontal cable fly's biceps-holding warning will recur (see Solstad 2020 for the dumbbell fly's biceps).

**Clipping and realism risks.** The cables pass over the bench's back pad edges and the lifter's thighs/arms at the bottom (with exits at 0.28 m, lower than the flat bench top at 0.445 m, the cable from a hand beside the shoulder runs down and out past the pad's edge — keep the hands outside x = ±0.20 at the bottom, or raise the pulleys to the bench's height, 0.45–0.55 m, if the tether clips the pad); the bench's feet (0.52 m wide at the rear) near the column bases; D-handles into each other at the top.

**Variants.**

| slug | What differs | Load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `lying-cable-fly` | flat bench between the columns, pulleys 0.28 m | 15 kg perSide on the stack (7.5 kg at the hand, ratio 0.5) | 2.2 / 0.3 / 1.8 / 0.4 | — | catalog resistance "Bodyweight only" is wrong; no instructions or photos; machine missing from the group's canonical list (`adjustable-bench` only) |
| `incline-cable-fly` | bench 30–45° (use 30, ExRx "incline"; "30–45° … upper chest" per the coaching sources), pulleys 0.28 m | 12.5 kg perSide on the stack | same | — | same three catalog problems |

### Family: Pullovers (4 exercises; nearest builder: none — `_bench.ts` (`lieOnBench`) for the body, the dumbbell fly above for the straight-arm arc)

**Movement.** Lying flat on the bench with the back of the head "right by the end of the bench", knees bent, feet flat and still. Start (top) = the end of a bench press lockout: arms straight up, load over the shoulders, wrists straight. Keeping the elbows "fairly straight", lower the load "back behind your head in a controlled arcing manner" until the upper arms are "close to parallel with the ground", then pull it back up and forward along the same arc. Only the shoulders (and the scapulae, downward-rotating on the way up) move; the lower back stays neutral.

| Joint | Top (start) | Bottom (end, stretch) |
|---|---|---|
| `shoulder.elev` | 80–90 | 160–175 (upper arms within 10–20° of horizontal past the head) |
| `shoulder.plane` | 90 | 80–90 (arms stay in the sagittal plane) |
| `shoulder.twist` | 0 (barbell, plate) / −10…−20 (EZ bar, dumbbell cup, elbows pointing more toward the feet) | 0…+15 (elbows turn out a little at the stretch, **unsourced**) |
| `elbow.flex` | 12.5–14 | 15–30 (allowed to bend "mildly") |
| `forearm.pron` | barbell 85–90; EZ bar 45–60 ("semi-overhand"); dumbbell cup and plate 0 | same |
| `wrist.flex` | 0 ± 10 | 0 ± 15 |
| `clavicle.elev` / `prot` | 0 / −5 | +10…+15 / +5 (the shoulder girdle rises and upward-rotates in full flexion) |
| `lumbar.flex` | −4 (natural) | ≥ −8 ("avoid excessively arching your lower back") |

Load path: an arc of radius ≈ shoulder-to-load (0.60–0.66 m) about the shoulder joint, from straight above the shoulders to roughly shoulder height behind the head. The load passes over the face at 15–25 cm (**unsourced** geometry).

**Engine notes.**
- One bench, flat, `seatTiltDeg: 0`. Body lies on it as the bench press (`lieOnBench`, `benchContacts`, `stayOnBenchCheck`), but slid head-ward so the crown sits at the pad's head end (`z −0.875`): head contact `headBack` 3–8 cm in from the end. The press builder's `seatAlong 0.10` puts the head ~0.2 m in; for pullovers it must be ~0.1 m smaller (tune with `--explain`).
- Barbell: `loadedBarbell("bar", 30)` (bar + 2 × 5 kg), `graspProp` both hands on `grip` at shoulder width (hands 0.40–0.46 m apart), `keepGraspSpan`, `support.bars`. EZ bar: `prop-ez-bar` `inner_L/R` handles ("about shoulder width apart or somewhat closer"), 25 kg total (bar weight in the library: check its mesh; **unsourced**: a typical EZ bar is ~10 kg).
- Dumbbell: one 22.5 kg dumbbell held vertically, palms on the underside of the upper head (gap 3: `cup` anchor); load share 1 to one point between the hands.
- Plate: one 20 kg plate held by the rim (gap 4: `rim_L/R`), palms facing in, the plate's face toward the head end at the top (photos).
- Two-key rep, `effort: true`. The lats and long head of the triceps resist the stretch: add `steady` on the elbow bend so least effort doesn't fold the elbows at the bottom (that would turn it into a lying triceps extension).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Head at the end | "your head is right by the end of the bench" → crown within 8 cm of the pad end, back of the head on the pad | Catalog |
| Feet | "feet should be on the ground in a stable position with your knees bent … keep them in this position" → feet planted, knees 70–100°, feet ≤ 1 cm drift | Catalog |
| Start | "elbows are straight and your arms are directed straight up toward the ceiling" → hands ≤ 8 cm off plumb over the shoulders | Catalog |
| Elbows fairly straight | "avoid meaningfully bending your elbows, but you can allow them to bend mildly" → elbow 10–30° every frame | Catalog |
| Depth | "close to parallel with the ground" → upper arm 0–20° above horizontal at the bottom (world frame) | Catalog |
| Neutral lower back | "Keep your lower back near a neutral position" → `lumbar.flex` within −8…+5 every frame; no lumbar change > 5° across the rep | Catalog |
| Wrists | "your wrist should be fairly straight rather than bent backward … throughout" → `wrist.flex` −15…+10 | Catalog |
| Dumbbell cup | "the dumbbell's handle should be vertical, with one end of the weight below your hands and the other end above" → handle ≤ 15° off the forearms' line at the top | Catalog |
| Plate grip | "palms are facing in toward each other" on the rim → hands ≥ 0.36 m apart on opposite edges | Catalog |
| Tempo | "controlled arcing manner": lower 2.2 s, lift 2 s | Catalog; `pulls.md` |

**Muscles.** Catalog: primary lats (with teres major); secondary chest, rear delts; joint action shoulder extension with scapular downward rotation. Measured: in the barbell pullover the pec major was more active than the lats, and its share rose as the bar went further behind the head [2011 Marchetti & Uchida]; against the bench press the pullover showed more triceps (long head) and lats, less pec and front delt [Motriz pullover]. So the model should show lats, pec (sternal), triceps long head and teres major all working; pec ≥ lats is a valid outcome and must not be "fixed" toward the catalog's lats-only primary. Record the conflict in the spec's notes.

**Clipping and realism risks.** The load passing through the face on the way over (keep the bar ≥ 10 cm from the nose and forehead; the plate is 0.45 m across, so its lower rim comes closest); the plate and dumbbell heads into the forehead at the top-to-mid arc; the bar's plates (5 kg bumper radius ≈ 0.225 m, iron 5 kg ≈ 0.14 m, **unsourced**) striking the floor if the bench is low and the arms drop below horizontal — at the bottom the bar sits ~0.55–0.65 m up, clear; the head hanging off the pad end if slid too far; upper arms grazing the ears at the stretch (`keepApart` upper arm–head ≥ 1 cm).

**Variants.**

| slug | What differs | Load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `barbell-pullover` | straight bar, overhand shoulder-width grip | 30 kg total (bar 20 + 2 × 5) | 2.2 / 0.3 / 2 / 0.4 | — | catalog primary lats vs Marchetti (pec ≥ lats) |
| `ez-bar-pullover` | EZ bar inner handles, semi-overhand (`pron` 45–60) | 25 kg total | same | — | EZ bar mesh weight to confirm; catalog primary lats vs Marchetti |
| `dumbbell-pullover` | one dumbbell, cupped head, handle vertical | 22.5 kg total | same | — | needs gap 3 (`cup` anchor) |
| `plate-pullover` | one 20 kg plate by the rim, palms in | 20 kg total | same | — | needs gap 4 (`rim_L/R` anchors); catalog has no photos |

### Family: Seated upright raises and shrug (5 exercises; nearest spec: `standing-dumbbell-lateral-raise.ts` for the arm, `seated-dumbbell-overhead-press.ts` for sitting)

**Movement.** Sitting upright on the front end of a flat bench (catalog: flat bench without back support, or a seated bench with back support; the photos show the flat bench), feet flat about hip to shoulder width, knees ~90°, dumbbells at the sides, palms facing in. Only the arms (or, for the shrug, the shoulder girdle) move.

| Exercise | Joint | Bottom (start) | Top (end) |
|---|---|---|---|
| Front raise | `shoulder.elev` / `plane` | 5–10 / 90 | 85–95 / 85–90 (upper arm parallel to the floor; "higher … is a viable modification") |
| | `elbow.flex` / `forearm.pron` | 12.5–14 / 0 (palms in, as the setup) | same |
| Lateral raise | `shoulder.elev` / `plane` | 5–15 / 15–30 | 80–90 / 15–30 |
| | `elbow.flex` / `forearm.pron` / `twist` | 15–25 ("slightly bent") / 0 / 0 | same / 0 / 0…+15 |
| Bent-arm lateral raise | `shoulder.elev` / `plane` | 5–15 / 15–30 | 80–90 / 10–25 |
| | `elbow.flex` | 85–95, held ("approximately right angles … Maintain") | same |
| | `shoulder.twist` | 0 (forearms forward) | 0 … −20 (external rotation is a listed secondary action) |
| Super ROM lateral raise | `shoulder.elev` / `plane` | 5–10 / 0–10 | 160–175 / 0–15 ("arms are directed straight up toward the ceiling") |
| | `shoulder.twist` | 0 (palms in) | −60 … −90 (palms forward), the turn made between elev 70 and 110 |
| | `elbow.flex` | 12.5–14 (straight), held | same |
| | `clavicle.elev` | 0 | +15…+25 (upward rotation and shrug at the top — the catalog says it biases upper trap and serratus) |
| Shrug | `clavicle.elev` | lower limit + 2° ("a little lower than … at rest") | upper limit − 2° ("through your available range") |
| | `clavicle.prot` | 0 ± 5 | 0 ± 5 (straight up; no rolling) |
| | `elbow.flex` / `forearm.pron` | 12.5–14 / 0 | same |

Trunk for all: `lumbar.flex` −4…+5, `thoracic.flex` 0…+10, head neutral; no trunk sway > 3° through the rep (the arm raises say "the rest of your body should remain stationary").

**Engine notes.**
- Bench flat, the lifter sitting on the seat pad's front 0.15–0.20 m (pelvis over z 0.25–0.35), facing +Z, feet planted at z ≈ 0.75–0.85 (`plantBothFeet`). Support `seated`, `passive: ["hip", "knee", "ankle"]`; the trunk is free (no backrest) so it must balance the arms: expect a small backward lean to appear on the front raise — hold it with a `steady` on trunk pitch within ±3°.
- Dumbbells hang straight down off the handle (`grip` style `hang`), loads at `grip_L/R` share 1.
- At the bottom the dumbbells sit beside the bench's seat pad (0.30 m wide: pad edges at x ±0.15; with the hands at x ±0.22–0.26 the heads (0.13 m handle + heads) sit outside the pad but above the thighs' outer edge — check `dumbbellsClearOfBody` against the thighs and the pad).
- Super ROM: two keys plus a coupling goal on `shoulder.twist` vs elevation (palms turn forward "as your arms approach being parallel to the ground"); or three waypoints (bottom, horizontal palms down → palms forward, top) with `pingpong`.
- Shrug: the motion is all clavicle; set arm joints `steady`. 32 kg per hand is heavy for the hang grip on the model's forearms; expect a forearm (grip) reading, which the catalog lists (secondary forearms).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Upright seat | "sit down on a bench with your feet flat on the floor and your torso upright" → trunk within 5° of vertical; feet flat | Catalog |
| Start | dumbbells "at your sides … palms are facing in toward your sides" → hands beside the thighs, palms ≤ 20° off facing in | Catalog |
| Front raise height | "until your upper arms are approximately parallel with the ground" → upper arm 0 ± 10° from horizontal at the top | Catalog |
| Lateral raise height | "until your upper arms are close to parallel with the ground" → upper arm 0 ± 10° from horizontal; arm within 30° of the frontal plane | Catalog |
| Slight bend (lateral) | "slightly bent elbows" → elbow 10–30° every frame, range ≤ 8° | Catalog |
| Bent arm | "Bend your elbows to approximately right angles. Maintain this position" → elbow 80–100° every frame | Catalog |
| Super ROM straight | "Keep your elbows straight throughout" → elbow ≤ 15° every frame | Catalog |
| Super ROM path | "making a snow angel with your arms as they move straight outward rather than forward" → arm within 20° of the frontal plane every frame | Catalog |
| Super ROM palms | "As your arms approach being parallel to the ground, point your palms forward" → palms forward (external rotation ≥ 60°) by the time the arm passes 110° | Catalog |
| Super ROM top | "directed straight up toward the ceiling" if comfortable → upper arm ≤ 20° off vertical | Catalog |
| Shrug range | "Shrug your shoulders upward through your available range … shoulders … a little lower than where they are normally situated" → clavicle elevation span ≥ 80% of its range; elbows ≤ 15° | Catalog |
| Shrug neck | "keep your neck in a neutral position" → `neck.flex` 0 ± 8 | Catalog |
| Tempo | raise 1.5 s, lower 2 s, controlled ("in a controlled manner") | Catalog; `shoulders-core.md` |

**Muscles.** Catalog: front raise primary front delts (secondary side delts); lateral, bent-arm and super ROM raises primary side delts (secondary front delts, upper traps; super ROM adds serratus); shrug primary upper traps (secondary forearms, upper back). Measured: in competitive bodybuilders the front raise had the anterior delt and pec (clavicular) leading; the neutral-grip lateral raise had the medial delt highest, with internal rotation shifting work toward the posterior delt and upper trap [2020 Coratella]; in the shrug the upper trap leads at 0° and at 30° of abduction [2014 Pizzari]. Sitting vs standing changes delt activity little (`shoulders-core.md`, **unsourced** for seated-specific numbers).

**Clipping and realism risks.** Dumbbells into the outer thighs and the seat pad at the bottom (seated, the thighs are horizontal and at hand height minus 0.1–0.2 m — the hands must sit beside the hips, not on the thighs); the front raise's dumbbells into the knees at the bottom of the arc; the super ROM's dumbbells colliding with each other or the head at the top (hands ≥ 15 cm apart, heads ≥ 5 cm from the skull); shrug: the clavicles driving the shoulders through the ears at full elevation (keep the neck free: `keepApart` shoulder–head).

**Variants.**

| slug | What differs | Load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `seated-dumbbell-front-raise` | sagittal raise to horizontal, palms in | 9 kg perSide | 1.5 / 0.3 / 2 / 0.4 (raise 1.5, lower 2) | — | grip "palms facing in" (setup); photos to confirm whether the palms turn down during the raise |
| `seated-dumbbell-lateral-raise` | raise in the scapular plane to horizontal | 8 kg perSide | same | — | none |
| `seated-bent-arm-dumbbell-lateral-raise` | elbows at 90°, forearms forward | 10 kg perSide | same | — | the catalog lists "Shoulder External Rotation" as secondary; how much is unspecified (use 0…−20) |
| `seated-super-rom-dumbbell-lateral-raise` | straight arms to overhead, palms turn forward past horizontal | 4 kg perSide | raise 2, lower 2.2 | — | no photos; the palm turn needs a coupling goal or waypoints |
| `seated-dumbbell-shrug` | clavicle elevation only, arms hanging | 32 kg perSide | 1.2 / 0.5 / 1.5 / 0.5 (1 s squeeze at the top optional, **unsourced**) | — | none |

### Family: Supine incline raises (3 exercises; nearest builder: `_dumbbell-press.ts`'s incline set-up for the body; the arm from `standing-dumbbell-lateral-raise.ts`)

**Movement.** Sitting reclined on a 45° (Y-raise: 30–45°) backrest, feet flat, upper back and head on the pad. The arms start hanging plumb toward the floor (on a 45° recline that is 45° of shoulder extension relative to the trunk), elbows straight or slightly bent and held. Raise:
- front raise: "forward and upward in an arcing motion until your hands are near shoulder height";
- lateral raise: "outward and away from your sides … until your hands are near shoulder height";
- Y-raise: "diagonally upward, outward, and mildly forward … until the hands are near ear height".

| Exercise | Joint | Bottom (start) | Top (end) |
|---|---|---|---|
| Front raise (45°) | `shoulder.elev` / `plane` | 45 / −90 (plumb) | 40–50 / 90 (hands at shoulder height in world frame = about 45° of flexion on the trunk) |
| | `elbow.flex` / `forearm.pron` | 12.5–14 / 0 (neutral) or 85 (overhand, palms back) | same |
| Lateral raise (45°) | `shoulder.elev` / `plane` | 45 / −90 | 85–95 / 0…+15 ("mildly forward" allowed) |
| | `elbow.flex` / `forearm.pron` / `twist` | 12.5–25 held / 0 / 0 | same / 0 / 0…−10 |
| Y-raise (30–45°) | `shoulder.elev` / `plane` | 45 (at 45°; 60 at 30°) / −90 | 110–130 / 20–40 (approximate: hands near ear height, diagonally out and slightly forward) |
| | `elbow.flex` / `forearm.pron` / `twist` | 12.5–25 held / 0…−20 ("palms angled in toward each other and slightly backward") / 0 | same / same / −20…−40 (thumbs turn up/back as the arm rises, **unsourced**) |

Trunk, hips, legs: as the incline press set-up, held (`passive`).

**Engine notes.**
- Bench at 45° (Y-raise: use 30°, which the catalog says loads the start more, or 45° for consistency with the other two — pick 45° unless a photo-free choice is wanted; there are no photos for the lateral and Y raises), `seatTiltDeg: 0`, the incline-press placement (`seatAlong 0.13`, `heelZ 0.53`).
- Support `seated` on a reclined trunk as the 45° press (`passive` hips, knees, ankles, spine); head on the pad (`headBack` ≤ 2 cm) for the front and lateral raise; optional for the Y.
- The start is the hardest pose to keep honest: plumb arms hang beside the seat pad and the backrest's lower edge. The 0.29 m back pad leaves x ±0.145; the arms hang at x ±0.20–0.24 and behind the shoulders, so the dumbbells sit level with or below the seat pad top (0.445 m) — check `dumbbellsClearOfBody` and bench clearance (dumbbell heads ≥ 2 cm from the pad and the bench spine at y 0.26).
- Loads hang from the handles (`grip` hang). Two-key rep.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Bench angle | "moderate incline near 45 degrees … greater than 30 … less than 60" (Y: "about 30-45 degrees") → 45 (Y 30–45) | Catalog |
| Contact | "Keep your upper back and the back of your head in contact with the bench throughout" → upper back and head ≤ 2 cm from the pad every frame (Y: head optional) | Catalog |
| Start | "direct your arms straight down toward the ground" → upper arm ≤ 10° off plumb at the bottom | Catalog |
| Elbows held | "statically maintain your preferred elbow position throughout" → elbow range ≤ 8° across the rep, absolute 10–30° | Catalog |
| Front raise top | "until your hands are near shoulder height" → hand height within ±8 cm of shoulder joint height (world) | Catalog |
| Front grip | neutral "or backward (to use an overhand grip)" → either; pick neutral for the clip | Catalog |
| Lateral top | "until your hands are near shoulder height … upper arms are approximately parallel to the ground" → hand height ±8 cm of the shoulder; arm within 0–20° in front of the frontal plane | Catalog |
| Y top | "until the hands are near ear height" → hands ±8 cm of ear height; arms out and forward (plane 20–40) | Catalog |
| Y return | "arc downward and inward, while simultaneously tracking slightly backward" → same arc as the raise (path deviation ≤ 5 cm) | Catalog |
| No posture break | "avoid sitting with your shoulders rolled forward into a slouched upper back position" → `thoracic.flex` ≤ +10, `clavicle.prot` ≤ 0 | Catalog |
| Tempo | raise 1.5–2 s, lower 2 s ("avoid letting gravity abruptly swing the weights downward") | Catalog |

**Muscles.** Catalog: front raise primary front delts (secondary side delts); lateral raise primary side and front delts (with supraspinatus); Y-raise primary side and front delts, secondary upper traps. The reclined start puts the arm in extension, so the front delt is loaded in a stretched position (the catalog's description says the facing-up lateral raise likely trains the front delt "more effectively than most lateral raise variations"). No EMG study of these reclined variants was found; Coratella 2020 gives the upright analogues.

**Clipping and realism risks.** Dumbbells into the seat pad sides and the bench's base at the bottom (heads within 5 cm of the 0.445 m seat top); upper arms into the backrest's edges in extension; the lateral raise's hands drifting behind the back pad's plane at the start; at 45° the dumbbells of the front raise rising into the line of sight is fine but they must not cross the face.

**Variants.**

| slug | What differs | Load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `incline-dumbbell-front-raise` | 45°, sagittal raise from plumb to shoulder height, neutral grip | 7 kg perSide | 1.5 / 0.3 / 2 / 0.4 | — | none |
| `facing-up-incline-dumbbell-lateral-raise` | 45°, raise out to the side to shoulder height | 6 kg perSide | same | — | no photos; catalog lists "Shoulder Horizontal Flexion" as a primary action (plumb-behind to side is horizontal flexion on this trunk) — consistent |
| `facing-up-incline-dumbbell-y-raise` | 30–45°, diagonal raise to ear height | 5 kg perSide | raise 2, lower 2.2 | — | no photos; top angles approximate |

### Family: Chest-supported rows (4 exercises; nearest spec: `chest-supported-dumbbell-row-elbows-out.ts`)

**Movement.** Prone on the incline bench with the chest on its head, "legs spread out", balls of the feet on the floor (Helms row: standing, hinged at the hips, chest resting on the head of the bench). Arms hang plumb with straight elbows, shoulder blades pulled apart by the load; row by driving the elbows back and up while pinching the shoulder blades together; lower until the elbows straighten and the blades spread again. The torso never leaves the pad.

| Joint | Bottom (start, 30° bench) | Top (end) |
|---|---|---|
| `shoulder.elev` / `plane` (elbows in, neutral) | 60 / 90 (plumb) | 25–40 / −60…−90 (elbow 0–6 cm behind the torso's back plane) |
| `shoulder.elev` / `plane` (high row, T) | 60 / 90 | 85–95 / −5…−20 (upper arm horizontal-out: T) |
| `shoulder.elev` / `plane` (barbell, 45°) | 45 / 90 | 60–80 / −30…−50 (natural flare 30–60°) |
| `shoulder.elev` / `plane` (Helms, torso ~15–30° above horizontal) | 65–75 / 90 | 50–65 / −40…−50 (flare 45, elbows level with or slightly behind the torso) |
| `elbow.flex` | 12.5–14 | 85–110 (forearms near perpendicular to the floor) |
| `forearm.pron` | elbows in 0; high row 80–90; barbell 85–90; Helms 40–50 (hybrid) | same |
| `clavicle.prot` | +15…+25 (blades spread) | −20…−28 (blades pinched) |
| Trunk | on the pad, `lumbar.flex` −5…+10 held | same |
| Helms: `hip.flex` / `knee.flex` | 70–85 / 15–25 ("knees … bend mildly") | same |

On a 45° bench (barbell row; also a catalog option for the others) plumb arms are 45° of flexion relative to the trunk (`elev 45, plane 90`).

**Engine notes.**
- Bench `yawDeg: 180`, `seatTiltDeg: 0`, back at 30° (barbell 45°, see below). Body as `chest-supported-dumbbell-row-elbows-out.ts`: feet at x ±0.42, z −0.32 on the toe-break (`plantFootOnToeBreak`), support `supported` resting on `chestFront`/`sternum`/`belly`, hints `root.pitch 60`, `shoulder.elev 60`, `plane 90`; hands kept clear x ≥ 0.23 of the pad.
- Elbows-in: copy the elbows-out spec, swap `pron` to 0 and the flare goal to 0–30.
- High row: overhand (`pron` 85), flare 75–90, top goal "elbows level with the shoulders" (elbow height within ±5 cm of the shoulder joint in the trunk frame).
- Barbell row (45°): `loadedBarbell("bar", 50)` (bar + 2 × 15 kg; the catalog lets the plates tap the floor if they reach it); grip slightly outside shoulder width (hands 0.48–0.52 m apart), `graspProp` both hands, `keepGraspSpan`, `support.bars: [["row_L", "row_R"]]`. Geometry (**unsourced**): at 45° the head end is at y 1.03 m; the shoulder joints hang ~0.10 m below and ~0.10 m past it, so straight arms put the bar at y ≈ 0.30–0.35 m; with 20 kg plates (radius 0.225) the plates clear the floor by 8–12 cm. At 30° (head end y 0.87) they would hit the floor before the elbows straighten, so use 45° (the catalog: "a higher incline will be better for … full-diameter plates"). The bar passes over the bench's rear foot (with `yawDeg: 180`, at z +0.70, 0.06 m tall, 0.52 m wide): bar centre must stay ≥ 3 cm above it and ≥ 5 cm from the back pad's head end on the way up.
- Helms row: no `supported` lying; support `standing` with both feet planted at near hip width (x ±0.12–0.15), plus the chest resting on the head end of a 30–45° backrest as a contact (`rest` on `sternum`/`chestFront`) carrying part of the trunk's weight. The bench is placed so the lifter stands behind its head end (`yawDeg: 180`, the lifter's feet at z beyond the bench's head end). Head above the bench, neck neutral.
- All: `PULL_TEMPO`, two-key, `effort: true`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Bench | "low incline angle (e.g., near 30 degrees)"; barbell "near 30-45 degrees"; Helms "low to moderate incline" → 30 (barbell 45, Helms 30–45) | Catalog |
| Chest on the pad | "keep your chest and the rest of your torso in contact with the bench throughout" → sternum ≤ 2 cm from the pad every frame | Catalog |
| Start | "arms are directed down toward the ground with straight elbows" → elbow ≤ 15°, upper arm ≤ 10° off plumb at the bottom | Catalog |
| Blades | "Simultaneously pull your shoulder blades back together"; "Allow the weights to pull your shoulder blades apart" → `clavicle.prot` span ≥ 35° across the rep | Catalog |
| High row T | "emphasize flaring your elbows straight out from your sides so your upper arms and torso form a 'T-shape' … elbows being approximately level with your shoulders" → upper arm 75–95° from the trunk axis; elbow within ±5 cm of shoulder height | Catalog |
| High row grip | "direct your palms backward … bony bump on the back of each elbow should point directly out to the side" → `pron` ≥ 75 every frame | Catalog |
| Forearms plumb | "your forearms should remain fairly close to being perpendicular to the ground throughout the row" → forearm ≤ 20° off vertical every frame | Catalog |
| Barbell grip | "slightly outside shoulder-width overhand grip" → hands 0.45–0.55 m apart, `pron` ≥ 80 | Catalog |
| Barbell target | "Pull the bar up toward your upper abdomen/lower chest … elbows finishing at shoulder height or close" → bar within 8 cm of the upper abdomen at the top (or blocked by the pad's head end), elbows ±8 cm of shoulder height | Catalog |
| Barbell flare | "let your elbows naturally flare out … to a degree that feels comfortable" → flare 30–60° | Catalog |
| Helms hinge | "Sit your hips back while allowing your knees to bend mildly … Keep your lower back flat" → knees 10–30°, `lumbar.flex` −5…+10, `checkFlatBack` | Catalog |
| Helms flare | "flare your elbows about 45 degrees … equal parts backward and out" → flare 40–50° at the top | Catalog |
| Helms top | "elbows being level with your torso or slightly behind your torso" → elbow 0–8 cm behind the torso's back plane | Catalog |
| Helms arc | "The dumbbells should move in an arcing motion rather than … straight upward" → dumbbell path's horizontal travel ≥ 8 cm | Catalog |
| Elbows-in top | elbows tucked, finishing level with or slightly behind the torso (as `pulls.md`) → flare 0–30, elbow 0–6 cm behind the torso | Catalog; `pulls.md` |
| Tempo | "actively control the entire descent" → `PULL_TEMPO` | Catalog; `pulls.md` |

**Muscles.** Catalog: elbows-in primary lats and upper back; high row primary upper back and rear delts; barbell and Helms rows primary upper back, lats, rear delts. Measured: hand and elbow position shift the row between lats (tucked) and middle trap/rear delt (flared) [`pulls.md`, which carries the row EMG used by the existing chest-supported rows]; chest support removes most of the lumbar load that a bent-over row carries [2009 Fenwick, by contrast with the unsupported rows]. Expect biceps and brachioradialis as secondary everywhere, rear delt rising with flare (high row highest).

**Clipping and realism risks.** Upper arms and elbows into the back pad's sides at the start (pad 0.29 m wide; the existing spec holds the hands at x ≥ 0.23 to stay clear); dumbbells into the bench's rear base foot (0.52 m wide at the head end when yawed 180°) at the bottom — check `dumbbellsClearOfBody` vs the bench, and scoot the lifter further up as the catalog suggests; the barbell into the pad's head end on the way up (the catalog: "the bottom of your bench may physically determine how high you may lift the bar") — let the bar stop 2–3 cm short of it; Helms: the chest sliding off the pad as the hips move — keep the sternum contact; the head hanging over the pad end, not through it.

**Variants.**

| slug | What differs | Load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `chest-supported-dumbbell-row-elbows-in` | neutral grip, elbows tucked (flare 0–30) | 20 kg perSide | `PULL_TEMPO` | — | the elbows-out spec uses 14 kg; tucked rows are stronger (lats), 18–20 kg (**unsourced**) |
| `chest-supported-dumbbell-high-row` | overhand, elbows straight out to a T | 12 kg perSide | `PULL_TEMPO` | — | none |
| `incline-chest-supported-barbell-row` | barbell, 45°, slightly-wider-than-shoulder overhand grip, to the upper abdomen | 50 kg total (bar 20 + 2 × 15) | `PULL_TEMPO` | — | needs the bench at 45° for plate clearance (catalog allows 30–45) |
| `dumbbell-helms-row` | standing hip hinge, chest on the bench head, hybrid grip, flare 45 | 22 kg perSide | `PULL_TEMPO` | — | the lifter stands, but the catalog support list is a bench; standing + chest contact is a support mode the engine hasn't combined yet (check `support.kind` "standing" with a chest `rest`) |

### Family: Chest-supported prone raises and Kelso shrug (6 exercises; nearest spec: `chest-supported-dumbbell-row-elbows-out.ts` for the body; `shoulders-core.md` for the I/Y/T raises)

**Movement.** Same prone set-up on a 30° bench (lateral raise and rear delt fly: 45°), arms hanging plumb with straight elbows. Elbows stay straight throughout; the arms swing as rigid levers, or (Kelso) do not swing at all while only the shoulder blades move.

| Exercise | Joint | Bottom (start) | Top (end) |
|---|---|---|---|
| I-raise (30°) | `shoulder.elev` / `plane` | 60 / 90 | 160–175 / 85–90 ("straight up out in front … close to parallel with the incline bench") |
| | `forearm.pron` / `twist` | 0 (palms facing each other) / 0 | same |
| Y-raise (30°) | `shoulder.elev` / `plane` | 60 / 90 | 135–155 / 30–45 (arms ~30–45° off the trunk's long axis, a "Y") |
| | `forearm.pron` / `twist` | −20…−40 ("palms … in toward each other and somewhat forward") / 0 | same / −20…−40 (thumbs up) |
| T-raise (30°) | `shoulder.elev` / `plane` | 60 / 90 | 85–95 / −5…−15 (arms straight out, at least parallel to the floor) |
| | `forearm.pron` / `twist` | −70…−85 (palms forward) / 0 | same / −40…−70 (external rotation: thumbs up) |
| Lateral raise (45°) | `shoulder.elev` / `plane` | 45 / 90 | 85–95 / 0…+10 ("aligned with your shoulders when viewed from the side") |
| | `forearm.pron` / `twist` | 0 (neutral) / 0 | same |
| Rear delt fly (45°) | `shoulder.elev` / `plane` | 45 / 90 | 75–90 / −30…−50 (equal parts back and out: 45° seen from behind; arms finish slightly behind the torso) |
| | `forearm.pron` | 40–50 (hybrid) | same |
| Kelso shrug (30°) | `clavicle.prot` | +20…+25 (max protraction: "resemble a slouched posture") | −20…−28 (max retraction) |
| | `shoulder.*` / `elbow.flex` | plumb / 12.5–14 | arms stay plumb (the dumbbells rise 6–10 cm, **unsourced**) / same |
| All | `clavicle.prot` / `elev` | +10 / 0 | I and Y: upward rotation, `clavicle.elev` +10…+20; T and rear delt fly: −20…−28 ("Squeeze your shoulder blades together") |
| All | trunk | on the pad, `lumbar.flex` held ±3° | same ("If you notice your chest lifting up off the bench … you most likely are … extending your lumbar spine") |

**Engine notes.**
- Body, bench (`yawDeg: 180`) and supports as the chest-supported rows. 45° for the lateral raise and rear delt fly needs the 45° prone hints (`root.pitch` 45, `shoulder.elev` 45, plane 90) and the feet moved toward the bench (taller head end: catalog says "taller lifters may have to bend their knees").
- Loads hang off the handles (`grip` hang). Elbows `steady` at 12.5–14 (straight levers; the 3–12° flicker band applies). Arms are long levers with small loads: least effort will push toward a shrug or a lumbar arch, so lock trunk on-pad contact with a ≤ 1 cm `within`.
- Kelso shrug: all motion in `clavicle.prot`; shoulder angles relative to the trunk change only as needed to keep the arms plumb. Two keys: max protraction and max retraction (joint limits minus 2°).
- I-raise top (arms overhead past the head) passes the dumbbells beside the head: hands ≥ 5 cm outside the head's sides.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Bench | "low incline angle (e.g., near 30 degrees)" (I, Y, T, Kelso); "moderate incline near 45 degrees" (lateral, rear delt fly) | Catalog |
| Elbows straight | "Keep your elbows extended … throughout your set" → elbow ≤ 15° every frame | Catalog |
| Chest down | "continue to keep your chest in contact with the bench" → sternum ≤ 2 cm from the pad; `lumbar.flex` range ≤ 5° | Catalog |
| I path | "Raise your arms straight up out in front of you" → arms within 15° of the sagittal plane; top within 20° of parallel to the pad | Catalog |
| Y shape | "upward and outward … form a 'Y-shape'" → arm 25–50° off the trunk's long axis at the top | Catalog |
| T shape | "straight out to your sides … 'T-shape' … at least parallel to the floor" → arm 80–100° from the trunk axis, ≥ horizontal | Catalog |
| T palms | "palms are facing forward … Keep … this direction throughout" → thumbs-up (external rotation ≥ 40°) at the top | Catalog |
| Lateral path | "the dumbbells should remain aligned with your shoulders when viewed from the side" → hand ≤ 8 cm fore-aft of the shoulder joint (trunk frame) every frame; top at shoulder height ±8 cm | Catalog |
| Rear delt fly | "equal parts backward and outward … approximately 45-degree angles … finish at least slightly behind/above your torso" → arm 35–55° off the frontal plane seen from behind; elbow ≥ 0 cm behind the back plane at the top | Catalog |
| Kelso | "Pull your shoulder blades backward and toward each other as far as you can … move forward and spread apart … as far as they can" → `clavicle.prot` span ≥ 40°; elbows ≤ 15° | Catalog |
| Tempo | raise 1.5–2 s, lower 2 s ("avoid letting the weights rapidly swing your arms down") | Catalog |

**Muscles.** Catalog: I-raise primary front delts and upper back (traps); Y-raise primary upper back (lower/middle traps), secondary delts; T-raise primary upper back and rear delts; lateral raise primary side delts; rear delt fly primary rear delts, secondary upper back; Kelso primary upper back (middle traps, rhomboids). Measured: the prone overhead raise in line with the lower trap fibres (Y) gives the highest lower-trap activity, and prone horizontal abduction with external rotation (T) the highest middle trap [2003 Ekstrom]; prone horizontal abduction with external rotation also has high posterior delt and infraspinatus [2004 Reinold]; a neutral grip raises posterior delt activity over a pronated grip in the reverse fly [2013 Schoenfeld]. No EMG study of the Kelso shrug exists [Kelso].

**Clipping and realism risks.** Dumbbells into the bench's base foot under the head end at the bottom (at 30°, head end at y 0.87 — straight arms put the hands ~0.25–0.30 m above the floor; the heads (radius 0.094) clear the floor but can hit the base's 0.52 m-wide foot); the I-raise's dumbbells into the head and each other overhead; upper arms against the pad edges at the start (x ≥ 0.23 rule); the Kelso's shoulders sinking into the pad's sides at full protraction.

**Variants.**

| slug | What differs | Load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `incline-dumbbell-i-raise` | 30°, neutral grip, arms raised straight ahead to near parallel with the pad | 4 kg perSide | raise 2 / top 0.4 / lower 2 / bottom 0.3 | — | catalog primary includes front delts and upper back; Ekstrom's Y is the closest measured exercise |
| `chest-supported-dumbbell-y-raise` | 30°, palms in-and-forward, Y | 5 kg perSide | same | — | none |
| `incline-dumbbell-t-raise` | 30°, palms forward, T with blades squeezed | 5 kg perSide | same | — | none |
| `incline-chest-supported-dumbbell-lateral-raise` | 45°, neutral grip, straight out in line with the shoulders | 7 kg perSide | raise 1.5, lower 2 | — | none |
| `incline-chest-supported-dumbbell-rear-delt-fly` | 45°, hybrid grip, sweep 45° back-and-out | 7 kg perSide | same | — | none |
| `dumbbell-kelso-shrug` | 30°, arms plumb, scapular retraction only | 24 kg perSide | 1 / 0.5 / 1.5 / 0.3 (**unsourced**) | — | grip free (catalog: "whichever direction feels most comfortable") — use neutral |

### Family: Seal rows (2 exercises; nearest spec: the incline chest-supported barbell row above; machine: none — gap 1)

**Movement.** Lying face down and flat (horizontal) on a tall pad, "neck … situated vertically above the bar", chin tucked and the face lifted off the pad, legs straight along the pad (or kneeling on a lower pad). Arms hang plumb holding the bar with straight elbows and the blades spread. Pull the bar toward the upper abdomen/lower chest (underhand: the abdomen) by driving the elbows back and up and pinching the blades; lower until the elbows straighten.

| Joint | Bottom (start) | Top (end) |
|---|---|---|
| `root.pitch` | prone horizontal (trunk parallel to the floor, `root.pitch` ≈ 90 face-down; use the engine's prone convention) | same |
| `shoulder.elev` / `plane` (overhand) | 90 / 90 (plumb: 90° of flexion on a horizontal prone trunk) | 70–85 / −30…−55 (elbows to shoulder height, natural flare 30–60) |
| `shoulder.elev` / `plane` (underhand) | 90 / 90 | 40–60 / −70…−85 (elbows tucked, 0–20 flare) |
| `elbow.flex` | 12.5–14 | 90–110 (overhand), 110–125 (underhand, the bar comes lower on the trunk) |
| `forearm.pron` | 85–90 (overhand), −80…−90 (underhand) | same |
| `clavicle.prot` | +15…+25 | −20…−28 |
| `neck.flex` | −10…−20 (head lifted, chin tucked) | same |
| Legs | `hip.flex` 0…10, `knee.flex` 0 (one long pad) | same |

**Engine notes.**
- Needs the seal-row bench (gap 1): canonical pad 1.20 × 0.30 × 0.065 m at top y 1.00 m (state `padY` 0.70–1.13), or the interim adjustable bench on two 0.51 m plyo boxes (pad top ≈ 0.96 m — just enough for 15 kg plates, not 20). With the interim, the head end must overhang the box so the bar can rise; the plyo box's 0.76 × 0.61 m face under the bench's 0.52 m rear foot blocks the bar's path if placed under the head end — place the boxes under the feet with the bar at the head end beyond the rear box.
- Support `lying` prone (or `supported` with `rest` contacts on `chestFront`, `sternum`, `belly`, `thighFront_L/R`), no foot contact. Head clear of the pad (`face` ≥ 2 cm above it).
- `loadedBarbell("bar", 50)`, `graspProp` both hands on `grip`, `keepGraspSpan`, `support.bars`. Load share 0.5 per hand at `row_L/R`.
- The top is stopped by the pad: the bar touches (or stops 1 cm short of) the pad's underside at the chest; `elbow` and `shoulder.elev` at the top come from that contact. Pad thickness 0.065 m means the bar at the top sits ~0.07 m below the sternum.
- Two-key, `PULL_TEMPO`, `effort: true`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Position on the pad | "Lie down with the front of your torso flat on the bench as your neck is situated vertically above the bar" → bar ≤ 5 cm fore-aft of the neck's base at the bottom (rack version); "shoulders … above the bar" (box version) | Catalog |
| Head | "tucking your chin and lifting your head slightly up to keep your face off the bench" → face ≥ 2 cm off the pad | Catalog |
| Start | "Let your arms hang with straight elbows as your shoulder blades are pulled apart from the bar's weight" → elbow ≤ 15°, `clavicle.prot` ≥ +15 | Catalog |
| Plates clear | "weight plates that will not touch the ground when your arms are hanging down with straight elbows" → plate rim ≥ 2 cm above the floor at the bottom | Catalog |
| Overhand grip | "slightly outside shoulder-width overhand grip such that your palms face backward" → hands 0.45–0.55 m apart, `pron` ≥ 80 | Catalog |
| Underhand grip | "near shoulder-width underhand grip such that your palms are facing forward" → hands 0.38–0.45 m apart, `pron` ≤ −75 | Catalog |
| Target | overhand "toward your upper abdomen/lower chest"; underhand "toward your abdomen" → bar under the sternum's lower half / under the navel-to-xiphoid region at the top | Catalog |
| Elbows | overhand "naturally flare out … to a degree that feels comfortable" (30–60); underhand "keeping them tucked fairly close to your sides" (0–20) | Catalog |
| Top height | "elbows finishing at shoulder height or close to this point … the bottom of your bench may physically determine how high" → elbows within 8 cm of shoulder height, or the bar touching the pad | Catalog |
| Torso stays down | "keep your chest and the rest of your torso in contact with the bench throughout" → sternum ≤ 1 cm from the pad every frame | Catalog |
| Tempo | "actively control the entire descent" → `PULL_TEMPO` | Catalog |

**Muscles.** Catalog: barbell seal row primary upper back, lats, rear delts; underhand primary lats, upper back. Measured: no seal-row EMG study was found; `pulls.md` row data apply (wider overhand → middle trap and rear delt; tucked underhand → lats and biceps). The prone, fully supported position removes the erector load of a bent-over row [2009 Fenwick by contrast].

**Clipping and realism risks.** The bar hitting the pad's underside or the frame's uprights on the way up (the catalog positions the neck over the bar so the uprights stay ahead of the shoulders); plates touching the floor at the bottom (pad too low); the face pressed into the pad; arms grazing the pad's 0.30 m-wide edges (hands at x ±0.22–0.27 hang outside it).

**Variants.**

| slug | What differs | Load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `barbell-seal-row` | overhand, slightly wider than shoulders, natural flare, to the lower chest | 50 kg total (bar 20 + 2 × 15) | `PULL_TEMPO` | — | needs gap 1 (seal-row bench); the cluster mapped it to `adjustable-bench`, which is too low (0.445 m vs ≥ 0.95 m) |
| `underhand-grip-barbell-seal-row` | underhand, shoulder width, elbows tucked, to the abdomen | 50 kg total | `PULL_TEMPO` | — | same |

### Family: Bench-supported one-arm rows (3 exercises; nearest spec: `single-arm-dumbbell-row-elbow-in.ts`)

**Movement.** Standing beside a flat bench, the free-side knee and the free hand on the bench (straight elbow), torso "reasonably close to being parallel to the ground", lower back flat, the working-side foot on the floor "sufficiently far behind the dumbbell". The working arm hangs with the shoulder blade pulled down and forward ("working side's shoulder being mildly closer to the ground"), then rows the weight "toward your hip" in an arc; the torso stays square (mild rotation allowed).

| Joint | Bottom (start) | Top (end) |
|---|---|---|
| `shoulder.elev` / `plane` (elbow in) | 85–95 / 90 (plumb on a horizontal trunk) | 25–40 / −70…−90 |
| `shoulder.elev` / `plane` (elbow out, flare 45) | 85–95 / 90 | 50–65 / −35…−50 |
| `shoulder.elev` / `plane` (underhand, tucked) | 85–95 / 90 | 20–35 / −75…−90 |
| `elbow.flex` | 12.5–14 | 85–105 (forearm near vertical) |
| `forearm.pron` | elbow in 0; elbow out 40–50 (hybrid); underhand −80…−90 | same |
| `clavicle.prot` (working) | +15…+25 | −15…−25 |
| Trunk | `root` near horizontal, `lumbar.flex` −5…+10, trunk twist 0 ± 10 (mild rotation allowed) | same |

**Engine notes.** Copy the existing elbow-in spec: bench at `pos [0.17, 0, 0]` flat, knee on the pad at z −0.3, free hand at z 0.17, working foot at (−0.3, −0.45), support `planted`, load 24. Change the grip (`pron`), the flare goal and the load. Kettlebell: `prop-kettlebell` `grip` anchor (style `hook`, palm toward the bell) — the existing hang/hook grip is right for a row; the bell hangs ~0.14 m below the handle, so the start sits 0.05 m lower than with a dumbbell: check the bell clears the floor (hand at y ~0.35–0.40 → bell bottom ~0.12–0.17 m: clear).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Set-up | knee and hand on the bench, "elbow straight", torso "reasonably close to being parallel to the ground", "lower back should be flat" → support elbow ≤ 15°; trunk within 20° of horizontal; `checkFlatBack` | Catalog |
| Stretch | "allow the weight to pull your shoulder blade forward … working side's shoulder being mildly closer to the ground" → working shoulder 2–6 cm lower than the other at the bottom | Catalog |
| Elbow-out flare | "flare your elbow about 45 degrees out away from your side as your elbow moves equal parts backward and out" → flare 40–50 at the top | Catalog |
| Elbow-out top | "your elbow should be close to level … with your torso" → elbow within ±5 cm of the torso's back plane | Catalog |
| Elbow-in / underhand | "keep your elbow tucked by your side rather than flaring it outward"; top "aligned with your torso or slightly behind" → flare 0–20; elbow 0–8 cm behind the back plane | Catalog |
| Underhand grip | "palm so that it is facing forward … throughout" → `pron` ≤ −70 every frame | Catalog |
| Hybrid grip | "angled between facing backward and in toward the opposite side" → `pron` 30–60 | Catalog |
| Forearm | "forearm should remain fairly close to being perpendicular to the ground" → ≤ 20° off vertical | Catalog |
| Arc | "the dumbbell should not move straight upward in a vertical path" → ≥ 8 cm of rearward travel | Catalog |
| Trunk | "Keep your torso in a mostly fixed position with your chest facing a similar direction … mild degree of torso rotation is not problematic" → trunk twist range ≤ 10° | Catalog |
| Tempo | "actively control the entire descent" → `PULL_TEMPO` | Catalog |

**Muscles.** Catalog: elbow-out primary upper back, rear delts, lats; kettlebell elbow-in and underhand primary lats, upper back. Measured: the one-arm row loads the trunk in torsion, requiring the obliques and quadratus lumborum, and loads the lumbar spine far less than bent-over two-arm rows [2009 Fenwick]; elbow position shifts lats vs middle trap/rear delt [`pulls.md`]. The underhand grip adds biceps (supinated elbow flexion, **unsourced** for this exercise).

**Clipping and realism risks.** As the elbow-in spec: dumbbell into the support knee and the bench's edge (the working hand at x ≤ −0.23 from the pad centre); elbow-out's dumbbell sweeping into the working thigh at the bottom of the arc; the kettlebell's bell swinging into the forearm (keep the forearm-bell gap ≥ 1 cm; with the hook grip the bell hangs behind the wrist).

**Variants.**

| slug | What differs | Load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `single-arm-dumbbell-row-elbow-out` | hybrid grip, flare 45, elbow descends diagonally in and forward | 22 kg | `PULL_TEMPO` | right works; left knee + left hand on the bench | none |
| `single-arm-kettlebell-row-elbow-in` | kettlebell, neutral grip, tucked | 20 kg (mesh is 16 kg; rescale or use 16) | `PULL_TEMPO` | same | catalog support lists only a bench — consistent |
| `single-arm-underhand-grip-dumbbell-row` | palm forward, tucked | 20 kg | `PULL_TEMPO` | same | none |

### Family: Tripod rows (5 exercises; nearest spec: `single-arm-dumbbell-row-elbow-in.ts` for the arm; standing hinge from the bent-over rows in `pulls.md`)

**Movement.** Standing, feet "near shoulder-width apart" (optionally staggered with the working-side foot back), hips sat back, knees "mildly" bent, lower back flat, torso leaning forward until the free hand braces on the head of a knee-height bench "with a straight elbow" — the free arm angled "downward to a greater degree than forward". The working arm hangs, then rows "toward your hip" as the one-arm rows. The cheat row uses a hip-height brace (low-incline bench head), a staggered stance, an explosive pull with the chest turning "moderately toward the dumbbell", and a controlled descent with the chest turning back.

| Joint | Bottom (start) | Top (end) |
|---|---|---|
| `hip.flex` | 60–75 | same (cheat: 50–65 → 40–55 as the trunk rises and rotates) |
| `knee.flex` | 15–25 | same |
| Trunk to horizontal | 20–30° above (geometry: hand at 0.445 m, straight arm, **unsourced**) | same (cheat: 30–40°) |
| `lumbar.flex` / `thoracic.flex` | −5…+10 / 0…+15 (flat) | same |
| Trunk twist (`lumbar.twist` + `thoracic.twist`) | 0 ± 5 (cheat: −5…−15, chest turned toward the free side, working shoulder down) | 0 ± 10 (cheat: +15…+30 toward the dumbbell) |
| Free arm: `shoulder.elev` / `plane` / `elbow.flex` | 70–90 / 90 / 0–14 (braced straight) | same |
| Working arm | as the one-arm rows (elbow in / elbow out) | as the one-arm rows |
| `forearm.pron` (working) | elbow in 0; elbow out 40–50 (hybrid, the whole arm rotated so the olecranon points out-and-back) | same |

**Engine notes.**
- Bench flat, placed across in front of the free arm so the working arm has free space in front (catalog). Free hand `braceHandOnSurface` on the seat or back pad top (y 0.445 + 0.07 pad thickness — use the bench's top-surface anchor), elbow straight (`passive` elbow on that side, or a `within` ≤ 14°).
- Support `standing` with `plantBothFeet` (x ±0.17, shoulder width; staggered: working foot 0.20–0.30 m back) plus the braced hand as a support contact. This is the "standing + hand brace" combination; the existing one-arm row uses `planted` (knee + hand + foot). Check `support` accepts a standing base with a hand contact, or use `planted` with feet + hand.
- Kettlebell versions: `prop-kettlebell` `grip` (hook); elbow-out with a kettlebell turns the palm hybrid and the bell rotates with it.
- Cheat row: bench back at 15–20°, head end ~0.70 m (computed: 20° → y 0.74); two keys plus a coupling goal tying trunk twist to the hand's height, and a faster lift (`raise 0.8`, **unsourced**: "explosively") with a controlled `lower 1.5`. Needs the trunk rotators in the effort model (obliques) to read: [2009 Fenwick] shows them working in one-arm rows.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Brace height | "a sturdy object reasonably near knee-height, such as a flat exercise bench" (cheat: "near hip height", low incline) → flat bench top 0.445–0.515 m; cheat 0.70–0.80 m | Catalog |
| Stance | "feet near shoulder-width apart"; staggered optional (cheat: "mildly outside shoulder width" then a step back with the working-side foot) → feet 0.30–0.40 m apart; stagger 0.20–0.35 m | Catalog |
| Hinge | "sitting your hips back while allowing your knees to bend mildly … Keep your lower back flat" → knees 10–30°, `checkFlatBack` | Catalog |
| Free arm | "brace your free hand against the bench with a straight elbow … angled downward to a greater degree than forward" → free elbow ≤ 15°; free arm within 45° of vertical (world) | Catalog |
| Elbow-in | "keep your elbow tucked by your side"; top "slightly behind your torso or at least in alignment" → flare 0–20; elbow 0–8 cm behind the back plane | Catalog |
| Elbow-out | "flare your elbow about 45 degrees … equal parts backward and out"; whole-arm rotation so "the bony bump on the back of your elbow" points "diagonally outward and backward" → flare 40–50; `pron` 30–60 with `shoulder.twist` +10…+30 | Catalog |
| Forearm and arc | forearm "fairly close to being perpendicular to the ground"; not "straight upward in a vertical path" → ≤ 20° off vertical; ≥ 8 cm rear travel | Catalog |
| Trunk fixed (tripod) | "keep your lower body and torso in a fixed position … A mild degree of torso rotation is not problematic" → twist range ≤ 10°, hips ≤ 3 cm drift | Catalog |
| Cheat rotation | "Explosively drive your elbow … Simultaneously rotate your chest moderately toward the dumbbell"; descent "letting your chest rotate moderately away" → twist range 20–40°; lift ≤ 1 s; lower ≥ 1.2 s | Catalog |
| Cheat top | "elbow should be aligned with your torso or slightly behind" and "proud chest" | Catalog |
| Stretch | working shoulder "mildly closer to the ground than your other side's shoulder at the bottom" → 2–6 cm | Catalog |

**Muscles.** Catalog: elbow-in primary lats and upper back; elbow-out primary upper back, rear delts, lats; cheat row primary upper back and lats. Measured: unsupported one-arm rows load the trunk in torsion (obliques, quadratus lumborum, erectors) [2009 Fenwick]; the standing hinge adds hamstring and erector holding versus the bench-knee version (**unsourced** magnitude). Expect the free-side triceps and serratus to brace.

**Clipping and realism risks.** The dumbbell or kettlebell into the bench in front (the catalog: keep "space in front of your arm holding the dumbbell"); the weight into the working-side knee and thigh at the bottom; the staggered rear leg behind the working arm's arc; the cheat row's rotation pulling the braced hand off the bench (keep the brace contact ≤ 1 cm); free hand on the bench's padding edge (keep the palm ≥ 3 cm inside the pad edge).

**Variants.**

| slug | What differs | Load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `tripod-dumbbell-row-elbow-in` | neutral grip, tucked | 24 kg | `PULL_TEMPO` | right works; left hand braced | none |
| `tripod-dumbbell-row-elbow-out` | hybrid grip, flare 45 | 20 kg | `PULL_TEMPO` | same | none |
| `tripod-kettlebell-row-elbow-in` | kettlebell, neutral, tucked | 20 kg (mesh 16) | `PULL_TEMPO` | same | none |
| `tripod-kettlebell-row-elbow-out` | kettlebell, hybrid, flare 45 | 16 kg | `PULL_TEMPO` | same | none |
| `single-arm-dumbbell-cheat-row` | hip-height brace (bench at 15–20°), staggered stance (working foot back), explosive pull with chest rotating toward the dumbbell | 30 kg | lower 1.5 / bottom 0.3 / raise 0.8 / top 0.3 (**unsourced**) | same | catalog support only "Adjustable bench" — consistent; the explosive lift still passes `controlledReturn` (the descent is slower than the lift), but it is the library's only fast concentric: check any minimum-raise-time check |

### Family: Seated bent-over rear delt flies (2 exercises; nearest spec: `standing-dumbbell-lateral-raise.ts` for the arm; seated body as the seated raises above)

**Movement.** Sitting on the front end of a flat bench, feet flat, then "flexing forward at your hips and back until your torso is close to parallel with the ground" (as far as mobility allows), held there. Arms hang "approximately perpendicular to the ground with the dumbbells situated in front of your knees", elbows slightly bent. Raise the dumbbells "away from each other and straight out to your sides until your arms and torso form a 'T-shape'", then lower back in front of the knees.

| Joint | Bottom (start) | Top (end) |
|---|---|---|
| `hip.flex` | 115–125 (engine max 125) | same |
| `lumbar.flex` / `thoracic.flex` | +15…+25 / +15…+25 (the catalog says "at your hips and back": spinal flexion is part of it) | same |
| Chest to horizontal | 5–35° above (belly resting on the thighs, **unsourced** geometry) | same |
| `shoulder.elev` / `plane` | 55–75 / 90 (plumb) | 85–95 / −5…−20 (T: arms horizontal-out, in line with the shoulders) |
| `shoulder.twist` | 0 | 0…+15 |
| `elbow.flex` | 15–25 ("slightly bent"), held | same |
| `forearm.pron` | neutral 0; overhand 80–90 (palms back) | same |
| `clavicle.prot` | +10…+20 | −15…−25 |

**Engine notes.**
- Flat bench, sitting on the seat pad's front 0.15–0.20 m as the seated raises; feet planted ~0.30 m apart, shins near vertical, the dumbbells hanging between and in front of the knees.
- The hip's 125° stop means the trunk can't fold flat: get the rest from `lumbar`/`thoracic` flexion, and let the belly rest on the thighs (`rest` contact `belly` → `thighFront_L/R`) to carry the trunk. Don't apply `checkFlatBack`: the catalog flexes the back on purpose. Hold the trunk with `steady` on its pitch.
- Support `seated` (`passive` hips, knees, ankles, spine). Two keys, `effort: true`, `steady` elbow bend.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Bent over | "flexing forward at your hips and back until your torso is close to parallel with the ground … Maintain this bent-over position" → chest ≤ 35° above horizontal, trunk pitch range ≤ 3° | Catalog |
| Start | "arms should be approximately perpendicular to the ground with the dumbbells situated in front of your knees" → upper arm ≤ 10° off plumb; dumbbells 0–10 cm in front of the kneecaps | Catalog |
| Slight bend | "slightly bent elbows" → 10–30°, range ≤ 8° | Catalog |
| T at the top | "straight out to your sides until your arms and torso form a 'T-shape'" → arm 80–100° off the trunk axis, within 20° of the frontal plane, hands at shoulder height ±8 cm | Catalog |
| Neutral grip | "palms are facing in toward your sides (i.e., in a neutral grip position)" → `pron` 0 ± 15 | Catalog |
| Overhand grip | palms back → `pron` ≥ 70 | Catalog |
| Tempo | "lowering … in a controlled manner" → raise 1.5, lower 2 | Catalog |

**Muscles.** Catalog: primary rear delts; secondary upper back (middle traps, rhomboids). Measured: in the reverse fly a neutral grip produced more posterior delt activity than a pronated grip [2013 Schoenfeld]; prone horizontal abduction (the same arm path relative to the trunk) has high posterior delt and infraspinatus activity [2004 Reinold].

**Clipping and realism risks.** Dumbbells into the knees and shins at the bottom (the catalog puts them in front of the knees — hold them 3–8 cm forward of the kneecaps); chest and belly through the thighs (the rest contact must not penetrate > 1 cm); the head between the knees; forearms grazing the outer knees on the way up.

**Variants.**

| slug | What differs | Load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `seated-neutral-grip-dumbbell-rear-delt-fly` | palms facing in | 7 kg perSide | 1.5 / 0.3 / 2 / 0.4 | — | engine hip limit (125°) keeps the torso above parallel; acceptable ("you can still effectively perform this exercise if you are not able to descend as far") |
| `seated-overhand-grip-dumbbell-rear-delt-fly` | palms back | 7 kg perSide | same | — | same |

### Family: Single-arm lying delt raises (2 exercises; nearest spec: none — `_bench.ts` for lying, `standing-dumbbell-lateral-raise.ts` for the arm)

**Movement — side-lying low-incline lateral raise.** Lying on one side along a 30° backrest (head up), free-side flank on the pad, the free arm under the head or wrapped round the bench; the top arm holds the dumbbell with an "essentially straight" elbow. Each rep has four steps through three positions:
- **A (start/bottom front):** arm "moderately in front of your torso" hanging down "across the midline of your body", wrist "closer to your imaginary buckle than your chest".
- **B (top):** swept "diagonally upward and backward until it is aligned with the side of your torso and your elbow is moderately above the height of your top shoulder", arm about 90° from the torso.
- **C (bottom back):** lowered "behind your torso in a smooth arcing manner", the dumbbell "behind the higher buttock … closer to your buttocks than your imaginary belt buckle".
- Then C → B → A ("Each rep involves completing steps 1-4").

| Joint (top arm, trunk frame; approximate) | A | B | C |
|---|---|---|---|
| `shoulder.elev` | 55–70 (plumb on a 30° side-lying trunk is 60) | 80–95 | 35–55 |
| `shoulder.plane` | 140–170 (across the front of the body) | −5…+10 (in line with the torso's side) | −100…−140 (behind the torso) |
| `shoulder.twist` | 0…+20 | 0 | 0…−20 |
| `elbow.flex` | 10–20, held | same | same |
| `forearm.pron` | 0…+30 | same | same |

**Movement — lying rear delt fly.** Supine on a flat bench, head at the end, feet flat. Press one dumbbell up to a vertical arm, then rotate the arm so the palm faces the feet and the olecranon points out to the side (internal rotation). "Without bending your elbow, lower your arm across your body in a wide arcing motion toward your opposite shoulder", back on the bench, then sweep back to vertical.

| Joint | Top (start) | Bottom (end) |
|---|---|---|
| `shoulder.elev` / `plane` | 85–95 / 90 (vertical) | 80–95 / 130–150 (horizontal adduction across the chest) |
| `shoulder.twist` | +70…+90 (olecranon out, palm toward the feet) | same |
| `elbow.flex` | 12.5–14 | same |
| `clavicle.prot` | 0 | +10…+20 (the blade moves "naturally") |
| Trunk | flat on the pad | same ("keep your back resting on the bench rather than twisting") |

**Engine notes.**
- Side-lying: bench at 30°, `seatTiltDeg: 0`. The lifter lies sideways along the back pad: support `lying` with the trunk rolled ~90° (left side down) plus pitch from the backrest. Contacts on the down side: shoulder (`shoulderTop`), flank (gap 7: `flank_L/R`, `hipSide_L/R`; interim `thighOuter` + `shoulderTop` + the down arm's `upperArmBack`), head on the free arm or the pad. Legs: feet on the floor or knees bent on the seat; pick feet on the floor with knees mildly bent for stability.
- Side-lying needs three positions and `loopMode: "pingpong"` (gap 8). The A → B and B → C arcs are not a straight line in joint space; with only A and C as keys the solver would drive the arm through the torso. B must be a waypoint.
- Lying rear delt fly: as the single-arm bench press (`lieOnBench`, five points), right arm working, left arm resting on the belly or at the side. Two keys. `shoulder.twist` `steady` at +80; the internal-rotation hold is unusual for the effort model (it will want to untwist under load): pin it with a `within`.
- Both: single-arm, so add `steady` trunk contacts (rotation under one-sided load).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Side-lying bench | "low incline angle (e.g., near 30 degrees)"; 45 allowed | Catalog |
| Elbow | "keep your elbow essentially straight throughout" → elbow ≤ 20° | Catalog |
| A position | "moderately in front … hang down … across the midline … wrist closer to your imaginary buckle than your chest" → wrist ≤ 15 cm from the navel/belt line; arm in front of the torso | Catalog |
| A not too far forward | "avoid positioning your arm meaningfully further forward than is needed (such as where your wrist would be straight forward in front of your chest)" → wrist below the sternum line | Catalog |
| B position | "aligned with the side of your torso and your elbow moderately above the height of your top shoulder … close to forming a 90-degree angle with your torso" → arm 75–100° from the trunk axis; elbow 5–20 cm above the top shoulder (world) | Catalog |
| C position | "the dumbbell should be closer to your buttocks than your imaginary belt buckle … behind the higher buttock" → dumbbell behind the trunk's back plane, nearer the buttock | Catalog |
| Body still | "the rest of your body should remain stationary" → trunk ≤ 2 cm / 3° drift | Catalog |
| Lying fly start | "palm forward and the bony bump on the back of your elbow out to the side" → `shoulder.twist` ≥ +60 every frame | Catalog |
| Lying fly path | "lower your arm across your body … toward your opposite shoulder … keep your back resting on the bench" → hand ends ≥ 20 cm past the midline; trunk roll ≤ 5° | Catalog |
| Lying fly top | "until it is vertical or almost vertical" → arm ≤ 10° off vertical | Catalog |
| Tempo | "actively control the entirety of this motion" → each arc 1.5–2 s | Catalog |

**Muscles.** Catalog: side-lying lateral raise primary side delts (secondary front delts, upper traps, rear delts per the brief); lying rear delt fly primary rear delts, secondary upper back. Measured: no EMG study of either variant was found; Coratella 2020 (lateral raises) and Schoenfeld 2013 / Reinold 2004 (posterior delt) are the nearest. The lying rear delt fly loads the posterior delt as a horizontal abductor across the chest — the cross-body stretch the catalog describes.

**Clipping and realism risks.** Side-lying: the dumbbell through the torso between A and C (forced by the waypoints), into the hip and the buttock at C, the down arm through the pad; the lifter rolling off the 0.29 m pad. Lying rear delt fly: the dumbbell passing over the face and the opposite shoulder (keep ≥ 8 cm), the working upper arm into the chin at the bottom.

**Variants.**

| slug | What differs | Load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `side-lying-low-incline-dumbbell-lateral-raise` | side-lying on 30°, three positions A → B → C → B → A | 6 kg | 1.5 per arc, 0.3 at each end (≈ 6.6 s rep) | right arm (lying on the left side) | needs gaps 7 and 8; no photos; joint angles approximate |
| `lying-dumbbell-rear-delt-fly` | supine flat, arm internally rotated, cross-body arc | 6 kg | 2 / 0.3 / 1.5 / 0.4 | right arm; left arm rests | none |

### Family: Bench push-ups (3 exercises; nearest spec: `push-up.ts` (a single spec; generalize into `_push-up.ts`))

**Movement.** Tall plank with the hands or the feet on the bench; abs and glutes tight so the knees, hips and shoulders stay in one straight line. Lower the chest under control with the elbows flaring 45–75° (close grip: "reasonably tucked") and the blades pinching back, until the chest lightly touches the bench (incline) or the floor (decline); push back up to straight elbows with the blades spreading to neutral.
- Incline push-up: hands on the bench, "base of your palms on the corner", hands "mildly outside shoulder width", arms ~90° to the torso at the top.
- Incline close-grip: hands "about shoulder width", elbows tucked.
- Decline push-up: balls of the feet on the bench, hands on the floor "mildly outside shoulder width"; head may limit depth.

| Joint | Top (start) | Bottom (end) |
|---|---|---|
| `shoulder.elev` / `plane` (standard flare) | 80–95 / 85–90 (arms ~90° to the torso) | 50–70 / 0…−30 (upper arm 45–75° from the torso, seen from above) |
| `shoulder.elev` / `plane` (close grip) | 80–95 / 90 | 25–40 / −40…−70 (flare 0–30) |
| `elbow.flex` | 12.5–14 | 90–110 (incline: chest touches the bench edge; decline: chest touches the floor or the head limits) |
| `clavicle.prot` | +5…+10 (spread) | −15…−25 (pinched) |
| `wrist.flex` | −70…−85 (extended on the flat palm) | −60…−75 |
| `hip.flex` / `knee.flex` / `lumbar.flex` | 0 ± 5 / 0–5 / −5…+5 | same |
| Body to horizontal | incline: 25–35° head-up (hands at 0.445–0.515 m); decline: 15–20° head-down (feet at 0.515 m) | changes with the elbows, line held |

**Engine notes.**
- Generalize `push-up.ts` into `_push-up.ts` with: hand surface (floor or bench top), foot surface (floor or bench top), grip width, flare. Hands `braceHandOnSurface`, feet `plantFootOnToeBreak` (balls of the feet).
- Incline: bench flat, turned across the lifter (`yawDeg: 90`) so the hands rest on the back pad's long edge (0.86 m long: room for 0.45–0.55 m between hands); "base of your palms on the corner" → heel of the hand on the pad's near edge (pad top y 0.445 + 0.07 = 0.515 m, **check** whether 0.445 is the pad top or the frame; `anchors.json` gives the seat top at 0.445, so use 0.445).
- Decline: bench flat along Z behind the lifter, balls of the feet on the seat end (z beyond the seat's front edge), hands on the floor.
- Body as a rigid plank: `steady` on the hip/knee/lumbar line. Load = body weight: hands carry ≈ 49% (incline, hands at 0.445 m) and ≈ 72% (decline, feet at 0.445 m) by linear interpolation of [2011 Ebben / Wurm] (64% standard; 55% / 41% hands at 30.5 / 61 cm; 70% / 74% feet at 30.5 / 61 cm). Check `measured.ts`'s support split if the effort model reads hand forces.
- `loads` empty; support `planted` (hands + feet). Two keys.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Hands | incline "base of your palms on the corner … mildly outside shoulder width"; close grip "about shoulder width"; decline on the floor "mildly outside shoulder width" → standard hands 0.45–0.55 m apart; close 0.38–0.43 m | Catalog |
| Feet | "approximately hip-width apart, with your heels facing backward"; decline "balls of your feet and toes on top of the elevated surface" → feet 0.15–0.30 m apart; decline toes on the bench top | Catalog |
| Straight line | "draw a straight line from your knees through your hips to your shoulders" → hip deviation from the shoulder–ankle line ≤ 4 cm every frame | Catalog |
| Incline top | "arms form approximately 90-degree angles with your torso" → 80–100° at the top | Catalog |
| Depth | incline "until it lightly touches the elevated surface"; decline "touch your chest lightly to the ground" (head may limit) → chest 0–3 cm from the surface at the bottom | Catalog |
| Flare | standard "approximately 45-75-degree angles with the torso"; close grip "reasonably tucked by your sides" → flare 45–75 / 0–30 at the bottom | Catalog |
| Blades | "allow your shoulder blades to pull back together as you lower … spread apart … near their neutral position" at the top → `clavicle.prot` span ≥ 20° | Catalog |
| Lockout | "Finish with your elbows fully straightened" → elbow 12.5–14 (house rule) | Catalog; `presses.md` |
| Neck | "neck near a neutral position … gaze to the ground slightly out in front" → `neck.flex` 0 ± 10 | Catalog |
| Tempo | "actively control the entire descent" → lower 2, raise 1.5 | Catalog; `presses.md` |

**Muscles.** Catalog: incline push-up primary chest, secondary front delts, triceps; close grip primary chest and triceps; decline primary chest (upper) and front delts, secondary triceps. Measured: elevating the hands cuts the hand load (55% at 30.5 cm, 41% at 61 cm of body mass vs 64% flat) and elevating the feet raises it (70%, 74%) [2011 Ebben / Wurm]; a narrow base raises pec and triceps activity [2005 Cogley].

**Clipping and realism risks.** Incline: the chest into the bench's pad edge at the bottom (light touch only: ≤ 1 cm), the thighs into the bench frame (no — they are well behind), the wrists over the pad corner (heel of the palm on the edge, fingers over the top); decline: the face into the floor (head limits depth, chest 3–8 cm off the floor is acceptable "if your head may obstruct"), toes slipping off the seat end (toe-break on the pad's edge ≥ 3 cm inside it).

**Variants.**

| slug | What differs | Load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `decline-push-up` | feet on the bench end (0.445 m, "near knee height" = the steeper option), hands on the floor, flare 45–75 | 0 kg (body weight; hands carry ≈ 72%) | 2 / 0.3 / 1.5 / 0.4 | — | catalog suggests "mid-shin … or lower" for beginners; the bench is the "knee height" option it also lists |
| `incline-push-up` | hands on the bench edge, flare 45–75 | 0 kg (hands carry ≈ 49%) | same | — | none |
| `incline-close-grip-push-up` | hands on the bench edge at shoulder width, elbows tucked | 0 kg (hands ≈ 49%) | same | — | none |

## Not feasible as a two-pose rep

Nothing here needs leaving out. Six exercises are not plain two-key reps, and each has a route:

| slug | Why not two poses | Route |
|---|---|---|
| `alternating-dumbbell-bench-press` | one arm lowers and presses while the other holds the top, then they swap: four phases | waypoints W0 (both up) → W1 (right down) → W2 (both up) → W3 (left down), `loopMode: "cycle"` (gap 8). Fallback: a single-arm press with the other arm held at lockout (loses the alternation) |
| `side-lying-low-incline-dumbbell-lateral-raise` | the arm passes through three distinct positions (in front, up, behind) and back | three waypoints A, B, C with `loopMode: "pingpong"` (gaps 7, 8) |
| `seated-arnold-press`, `standing-arnold-press` | the palm rotation and the elbow flare must progress with the press, not jump at one end | two keys plus a coupling goal on `forearm.pron` and flare vs. the hand's height; three waypoints if that fails |
| `seated-super-rom-dumbbell-lateral-raise` | the palms turn forward as the arms pass horizontal | as the Arnold press: coupling goal or three waypoints |
| `single-arm-dumbbell-cheat-row` | trunk rotation must accompany the pull | two keys with trunk twist in each key; a coupling goal keeps it from leading or lagging |

The exercises that depend on a missing machine or anchor (seal rows: gap 1; slight decline: gap 2; dumbbell and plate pullovers: gaps 3–4; kettlebell bench press: gap 5; squeeze presses: gap 6) are two-key reps once the equipment exists.

## Coverage check

| # | slug | Family |
|---|---|---|
| 1 | `dumbbell-bench-press` | Dumbbell bench and incline presses |
| 2 | `pause-dumbbell-bench-press` | Dumbbell bench and incline presses |
| 3 | `feet-up-dumbbell-bench-press` | Dumbbell bench and incline presses |
| 4 | `slight-decline-dumbbell-bench-press` | Dumbbell bench and incline presses |
| 5 | `45-deg-incline-pause-dumbbell-press` | Dumbbell bench and incline presses |
| 6 | `45-deg-incline-neutral-grip-dumbbell-press` | Dumbbell bench and incline presses |
| 7 | `kettlebell-bench-press` | Dumbbell bench and incline presses |
| 8 | `single-arm-dumbbell-bench-press` | Dumbbell bench and incline presses |
| 9 | `45-deg-incline-single-arm-dumbbell-press` | Dumbbell bench and incline presses |
| 10 | `alternating-dumbbell-bench-press` | Dumbbell bench and incline presses |
| 11 | `dumbbell-squeeze-press` | Squeeze presses |
| 12 | `incline-dumbbell-squeeze-press` | Squeeze presses |
| 13 | `high-incline-dumbbell-press` | Overhead and high-incline dumbbell presses |
| 14 | `seated-neutral-grip-dumbbell-overhead-press` | Overhead and high-incline dumbbell presses |
| 15 | `seated-single-arm-dumbbell-overhead-press` | Overhead and high-incline dumbbell presses |
| 16 | `seated-arnold-press` | Overhead and high-incline dumbbell presses |
| 17 | `standing-arnold-press` | Overhead and high-incline dumbbell presses |
| 18 | `dumbbell-fly` | Dumbbell flies |
| 19 | `low-incline-dumbbell-fly` | Dumbbell flies |
| 20 | `45-deg-incline-dumbbell-fly` | Dumbbell flies |
| 21 | `lying-cable-fly` | Bench cable flies |
| 22 | `incline-cable-fly` | Bench cable flies |
| 23 | `barbell-pullover` | Pullovers |
| 24 | `ez-bar-pullover` | Pullovers |
| 25 | `dumbbell-pullover` | Pullovers |
| 26 | `plate-pullover` | Pullovers |
| 27 | `seated-dumbbell-front-raise` | Seated upright raises and shrug |
| 28 | `seated-dumbbell-lateral-raise` | Seated upright raises and shrug |
| 29 | `seated-bent-arm-dumbbell-lateral-raise` | Seated upright raises and shrug |
| 30 | `seated-super-rom-dumbbell-lateral-raise` | Seated upright raises and shrug |
| 31 | `seated-dumbbell-shrug` | Seated upright raises and shrug |
| 32 | `incline-dumbbell-front-raise` | Supine incline raises |
| 33 | `facing-up-incline-dumbbell-lateral-raise` | Supine incline raises |
| 34 | `facing-up-incline-dumbbell-y-raise` | Supine incline raises |
| 35 | `chest-supported-dumbbell-row-elbows-in` | Chest-supported rows |
| 36 | `chest-supported-dumbbell-high-row` | Chest-supported rows |
| 37 | `incline-chest-supported-barbell-row` | Chest-supported rows |
| 38 | `dumbbell-helms-row` | Chest-supported rows |
| 39 | `incline-dumbbell-i-raise` | Chest-supported prone raises and Kelso shrug |
| 40 | `chest-supported-dumbbell-y-raise` | Chest-supported prone raises and Kelso shrug |
| 41 | `incline-dumbbell-t-raise` | Chest-supported prone raises and Kelso shrug |
| 42 | `incline-chest-supported-dumbbell-lateral-raise` | Chest-supported prone raises and Kelso shrug |
| 43 | `incline-chest-supported-dumbbell-rear-delt-fly` | Chest-supported prone raises and Kelso shrug |
| 44 | `dumbbell-kelso-shrug` | Chest-supported prone raises and Kelso shrug |
| 45 | `barbell-seal-row` | Seal rows |
| 46 | `underhand-grip-barbell-seal-row` | Seal rows |
| 47 | `single-arm-dumbbell-row-elbow-out` | Bench-supported one-arm rows |
| 48 | `single-arm-kettlebell-row-elbow-in` | Bench-supported one-arm rows |
| 49 | `single-arm-underhand-grip-dumbbell-row` | Bench-supported one-arm rows |
| 50 | `tripod-dumbbell-row-elbow-in` | Tripod rows |
| 51 | `tripod-dumbbell-row-elbow-out` | Tripod rows |
| 52 | `tripod-kettlebell-row-elbow-in` | Tripod rows |
| 53 | `tripod-kettlebell-row-elbow-out` | Tripod rows |
| 54 | `single-arm-dumbbell-cheat-row` | Tripod rows |
| 55 | `seated-neutral-grip-dumbbell-rear-delt-fly` | Seated bent-over rear delt flies |
| 56 | `seated-overhand-grip-dumbbell-rear-delt-fly` | Seated bent-over rear delt flies |
| 57 | `side-lying-low-incline-dumbbell-lateral-raise` | Single-arm lying delt raises |
| 58 | `lying-dumbbell-rear-delt-fly` | Single-arm lying delt raises |
| 59 | `decline-push-up` | Bench push-ups |
| 60 | `incline-push-up` | Bench push-ups |
| 61 | `incline-close-grip-push-up` | Bench push-ups |
