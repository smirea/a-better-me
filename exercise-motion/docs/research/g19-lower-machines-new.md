# New lower-body machines: calf raise, multi-hip, hip abductor/adductor, reverse hyper, nordic bench, split squat stand

The group holds 56 machine exercises for the calves and shins (18), the hip extensors (glute kickbacks, multi-hip, reverse hypers, hip thrust machines: 16), the hip abductors and adductors (18, including the multi-hip's), one hip-flexion and two hip-rotation reps on the multi-hip, and one assisted Nordic curl. None of the machines exists yet; the five canonical ids the catalog maps them to (`calf-raise-machine`, `multi-hip`, `hip-abductor-adductor`, `reverse-hyper`, `nordic-bench`) each stand for several physically different machines, 19 distinct models in all, of which three can be replaced by machines already in the library (`leg-press-45`, `seated-leg-press`, plus `plyo-box` under a new `prop-tib-bar`). No exercise in this group uses the split squat stand despite the group title. They fall into 15 families. What is hard: (1) almost every machine here moves a **pad pressed against a limb** (thigh, knee, shin, instep, pelvis, shoulders, sacrum) on a lever, and the engine can only make a lever follow a *hand* today (`handOnLever`, `leverLoad`, `hornLoad` all take a grasp); (2) the seated abduction/adduction reps move the thighs in the horizontal plane with the hips flexed 60 to 120°, where `hip.abd` alone does not describe "how far apart the knees are"; (3) five unilateral standing reps balance on one leg while a lever pushes the other; (4) the accentuated-eccentric calf raises need waypoints, which the engine supports but no spec has used yet; (5) four exercises have no catalog instructions (standing machine hip thrust, assisted Nordic curl, multi-hip internal and external rotation, plus the tib bar), and for the two multi-hip rotations no authoritative description exists.

Conventions: angles are the engine's (`src/body.ts`): `hip.flex` pelvis to femur, `ankle.dorsi` positive = dorsiflexion (shin toward the foot), negative = plantarflexion, `root.pitch` positive = leaning forward. Body numbers are the 1.78 m figure's: thigh 0.436 m, shank 0.438 m, sole 0.0735 m under the ankle, ball of the foot 0.14 m ahead of the ankle, heel 0.05 m behind it, hip joints 0.176 m apart, hip joint 0.948 m off the floor standing. A number marked **(fit)** is derived from that body and the machine photos, not from a published spec; a number marked **(unsourced)** is a judgment with no source.

## Sources

- **[Catalog]** The app's exercise catalog instructions, via `bun exercise-motion/scripts/exercise-brief.ts --concise <slug>`, and the reference frames in `app-ios/Assets/ExerciseImages/` (20 exercises have 2 to 3 frames) and `app-ios/Assets/EquipmentImages/` (one render per machine label). Every variant below follows these where they exist.
- **[Signorile 2002]** Signorile JF, Applegate B, Duque M, Cole N, Zink A. Selective recruitment of the triceps surae muscles with changes in knee angle. *J Strength Cond Res* 16(3):433–9. https://pubmed.ncbi.nlm.nih.gov/12173959/ — medial gastrocnemius works more than soleus with the knee straight; soleus emphasis rises as the knee bends.
- **[Hébert-Losier 2012]** Hébert-Losier K, Schneiders AG, García JA, Sullivan SJ, Simoneau GG. Influence of knee flexion angle and age on triceps surae muscle activity during heel raises. *J Strength Cond Res* 26(11):3124–33. https://pubmed.ncbi.nlm.nih.gov/22190157/ — whole triceps surae 23% MVIC at 0° knee flexion, 21% at 45°; the knee angle shifts emphasis only 4–5%.
- **[Kinoshita 2023]** Kinoshita M, Maeo S, et al. Triceps surae muscle hypertrophy is greater after standing versus seated calf-raise training. *Front Physiol* 14:1272106. https://www.frontiersin.org/articles/10.3389/fphys.2023.1272106/full — seated calf raises (knee 90°) grew the gastrocnemius 0.6–1.7% against 9–12% standing; soleus alike. Supports the catalog's "seated = soleus".
- **[Baumbach 2014]** Baumbach SF, et al. The influence of knee position on ankle dorsiflexion – a biometric study. *BMC Musculoskelet Disord* 15:246. https://pmc.ncbi.nlm.nih.gov/articles/PMC4118219/ — weight-bearing dorsiflexion 25° (22–28) with the knee straight, 39° (36–42) with it flexed 75°; non-weight-bearing 4° and 20°. Sets every calf rep's stretched end.
- **[Calf raise app norms 2025]** (already in `docs/form/hinges.md`) https://figshare.le.ac.uk/articles/journal_contribution/Normative_values_for_calf_muscle_strength-endurance_in_the_general_population_assessed_with_the_Calf_Raise_Application_A_large_international_cross-sectional_study/30209584 — median heel-raise height 9.3 cm from flat ground.
- **[Kassiano 2023]** (in `hinges.md`) https://pubmed.ncbi.nlm.nih.gov/37015016/ — gastrocnemius grows more from the stretched part of the range: why every machine calf rep here starts heels below the toes.
- **[Contreras 2015]** Contreras B, Vigotsky AD, Schoenfeld BJ, Beardsley C, Cronin J. A comparison of gluteus maximus, biceps femoris, and vastus lateralis EMG activity in the back squat and barbell hip thrust. *J Appl Biomech* 31(6):452–8. https://pubmed.ncbi.nlm.nih.gov/26214739/ — hip thrust at 10RM: lower gluteus maximus 86.8%, upper 69.5% MVIC, biceps femoris above the squat, vastus lateralis alike.
- **[Plotkin 2023]** Plotkin DL, Contreras B, et al. Hip thrust and back squat training elicit similar gluteus muscle hypertrophy. https://pmc.ncbi.nlm.nih.gov/articles/PMC10593473/ — the thrust's higher EMG did not give more glute growth; context only.
- **[Cuthbert 2021]** Cuthbert M, et al. Electromyographical differences between the hyperextension and reverse-hyperextension. *J Strength Cond Res*. https://www.pubmed.gov/34027916/ (repository: https://salford-repository.worktribe.com/output/1340069/electromyographical-differences-between-the-hyperextension-and-reverse-hyperextension) — reverse hyper: erector spinae, gluteus maximus and biceps femoris all work; the abstract reports higher peaks than the back extension (a preprint version reports no difference; treat order as "all three clearly work").
- **[Sci Rep 2026 abduction]** Higher hip flexion decreases tensor fascia latae activation and increases GMed:TFL ratio during seated abduction machine. *Scientific Reports*. https://www.nature.com/articles/s41598-026-69830-7 (preprint https://www.researchsquare.com/article/rs-8523653/v1) — plate-loaded seated abduction at 45°, 90° and 135° hip flexion: TFL falls and gluteus medius share rises as the hip flexes. Grounds the leaned-forward and reclined variants.
- **[Abductor machine 2022]** https://pubmed.ncbi.nlm.nih.gov/35500965/ — the hip abductor machine favoured gluteus medius over TFL more than the other abduction exercises compared.
- **[Hip abductor review, Reiman 2012]** Gluteus medius and maximus activation in rehabilitation exercises. https://pmc.ncbi.nlm.nih.gov/articles/PMC3418110 — upper gluteus maximus helps abduction; used for the "glutes" secondary.
- **[Iliopsoas review]** Systematic review of iliopsoas EMG in rehabilitation exercises. https://pmc.ncbi.nlm.nih.gov/articles/PMC4221557 — iliopsoas activity rises past 30–60° of hip flexion; rectus femoris works with it.
- **[NHE variations]** Nordic hamstring exercise variations (PMC). https://pmc.ncbi.nlm.nih.gov/articles/PMC6808554 — peak hamstring EMG at 65.4 ± 8.4° of knee flexion in the Nordic, marked drop by 45°; hip flexion shifts load; break point usually 40–60° from full extension.
- **[NHE metrics]** Agreement between methods and terminology used to assess the kinematics of the Nordic hamstring exercise. https://www.pubmed.gov/34459716/ — break-point angles reported on different references; kept hips extended as the standard.
- **[Hammer Strength Assisted Nordic Ham]** Life Fitness product pages. https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/assisted-nordic-ham and https://www.lifefitness.com.au/commercial/hammer-strength-plate-loaded-assisted-nordic-ham-pl-anh — counterbalanced: more plates = more assistance; dual knee pads put the knees at the pivot; only the upper-body pad adjusts; 196 × 136 × 147 cm.
- **[Nautilus Glute Drive]** Product sheet. https://cdn.shopify.com/s/files/1/0134/3275/0138/files/Nautilus_Plate_Loaded_Glute_Drive_NPL1131_Product_Sheet.pdf and https://shop.corehandf.com/products/nautilus-plate-loaded-glute-drive — 157.5 × 152.5 × 89 cm, 114 kg, plate-loaded, starts from the top on safety arms.
- **[Hammer Strength PL seated calf]** https://www.lifefitness.com.au/commercial/seated-calf-raise-plcalf and https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-seated-calf-raise — 124 × 84 × 112 cm, adjustable thigh pad, starting resistance 27 kg per arm.
- **[LF Signature PL standing calf]** https://www.performbetter.com/Signature-Series-Plate-Loaded-Standing-Calf-Raise/ — 161.5 × 137.5 × 173 cm (plate-loaded standing calf with shoulder yoke); **[Hammer Strength Select Standing Calf]** https://shop.lifefitness.com/products/hammer-strength-select-standing-calf — selectorized, 195 kg stack.
- **[LF Insignia hip abductor/adductor]** https://lifefitness.com/en-hk/catalog/strength-training/selectorized/insignia-series-hip-abductor-adductor — combo footprint 170 × 162 × 148 cm, 118–139 kg stack, work arm adjusts in 10 positions. **[LF Insignia sit/stand hip abductor]** https://www.lifefitness.com/en-us/catalog/strength-training/selectorized/insignia-series-sit-stand-hip-abductor — the standing/squatting abductor model.
- **[Cybex VR2 multi-hip]** https://fitnesssuperstore.com/Cybex-Classic-Multi-Hip-p/cybexcmh.htm — flip-up platform for height, thigh pad adjusts along the femur, starting positions every 15° through 240°, 114 × 117 × 152 cm. **[Proxomed / Panatta multi-hip]** https://keystonefitness.ca/product/panatta-monolith-multi-hip/ — rotation centre (or footplate) adjusts so the hub lines up with the hip.
- **[Rogue Westside Scout Hyper]** https://www.roguefitness.com/westside-scout-hyper and https://support.roguefitness.com/hc/en-us/articles/47307747704980-Product-Guide-Westside-Scout-Hyper — pad top 1.18 m (46.5 in), pad 70 × 55 cm, swing-arm limit 80 kg, two 13 cm weight posts.
- **[Hammer Strength PL tibia dorsi-flexion]** https://www.lifefitness.com.au/commercial/tibia-dorsi-flexion-pltib and https://shop.lifefitness.com/products/hammer-strength-plate-loaded-tibia-dorsi-flexion — 41 × 86 × 36 cm floor unit, angled foot platform lines the ankles up with the pivot, max three 5 kg plates per side. **[Titan tibia dorsi machine]** https://titan.fitness/products/titan-fitness-tibia-dorsi-calf-machine — 90 cm wide, 30 cm tall, heel plate pivots with the pad, 49 mm sleeve.
- **[Tib bar]** https://www.strengthlog.com/tibialis-raise/ and https://a1athlete.com/tibialis-raise/ — tib bar: seated on a bench with the feet hanging off, the bar's pads over the tops of the feet, a plate on the sleeve; raise the toes toward the shins for 15–25 reps.
- **[Standing hip thrust]** https://planfit.ai/en/exercise/standing-hip-thrust-machine, https://bootybuilder.com/?p=3841, https://titan.fitness/products/standing-hip-thrust-machine — pelvis against the machine's pad, hands on handles or a chest pad, plate- or stack-loaded; no step-by-step published.
- **[Hip rotation, cable]** ExRx seated cable hip external/internal rotation. https://exrx.net/WeightExercises/HipExternalRotator/CBSeatedHipExternalRotation and https://exrx.net/WeightExercises/HipAbductor/CBSeatedHipInternalRotation — knee held at 90° while the hip turns; the only usable description of loaded hip rotation found. No source describes rotation on a multi-hip.
- **[Distefano 2009]** Distefano LJ, Blackburn JT, Marshall SW, Padua DA. Gluteal muscle activation during common therapeutic exercises. *J Orthop Sports Phys Ther* 39(7):532–40. https://www.jospt.org/doi/pdf/10.2519/jospt.2009.2796 — side-lying hip abduction: gluteus medius 81% MVIC, gluteus maximus 39%; the frontal-plane abduction ranking used for the multi-hip abduction.
- **[ACSM 2009; Schoenfeld 2015]** (in `docs/form/machines.md`) https://pubmed.ncbi.nlm.nih.gov/19204579/, https://pubmed.ncbi.nlm.nih.gov/25601394/ — 1–2 s lifting and lowering; the shared `hypertrophyTempo`.

No web tool failed; machine dimensions not on a spec sheet are derived from the lifter's body and marked (fit).

## Equipment

### What the five missing ids stand for

The catalog's labels collapse to five canonical ids (`src/machines/equipment-map.ts` lines 151–163), but each id covers machines a lifter uses in a different posture. Building one GLB per id cannot work. Recommended split (new ids are suggestions; `equipment-map.ts` rules would need to route each label):

| Canonical id today | Model to build (suggested id) | Catalog labels | Exercises |
|---|---|---|---|
| `calf-raise-machine` | `standing-calf` (shoulder yoke on a lever, toe block; stack, with a plate-horn variant) | Standing pin-loaded calf raise; Standing plate-loaded calf raise | 6 |
| | `donkey-calf` (forearm pad + handles, sacrum pad on a lever, toe block) | Pin-loaded / Plate-loaded donkey calf raise | 2 |
| | `seated-calf` (seat, thigh pad on a lever, toe block) | Seated pin-loaded / plate-loaded calf raise | 4 |
| | **reuse `seated-leg-press`** (sled = moving footplate) | Horizontal calf extension | 2 |
| | **reuse `leg-press-45`** | Incline plate-loaded calf press (catalog alternative: seated hack squat) | 1 |
| | `tib-machine` (floor unit: pivoting footplate + instep pad + plate sleeves), on `adjustable-bench` | Tibialis dorsiflexion machine | 2 |
| | `prop-tib-bar` (new prop) on `plyo-box` | Tib bar trainer and weight plates | 1 |
| `multi-hip` | `multi-hip` (rotary hub at hip height, roller arm, platform) | Multi-hip machine | 7 |
| | `kickback-standing` (chest pad + foot bar on a lever) | Standing pin-loaded / plate-loaded glute kickback | 2 |
| | `kickback-kneeling` (knee pad, torso pad, forearm pads, foot plate on a lever) | Kneeling pin-loaded / plate-loaded glute kickback | 2 |
| | `hip-thrust-machine` (seat, short upper-back pad, hip pad on a lever, footplate) | Pin-loaded hip thrust; Plate-loaded hip thrust (starting from the bottom) | 4 |
| | `glute-drive` (long back pad, hip pad on plate-loaded arms, safety arms) | Plate-loaded hip thrust (starting from the top) | 2 |
| | `standing-hip-thrust` (pelvis pad on a lever, tall handles) | Standing hip thrust machine | 1 |
| `hip-abductor-adductor` | `hip-abductor-adductor` (seated combo: seat, adjustable backrest, footrests, swivelling knee pads) | Pin-/plate-loaded hip abductor/adductor combo; Seated pin-/plate-loaded hip abductor or adductor | 10 |
| | `standing-hip-abductor` (two footplates, knee pads, tall handles) | Standing pin-loaded / plate-loaded hip abductor | 4 |
| | `hip-abductor-3d` (seat, reclinable back, lower-leg pads on tilted axes) | 3D hip abductor | 2 |
| `reverse-hyper` | `reverse-hyper` with two leg-load nodes: a free pendulum with a strap, and a roller on a lever | Center pendulum / Pin-loaded / Side-plate-loaded reverse hyperextension | 3 |
| `nordic-bench` | `assisted-nordic` (kneeling pad, ankle rollers, counterweighted chest-pad lever) | Assisted Nordic hamstring curl machine | 1 |

Pin-loaded and plate-loaded twins of one machine share the lifter's geometry exactly; only where the weight sits differs. Build the pin-loaded GLB first and either give the plate-loaded twin its own GLB from the same Blender script (a horn on the lever instead of a stack) or, for a first pass, reuse the pin model and load it with `hornLoad`-style moments; say so in the spec.

### Engine gaps shared by most of these machines

1. **A lever that follows a pad pressed on a limb.** `handOnLever` (`src/levers.ts`) reads an arm's angle from a grasp; `leverLoad` and `hornLoad` build a `LoadAttachment` from a grasp. Every machine here except the tib bar moves a pad on a lever against a thigh, knee, shin, instep, pelvis, sacrum or the shoulders. `LoadAttachment.lever` already takes any `anchor`; what is missing is (a) a `padOnLever(body, anchor, pivot, bindPad, padRadius)` that turns the arm to keep the pad's surface on a body anchor (or the lever angle as an `extra`, as the leg-press sled does), and (b) `leverLoad`/`hornLoad` overloads that take an anchor and `grip: "rest"` instead of a grasp. Recommended: generalise both to an anchor; a pad contact is a `required` contact with `part: "<machine>.<pad>"` riding the node through `carried()`.
2. **Anchors on the distal thigh.** Pads sit 4–8 cm above the knee joint, on the side (abduction pads, multi-hip abduction/adduction roller), the front (seated calf thigh pad, multi-hip flexion roller) and the back (multi-hip extension roller). Today `thighOuter/Inner/Front/Back` sit 0.22–0.24 m down the femur, mid-thigh. Add `kneeOuter/kneeInner` and `thighFrontLow/thighBackLow` about 0.38 m down the femur (0.056 m above the knee joint), on the thigh capsule's surface.
3. **Waypoints.** `WaypointSpec` exists (`src/exercise.ts:199`) but no spec in `src/exercises/` uses it; the two accentuated-eccentric calf raises are its first users.
4. **An assisting load.** The assisted Nordic's logged weight *helps* the lifter (more plates = easier). A lever load whose `axis` sign pushes the chest up expresses the force, but QA's overload and the catalog's load semantics treat the number as resistance: see the Nordic family.
5. **Momentum.** The center-pendulum reverse hyper is meant to swing; the engine's quasi-static muscle solve has no pendulum inertia. Depict it as a controlled rep (the catalog allows "a very strict technique").
6. **A prop carried by the feet** (`prop-tib-bar`): `propState` can place it from `forefootTop_L/R` like a squat bar from the traps; no grasp is involved, so no API is missing, only the prop.

### New models: dimensions, moving parts, where the lifter is

Machine frame: floor y = 0, centred on x = 0, the lifter at the primary station faces +Z (his left +X), as `docs/machine-catalog.md` requires.

**`standing-calf`.** Selectorized (Hammer Strength Select Standing Calf: 195 kg stack) and plate-loaded (LF Signature PL standing calf: 1.62 × 1.38 × 1.73 m) versions. Parts: a toe block 0.60 m wide × 0.25 m deep, top at y = 0.12 m (fit: the stretched bottom of a straight-knee raise at 22–25° of dorsiflexion drops the heel 0.065–0.080 m below the ball, and the block must clear it), its rear edge at z = 0 where the balls of the feet sit, heels hanging toward −Z. Shoulder yoke: two pads 0.26 × 0.11 m, 0.07 m thick, centres at x = ±0.14 over `shoulderTop_L/R`, underside at y = 1.52 m with the heels down (fit: the lifter's shoulder tops stand 1.46 m above his soles; on the block +0.12, minus the 0.057 m the body drops at 22° of dorsiflexion), adjustable 1.30–1.80 m. Handles: two vertical grips Ø 32 mm, 0.14 m long, at x = ±0.27, 0.08 m in front of the shoulders, centred 0.05 m above the yoke underside. Moving part: `lever` carrying the yoke, axle along X. Pin model: axle at (0, 1.62, +0.60) on the front column, yoke 0.60 m behind it; stack (`stack` node) in front at z ≈ 0.75, rising with the lever 1:1 at the yoke. Plate model: axle behind the lifter at (0, 1.50, −0.55), yoke 0.55 m forward of it, horns (Ø 50 mm, 0.25 m loadable) at x = ±0.45 at the lever's front end, z ≈ +0.40, ~0.95 m from the axle, so the plates hang in front of the lifter's face (reference frames `1ac5c6f170d88080883cf1815a7949f5_b/c`). The rep's 0.12–0.15 m rise turns the lever 11–14°. The plate-loaded Hammer platform is a wedge rising toward the heels by ~10° (unsourced, from the frames); a flat block is acceptable. Lifter: stands on the block facing +Z, balls of the feet on its rear edge, shoulders under the yoke, hands on the yoke's grips.

**`donkey-calf`.** Toe block as above (top 0.12 m, rear edge z = 0). Forearm pad: horizontal, 0.50 × 0.20 m, top at y = 0.80 m, its rear edge 0.55 m in front of the hip joints (fit: trunk horizontal at hip height ≈ 1.01 m, upper arms hanging 0.20–0.25 m to the pad); two vertical handles Ø 32 mm at x = ±0.20 at the pad's front edge. Hip/back pad: 0.40 × 0.20 m, on a lever, resting on `sacrum`/lower lumbar; underside at y ≈ 1.12 m with the heels down, height-adjustable 0.95–1.30 m; it rises 0.12–0.14 m. Pin model (Precor, frames `1a15c6f170d880caa8cfd43365a39d67`): stack tower behind the lifter, lever axle at about (0, 1.45, −0.75), pad 0.75 m in front of it. Plate model (frames `1ac5c6f170d880879ea9c5c546d4d270`): lever axle low at the front of the frame, (0, 0.55, +0.35), arm rising back to the pad and on up to a horn above and behind the hips at about (0, 1.6, −0.55). Lifter: feet on the block facing +Z, hips flexed ~90°, trunk horizontal, forearms on the forearm pad, hands on the handles, the pad on his sacrum.

**`seated-calf`.** Hammer PL seated calf 1.24 × 0.84 × 1.12 m. Seat 0.35 × 0.35 m, top at y = 0.56 m (fit: thigh horizontal with the shin vertical and the ball of the foot on a 0.12 m block puts the hip joint 0.645 m up). Toe block 0.50 × 0.20 m, top 0.12 m, its rear (seat-side) edge 0.14 m in front of the ankle line, i.e. at z = knee z + 0.14; heels hang toward the seat. Thigh pad: a roller pair Ø 0.10 m, 0.45 m wide, across both lower thighs 0.05–0.08 m behind the kneecaps; underside at y ≈ 0.71 m at the bottom of the rep (fit), adjustable 0.60–0.80 m; it rises 0.12–0.15 m. Lever (`lever` node, axle along X): plate model axle low in front, (0, 0.30, knee z + 0.45), arm back and up to the pad and on forward to a horn ahead of the knees at about knee height (frame `1a15c6f170d8804bb9b4c6edc0ac59be_a` shows the plate in front of the shins); pin model (equipment render `25d5c6f170d880b793cef90680f4df4c`): stack tower beside the seat, the pad on an arm from a rear axle. Handles: two short horizontal grips on the thigh pad's ends, x = ±0.28, and the stopper lever on the right. Lifter: seated facing +Z, knees ~90°, shins near vertical, balls of the feet on the block.

**`tib-machine`.** Hammer PL tibia dorsi-flexion: 0.86 m wide × 0.41 m deep × 0.36 m tall floor unit. Parts: a footplate 0.45 × 0.30 m whose axle along X sits at ankle height, y ≈ 0.17 m (the sole 0.10 m up on the plate plus 0.0735 m to the ankle; the platform is angled so the ankles line up with the pivot, per the manufacturer), the plate pivoting with the feet; an instep roller Ø 0.08 m, 0.40 m wide, over `forefootTop_L/R`, 0.10 m in front of the ankles, 0.07 m above the sole; plate sleeves Ø 50 mm × 0.18 m at x = ±0.45 on the rotating part, about 0.20 m in front of the axle (Titan: 49 mm sleeve). Moving node: `footplate` (rotation about X, about −40° to +25° from level). Plates up to 5 kg (catalog: larger plates hit the floor). Seat: `adjustable-bench` flat (seat top 0.45 m) behind the unit, its front edge about 0.45 m behind the ankle axle so the knees sit at ~80° (catalog: "a bit less than 90 degrees").

**`prop-tib-bar`.** A horizontal crossbar 0.40 m with two foam rollers Ø 0.06 m, 0.12 m long, one over each forefoot, and between them a stem running forward and down 0.25 m to a loading sleeve Ø 50 mm × 0.20 m with a collar; bar mass about 2.5 kg (unsourced). Its handle-equivalent is the roller axis, which rests on `forefootTop_L/R`. Used seated on `plyo-box` on its 0.61 m face, feet hanging so the plate clears the floor at full plantarflexion (soles about 0.18 m up with the thighs level).

**`multi-hip`.** Cybex VR2 multi-hip 1.14 × 1.17 × 1.52 m. Tower with the stack, 0.55 × 0.40 × 1.50 m, on the machine's −X side (the lifter's right at the primary station, since the unilateral reps here work the right side). Rotary hub on the tower's +X face: axle horizontal along X (pointing out of the tower face toward the lifter), centre at the working hip joint's height: hub y = platform top + 0.93 m (fit: hip joint 0.948 m above the sole, knees 5° bent). Standing platform 0.60 × 0.50 m, top at y = 0.15 m, height-adjustable by ±0.10 (Cybex: flip-up platform). Lever arm (`arm` node, rotates about the hub's axle) 0.30–0.45 m from the hub to a roller Ø 0.10 m, 0.30 m long, the roller's axis parallel to the hub axle; the start angle steps every 15° through 240° (Cybex). Stack (`stack`) rises with the arm's turn at a fixed rate (pin-loaded: constant moment). Handlebar: a U around the platform at y = 1.05 m, open on the lifter's back side. **Where the lifter stands depends on the movement**, because the hub axle must run through his working hip in the plane of motion: for flexion and extension he stands side-on to the tower facing +Z (the primary station), his left-right axis along the axle, the right hip joint on the axle line and the hub face 0.13–0.15 m outside it; for abduction and adduction the axle must run front to back through the working hip, so he turns a quarter turn: back to the tower, facing +X, for abduction (catalog: "facing away from the weight stack"), and facing the tower, facing −X, for adduction (catalog: "facing the weight stack"), the right hip joint on the axle line in both, 0.088 m off his midline. The platform must be wide enough for all three stations (0.60 × 0.60 m).

**`kickback-standing`.** Pin model (equipment render `19e5c6f170d880fba77bca5ee5eccb63`): tower in front; chest pad 0.30 × 0.40 m tilted 45° (top edge at y ≈ 1.25 m, adjustable along its slope ±0.15 m); handles beside it at y ≈ 1.15 m, x = ±0.25; a foot bar (Ø 0.05 m, 0.25 m wide, or a narrow bar set to one side) on a lever whose axle along X sits about 0.15 m below and 0.10 m behind the working hip joint at the side of the machine, the bar 0.70 m from the axle, swinging about 90° from under the hip to behind it (fit). Plate model (render `2905c6f170d88081bcbff94b66fef25e`): a horizontal pad at y ≈ 1.05 m for the forearms or trunk, a tall foot plate (0.25 × 0.35 m) on a lever with a horn, otherwise the same geometry. Lifter: stands facing +Z, stance foot flat, trunk leaning 30–50° onto the pad.

**`kickback-kneeling`.** Pin and plate (renders `2905c6f170d880bc9e8ce4b473f9f4cd`, `2905c6f170d88088bca4cbac466a8903`): knee pad 0.25 × 0.30 m at y ≈ 0.48 m for the non-working knee (left/right adjustable); torso pad 0.30 × 0.45 m sloping 10–20° up toward the head, top at y ≈ 0.95 m; forearm pads either side at y ≈ 0.95 m with vertical handles at their front ends; a foot plate 0.20 × 0.30 m on a lever whose axle along X sits at the working hip's height, 0.15 m to the outside, about 0.70 m from the plate, swinging about 120° (fit). The lever's start position is adjustable (catalog: start furthest forward).

**`hip-thrust-machine`.** Pin model (render `2935c6f170d88021a233ffed036154f3`) and Booty-Builder-type plate model (render `2935c6f170d880988f4adef8637e6add`). Seat 0.35 × 0.30 m, top at y = 0.33 m (adjustable 0.25–0.45); upper-back pad 0.45 × 0.25 m, its front (contact) edge at y = 0.58 m, 0.35–0.45 m behind the hip joints, adjustable fore-aft ±0.15 m (fit: with the pelvis on the seat the trunk rises ~35° to the lower shoulder blades, which puts the hip near 90° at the bottom, as the catalog asks, and the trunk near level at the top); footplate 0.55 × 0.45 m on the floor, inclined ~15° (toes up), its centre ~0.95 m in front of the back pad edge (fit: knees ~100° at the bottom, ~90° at the top); hip pad 0.40 × 0.15 m (or a belt) across the hip creases on a lever. Plate model: lever axle low at the foot end, (0, 0.30, +0.70), arm 0.65 m back to the hip pad, horns beside the hips. Pin model: axle at the stack tower beyond the footplate; stack rises with the arm. Hip-pad rise over the rep: 0.25–0.30 m (pelvis from seat to bridge).

**`glute-drive`.** Nautilus Glute Drive 1.575 × 1.525 × 0.89 m, 114 kg. Long back pad 0.40 × 0.80 m sloping up toward the head at ~20° (frames `2935c6f170d880e9a219eca5177ee822`), its low end at y ≈ 0.40 m under the sacrum, high end ≈ 0.65 m under the shoulder blades; hip pad 0.40 m wide on two lever arms whose axle sits low near the footplate; horns at x = ±0.70 at hip level; safety arms with handles at x = ±0.30, y ≈ 0.60 m; footplate inclined ~25°, 0.45 m wide. Lifter: lies back on the pad facing +Z, feet on the plate, the hip pad across his hip creases.

**`standing-hip-thrust`.** (Booty Builder / Titan standing hip thrust.) A pelvis pad 0.35 × 0.15 m at the hip crease's height when standing, y ≈ 0.92 m (fit), on a lever whose axle sits low in front (about y = 0.25 m, 0.35 m in front of the pad) so the pad swings back as the hips hinge; tall handles at y ≈ 1.20–1.50 m in front, x = ±0.25; a floor platform. Lifter stands facing the pad (+Z), the pad across the front of his hips.

**`hip-abductor-adductor`** (seated combo; LF Insignia 1.70 × 1.62 × 1.48 m, stack 118–139 kg). Seat 0.40 × 0.40 m, top at y = 0.48 m; backrest 0.35 × 0.55 m, angle adjustable from 10° (upright) to 35° reclined from vertical, and/or fore-aft 0.15 m (catalog mentions both kinds); two footrests 0.12 × 0.25 m at y ≈ 0.28 m, about 0.45 m in front of the hip joints, on the moving arms; two arms (`arm_L`, `arm_R`) turning about near-vertical axes at x = ±0.10, 0.10 m in front of the hip joints, under the thighs; on each a thigh/knee pad 0.12 × 0.20 m whose centre sits 0.36–0.40 m from the hip joint along the thigh, swivelling to face inward (abduction, pads on the outer knees) or outward (adduction, pads on the inner knees); arms from 0° (thighs straight ahead, pads ~0.20 m apart centre to centre) to 50° out each; start position adjustable in 10 steps (LF). Stack in front of the lifter (reference frames show the stack column ahead of the feet), elevated; side handles beside the seat at y ≈ 0.55 m, x = ±0.30.

**`standing-hip-abductor`** (LF Insignia sit/stand abductor; Hammer PL standing abductor). Two footplates 0.30 × 0.40 m at y = 0.25 m, centres x = ±0.15; two arms turning about horizontal axes along Z at about y = 0.30 m between the feet, x = ±0.05 (unsourced: from the equipment renders `34a5c6f170d880a09946fe774e6acf3c`, `34a5c6f170d8807f91f8eddea409aedb`), each carrying a knee pad 0.12 × 0.20 m on the outside of the knee at y = 0.55–0.80 m (adjustable); tall handles in front at x = ±0.25, y = 1.10–1.50 m. Lifter stands on the footplates facing +Z.

**`hip-abductor-3d`** (render `3c85c6f170d88019b3f6d3179a46d379`). Seat top y = 0.48 m, backrest adjustable from upright (10°) to reclined ~35°, lap belt, handles beside the seat; two arms carrying lower-leg pads (0.12 × 0.25 m) on the outer shin just below the knee, each arm turning about an axis tilted ~35° from vertical (top toward the lifter), so the pads swing out and down: from thighs together and level to ~40° out and ~15° down (unsourced; the catalog says "your legs will naturally descend"). Plate horns behind the seat.

**`reverse-hyper`.** Rogue Westside Scout Hyper: pad top y = 1.18 m, pad 0.70 m wide × 0.55 m deep; handles at the pad's front (+Z) edge, x = ±0.25, y ≈ 1.10 m. The lifter lies prone, head toward +Z, his ASIS at the pad's rear (−Z) edge, legs hanging off the back. Leg-load node, two variants: (a) **pendulum**: axle along X just under the pad's rear edge, (0, 1.05, −0.30), arm 0.80 m down to a strap or roller pair around the back of the lower legs 0.05–0.10 m above the ankles, plate posts on the arm; it swings freely (Rogue swing-arm limit 80 kg). (b) **roller lever** (pin- and side-plate-loaded, renders `2725c6f170d88049aa6bccdfef0f341f`, `2725c6f170d8800ea9b4ca6d54b70862`): axle along X on the prone hip joints' line, y ≈ 1.25–1.27 m (pad top 1.18 + 0.07–0.09 m to the hip joint, fit), 0.05–0.10 m behind the pad's rear edge, a roller Ø 0.10 m, 0.40 m wide, 0.80 m from it (adjustable along the arm ±0.10 m, catalog: "slightly above your heels"), the pin model's cam driving a stack beside the frame, the plate model's horn on a side lever. Steps under the front for climbing on.

**`assisted-nordic`** (Hammer Strength Assisted Nordic Ham, 1.96 × 1.36 × 1.47 m). Dual knee pads 0.20 × 0.25 m at y ≈ 0.55 m (fit), x = ±0.11; ankle rollers Ø 0.08 m over the back of the lower legs 0.38 m behind the knees at the same height (shins level); upper-body pad 0.35 × 0.25 m against the chest on a lever whose axle along X is at the knees (manufacturer: "knees at the pivot point"), pad 0.55–0.65 m from the axle (the only adjustment); counterweight horns on the lever's opposite end below/behind the axle. Lifter kneels facing +Z, chest on the pad.

### Existing machines: the state each family needs

- **`seated-leg-press`** (horizontal calf extension): lifter on its seat and back pad as for a leg press; balls of the feet 0.02–0.03 m above the footplate's **lower** edge so the heels hang off it; sled travel is the rep's extra, found near the far end of its 0.48 m rail with straight knees, moving 0.12–0.15 m along the rail (the ankles' 0.128–0.15 m rise). Check the plate's lower edge has nothing under it within 0.10 m of the heel (the heel drops 0.065–0.080 m below the ball at the stretch). If straight knees push the sled past its stop, this reuse fails and a dedicated pedal model is needed.
- **`leg-press-45`** (incline calf press): balls of the feet 0.02–0.03 m above the footplate's lower edge; sled extra near its upper range with knees at 0–8°; 0.12–0.15 m of travel along the 45° rails. Same caveat about the stop at 0.62 m.
- **`adjustable-bench`** flat (tib machine seat): seat top 0.45 m, behind the tib unit.
- **`plyo-box`** on its 0.61 m face (tib bar seat).

## Families

15 families. Shared by every family unless it says otherwise:

- **Tempo:** every spec here puts its start key at the working muscle's stretched end, so `hypertrophyTempo("toEnd")` unless a row says otherwise; where the catalog's first movement is the lowering (seated calf, hip thrust from the top, machine adduction), the loop is the same rep entered at another phase. `hypertrophyTempo` (`src/exercises/_tempo.ts`): lift 1.5 s, 0.4 s squeeze, lower 2 s, 0.3 s at the stretch, with the `controlled-lowering` check [ACSM 2009; Schoenfeld 2015]. Every catalog entry here warns against bouncing or letting the weight "yank" or "swing" the limb, which that check covers. Where the start key is the stretched end, use `hypertrophyTempo("toEnd")` as `standing-dumbbell-calf-raise.ts` does.
- **Unilateral reps work the right side** (as `single-arm-dumbbell-row-elbow-in.ts` does), with `loadUnit: "perSide"`; bilateral reps log the machine's total (`loadUnit: "total"`).
- **Pin vs plate:** a stack arm resists with a constant moment (`leverLoad`), plates with their moment about the axle (`hornLoad`) (`docs/decisions/exercise-motion.md`, "A lever load pushes along the handle's arc"). Default loads are what an 80 kg trained lifter would select for a controlled 10; plate figures count the plates only, not the lever's own starting resistance.
- **Ankle geometry** (from the body: ball 0.158 m from the ankle at 27.7° below it): from 22° of dorsiflexion to 38° of plantarflexion the ankle joint rises 0.128 m; from 30° to −38°, 0.150 m. The heel drops below the ball by 0.065 m at 20°, 0.080 m at 25°, 0.095 m at 30°, 0.109 m at 35°.

### Family: Standing machine calf raise (6 exercises; nearest: `standing-dumbbell-calf-raise.ts`)

**Movement.** Standing upright on `standing-calf`'s toe block (top 0.12 m), balls of both feet on its rear edge, feet hip width (ball centres x = ±0.10, toes out ~7°), shoulders under the yoke pads, hands on the yoke's vertical grips. Start (stretched bottom): `ankle.dorsi` +20 to +24 (weight-bearing straight-knee dorsiflexion is 25° on average [Baumbach 2014]; leave a few degrees), heels 0.065–0.075 m below the block top; `knee.flex` 0–5; `hip.flex` −2 to +4; `lumbar.flex`, `thoracic.flex`, `neck.flex` 0 ± 5; `root.pitch` 0 ± 4. Arms: `shoulder.elev` 25–40, `shoulder.plane` 60–80, `shoulder.twist` 0–20, `elbow.flex` 110–130, `forearm.pron` 0 (vertical grips), `wrist.flex` 0 ± 10. End (top): `ankle.dorsi` −36 to −40; the rest unchanged. The ankle joints, hips and shoulders rise 0.12–0.13 m straight up, carrying the yoke; nothing else moves (catalog: "the rest of your body should remain stationary").
**Engine notes.** `support: { kind: "standing", contacts: [the balls of each foot as rest contacts, as in standing-dumbbell-calf-raise] }`; feet with `plantFootOnEdge` on the block's rear edge (surface y 0.12); `required` forefoot and toe contacts on `standing-calf.block`; `shoulderTop_L/R` as required contacts on `standing-calf.yoke` (riding the `lever` node through `carried()`). Grasps: `machine.grasp(side, "handle_L/R")`, `style: "neutral"`, live on the lever. Loads: the yoke's push on `shoulderTop_L/R`, `share: 0.5` each, `grip: "rest"`, as a lever load about the yoke's axle (pin: constant moment, `leverLoad`-style; plate: `hornLoad`-style), both needing the anchor-based helpers (gap 1). Over the 11–14° the lever turns, a fixed downward `direction: [0, -1, 0]` is within 7° of the arc and is an acceptable first pass. The lever's angle: an `extra`, or `padOnLever` from `shoulderTop`. Two-key rep. `effort: true`, with knees, hips and trunk held by `angleWithin` as in the dumbbell calf raise. If the upper trapezius flags as the lead muscle (the yoke presses the shoulder girdle down and least effort may hold it up with the traps), list the shoulder girdle in `support.passive` the way the bench press does for the blades.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Upright under the yoke | "Straighten your knees to stand fully upright": knees ≤ 6° every frame; hips −4 to +6°; trunk tilt ≤ 8° | Catalog |
| Stretched bottom | "lower your heels as far as you can below the balls of your feet": `ankle.dorsi` ≥ +18 at the start; heels ≥ 0.055 m below the block top | Catalog; Baumbach 2014 (25° mean) |
| Full raise | "raise your heels fully upward ... as high upward as your ankle mobility permits": plantarflexion ≥ 34° at the top | Catalog; `hinges.md` (39° on the floor) |
| Body rise | ankle joints rise ≥ 0.11 m bottom to top | ankle geometry above |
| Balls on the block | "keep the balls of your feet firmly planted": forefoot and toe contacts within 0.015 m of the block every frame, no sliding | Catalog |
| Still body | "the rest of your body should remain stationary": hip and knee angles each change ≤ 5° across the rep | Catalog |
| Shoulders on the yoke | `shoulderTop_L/R` within 0.02 m of the pads every frame | Catalog ("shoulders snugly resting under the shoulder pads") |
| Tempo | no bounce; lowering ≥ 1.5 s, optional pause at the stretch | Catalog ("avoid quickly dropping down ... bounce"; "optionally briefly pause"); ACSM 2009 |

**Muscles.** Catalog primary: calves (medial and lateral gastrocnemius, soleus); no secondary. Measured: with the knee straight the medial gastrocnemius works more than the soleus [Signorile 2002]; the whole triceps surae runs ~23% MVIC in a bodyweight heel raise [Hébert-Losier 2012]. Leads: gastrocnemius; clearly works: soleus; quiet: quadriceps and hamstrings (knees locked), tibialis anterior (works only to stop the bottom). The hands on the grips should carry almost nothing.
**Clipping and realism risks.** Yoke pads against the side of the neck and the ears: pads centred 0.14 m out leave ~0.06 m to the neck, keep it. The heel and Achilles against the block's rear edge at the stretch: the ball must sit on the edge, not 0.03 m in, or the heel swings into the block face. Hands and the yoke pads (fingers wrapped round grips mounted 0.08 m ahead of the shoulders). Pin model: the stack column in front of the toes (z ≈ 0.75, clear). Plate model: horns and plates in front of the face (~0.4 m ahead; clear). Single-leg: the free foot hooked behind the working calf (frames `1a15c6f170d8803aa8bffc5a0dae7406_b/c`) touches `shinBack_R` with its `instep_L`; hold it with a `keepApart`-style minimum so it rests on, not in, the calf.
**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| standing-machine-calf-raise | base, pin model | 100 kg total | `hypertrophyTempo("toEnd")`, 0.5 s at the stretch | — | — |
| standing-plate-loaded-machine-calf-raise | plate model, `hornLoad` | 80 kg total | as base | — | Hammer's platform is a ~10° wedge (frames); flat block acceptable |
| standing-single-leg-machine-calf-raise | right foot only, ball centred at x = −0.05 (under the body); `support.feet: ["R"]` | 50 kg perSide | as base | right works; left knee 70–90°, hip 0–10°, left instep resting behind the right calf | Catalog setup says "knees slightly bent" before standing up; the rep itself is knee straight |
| standing-single-leg-plate-loaded-machine-calf-raise | as above on the plate model | 40 kg perSide | as base | as above | as above |
| standing-accentuated-eccentric-machine-calf-raise | pin model; **waypoints**: W0 both feet bottom (+22°); W1 both feet top (−38°), 1.5 s; W2 left knee bends 50–70°, left foot lifts 0.05 m off the block, 0.4 s; W3 right heel lowers to +22° on one foot, 3 s; W4 hold 0.5 s; W5 left foot back on the block = W0, 0.5 s | 60 kg total | raise 1.5 s on two feet, lower 3 s on one | right lowers; left lifts for the lowering only | Catalog alternates the lowering side every rep; a one-side loop is the catalog's own alternative ("perform the lowering phase of every rep with your opposite side"); alternating needs a 10-waypoint, two-rep loop. Laterality says unilateral, but the logged weight is the stack: `total` |
| standing-accentuated-eccentric-plate-loaded-machine-calf-raise | as above on the plate model | 50 kg total | as above | as above | as above |

**Camera.** Side (from the lifter's right, azimuth −90°), 5° up: the ankle's range and the heel's drop below the block only read in profile; the yoke and grips stay above the frame's centre.

### Family: Donkey calf raise (2 exercises; nearest: `standing-dumbbell-calf-raise.ts` for the ankle, none for the posture)

**Movement.** Balls of both feet on `donkey-calf`'s block (top 0.12 m), hip width; trunk bent forward at the hips to about horizontal, forearms on the forearm pad, hands on its vertical handles, the hip pad on the sacrum. Start: `ankle.dorsi` +18 to +22 (straight knee; the hamstrings at 90° of hip flexion are not in the way of the ankle); `knee.flex` 3–10 ("extension or a slight bend"); `hip.flex` 85–95; `root.pitch` +80 to +90; `lumbar.flex` 0 to +8; `thoracic.flex` 0 to +10; `neck.flex` −20 to 0 (face forward-down); `shoulder.elev` 70–90, `shoulder.plane` 90, `elbow.flex` 80–100, `forearm.pron` 0. End: `ankle.dorsi` −34 to −38; everything else unchanged. The hips and the pad rise 0.12–0.13 m; the trunk stays level.
**Engine notes.** `support: { kind: "standing", contacts: [balls of both feet, forearms (forearmMid, elbowTip) resting on the pad with normal up] }`; the forearms carry part of the trunk, which least effort will use. `required`: forefoot/toe on the block, `sacrum` on `donkey-calf.hip_pad` (riding the lever), `forearmMid_L/R` on the forearm pad. Grasps: handles, neutral. Load: the pad's push on `sacrum` (and a little on the lower lumbar), `share: 1`, about the lever's axle (gap 1); a fixed downward `direction` is within 8° of the arc. Two-key rep.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Hinged trunk | "your torso flexed forward at your hips": trunk 75–95° from vertical every frame; lumbar flexion ≤ 10° | Catalog |
| Knees | "Maintain your knees in a position of extension or a slight bend": 0–12° every frame | Catalog |
| Pad on the back | "your lower back should be snugly resting under the back pad": sacrum within 0.02 m of the pad every frame | Catalog |
| Stretch | heels "as far as you can": `ankle.dorsi` ≥ +16 at the start | Catalog; Baumbach 2014 |
| Raise | plantarflexion ≥ 32° at the top; ankles rise ≥ 0.10 m | Catalog |
| Feet | "front halves of your feet on top of the foot plate": forefoot/toe contacts every frame | Catalog |

**Muscles.** As the standing family (catalog: gastrocnemius both heads, soleus). Straight knee: gastrocnemius leads [Signorile 2002]. Hamstrings are stretched but should not work hard; the erectors hold the hinged trunk lightly with the forearms on the pad.
**Clipping and realism risks.** Hip pad against the buttocks' slope instead of the sacrum (place it 0.05–0.10 m above `pelvisBottom` along the back). Forearm pad against the elbows and the belly (the belly hangs above the pad's rear edge, 0.55 m ahead of the hips). Face against the handles. Thighs against the hip pad's lever (the pin model's lever comes from behind). Shins against the block's front face: none (the shins lean back over the heels at the stretch).
**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| pin-loaded-machine-donkey-calf-raise | pin model (stack behind, lever from behind) | 100 kg total | `hypertrophyTempo("toEnd")` | — | — |
| plate-loaded-machine-donkey-calf-raise | plate model (lever from a low front axle, horn above the hips) | 80 kg total | as base | — | — |

**Camera.** Side, azimuth −90°, 10° up.

### Family: Seated calf raise (4 exercises; nearest: none; `_bench.ts` for sitting)

**Movement.** Seated on `seated-calf`'s seat (top 0.56 m) facing +Z, trunk upright, balls of the feet on the block (top 0.12 m) under the knees, heels hanging toward the seat, the thigh pad across both lower thighs just behind the knees, hands on the pad's grips. The pad holds each knee over its ankle, so the shin stays near vertical and the ankle's turn lifts the knee: the thigh tilts about the hip. Start (catalog step 1 begins with the lowering; the stretched bottom is the rep's key end): `ankle.dorsi` +28 to +32 (weight-bearing dorsiflexion with the knee bent is 39° [Baumbach 2014]; the engine stops at 35); thigh 0–5° below level: `hip.flex` 85–90, `knee.flex` 85–90; `root.pitch` 0 ± 5; arms: `shoulder.elev` 15–30, `shoulder.plane` 70–90, `elbow.flex` 70–100, `forearm.pron` +60 to +80 (overhand on horizontal grips). End (top): `ankle.dorsi` −35 to −38; knees 0.14–0.15 m higher, thigh 14–19° above level: `hip.flex` and `knee.flex` each 104–109. Shins vertical within 8° throughout.
**Engine notes.** `support: { kind: "seated" }` with the balls of the feet as rest contacts on the block; `sitOnSeat` at the seat; `required` forefoot/toe on `seated-calf.block` and the new `thighFrontLow_L/R` (gap 2) on `seated-calf.thigh_pad`, riding the lever. Grasps on the pad's grips, live on the lever. Load: the pad's push on `thighFrontLow_L/R`, `share: 0.5` each, `grip: "rest"`, about the lever axle (pin constant moment; plate `hornLoad` with the horn ahead of the knees). Lever angle: an extra or `padOnLever`. Two-key rep. With the knee near 90° the gastrocnemius is slack, so the soleus must lead: if QA puts the gastrocnemius at the top, check the knee angle before anything else.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Pad over the lower thighs | "fit the lowest portions of your thighs just underneath it": pad contact 0.04–0.10 m above the knee joint, gap ≤ 0.02 m every frame | Catalog |
| Stretch | "lower your heels as far as you can ... heels lower than the balls of their feet": `ankle.dorsi` ≥ +25 at the bottom; heel ≥ 0.07 m below the ball | Catalog; Baumbach 2014 |
| Top | "At the top, your heels should be higher than the balls of your feet": plantarflexion ≥ 32°, heel ≥ 0.10 m above the ball | Catalog |
| Feet | "keep the front halves of your feet on top of the foot plate": forefoot/toe contacts every frame | Catalog |
| Upright trunk | trunk ≤ 10° from vertical, still (≤ 4° change) | Catalog (implicit: seated, hands on the pad); unsourced number |
| Tempo | controlled lowering, no bounce | Catalog step 1 ("In a controlled manner") |

**Muscles.** Catalog primary: soleus only. Measured: knee flexion shifts the triceps surae toward the soleus [Signorile 2002], though the shift in activity is only 4–5% [Hébert-Losier 2012: 21% MVIC at 45° knee flexion]; seated training grew the gastrocnemius almost not at all [Kinoshita 2023]. Leads: soleus; clearly works: gastrocnemius at a lower level (add it to `src/measured.ts` as "clearly works" so QA doesn't flag the model's gastrocnemius share as a mismatch). Quiet: quadriceps, hamstrings, hip muscles (the pad holds the thigh).
**Clipping and realism risks.** The pad on the kneecaps (keep its contact ≥ 0.04 m above the knee joint). The heels and the seat's front or the frame under the block at the stretch (heel 0.09 m below the ball). Hands on the pad's ends vs. the knees. Single-leg: the free (left) thigh under the pad's left half, which rides 0.10–0.15 m above it once the left foot is on the floor: keep the gap.
**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| seated-pin-loaded-machine-calf-raise | pin model | 60 kg total | `hypertrophyTempo("toEnd")` | — | — |
| seated-plate-loaded-machine-calf-raise | plate model, `hornLoad` | 60 kg total (plates) | as base | — | Frames `1a15c6f170d8804bb9b4c6edc0ac59be` show it |
| seated-single-leg-pin-loaded-machine-calf-raise | right foot on the block at x = −0.06; pad on the right thigh only | 30 kg perSide | as base | right works; left foot flat on the floor (y = 0) 0.10–0.15 m left of the block, left knee 80–95° | — |
| seated-single-leg-plate-loaded-machine-calf-raise | as above, plate model | 30 kg perSide | as base | as above | Frames `1a15c6f170d8800aa40be599172ecbfc` |

**Camera.** Side from the right (azimuth −90°), 8° up, or front three-quarter (−40°) if the lever's arm hides the ankle in profile.

### Family: Straight-knee calf press (3 exercises; nearest: `pin-loaded-leg-press.ts`, `45-deg-leg-press.ts`)

**Movement.** Seated or reclined against the back pad, knees straight, balls of the feet on the lower edge of a footplate that moves away along its rails as the ankles plantarflex ("in a manner similar to stepping on a car's gas pedal"); hands on the seat handles. Start (stretch): `ankle.dorsi` +18 to +24 ("letting your heels move slightly forward to stretch your calves"), `knee.flex` 2–8 (straight, never hyperextended), `hip.flex` as the machine sets it: `seated-leg-press` ~80–95 with its back pad, `leg-press-45` ~75–90. End: `ankle.dorsi` −34 to −38, hips and knees unchanged; the footplate moves 0.12–0.15 m along the rail.
**Engine notes.** Copy the leg-press specs' support and plate contact: the balls (`ballIn`, `ballOut`, `forefoot`, `toe`) rest on the footplate with the rail's `normal` and `share: 0.5` each; sled travel as one extra (the leg-press pattern, `extraStart` near the far end). Feet with `plantFootOnToeBreak` or `plantFootOnEdge` on the plate, with `carry: carried(m.carrier("sled")!, ctx.live)`. Grasps on the seat handles. Hold knees 0–8° and hips steady with `angleWithin`; the ankle is the only free joint. Two-key rep. Before anything else, check with `--explain` that the sled with straight knees sits inside its travel (seated leg press 0–0.48 m, 45° 0–0.62 m) with ≥ 0.15 m to spare; if not, this reuse fails (see Equipment).
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Knees | "your knees should either be straight or very slightly bent" ... "Avoid letting your knees bend": ≤ 8° every frame | Catalog |
| Only the ankles | "movement occurs exclusively at your ankles without any knee or hip motion": knee and hip each change ≤ 4° | Catalog |
| Back on the pad | "Sit down with your back in full contact with the backrest": back-pad contact every frame; lumbar near neutral (≤ 10° flexion) | Catalog |
| Stretch | heels "hanging off the platform", ankles "through the full range of motion": `ankle.dorsi` ≥ +16 at the start | Catalog; Baumbach 2014 |
| Push | "press the platform fully away": plantarflexion ≥ 32° | Catalog |
| Balls on the plate | balls within 0.03 m of the plate's lower edge every frame (feet "sliding down" is the catalog's named fault) | Catalog |

**Muscles.** Catalog primary: gastrocnemius (both heads), soleus. Straight knees: gastrocnemius leads [Signorile 2002]; soleus clearly works; quadriceps hold the knees straight isometrically at a low level (the leg press's pad push runs through a near-straight knee); hamstrings quiet.
**Clipping and realism risks.** Heels against the footplate frame below the plate's lower edge at the stretch (heel 0.065–0.08 m below the ball). Toes and the plate: the toes lie on the plate while the sole turns about the ball, so the `toes.ext` joint does the bending, not the plate. Knees locking past 0 at the top (the engine can't hyperextend; fine). Single-leg: the free left foot on the floor beside the seat must clear the rails and stack (`seated-leg-press`'s stack stands on the lifter's left, so put the free foot inside, at x ≈ +0.15).
**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| horizontal-machine-calf-extension | `seated-leg-press`, hip width to shoulder width (ball centres x = ±0.13) | 80 kg total | `hypertrophyTempo("toEnd")` | — | Catalog describes a pivoting pedal or a moving seat; a translating sled is neither but moves the foot the same way. A dedicated pedal model (LF Insignia calf extension) is the faithful option |
| horizontal-single-leg-machine-calf-extension | right foot only at x = −0.06 | 40 kg perSide | as base | right works; left foot flat on the floor, knee 80–95° | Catalog: "hip-width stance" before lifting one foot |
| incline-plate-loaded-machine-calf-press | `leg-press-45`, ball centres x = ±0.13; the sled moves, the lifter stays | 80 kg total (plates) | as base | — | Catalog's machine is an incline calf press or a seated (linear) hack squat where the lifter "push[es] yourself away from the platform"; `leg-press-45` moves the plate instead (same relative motion). The catalog doesn't name the leg press |

**Camera.** Side from the right, 10° up, zoomed on the feet and the plate (`target` at the ankles), since the knees and hips don't move.

### Family: Tibialis raise (3 exercises; nearest: none; `_bench.ts` for sitting)

**Movement.** Seated, trunk upright, hands resting on the seat beside the hips or on the thighs, the feet loaded over the tops of the forefeet. **Machine** (`tib-machine` + flat `adjustable-bench`): thighs about level, `hip.flex` 85–95, `knee.flex` 75–85 ("a bit less than 90 degrees"), soles on the pivoting footplate, ankles on its axle, the instep roller over `forefootTop`. **Tib bar** (`prop-tib-bar` + `plyo-box` 0.61 m): thighs level, `knee.flex` 85–95, feet hanging free, the bar's rollers over `forefootTop`, the plate hanging forward and down from the sleeve. Start (stretch: "allow the machine's resistance to fully point your toes down"): `ankle.dorsi` −35 to −40. End: `ankle.dorsi` +12 to +18 (non-weight-bearing dorsiflexion with the knee bent is ~20° [Baumbach 2014]; catalog: "balls of their feet and toes at least slightly higher than the bottom of their heels"). Only the ankles move.
**Engine notes.** Machine: `support: { kind: "seated" }`, `sitOnSeat`; soles rest on the footplate and ride its node (`carried`); required contacts: soles on `tib-machine.footplate`, `forefootTop_L/R` on `tib-machine.roller`. Load: the roller's push on `forefootTop_L/R`, `share: 0.5` each, `grip: "rest"`, a lever load about the footplate's axle (plates: `hornLoad`-style, the plates on sleeves ~0.20 m in front of the axle; gap 1). Footplate angle: an extra or read from the foot (`padOnLever` from `heel`). Tib bar: `propState` places the bar from `forefootTop_L/R` (body-carried prop, gap 6); load: the bar and plate's weight. A `LoadAttachment` must sit on a body anchor, so put the weight at `forefootTop_L/R` (`share: 0.5` each) scaled by the plate's moment arm about the ankle over the forefoot's (≈ (0.12 + 0.20)/0.12 ≈ 2.7 at level; it changes with the angle, so this is an approximation), or add a load point on a body-carried prop to the engine. Free hands: `braceHandOnSurface` on the seat with `grips: "flat-floor"`, or relaxed on the thighs. Two-key rep.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Stretch | "fully point your toes down": plantarflexion ≥ 30° at the start; toes lower than the heels | Catalog |
| Top | "balls of their feet and toes at least slightly higher than the bottom of their heels": `toe` anchor ≥ 0.01 m above `heel` at the end; `ankle.dorsi` ≥ +10 | Catalog |
| Feet on the plate | "keep the soles of your feet against the foot platform while the tops of your feet are against the foot pad": sole and instep contacts every frame | Catalog |
| Ankles on the pivot | ankle joint within 0.03 m of the footplate axle every frame | Catalog ("ankles aligned with the machine's pivot points"); Hammer Strength |
| Body still | "the rest of your body should remain stationary": hip and knee change ≤ 3°, trunk still | Catalog |
| Knee angle | "a bit less than 90 degrees": 75–88° | Catalog |
| Tempo | controlled lowering ("avoid letting the weight abruptly yank your feet down") | Catalog |

**Muscles.** Catalog primary: tibialis anterior, extensor digitorum longus, extensor hallucis longus, peroneus tertius; no secondary. No electromyography of the machine or the tib bar was found. Leads: tibialis anterior; clearly works: toe extensors; quiet: calves (stretched antagonists), quadriceps, hips. The engine may not split the dorsiflexors finely; if it shows one "tibs" group, that is what the catalog lists.
**Clipping and realism risks.** Plates against the floor at full plantarflexion (catalog: use plates that do not touch the ground; 5 kg plates, radius ~0.11 m, sleeve 0.15 m up). The tib bar's stem against the shins at full dorsiflexion and its plate against the box's front face. The instep roller against the toes (keep it on `forefootTop`, behind the toe break). The bench's front edge against the calves (knees at 80° put the calves just ahead of the bench).
**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| machine-tib-raise | `tib-machine`, feet hip width (ball centres x = ±0.10) | 10 kg total (plates) | `hypertrophyTempo("toEnd")` | — | — |
| single-leg-machine-tib-raise | right foot on the plate at x = −0.06 | 5 kg perSide | as base | right works; left foot flat on the floor beside the unit | Catalog's footplate/pad are two-foot wide; one foot centred off the middle is fine |
| tib-bar-tib-raise | `prop-tib-bar` with a 5 kg plate (`prop-plate-5`), seated on `plyo-box` (0.61 m) | 5 kg total (+ bar) | `hypertrophyTempo("toEnd")`, 15–25 reps is the common prescription | — | No catalog instructions; sources [Tib bar] seat the lifter on a bench with the feet hanging. A standing-against-a-wall version exists for bodyweight only |

**Camera.** Side from the right, 5° up, `target` at the ankles, zoom 1.4: the foot's turn is the whole rep.

### Family: Reverse hyperextension (3 exercises; nearest: none; the `back-extension-bench` and `ghd` machine models show prone-on-a-pad geometry)

**Movement.** Prone on the `reverse-hyper` pad (top 1.18 m), head toward +Z, the tops of the hip bones (ASIS) at the pad's rear edge so the thighs hang free, trunk horizontal, hands on the front handles with nearly straight elbows, the strap or roller on the back of the lower legs just above the heels. Trunk: `root.pitch` +88 to +92 (face down), `lumbar.flex` 0 to +5, `thoracic.flex` 0 to +10, `neck.flex` −10 to −25 (the neck extends relative to the trunk so the face looks at the floor ahead: "neck near a neutral position" for a prone body means the head in line with the trunk, `neck.flex` 0 ± 10; pick 0 ± 10 and check it). Arms: `shoulder.elev` 140–160 (overhead relative to the trunk, i.e. reaching forward), `elbow.flex` 5–20, `forearm.pron` 0 to +90 depending on the handle. Start (bottom, legs hanging): `hip.flex` 85–95 (legs vertical; the pendulum may carry them to ≤ 105, catalog: "once they move mildly forward beyond this point"), `knee.flex` 5–15, `ankle.dorsi` −10 to −25 (relaxed). End (top): `hip.flex` −10 to +5 (legs level with the trunk or just above), `knee.flex` 0–10, `lumbar.flex` −5 to −15 (the lumbar spine extends a little with the hips: catalog "some lower back motion ... should not fully arch at the top"). The feet travel an arc of radius ~0.95 m about the hip joint, rising ~0.95 m from under the hips to level with the pad; the trunk stays flat on the pad. The hip joint sits about 0.07–0.09 m above the pad top in the prone body (fit), so the lever axle in the roller-lever model belongs at y ≈ 1.25–1.27 m, not on the pad edge; align it to the hip joints' line (pin-loaded `reverse-hyper` hub along X through both hip joints, ±0.03 m).
**Engine notes.** `support: { kind: "supported", contacts: [belly, chestFront (and sternum) resting on the pad, normal up; required], passive: thoracic }`; `lumbar` left active because the rep moves it. The ASIS (`pelvisFront`) rests on the pad's rear edge: a required contact on `reverse-hyper.pad` at its edge. Grasps: `machine.grasp(side, "handle_L/R")`. Load: the strap/roller's push on `shinBack_L/R` (0.34 m down the shank, "slightly above the heels") `share: 0.5` each, `grip: "rest"`, as a lever about the arm's axle (gap 1); the roller sits behind the calves and pushes them toward the floor as they rise. Pendulum: plates hang on the arm, so the moment is `hornLoad`-like (it grows with the arm's angle from vertical: zero at the bottom, maximal at the top); roller lever with a stack: constant moment (cam); side-plate: `hornLoad` about its side lever. Arm angle as an extra or via `padOnLever` from `shinBack`. Two-key rep. The pendulum's swing (gap 5): depict the strict variant the catalog allows. Bottom check: hips must not pass 105°, so the pendulum does not "yank your legs any further forward".
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Hips at the pad edge | "Position the top of your hip bones just on the edge of the pad": `pelvisFront` within 0.04 m behind the pad's rear edge; thighs clear of the pad | Catalog |
| Torso on the pad | "keep your torso fully in contact with the pad": chest/belly contact every frame; trunk pitch changes ≤ 4° | Catalog |
| Neck neutral | `neck.flex` within ±12 of the trunk | Catalog; `checkNeutralNeck` |
| Range | "legs are close to pointing straight down" at the bottom: `hip.flex` 80–105; top `hip.flex` ≤ +5 | Catalog |
| Lumbar | "your lower back should not fully arch at the top or excessively round at the bottom": lumbar extension at the top ≤ 15°, lumbar flexion at the bottom ≤ 10° | Catalog; unsourced numbers |
| Straps snug | strap/roller within 0.02 m of `shinBack_L/R` every frame | Catalog ("Keep the strap snugly against your lower legs") |
| Elbows | "hold with mostly straight elbows": `elbow.flex` ≤ 25 | Catalog |
| Legs together | ankles 0.10–0.25 m apart, knees aligned | unsourced (strap/roller width 0.40 m) |

**Muscles.** Catalog primary: gluteus maximus (lower and upper); secondary: hamstrings, lower back, adductors. Measured: the reverse hyper activated the gluteus maximus and biceps femoris comparably to the 45° hyperextension and the erector spinae clearly [Cuthbert 2021]. Leads: gluteus maximus; clearly works: hamstrings, adductor magnus, erectors (isometric to slightly concentric); quiet: quadriceps (knees slack), abdominals bracing, arms holding.
**Clipping and realism risks.** Thighs and the pad's rear edge at the top (the thigh's front rises to the pad's plane: keep the ASIS at the edge, not on the pad). Feet and the floor or the frame's rear upright at the bottom (feet hang to ~0.30 m above the floor at hip 90°, fine with a 1.18 m pad). Feet passing through the pendulum's strap or the roller when the legs swing forward of vertical. The face against the pad's front (head off the front edge, or the face rests turned). Arms crossing the pad's front edge (handles below the pad's front at y ≈ 1.10, so the forearms reach down past the edge).
**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| center-pendulum-reverse-hyperextension | pendulum model (strap at `shinBack`), load moment grows with swing | 40 kg total (plates) | lift 1 s, lower 1.5 s, no pause at the bottom (the catalog's controlled swing); still under the controlled-lowering check | — | Catalog describes momentum-assisted swinging; the engine is quasi-static (gap 5): depict the strict version the catalog allows. Rogue's swing-arm limit is 80 kg |
| pin-loaded-reverse-hyperextension | roller-lever model, stack, constant moment | 40 kg total | `hypertrophyTempo("toEnd")`, light tap of the stack at the bottom | — | Catalog: roller "slightly above your heels" |
| side-plate-loaded-reverse-hyperextension | roller lever with side horns (`hornLoad`) | 40 kg total (plates) | `hypertrophyTempo("toEnd")` | — | Catalog instructions are the pin version’s word for word ("Add weight plates", tap the lever arm on the stopper); no reference frames |

**Camera.** Side from the right (azimuth −90°), 5° up: the legs' arc and the flat trunk read in profile.

### Family: Standing glute kickback machine (2 exercises; nearest: `standing-cable-leg-curl.ts`, a right-leg rep on a left-leg stance with braced hands)

**Movement.** Standing facing the `kickback-standing` tower, chest on the tilted chest pad (or forearms on the plate model's pad), hands on the handles; left (stance) foot flat on the platform hip width from the midline, knee soft; right (working) sole's back half against the foot bar. Trunk: `root.pitch` +35 to +50 (pin model, "fairly upright"; plate model with a forearm pad +55 to +70), `lumbar.flex` 0 ± 5 (neutral: "lean forward at your hips rather than simply rounding"), `thoracic.flex` 0 to +10, `neck.flex` −10 to +5. Stance leg: `hip.flex` 35–55 (= the trunk's lean, since the femur stays near vertical), `knee.flex` 5–15, `ankle.dorsi` +3 to +10. Working leg start (stretch, foot bar under or ahead of the hip): `hip.flex` 75–90, `knee.flex` 95–110, `ankle.dorsi` 0 to +10. End: `hip.flex` −10 to −20 relative to the pelvis (the femur behind the trunk line by 10–20°; with the trunk leaning 40°, the thigh ends ~20–30° behind vertical), `knee.flex` 25–45 ("Allow your knee to straighten naturally"), ankle unchanged. The heel travels an arc about the lever axle, from about level with the stance knee and 0.10 m ahead of it to ~0.45 m behind the hips and ~0.30 m higher. Arms: `shoulder.elev` 45–70, `elbow.flex` 60–100 (hands on handles beside the pad).
**Engine notes.** `support: { kind: "standing", feet: ["L"], contacts: [chestFront resting on the chest pad (pin) or forearmMid_L/R on the forearm pad (plate)] }`; least effort will load the pad, which is right (the catalog's "chest snugly against the chest pad"). Stance foot with `plantFootFlat`/`footContact`. Grasps: handles, neutral (vertical) or overhand. Load: the foot bar's push on `heel_R` (or `instep_R` for a plate with a foot roller), `share: 1`, `grip: "rest"`, normal along the bar's push (forward-down on the sole), as a lever about the arm's axle (gap 1); pin: constant moment; plate: `hornLoad`. Two-key rep. The pelvis must stay square: hold `root.yaw` and `root.roll` with `angleWithin` ±5 so least effort can't rotate the pelvis to fake hip extension.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Hinge, not round | "lean forward at your hips rather than simply rounding": `lumbar.flex` ≤ 10 every frame; trunk pitch 30–70 | Catalog |
| No arch at the top | "avoid excessively arching your lower back": lumbar change ≤ 8° start to end | Catalog |
| Belt buckle forward | "imaginary belt buckle pointing straight ahead": pelvis yaw and roll each ≤ 5° from start | Catalog |
| Foot over knee | "your foot should be aligned with your knee": working heel within 0.04 m of the knee's x every frame | Catalog |
| Stance still | "Keep the foot of your non-working leg firmly planted": stance foot planted, stance knee change ≤ 8° | Catalog |
| Chest on pad | chest (pin) or forearms (plate) contact every frame | Catalog |
| Range | working hip from ≥ 70° to ≤ −8° | Catalog ("full range of motion that your hip mobility permits"); unsourced numbers |
| Squeeze | optional 0.4 s hold at the top | Catalog |

**Muscles.** Catalog primary: gluteus maximus (lower, upper); secondary: quadriceps, adductors (adductor magnus). No electromyography of the machine was found. Leads: gluteus maximus; clearly works: hamstrings (hip extension with a bending-then-straightening knee), adductor magnus; quadriceps work only as the knee straightens against the bar; quiet: stance leg low-level.
**Clipping and realism risks.** Working knee passing the stance knee at the start (marching the knee up past the stance thigh: keep 0.06 m in x). Working foot and the machine's frame/stack behind the bar. Chest pad against the chin (pad top edge at the sternum, not the throat). Hands and the pad edge. The foot bar against the shin instead of the sole if the knee folds past 110°.
**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| standing-pin-loaded-machine-glute-kickback | pin model, chest pad, trunk 35–50° | 40 kg perSide | `hypertrophyTempo("toEnd")`, light stack tap at the bottom | right works; left stands planted | Catalog also describes a fixed-forearm-pad machine (more lean); the chest-pad version is its default |
| standing-plate-loaded-machine-glute-kickback | plate model, forearm pad, trunk 55–70°, tall foot plate (whole sole, push through the heel) | 30 kg perSide (plates) | as above | as above | — |

**Camera.** Side from the right, azimuth −70° (a little front of profile so the stance leg doesn't hide the working one), 10° up.

### Family: Kneeling glute kickback machine (2 exercises; nearest: none; `POSTURE_HINTS.kneeling` for the support knee)

**Movement.** Left (support) knee on the knee pad (y ≈ 0.48), left shin and foot back along the pad; torso on the sloping torso pad, forearms on the forearm pads, hands on their handles; right sole against the foot plate/bar. Trunk: `root.pitch` +70 to +85 (near horizontal, the pad sloping 10–20° up toward the head), `lumbar.flex` 0 ± 5. Support leg: `hip.flex` 80–95, `knee.flex` 85–100 (thigh near vertical under the hip). Arms: `shoulder.elev` 70–90, `elbow.flex` 80–100, `forearm.pron` 0 (vertical handles). Working leg start ("knee positioned as far forward as the machine permits"): `hip.flex` 110–125, `knee.flex` 105–125, the knee beside and slightly ahead of the support knee. End: `hip.flex` −10 to 0 (thigh in line with the trunk or slightly above), `knee.flex` 30–70 (machine-dependent: "your knee may naturally straighten, or it may continue to be fairly bent"); the foot ends ~0.5 m behind and above the hips.
**Engine notes.** `support: { kind: "supported", feet: [], contacts: [kneeFront_L / shinFront_L resting on the knee pad, belly and chestFront on the torso pad, forearmMid_L/R and elbowTip_L/R on the forearm pads] }`. Grasps on the handles. Load: the foot plate's push on `heel_R` (bar) or along the sole (plate) and, with a roller, `instep_R`; `share: 1`, lever about the axle (gap 1); pin constant moment, plate `hornLoad`. Two-key rep. Hold pelvis yaw/roll ±5 and the torso on the pad.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Knee planted | "Keep the knee of your non-working leg firmly planted on the knee pad": contact every frame | Catalog |
| Torso on the pad | "keep your torso snugly against the torso pad": contact every frame; trunk pitch change ≤ 4° | Catalog |
| Neutral back | "lower back should be near a neutral position": lumbar flexion within ±8° at the start; extension change ≤ 8° at the top | Catalog |
| Belt buckle | pelvis yaw and roll each ≤ 5° from the start | Catalog |
| Foot over knee | working heel within 0.04 m of the working knee's x | Catalog |
| Range | working hip from ≥ 105° (machine's furthest-forward setting) to ≤ 0° | Catalog (lever arm "furthest forward setting"); unsourced numbers |

**Muscles.** As the standing family: gluteus maximus leads; adductor magnus and hamstrings clearly work; quadriceps where the knee straightens (catalog secondary: quads, adductors). No machine electromyography found.
**Clipping and realism risks.** Working knee against the knee pad or the support knee at the start (knee 0.06+ m to the outside, the pad set to the other side as the catalog says). Working thigh against the torso pad's lower edge at deep flexion (125° hip flexion with a near-horizontal trunk brings the thigh close to the belly; stop at the machine's limit). Support foot against the frame. The forearm-pad handles and the face.
**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| kneeling-pin-loaded-machine-glute-kickback | pin model (foot bar), knee ends 50–70° | 40 kg perSide | `hypertrophyTempo("toEnd")`, light stack tap at the start | right works; left kneels on the pad | No bundled reference frames; equipment renders only |
| kneeling-plate-loaded-machine-glute-kickback | plate model (tall foot plate, whole sole, push through the heel), knee ends 30–50° | 30 kg perSide (plates) | as above | as above | — |

**Camera.** Side from the right, 10° up.

### Family: Multi-hip machine (7 exercises; nearest: `standing-cable-leg-curl.ts` for the one-leg stance and the right leg's load)

**Movement.** Standing on the `multi-hip` platform (top 0.15 m), hands on the U handlebar (y = 1.05 m), left (stance) foot flat, `knee.flex` 5–15, the right (working) leg's distal thigh against the roller, the hub's axle through the right hip joint ("align the pivot point specifically with the bony bump (greater trochanter)"). Trunk upright or mildly forward: `root.pitch` 0 to +15, `lumbar.flex` 0 ± 5, hips and shoulders level (`root.roll` 0 ± 4). Arms: `shoulder.elev` 25–50, `elbow.flex` 30–70, hands on the bar 0.30–0.45 m apart (flexion/extension: both hands on the bar in front; abduction/adduction: on the two side bars). Working leg per movement (start key = stretched end):

| Movement | Station | Roller on | Start (stretched) | End (shortened) | Pad |
|---|---|---|---|---|---|
| Bent-knee extension | side-on, facing +Z | back of the distal thigh (`thighBackLow_R`, gap 2; `kneeBack_R` for a first pass) | `hip.flex` 95–110 ("knee bent and fully lifted up in front"), `knee.flex` 85–95 | `hip.flex` −5 to −15 ("a little beyond ... vertical"), knee 85–95 | lever turns ~110° |
| Straight-knee extension | side-on, facing +Z | `thighBackLow_R` / `kneeBack_R` | `hip.flex` 60–75 (hamstring-limited straight-leg raise, standing), `knee.flex` 5–20 ("mild knee bend") | `hip.flex` −5 to −15, knee 5–20 | ~80° |
| Flexion | side-on, facing +Z | front of the distal thigh (`thighFrontLow_R`; `kneeFront_R` first pass) | `hip.flex` −10 to −15 ("bent knee behind your stance leg's knee"), knee 85–95 | `hip.flex` 80–95 ("thigh close to being parallel"), knee 85–95 | ~100° |
| Abduction | back to the tower, facing +X | outer distal thigh (`kneeOuter_R`, gap 2; `thighOuter_R` first pass) | `hip.abd` −15 to −20 (leg "crossed across the midline", behind the stance leg: `hip.flex` −5 to −10), knee 5–15 | `hip.abd` +30 to +40 ("30-45 degrees from a vertical position"), `hip.flex` 0 to +10 | ~55° |
| Adduction | facing the tower, facing −X | inner distal thigh (`kneeInner_R`; `thighInner_R` first pass) | `hip.abd` +35 to +45 ("as high upward as your flexibility comfortably permits"; the lever starts ~60° out), knee 0–10 | `hip.abd` 0 to +4 (roller taps the stance leg), knee 0–10 | ~40° |
| External / internal rotation | not defined (see Variants) | — | — | — | — |

Stance leg throughout: `hip.flex` 0–15, `knee.flex` 5–15, `ankle.dorsi` 0 to +8, foot flat. In abduction and adduction a sideways trunk lean (hip hiking) is the named fault; keep `root.roll` within ±5 (catalog: "Keep the tops of your hip bone level ... rather than hiking up the top of your working leg's hip bone"). `hip.rot` of the working leg 0 ± 10 in every movement (catalog: kneecap pointing straight forward).
**Engine notes.** `support: { kind: "standing", feet: ["L"] }`, stance foot with `footContact`, hands as grasps on the handlebar (`style: "overhand"` front bar, `neutral` side bars). Load: the roller's push on the anchor above, `share: 1`, `grip: "rest"`, as a lever about the hub (`lever: { pivot: hub centre, axis: hub axle }`); pin-loaded stack = constant moment (`leverLoad` with an anchor, gap 1). Arm angle from the roller anchor by `padOnLever` (gap 1). The hub must stay within 0.04 m of the working hip joint all rep: a form check (`checkAnchorTravel` style) and the solver's hint for the root position. Two-key rep. The working thigh's distal anchors (gap 2) matter here: on the mid-thigh anchors the roller sits 0.15 m too high on the femur, shortening the lever, which changes the moment the muscle model sees by ~40%.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Hip on the pivot | "align the machine's pivot point with your hips ... greater trochanter": working hip joint within 0.04 m of the hub axle every frame (in the plane of motion) | Catalog |
| Pad just above the knee | "roller pad ... slightly above knee height": roller contact 0.04–0.10 m above the knee joint | Catalog |
| Stance still | "The foot of your other leg should remain firmly planted": stance foot planted; stance knee change ≤ 8° | Catalog |
| No arch (extension, flexion) | "avoid excessively arching your lower back": lumbar extension change ≤ 8° | Catalog |
| Level hips (abduction, adduction) | "Keep the tops of your hip bone level": pelvis roll ≤ 5° from start | Catalog |
| Square body | "kneecap, chest, and imaginary belt buckle pointing straight forward": pelvis yaw ≤ 5°, working `hip.rot` within ±10 | Catalog |
| Knee angle (bent ext, flexion) | "Keep your knee bent": 80–100° every frame | Catalog ("about 90 degrees") |
| Knee angle (straight ext) | "knee fairly straight": ≤ 20° every frame | Catalog |
| Range | per table above | Catalog |

**Muscles.** Catalog: bent-knee extension: gluteus maximus and adductor magnus primary, hamstrings secondary; straight-knee extension: hamstrings, gluteus maximus, adductor magnus; flexion: hip flexors (iliopsoas, rectus femoris, TFL, sartorius, pectineus, adductor longus); abduction: gluteus medius/minimus, TFL, piriformis, secondary glutes; adduction: adductors. Measured: iliopsoas activity rises with hip flexion past 30–60° and the rectus femoris works with it [Iliopsoas review]; in standing hip abduction the gluteus medius leads and the upper gluteus maximus helps [Distefano 2009; Reiman 2012]. No electromyography of the multi-hip itself was found. The stance-side gluteus medius works hard in every movement (single-leg stance); the model will show it, and it is right.
**Clipping and realism risks.** The working thigh against the hub or the tower (hub face 0.13–0.15 m outside the hip joint; the thigh's outer surface is 0.08 m out: leave the gap). The working knee or foot against the handlebar at the top of flexion (the bar is at y = 1.05 m; the knee at hip 90° reaches y ≈ 0.95 + 0.15 = 1.10 above the floor: put the front bar 0.50 m ahead of the hips). The working leg crossing through the stance leg at the start of abduction (it crosses *behind*: hip −5 to −10° and a 0.05 m gap) and the roller hitting the stance leg at the end of adduction (the catalog wants a tap: keep 0.01–0.02 m). Bent-knee extension end: the heel against the tower or the buttock. The roller against the kneecap (it belongs above the knee).
**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| multi-hip-machine-bent-knee-hip-extension | extension, knee 85–95 | 35 kg perSide | `hypertrophyTempo("toEnd")`, optional 0.4 s squeeze | right works; left stands | — |
| multi-hip-machine-straight-knee-hip-extension | extension, knee 5–20, hip 60–75 → −5 to −15 | 30 kg perSide | as above | as above | — |
| multi-hip-machine-hip-flexion | flexion, roller on the front of the thigh | 25 kg perSide | as above | as above | — |
| multi-hip-machine-hip-abduction | abduction station (facing +X) | 25 kg perSide | as above | right works; left stands, stepped slightly forward ("take a step forward to move it just in front of the roller pad") | Catalog leans "slightly forward at your hips": `root.pitch` 5–15 |
| multi-hip-machine-hip-adduction | adduction station (facing −X) | 30 kg perSide | `hypertrophyTempo("toEnd")` with the start at the abducted end | right works; left stands | Catalog's first step is the outward (eccentric) sweep and it allows a less slow lowering ("no need to perform this step extremely slowly"); the controlled-lowering check still fits at 1.5–2 s |
| multi-hip-machine-external-rotation | **leave out** | (10 kg perSide if built) | — | — | No catalog instructions, no photos, and no authoritative description of a multi-hip rotation exists. The only setup the hardware allows: hip flexed ~90° with the femur along the hub axle (side-on station, knee bent 90°, the roller on the outside of the distal shin); the hub then turns with the shin about the femur's long axis, `hip.rot` −30 → +35 (positive = external rotation, `src/body.ts`; engine range −35..45). Hip rotation is normally trained seated with a cable [Hip rotation, cable]; a standing single-leg version with the thigh held up in the air by nothing is not a recognisable exercise |
| multi-hip-machine-internal-rotation | **leave out** | (10 kg perSide if built) | — | — | As external rotation; the roller on the inside of the shin, `hip.rot` the other way |

**Camera.** Extension and flexion: the working (right) leg is next to the tower, so view from the lifter's **left** (azimuth +90°) with the tower behind him, or front three-quarter (+35°) if the stance leg hides the working one. Abduction and adduction: from the front of the lifter (along the hub axle), 5° up.

### Family: Seated hip abductor/adductor machine (10 exercises; nearest: `pec-deck-fly.ts` for two arms turning about vertical axes against one stack)

**Movement.** Seated on `hip-abductor-adductor` (seat top 0.48 m), feet on the footrests carried by the arms, the pads against the outside (abduction) or the inside (adduction) of the distal thighs, hands on the side handles. Each leg turns as a rigid unit about its arm's near-vertical axis: knee angle, shin angle and foot on the footrest stay fixed; the thigh swings in a roughly horizontal plane. Describe the spread by the angle θ between each thigh and straight ahead, seen from above; knee joint centres are then `2 × (0.088 + 0.436 sin θ)` apart: θ 0° → 0.18 m, 20° → 0.47 m, 35° → 0.68 m, 45° → 0.79 m. In the engine this is mostly `hip.abd` but, with the hip flexed 50–125°, the solver will mix in `hip.rot`; **check the knees' spread and the thigh's yaw, not `hip.abd`**, and hold `hip.rot` within ±10 of its start so the shin doesn't swing. Legs: `knee.flex` 75–90 (feet on the footrests ~0.45 m ahead of the hips and ~0.20 m below the seat), `ankle.dorsi` −5 to +10. Torso by setting:

| Setting | Backrest | `root.pitch` | `hip.flex` | Arms |
|---|---|---|---|---|
| Upright (seated) | 10° from vertical, back on it | −8 to −12 | 80–90 | side handles: `shoulder.elev` 10–25, `elbow.flex` 70–100, `forearm.pron` 0 |
| Leaned forward | upright; only the back of the pelvis touches it | +30 to +40 ("at least by 30 degrees", hinged, back flat: `lumbar.flex` ≤ 10) | 115–125 | reaching forward to the machine's frame or front handles, `shoulder.elev` 40–70, elbows 10–40; or relaxed on the thighs |
| Reclined | 35° from vertical, back on it | −33 to −37 | 50–60 | side handles |

Abduction: start θ 0–3° (knees as close as the machine permits, pads just outside them) → end θ 35–45°. Adduction: start θ 40–50° (spread "as far as your flexibility comfortably permits") → end θ 0–3° (pads tap each other).
**Engine notes.** `support: { kind: "seated", contacts: [back on the backrest (upright, reclined) or sacrum/pelvis on its bottom (leaned forward)] }`, `sitOnSeat`. Feet ride the arms: soles on `arm_L/R.footrest` through `carried()`. Grasps on the side handles (`neutral`); leaned forward: on the frame's front handles if the model gives them, else palms on the thighs (`palmContact`). Loads: each pad's push on `kneeOuter_L/R` (abduction) or `kneeInner_L/R` (adduction) (gap 2; `thighOuter/Inner` first pass, which halves the lever), `share: 0.5` each, `grip: "rest"`, lever about each arm's axis (`lever: { pivot, axis: ~[0, 1, 0] }`; gap 1). Pin model: one stack, constant moment each side; plate models: `hornLoad`-style. Arms' angles: two extras (`arm_L`, `arm_R`, mirrored) or `padOnLever` from the knee anchors. Two-key rep, `mirrored()` legs.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Pads on the knees | "outer aspect of your knees and/or lower thighs contacting the knee pads": pad contact 0–0.10 m above the knee joint, gap ≤ 0.02 m every frame | Catalog |
| Closed position | "legs as close together as the machine permits": knee centres ≤ 0.25 m apart (abduction start; adduction end) | Catalog |
| Open position | "through your hips' available range of motion": knee centres ≥ 0.60 m apart (θ ≥ 30°) | Catalog; unsourced number |
| Symmetric | left and right θ within 4° of each other every frame | unsourced |
| Torso still | trunk pitch change ≤ 4°; upright and reclined: back on the backrest every frame; leaned forward: lean ≥ 28° held, `lumbar.flex` ≤ 10 ("lean ... should occur from hip motion rather than simply rounding your back") | Catalog |
| Feet on the footrests | sole contact every frame; knee angle change ≤ 5° | Catalog |
| Controlled | tap of the stack at the closed end, not a crash | Catalog ("A light tap") |

**Muscles.** Catalog, abduction: abductors and glutes (gluteus medius, minimus, TFL, piriformis, gemelli, obturator internus, upper gluteus maximus); reclined: medius, minimus, TFL, piriformis. Adduction: adductor magnus, longus, brevis, gracilis, quadratus femoris. Measured: more hip flexion lowers TFL and raises the gluteus medius' share in the seated abduction machine [Sci Rep 2026 abduction]; the abduction machine favoured the gluteus medius over TFL [Abductor machine 2022]; with the hip flexed, the upper gluteus maximus and the deep rotators become abductors [Reiman 2012]. Expected leads: upright: gluteus medius, upper gluteus maximus, piriformis; leaned forward: upper gluteus maximus and piriformis rise further; reclined: gluteus medius and TFL. Adduction: adductor magnus and longus lead; gracilis clearly works. Quiet: quadriceps, hamstrings, calves.
**Clipping and realism risks.** Knees through each other at the closed end (pads 0.05 m thick between them in adduction; in abduction the knees themselves can touch: keep ≥ 0.02 m). Thighs and the arm's axle housing under the seat front. Feet against each other or the footrest edges. Leaned-forward chest and arms against the thighs (lean 30–40° with the hips at 120° puts the belly 0.10–0.15 m above the thighs; keep it). Hands near the stack (catalog: "Avoid positioning your hands anywhere ... pinched"). Reclined: the head against the stack shroud, if one stands behind.
**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| seated-machine-hip-abduction | upright, abduction, pin | 70 kg total | `hypertrophyTempo("toEnd")` | — | Reference frames show an upright-backrest combo |
| seated-plate-loaded-machine-hip-abduction | upright, abduction, plate model | 50 kg total (plates) | as above | — | — |
| leaned-forward-machine-hip-abduction | leaned forward, abduction, pin | 70 kg total | as above | — | Catalog: lean "at least by 30 degrees"; hands on the machine are optional ("If it feels awkward ... keep your arms in whichever comfortable position") |
| leaned-forward-plate-loaded-machine-hip-abduction | leaned forward, plate | 50 kg total | as above | — | — |
| reclined-machine-hip-abduction | reclined 35°, abduction, pin | 60 kg total | as above | — | Catalog's alternative on an upright backrest is a hip bridge with the shoulder blades on the backrest; depict the reclined backrest, which the catalog calls "ideal" |
| reclined-plate-loaded-machine-hip-abduction | reclined, plate | 45 kg total | as above | — | as above |
| seated-machine-hip-adduction | upright, adduction (pads face out), pin | 70 kg total | `hypertrophyTempo("toEnd")`, start spread | — | Catalog: "using a slow and controlled tempo as you approach your end range" on the outward phase |
| seated-plate-loaded-machine-hip-adduction | upright, adduction, plate | 50 kg total | as above | — | — |
| reclined-machine-hip-adduction | reclined 35°, adduction, pin | 60 kg total | as above | — | Reference frames `2715c6f170d8804ca482f3f6c6cae592_a/c` show the reclined combo |
| reclined-plate-loaded-machine-hip-adduction | reclined, adduction, plate | 45 kg total | as above | — | — |

**Camera.** Front, 25–35° above (the spread reads from above and in front), azimuth 0 or a 20° three-quarter so the stack doesn't block the knees.

### Family: 3D hip abduction machine (2 exercises; nearest: the seated abductor family above)

**Movement.** Seated on `hip-abductor-3d` (seat top 0.48 m), lap belt across the hips, hands on the side handles, outer shins (or knees, with feet on a foot bar) against the pads. Start: thighs together and about level, `hip.flex` 85–95 (upright) or 50–60 (reclined, backrest 35°), `knee.flex` 80–95, knee centres ≤ 0.25 m apart. End: each thigh θ 35–40° out and 10–20° down ("Your legs will naturally descend closer to the ground when you focus on spreading your legs apart along the machine's path of motion"), i.e. `hip.flex` falls by 10–20 while the thigh abducts; knee and ankle unchanged. The arms turn about axes tilted ~35° from vertical (Equipment), so the knee traces a cone, out and down.
**Engine notes.** As the seated family, but each arm's axis is tilted: `lever: { pivot, axis: [±sin35°·…] }` from the model; pad push on `shinOuter`-style anchors on the upper shank (none exists: use `kneeOuter_L/R`, gap 2, or a new `shinOuter` 0.08 m below the knee). Lap belt: `pelvisFront` required contact. `support: { kind: "seated", contacts: [back on backrest] }`. Two-key rep, mirrored.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Back on the backrest, natural curve | back contact every frame; `lumbar.flex` −5 to +10, change ≤ 5° | Catalog ("natural curvature rather than being excessively arched or rounded") |
| Legs together at the start | knee centres ≤ 0.25 m apart | Catalog ("as close together as the machine permits") |
| Spread and descend | knee centres ≥ 0.60 m apart and each knee ≥ 0.06 m lower at the end | Catalog |
| Hips belted | pelvis travel ≤ 0.02 m | Catalog ("snugly fasten it around your hips") |
| Controlled return | not abrupt | Catalog |

**Muscles.** Catalog: abductors and glutes (upper gluteus maximus emphasis per its description), secondary glutes for the reclined version. No electromyography of a 3D abductor was found; by the seated family's evidence the upright version leans on the upper gluteus maximus and medius, the reclined version on the medius and TFL.
**Clipping and realism risks.** Shins and the pads' arms crossing under the seat; the knees against each other at the start; the feet against the floor as the legs descend (feet ~0.20 m up at the start, dropping ≤ 0.10 m).
**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| upright-machine-3d-hip-abduction | backrest upright (10°), `hip.flex` 85–95 at the start | 40 kg total (plates) | `hypertrophyTempo("toEnd")` | — | Catalog mentions knee pads with a foot bar or lower-leg pads; the model uses lower-leg pads. No photos |
| reclined-machine-3d-hip-abduction | backrest 35°, `hip.flex` 50–60 at the start | 40 kg total (plates) | as above | — | Catalog's alternative (bridged hips on an upright backrest) not depicted |

**Camera.** Front, 25° above.

### Family: Standing hip abductor machine (4 exercises; nearest: none; `_squat.ts` for the half-squat hints)

**Movement.** Standing on the `standing-hip-abductor` footplates (top 0.25 m, centres x = ±0.15), the outer knees against the pads, hands on the tall handles in front. **Standing (half-squat) version:** hips back and down, shins vertical, held throughout: `hip.flex` 70–90, `knee.flex` 60–80, `ankle.dorsi` 0 to +8, trunk `root.pitch` +25 to +45 ("mildly forward"), `lumbar.flex` 0 ± 8. Start: knees as close as the pads allow (knee centres 0.26–0.32 m apart, i.e. about over the feet); end: knees driven out, knee centres 0.55–0.70 m apart; "maintain a similar degree of hip and knee bend": hip and knee angles each change ≤ 8°. **Squatting version:** start nearly upright with knees together: `hip.flex` 15–25, `knee.flex` 15–25, trunk +5 to +15; end: knees out to 0.55–0.70 m while squatting to "hips a little above knee height": `hip.flex` 85–100, `knee.flex` 75–90, trunk +25 to +45. Shins stay near vertical in side view in both. Because the feet stay put on the plates while the knees spread, each shin tilts outward 15–25° in the frontal plane: the ankle has to invert (`ankle.inv` +10 to +20) or the foot rolls onto its outer edge (uncertain; real lifters do some of each).
**Engine notes.** `support: { kind: "standing", contacts: [both soles on the footplates] }`, `plantFootFlat` each foot; grasps on the handles (`neutral` vertical handles, `shoulder.elev` 40–70, `elbow.flex` 40–90). Loads: each pad's push on `kneeOuter_L/R` (gap 2; `thighOuter` first pass), `share: 0.5`, lever about each arm's horizontal axis along Z (gap 1). Two-key rep, mirrored. Allow `ankle.inv` to +20 and the ball/heel contacts a 0.01 m lift on the inner edge, or the solver will fight the frontal tilt.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Shins vertical (side view) | shin within 12° of vertical in the sagittal plane every frame | Catalog ("keeping your shins vertical") |
| Half squat held (standing) | thigh–torso angle 80–100°; hip and knee change ≤ 8° across the rep | Catalog ("close to a 90-degree angle"; "similar degree of hip and knee bend") |
| Squat depth (squatting) | at the end, hip joint ≥ 0.02 m above the knee joint and `hip.flex` ≥ 80 | Catalog ("hips a little above knee height") |
| Neutral back | `lumbar.flex` within −8..+10 every frame | Catalog |
| Knees on the pads | pad gap ≤ 0.02 m every frame | Catalog |
| Spread | knee centres ≥ 0.55 m apart at the end, ≤ 0.32 m at the start | unsourced numbers |
| Feet planted | soles on the plates every frame | Catalog |

**Muscles.** Catalog: abductors and glutes (TFL, piriformis, upper gluteus maximus, gemelli, obturator internus); no secondary. No electromyography of the standing machine was found; with the hips flexed 70–90°, the seated-machine evidence applies [Sci Rep 2026 abduction; Reiman 2012]: upper gluteus maximus and gluteus medius lead, TFL less. The half squat holds the quadriceps working isometrically (moderate); hamstrings and calves low.
**Clipping and realism risks.** Knees through the pads at the start; the pads' arms against the shins (the arms rise from between the feet: keep them inside the shins); the thighs against the handles' uprights when squatting; the buttocks against nothing (free). Hands on tall handles while the trunk leans 45°: put the handles 0.40–0.50 m ahead of the hips.
**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| standing-pin-loaded-machine-hip-abduction | half squat held, pin | 50 kg total | `hypertrophyTempo("toEnd")` | — | — |
| standing-plate-loaded-machine-hip-abduction | half squat held, plate | 40 kg total (plates) | as above | — | — |
| pin-loaded-machine-squatting-hip-abduction | squats down as the knees spread, pin | 45 kg total | as above | — | — |
| plate-loaded-machine-squatting-hip-abduction | squats down as the knees spread, plate | 35 kg total (plates) | as above | — | — |

**Camera.** Front three-quarter (azimuth −30°), 10° up: the knees' spread reads from the front, the squat from the side.

### Family: Machine hip thrust (6 exercises; nearest: none; leg-press specs for the footplate contact)

**Movement.** Lying back with the upper back (lower shoulder blades) on the back pad, the pelvis on or just above the seat, the hip pad or belt across the hip creases, soles flat on the footplate, chin mildly tucked; hands free (on the hip pad's grips, the safety-arm handles of the Glute Drive, or the frame beside the hips). Feet "near shoulder width" (heel centres x = ±0.15 to ±0.18), toes straight or out 0–15°, the pressure through the heels. Start (bottom, stretched): `hip.flex` 85–100 ("thighs and torso forming reasonably close to a 90-degree angle"), `knee.flex` 100–115 ("mildly greater than 90 degrees"), `ankle.dorsi` +5 to +15; trunk 25–35° above horizontal (`root.pitch` about −55 to −65), `lumbar.flex` 0 ± 5 (flat), `thoracic.flex` 0 to +10, `neck.flex` +15 to +30 (chin tucked, held), buttocks just touching the seat. End (top): `hip.flex` −5 to +5 (knee, hip and shoulder in one line), `knee.flex` 85–95 ("about 90 degrees of knee bend at the top"), `ankle.dorsi` −5 to +5, trunk about level (`root.pitch` −80 to −90), lumbar unchanged (≤ 5° extension change: "the bottom of your ribs should remain pointing down toward your hip bones"), neck still tucked. The pelvis rises 0.25–0.30 m on an arc about the shoulder-blade contact; the shoulders pivot on the pad's edge and don't slide (≤ 0.03 m). With the shins vertical at the top (knee 90, the heel under the knee), the feet sit 0.45–0.50 m ahead of the hip joint's top position.
**Engine notes.** `support: { kind: "planted", contacts: [soles on the footplate (heel, ballIn, ballOut, required), upperBack on the back pad (rest, normal along the pad), pelvisBottom on the seat at the start only (optional)] }`, `effort: true`; the body bridges between the pad and the feet, as a floor glute bridge would with `restBackOnPad`. Hip pad: `pelvisFront` required contact on `<machine>.hip_pad`, the pad's lever turned by `padOnLever` (gap 1). Load: the pad's push on `pelvisFront`, `share: 1`, `grip: "rest"`, direction down/back toward the pad's axle: lever about the arm's axle (`hip-thrust-machine` plate: axle at the foot end; Glute Drive: low near the footplate; pin: cam, constant moment). Two-key rep. Single-leg: `support.feet: ["R"]`, left leg held: `hip.flex` 80–95, `knee.flex` 80–100 (thigh near vertical, shin level), or straight with `hip.flex` matching the trunk line; pick bent (the catalog's lower-difficulty default is either).
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Lockout line | "draw a straight line from your knee through your hip to your shoulder": at the top the hip joint within 0.04 m of the knee–shoulder line; `hip.flex` −5..+5 | Catalog |
| No arch | "avoid arching your lower back excessively": `lumbar.flex` change ≤ 6° start to end | Catalog |
| Flat back at the bottom | "lower your hips through the full range of motion in which you can keep your lower back flat": `lumbar.flex` ≤ 10 at the bottom | Catalog |
| Bottom depth | `hip.flex` ≥ 80 at the start ("at least a 90-degree angle" between thighs and torso) | Catalog |
| Knees ~90 at the top | `knee.flex` 80–100 at the end; 95–120 at the start | Catalog |
| Chin tucked | `neck.flex` +10..+35 every frame, change ≤ 8° | Catalog ("Tuck your chin mildly ... maintain this neck position") |
| Upper back on the pad | back contact every frame, sliding ≤ 0.03 m | Catalog |
| Feet planted | soles flat on the plate every frame, heels loaded | Catalog |
| Stance | heel centres 0.28–0.40 m apart (bilateral); single-leg: working foot under the right hip, x = −0.08 to −0.12 | Catalog ("near shoulder width"; single-leg "hip-width apart") |
| Squeeze | optional 0.4 s hold at the top | Catalog |

**Muscles.** Catalog primary: gluteus maximus (lower and upper); secondary: quadriceps. Measured (barbell hip thrust, which this mirrors): lower gluteus maximus 86.8% MVIC and upper 69.5% at peak, biceps femoris clearly working (above the back squat), vastus lateralis working [Contreras 2015]. Leads: gluteus maximus; clearly works: hamstrings, quadriceps (knees at 90–110° against the plate); quiet: calves, erectors low (back flat on the pad).
**Clipping and realism risks.** The hip pad through the thighs' tops or the belly (it belongs on the hip crease: `pelvisFront`, not the lower belly). The pelvis through the seat at the bottom (tap only). The upper back sliding off the pad's edge at the top (pad edge at the lower scapulae, not the neck: the head must hang free past the pad or rest on a taller pad). Knees and the hip pad's arms (arms run outside the thighs, x ≥ ±0.25). Glute Drive: hands on the safety handles vs the thighs. Single-leg: the free foot against the hip pad's lever or the plate.
**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| pin-loaded-machine-hip-thrust | `hip-thrust-machine` pin model; seat under the buttocks (tap at the bottom) | 100 kg total | `hypertrophyTempo("toEnd")`, optional squeeze | — | — |
| plate-loaded-machine-hip-thrust-starting-from-the-bottom | `hip-thrust-machine` plate model (Booty-Builder type), lever starts resting at the bottom | 100 kg total (plates) | as above | — | — |
| plate-loaded-machine-hip-thrust-starting-from-the-top | `glute-drive`: long back pad (whole back and the back of the hip bones on it), no seat; safety arms disengaged after the first lift | 120 kg total (plates) | as above (the loop starts at the bottom like the others; the unrack is set-up, not the rep) | — | Catalog's "starting from the top" is about the safety arms; the rep itself is identical. Reference frames `2935c6f170d880e9a219eca5177ee822` |
| single-leg-pin-loaded-machine-hip-thrust | right foot only, under the right hip, toes straight | 50 kg perSide | as above | right works; left hip 80–95°, knee 80–100°, foot in the air | Catalog lets the free leg be straight or bent |
| single-leg-plate-loaded-machine-hip-thrust-starting-from-the-bottom | as above on the plate model | 45 kg perSide (plates) | as above | as above | — |
| single-leg-plate-loaded-machine-hip-thrust-starting-from-the-top | as above on `glute-drive` | 50 kg perSide (plates) | as above | as above | Reference frames under its catalog id |

**Camera.** Side from the right (azimuth −90°), 5° up: the knee–hip–shoulder line is the whole point.

### Family: Standing machine hip thrust (1 exercise; nearest: none; `barbell-romanian-deadlift.ts` for the hinge hints)

**Movement.** No catalog instructions; this follows [Standing hip thrust] (Booty Builder, Titan, planfit). Standing on the platform facing the pad (+Z), feet hip to shoulder width (heel centres x = ±0.12 to ±0.15), the pelvis pad across the front of the hips at the hip crease, hands on the tall handles. Start (hinged, stretched): `hip.flex` 60–75, `knee.flex` 15–25, `ankle.dorsi` +5 to +12, trunk `root.pitch` +50 to +60, `lumbar.flex` 0 ± 5 (flat back), `neck.flex` 0 ± 10 relative to the trunk; the hips have moved 0.15–0.25 m back, the pad following them. End: stand tall, `hip.flex` −5 to 0, `knee.flex` 3–10, trunk 0 ± 5; the hips drive forward into the pad, carrying it 0.15–0.25 m forward on its arc. Arms: hands on handles at y 1.20–1.50, `shoulder.elev` 40–90 depending on the trunk, `elbow.flex` 20–60.
**Engine notes.** `support: { kind: "standing", contacts: [both soles] }`. Grasps on the handles. Load: the pad's push on `pelvisFront`, `share: 1`, `grip: "rest"`, direction backward (−Z) and slightly down, a lever about the pad arm's low axle (gap 1). Two-key rep. The catalog maps this exercise to `multi-hip`; it needs its own model (`standing-hip-thrust`).
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Hinge with a flat back | trunk ≥ 45° at the start; `lumbar.flex` ≤ 10 every frame | [Standing hip thrust]; `docs/form/hinges.md` hinge norms |
| Soft knees | `knee.flex` 10–30 at the start, ≤ 10 at the end | [Standing hip thrust] (unsourced numbers) |
| Full lockout without leaning back | `hip.flex` −5..+3 and trunk tilt ≤ 5° back at the end | [Standing hip thrust] ("squeeze the glutes at the top without hyperextending") |
| Pad on the hips | `pelvisFront` within 0.02 m of the pad every frame | [Standing hip thrust] |
| Feet planted | soles flat every frame | — |

**Muscles.** Catalog primary: gluteus maximus; secondary: quadriceps, adductors. No electromyography found. A hinge loaded horizontally at the hips puts the peak hip-extension moment near lockout (unlike a deadlift), so gluteus maximus leads; hamstrings clearly work; erectors hold the flat back; quadriceps low.
**Clipping and realism risks.** The pad through the thighs or belly as the hips hinge back (pad at the hip crease, y ≈ 0.92 standing, and it rides down ~0.10 m as the hips drop). Forearms and the handles' uprights against the knees in the hinge.
**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| standing-machine-hip-thrust | base | 60 kg total (plates) | `hypertrophyTempo("toEnd")`, optional squeeze | — | No catalog instructions or photos; depiction from manufacturer and app pages only (unsourced angles). Catalog equipment maps it to `multi-hip`, which cannot perform it |

**Camera.** Side from the right, 5° up.

### Family: Assisted Nordic hamstring curl (1 exercise; nearest: none; `POSTURE_HINTS.kneeling`)

**Movement.** No catalog instructions; this follows [Hammer Strength Assisted Nordic Ham] and the Nordic literature [NHE variations; NHE metrics]. Kneeling on the `assisted-nordic` knee pads (y ≈ 0.55), knees at the lever's pivot, ankles hooked under the rollers, the chest on the chest pad, hands on the pad's handles. Start (top): `knee.flex` 85–95 (thighs and trunk vertical), `hip.flex` 0–10, `lumbar.flex` 0 ± 5, `root.pitch` 0 to +5, `ankle.dorsi` −20 to −35 (insteps toward the pad, the rollers behind the heels), `neck.flex` 0 ± 10. End (lowest controlled point): `knee.flex` 20–35 (the body leans 55–70° forward from vertical), hips still extended (`hip.flex` ≤ 15: knee, hip and shoulder in a line), trunk pitch = 90 − knee.flex roughly. The body pivots about the knees as one plank; the chest pad follows on its lever. Return the same way, the machine's counterweight helping. Arms: `shoulder.elev` 20–40, `elbow.flex` 70–110 (hands on the pad's grips at chest height).
**Engine notes.** `support: { kind: "supported", contacts: [kneeFront_L/R and shinFront_L/R resting on the knee pads, required; heel_L/R against the ankle rollers as hold contacts (the rollers pull the heels down)] , passive: [] }`. Grasps on the pad's handles (live on the lever). Load: the assistance: the chest pad pushes up and back on `chestFront`, `share: 1`, `grip: "rest"`, as a lever load about the knee-pivot axle with the moment of the counterweight (gap 1, gap 4). Two-key rep; eccentric emphasis: lower 3 s, raise 2 s (the raise is often hip-assisted in a free Nordic; on the machine it can be done strictly). A 20 kg counterweight at ~0.25 m from the axle against a chest pad ~0.60 m from it gives ~8 kg-equivalent push (fit; geometry unpublished).
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Hips extended | knee–hip–shoulder straight: `hip.flex` ≤ 15 every frame (a hip break shifts load off the hamstrings) | [NHE variations]; [NHE metrics] |
| Range | `knee.flex` from ≥ 85 to ≤ 40 (peak hamstring EMG at 65 ± 8°, break point 40–60° from vertical in the free version) | [NHE variations] |
| Slow lowering | lowering ≥ 2.5 s | [NHE variations]; ACSM 2009 |
| Knees on the pivot | knee joints within 0.04 m of the lever axle | [Hammer Strength Assisted Nordic Ham] ("knees at the pivot point") |
| Heels anchored | heel-to-roller gap ≤ 0.02 m | — |
| Neutral spine | `lumbar.flex` within ±8 every frame | unsourced |

**Muscles.** Catalog primary: hamstrings (biceps femoris long and short heads, semitendinosus, semimembranosus) with gracilis and sartorius; secondary: calves. Measured (free Nordic): semitendinosus and biceps femoris long head lead, peak at 65° knee flexion, falling sharply below 45° [NHE variations]; the gastrocnemius works as a knee flexor. Quiet: quadriceps, glutes hold the hips extended (moderate).
**Clipping and realism risks.** Knees off the pad's front edge at the bottom (the pads must extend 0.10 m ahead of the knee joints). The thighs and the chest pad's arm. Toes into the floor or the roller frame (feet plantarflexed, toes on the pad's rear). The face against the chest pad at the bottom.
**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| machine-assisted-nordic-hamstring-curl | base | 20 kg total **of assistance** (more weight = easier) | lower 3 s, 0.3 s at the bottom, raise 2 s | — | No catalog instructions or photos. The logged weight assists: the spec's load must push the chest *up*, and QA's overload check and the app's "heavier is harder" logic both invert; decide before authoring whether the spec models the assistance (recommended) or no load with a note |

**Camera.** Side from the right, 5° up.

## Not feasible as a two-pose rep

No exercise in this group is locomotion, ballistic, a carry or a complex. Four need more than two keys or a deliberate simplification:

- **standing-accentuated-eccentric-machine-calf-raise, standing-accentuated-eccentric-plate-loaded-machine-calf-raise.** Raise on two feet, lower on one: a multi-waypoint loop (`WaypointSpec`, first use, gap 3): W0 both feet at the stretch (+22°) → W1 both feet top (−38°), 1.5 s → W2 left foot lifts 0.05 m (left knee 50–70°), 0.4 s → W3 right heel lowers to +22° alone, 3 s → W4 0.5 s hold → W5 left foot back on the block = W0, 0.5 s. One side lowers every rep (the catalog's own option); alternating sides needs a doubled loop (10 waypoints). If waypoints are not ready, the fallback is a two-key single-leg rep with a 3 s lowering, which loses what the exercise is.
- **center-pendulum-reverse-hyperextension.** Its standard technique swings the pendulum with momentum; the engine is quasi-static (gap 5). Depict the strict, controlled two-key rep the catalog allows ("you can optionally use a very strict technique").
- **multi-hip-machine-external-rotation, multi-hip-machine-internal-rotation.** Not a waypoint problem: no instructions, no photos and no authoritative source describe a multi-hip rotation, and the hardware's only way to load hip rotation (thigh held flexed along the hub axle, roller on the shin) has no support for the lifted thigh. **Recommend leaving both out** until a reference appears; if they must ship, use the setup in the multi-hip variants table and mark it unsourced.

## Coverage check

| # | slug | Family |
|---|---|---|
| 1 | standing-machine-calf-raise | Standing machine calf raise |
| 2 | standing-plate-loaded-machine-calf-raise | Standing machine calf raise |
| 3 | standing-single-leg-machine-calf-raise | Standing machine calf raise |
| 4 | standing-single-leg-plate-loaded-machine-calf-raise | Standing machine calf raise |
| 5 | standing-accentuated-eccentric-machine-calf-raise | Standing machine calf raise |
| 6 | standing-accentuated-eccentric-plate-loaded-machine-calf-raise | Standing machine calf raise |
| 7 | pin-loaded-machine-donkey-calf-raise | Donkey calf raise |
| 8 | plate-loaded-machine-donkey-calf-raise | Donkey calf raise |
| 9 | seated-pin-loaded-machine-calf-raise | Seated calf raise |
| 10 | seated-plate-loaded-machine-calf-raise | Seated calf raise |
| 11 | seated-single-leg-pin-loaded-machine-calf-raise | Seated calf raise |
| 12 | seated-single-leg-plate-loaded-machine-calf-raise | Seated calf raise |
| 13 | horizontal-machine-calf-extension | Straight-knee calf press |
| 14 | horizontal-single-leg-machine-calf-extension | Straight-knee calf press |
| 15 | incline-plate-loaded-machine-calf-press | Straight-knee calf press |
| 16 | machine-tib-raise | Tibialis raise |
| 17 | single-leg-machine-tib-raise | Tibialis raise |
| 18 | tib-bar-tib-raise | Tibialis raise |
| 19 | center-pendulum-reverse-hyperextension | Reverse hyperextension |
| 20 | pin-loaded-reverse-hyperextension | Reverse hyperextension |
| 21 | side-plate-loaded-reverse-hyperextension | Reverse hyperextension |
| 22 | standing-pin-loaded-machine-glute-kickback | Standing glute kickback machine |
| 23 | standing-plate-loaded-machine-glute-kickback | Standing glute kickback machine |
| 24 | kneeling-pin-loaded-machine-glute-kickback | Kneeling glute kickback machine |
| 25 | kneeling-plate-loaded-machine-glute-kickback | Kneeling glute kickback machine |
| 26 | multi-hip-machine-bent-knee-hip-extension | Multi-hip machine |
| 27 | multi-hip-machine-straight-knee-hip-extension | Multi-hip machine |
| 28 | multi-hip-machine-hip-flexion | Multi-hip machine |
| 29 | multi-hip-machine-hip-abduction | Multi-hip machine |
| 30 | multi-hip-machine-hip-adduction | Multi-hip machine |
| 31 | multi-hip-machine-external-rotation | Multi-hip machine (leave out) |
| 32 | multi-hip-machine-internal-rotation | Multi-hip machine (leave out) |
| 33 | seated-machine-hip-abduction | Seated hip abductor/adductor machine |
| 34 | seated-plate-loaded-machine-hip-abduction | Seated hip abductor/adductor machine |
| 35 | leaned-forward-machine-hip-abduction | Seated hip abductor/adductor machine |
| 36 | leaned-forward-plate-loaded-machine-hip-abduction | Seated hip abductor/adductor machine |
| 37 | reclined-machine-hip-abduction | Seated hip abductor/adductor machine |
| 38 | reclined-plate-loaded-machine-hip-abduction | Seated hip abductor/adductor machine |
| 39 | seated-machine-hip-adduction | Seated hip abductor/adductor machine |
| 40 | seated-plate-loaded-machine-hip-adduction | Seated hip abductor/adductor machine |
| 41 | reclined-machine-hip-adduction | Seated hip abductor/adductor machine |
| 42 | reclined-plate-loaded-machine-hip-adduction | Seated hip abductor/adductor machine |
| 43 | upright-machine-3d-hip-abduction | 3D hip abduction machine |
| 44 | reclined-machine-3d-hip-abduction | 3D hip abduction machine |
| 45 | standing-pin-loaded-machine-hip-abduction | Standing hip abductor machine |
| 46 | standing-plate-loaded-machine-hip-abduction | Standing hip abductor machine |
| 47 | pin-loaded-machine-squatting-hip-abduction | Standing hip abductor machine |
| 48 | plate-loaded-machine-squatting-hip-abduction | Standing hip abductor machine |
| 49 | pin-loaded-machine-hip-thrust | Machine hip thrust |
| 50 | plate-loaded-machine-hip-thrust-starting-from-the-bottom | Machine hip thrust |
| 51 | plate-loaded-machine-hip-thrust-starting-from-the-top | Machine hip thrust |
| 52 | single-leg-pin-loaded-machine-hip-thrust | Machine hip thrust |
| 53 | single-leg-plate-loaded-machine-hip-thrust-starting-from-the-bottom | Machine hip thrust |
| 54 | single-leg-plate-loaded-machine-hip-thrust-starting-from-the-top | Machine hip thrust |
| 55 | standing-machine-hip-thrust | Standing machine hip thrust |
| 56 | machine-assisted-nordic-hamstring-curl | Assisted Nordic hamstring curl |
