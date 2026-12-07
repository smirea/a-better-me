# Hip abductor/adductor machines and reverse hypers

Eight GLBs from one builder module, `scripts/machines/defs/hip-abductor-reverse-hyper.py`, and their factories in `src/machines/hip-abductor.ts` and `src/machines/reverse-hyper.ts`. Specification: `docs/research/g19-lower-machines-new.md` (families "Seated hip abductor/adductor", "3D hip abduction", "Standing hip abductor", "Reverse hyperextension") and `docs/research/g02-bodyweight-other.md` ("Missing 2" and "Missing 3").

| id | What | Tris |
|---|---|---|
| `hip-abductor-adductor` | Seated abductor/adductor combo, selector stack ahead of the feet | 11,432 |
| `hip-abductor-adductor-plate` | The same seat, arms and pads; plates on a weight arm behind the backrest | 9,248 |
| `standing-hip-abductor` | Standing abductor, selector stack behind the lifter | 10,388 |
| `standing-hip-abductor-plate` | The same deck, arms and pads; plates on a weight arm behind the deck | 8,144 |
| `hip-abductor-3d` | 3D abductor: lap belt, lower-leg pads on tilted axles, plates behind the seat | 9,180 |
| `reverse-hyper` | Reverse hyper, center pendulum with a strap loop and plate sleeves | 6,424 |
| `reverse-hyper-lever` | Reverse hyper, side plate-loaded lever with a roller | 5,540 |
| `reverse-hyper-pin` | Reverse hyper, roller lever on both sides driving a selector stack | 10,956 |

## The rule every model here follows

Each pad turns about an axle through the joint the limb turns about, so the pad stays where it was put on the limb through the whole rep and never slides: the seated combo's arms turn about vertical axles through the seated hip joints, the 3D abductor's about tilted axles through them, the standing abductor's about axles along Z through the ankles, and the reverse hyper roller levers about the prone hip joints' line. The center pendulum can't do that (its pivot sits under the pad, below the hips), so its strap is a second, hinged link that the factory solves onto the legs. Where this moved a part away from what the dossier wrote, the entry says so.

Factories turn every arm with `pivotTurn(spec, pivot, degrees)` (exported from `hip-abductor.ts`): it turns a node about its own pivot's axis, clamped to the pivot's limits. Each arm's pivot axis points so that a **positive turn opens it** on both sides, so the same number works for left and right.

Coordinates below are metres in the machine's bind pose: floor y = 0, the lifter faces +Z, his left at +X.

## `hip-abductor-adductor` and `hip-abductor-adductor-plate`

**What it is.** The seated combination machine: seat, reclining backrest, two leg arms turning under the thighs, each carrying a footrest at its end and a knee pad on a swivelling post, side handles. The pin version's stack stands in front of the feet (the catalog's reference frames show the column ahead of the feet); the plate version carries two plate horns on a weight arm behind the backrest, linked to the leg arms.

**Dimensions and sources.**

| Part | Value | Source |
|---|---|---|
| Seat | top y 0.48, 0.40 × 0.40 (z −0.14..0.26) | g19 (LF Insignia combo) |
| Seated hip joints | (±0.088, 0.565, 0) | `body.ts`: pelvis 0.085 above the seat |
| Backrest | 0.38 × 0.62, front face from (0, 0.50, −0.125), 10° behind vertical at bind, hinge at (0, 0.466, −0.20) | g19: 10° upright to 35° reclined |
| Arm axles | vertical, through the hip joints: hubs (±0.088, 0.105, 0) | fit (g19 put them 0.10 in front of the hips; see below) |
| Footrests | 0.12 × 0.25 plates square to the shins, centres about (±0.088, 0.24, 0.83); `foot_L/R` origin is the heel end | g19 (0.12 × 0.25, ~0.28 high, ~0.45 ahead of the hips) adjusted to the reference frames: knees 45° bent, shins sloping well forward |
| Knee pads | 0.05 × 0.20 × 0.16, centre 0.38 along the thigh, at knee-joint height (y 0.565); abduction face at x = ±0.150 | g19 (0.12 × 0.20, 0.36–0.40 along the thigh) |
| Side handles | neutral grips along Z at x ±0.26, y 0.40 (0.08 below the seat top), z −0.22..−0.02 | g19 (y ≈ 0.55, x ±0.30), moved under the shoulders (below) |
| Stack (pin) | tower at z 1.32, 14 plates, travel 0.53 | g19; LF footprint 1.70 m |
| Weight arm (plate) | axle (0, 0.30, −0.55), 0.40 back to two horns pointing ±X | unsourced, after common plate-loaded combos |

**Why the axles moved.** The dossier put the arms' axles 0.10 m in front of the hip joints. An axle off the hip makes the pad slide along the thigh as the leg turns: 0.10 m ahead of the hip, 40° of opening slides the pad about 7 cm. With the axle under the hip joint, the pad, the knee and the foot on the footrest all turn as one rigid piece with the leg, which is how the catalog describes the rep ("knee angle, shin angle and foot on the footrest stay fixed").

**Why the handles moved.** A grip running fore-aft is held with the forearm across it, so the forearm has to hang down to it. The reclined seated shoulder is 0.13 behind the hip joints and 0.47 above the seat; at the dossier's height and 0.10 ahead of the hips the arm can't hang to the grip, and the fit proof's arms shrugged and protracted the shoulder blades to their limits. Directly under the shoulders and just below the seat top, the arm hangs with the elbow about 35° bent and the wrist near neutral, the seated leg press's convention.

**Settings (factory options).**

| Option | Range | What it does |
|---|---|---|
| `openDeg` (`openDegL/R`) | −6..55 | Each arm's opening from bind; bind is the thighs straight ahead, knee centres 0.18 m apart. Knee centres are `2 × (0.088 + 0.436 sin θ)` apart: 20° → 0.47, 35° → 0.68, 45° → 0.79 |
| `padDeg` | 0 or 180 | Knee pads face the outer knees (abduction) or, swivelled about their posts, the inner knees (adduction). At 180 the two adduction pads (their brackets first) meet at about 7.4° of opening |
| `startDeg` | arm range | Where the start selector stops the arms. The load starts as the arms leave it: opening for abduction, closing for adduction |
| `reclineDeg` | 0..25 | Backrest recline beyond bind; bind 10° + 25° = the dossier's 35° |

**Moving parts.** `arm_L/R` (pivots `arm_L/R`, −6..55°), `pad_L/R` children of the arms (pivots `pad_L/R`, 0..180°), `backrest` (pivot, −25..0°: reclining is a negative turn about +X), and `stack` (pin: lifts `stackPerRad` = 0.12 m per radian of the mean arm travel from `startDeg`, up to `stackTravel`) or `weight_arm` (plate: turns `weightArmRatio` = 0.55 × the mean travel, pivot −5..45°).

**Anchors.** Surfaces `seat`, `back` (on `backrest`), `knee_pad_L/R` (on `pad_L/R`; normal toward the knee, flips with `padDeg`), footplates `foot_L/R` (on the arms, 0.12 wide, 0..0.25 along from the heel end). Handles `handle_L/R` (neutral). Pivots `arm_L/R`, `pad_L/R`, `backrest`, plate: `weight_arm`. Points (plate) `horn_L/R`, `hornTip_L/R`, `stop_weight_arm`. Params `seatTopY`, `hipY`, `hipX`, `kneeDeg`, `padAlongThigh`, pin: `stackTravel`, `stackPerRad`; plate: `weightArmRatio`.

**Exercises.** Pin: `seated-machine-hip-abduction`, `leaned-forward-machine-hip-abduction`, `reclined-machine-hip-abduction`, `seated-machine-hip-adduction`, `reclined-machine-hip-adduction`. Plate: `seated-plate-loaded-machine-hip-abduction`, `leaned-forward-plate-loaded-machine-hip-abduction`, `reclined-plate-loaded-machine-hip-abduction`, `seated-plate-loaded-machine-hip-adduction`, `reclined-plate-loaded-machine-hip-adduction`.

**For authors.**

- Drive both arms from one extra (or `openDegL/R` from two), feet on the footrests through `carried(machine.carrier("foot_L"), ctx.live)`, and keep each knee on its pad: the pad's face is 0.062 m from the knee joint at bind (the thigh capsule is 0.058 thick there).
- Adduction: `padDeg: 180, startDeg: 40–50`, rep from the open start to the pads meeting.
- Reclined: `reclineDeg: 25`; the hip axles don't move, so the fit holds at any recline.
- Leaned forward: the backrest stays at bind; the model has no front handles (none in the reference frames), so the hands go on the side handles or the thighs.
- The pads sit 0.38 m along the thigh, the knee's side: the body has no `kneeOuter/Inner` anchor yet (dossier gap 2). Use the knee joint with a 0.058 m radius, as the fit proof does.

## `standing-hip-abductor` and `standing-hip-abductor-plate`

**What it is.** A deck with two footplates, two arms whose knee pads press on the outer knees, tall handles in front. Pin version: stack behind the lifter. Plate version: two horns on a weight arm behind the deck.

**Dimensions and sources.**

| Part | Value | Source |
|---|---|---|
| Footplates | top y 0.25, 0.23 × 0.42, centres x ±0.165; feet at x ±0.15, ankle joints over z = 0 (y 0.3235) | g19 (0.30 × 0.40 at y 0.25, x ±0.15) |
| Arm axles | along Z on the ankles' line, hubs in front of the toes at (±0.15, 0.3235, 0.32) | fit (g19: between the feet at x ±0.05; see below) |
| Knee pads | 0.05 × 0.28 × 0.15, centre y 0.76 (knee height with vertical shins), contact face x ±0.198 | g19 (pads at y 0.55–0.80, adjustable) |
| Pad adjustment | rail along the arm's upright, −0.20..+0.10 (pad centre y 0.56–0.86) | g19 |
| Handles | vertical grips at x ±0.24, z 0.425 (on 0.075 standoffs from posts at z 0.50), y 0.95–1.50; anchors `handle` (y 1.20), `handle_low` (1.02), `handle_high` (1.42) | g19 (x ±0.25, y 1.10–1.50); 0.40–0.50 ahead of the hips for a 25–45° trunk lean |
| Stack (pin) | tower at z −0.90, travel 0.63 | after the LF Insignia sit/stand footprint |
| Weight arm (plate) | axle (0, 0.33, −0.42), horns at z −0.84 | unsourced |

**Why the axles moved.** Both exercise versions keep the shins vertical in side view and the feet planted, so the knee swings out on a circle about the ankle. An axle on the ankle's line keeps the pad on the knee for any opening and any squat depth; the dossier's axle between the feet (x ±0.05) would slide the pad about 4.5 cm along the shin over the rep.

**Settings.** `openDeg` (`openDegL/R`), −4..32: each pad's swing out from bind (bind is the knees over the feet, knee centres 0.30 apart; 20° puts them 0.60 apart). `padOffset`, −0.20..0.10: pad height on its arm (both sides).

**Moving parts.** `arm_L/R` (pivots `arm_L/R`, axes ∓Z), `pad_L/R` children sliding on rails `pad_L/R` (along the arm's upright), `stack` (pin: 0.16 m per radian of mean opening) or `weight_arm` (plate: 0.8 × the mean opening).

**Anchors.** Footplates `foot_L/R` (surface origin at the plate's rear, z −0.15; along +Z 0..0.40, 0.23 wide). Surfaces `knee_pad_L/R` (normal toward the knee). Handles `handle_L/R`, `handle_low_L/R`, `handle_high_L/R` (neutral, axis +Y). Pivots `arm_L/R`, plate `weight_arm`. Rails `pad_L/R`. Points (plate) `horn_L/R`, `hornTip_L/R`, `stop_weight_arm`. Params `plateTopY`, `footX`, `padY`, pin `stackTravel`, `stackPerRad`, plate `weightArmRatio`.

**Exercises.** `standing-pin-loaded-machine-hip-abduction`, `pin-loaded-machine-squatting-hip-abduction` (pin); `standing-plate-loaded-machine-hip-abduction`, `plate-loaded-machine-squatting-hip-abduction` (plate).

**For authors.**

- Place the heels 0.10 along the footplate (ankle joints over z = 0). Leave each foot's yaw free (pin the heel, rest the ball and toe anchors on the plate): the body's knee is a hinge with no tibial rotation, so a foot held at a fixed yaw fights the shin tilting out and the solve leaves the feet 5 cm off their targets. With the yaw free it solves exactly.
- The squatting version needs `padOffset` 0: the knee stays at y 0.76 whatever the hip does as long as the shins stay vertical.
- Keep the centre of mass over the feet with `balance(body, [], 0.05, 200)`. The engine's balance check leaves the hands out (a standing lifter must balance on his feet), and the dossier's half squat with vertical shins and the hips 0.34 behind the ankles puts the centre of mass 8 cm behind the heels. The fit proof balances with the shins 22–27° forward (`ankle.dorsi`), hips 70°, knees 60–73°, the knees still on the pads 0–3 cm below their centres.

## `hip-abductor-3d`

**What it is.** A seated abductor whose lower-leg pads swing the legs out and down: seat, reclining backrest, lap belt, side handles, two arms on tilted axles, plates on a weight arm behind the seat.

**Dimensions and sources.**

| Part | Value | Source |
|---|---|---|
| Seat | top y 0.60, 0.38 wide, z −0.16..0.13 | fit (g19: 0.48; see below) |
| Seated hip joints | (±0.088, 0.685, 0) | `body.ts` |
| Backrest | as the combo's, bottom at (0, 0.62, −0.125) | g19 |
| Lower-leg pads | 0.05 × 0.24 × 0.13 on the outer shin 0.14 below the knee (knee 90°), face x ±0.142 | g19 (0.12 × 0.25 "just below the knee") |
| Arm axles | from floor brackets at (±0.15, 0.10, 0.62) up through each hip joint: tilted about 47° from vertical, top toward the lifter | fit (g19: ~35°; see below) |
| Lap belt | ends at (±0.20, 0.60, 0.02), buckle over `pelvisFront` | g19 |
| Side handles | as the combo's, 0.08 below the seat top: x ±0.26, y 0.52, z −0.22..−0.02 | g19, moved as on the combo |
| Weight arm | axle (0, 0.30, −0.52), horns at z −0.92 | g19 ("plate horns behind the seat") |

**Why the seat and the tilt differ.** The axle has to pass through the hip joint or the pads slide; it must also land on the floor in front of the hanging feet. Through a hip 0.565 high (the dossier's 0.48 seat) the axle would meet the floor among the feet. A 0.60 seat (feet hang, toes about 0.15 off the floor) and a floor hub 0.62 ahead of the hips gives an axle about 47° from vertical: 57° of arm turn takes the knees 37° out and 10° down (the dossier: 35–40° out, 10–20° down), the feet drift to 0.05 m from the midline without meeting. A steeper 35° axle would need the hub under the knees, where the shins are. The seat stops at z 0.13 because the thighs tip down as they open.

**Settings.** `openDeg` (`openDegL/R`), −4..62: arm turn from bind (thighs together and level). `reclineDeg`, 0..25.

**Moving parts.** `arm_L/R` (pivots with the tilted axes; positive opens both), `backrest`, `weight_arm` (0.5 × the mean arm turn).

**Anchors.** Surfaces `seat`, `back`, `shin_pad_L/R` (on the arms). Handles `handle_L/R`. Pivots `arm_L/R`, `backrest`, `weight_arm`. Points `belt_L/R`, `belt_buckle`, `horn_L/R`, `hornTip_L/R`, `stop_weight_arm`. Params `seatTopY`, `hipY`, `hipX`, `weightArmRatio`.

**Exercises.** `upright-machine-3d-hip-abduction`, `reclined-machine-3d-hip-abduction`.

**For authors.** The leg turns as one piece with the pad: lock the knee near 90° and let the hip do the rest. Reclined: the axle still runs through the hip joint as long as the pelvis stays belted where it is; recline the backrest, not the pelvis. A contact goal on a tilted pad is a plane, which a shin can also meet from the wrong side, and one solve of the open end found that crossed-knees answer. Keep each knee on its own side (`within` its `x` ≥ 0.08 from the midline) and it doesn't.

## Reverse hypers: `reverse-hyper`, `reverse-hyper-lever`, `reverse-hyper-pin`

**What they are.** One padded table, three resistance nodes. `reverse-hyper`: a pendulum hanging under the pad with plate sleeves and a strap loop round the lower legs. `reverse-hyper-lever`: a lever on the lifter's left whose roller crosses behind both lower legs, one plate horn. `reverse-hyper-pin`: the same roller lever carried on both sides, a cam lifting a stack behind the machine.

**How g02 and g19 were reconciled.**

| | g02 | g19 | Model |
|---|---|---|---|
| Pad top | 1.14 (Rogue Z) / 1.15 (Gym Gear lever) | 1.18 (Westside Scout) | **1.15**: the two g02 machines, which are the ones with exercises; the Scout is the tall end |
| Pad | 0.89 × 0.61 | 0.70 × 0.55 | **0.70 × 0.55**, rear edge at z = 0: at 0.61 deep the prone lifter's face presses 3.5 cm into the pad's front edge |
| Hip joints | "about 0.98 high" | 0.07–0.09 above the pad | **(±0.088, 1.26, −0.05)**: the body's hip line is 0.11 below `pelvisFront`, which rests on the pad 0.03 behind its rear edge. Any closer and the hanging thighs press 3–4 cm into the edge |
| Pendulum pivot | (0, 0.99, 0) under the edge, arm 0.80 | (0, 1.05, −0.30) behind the legs, arm 0.80 | **(0, 0.98, 0.10)** under the pad, arm 0.62 + a hinged strap loop 0.45 (below) |
| Lever axle | on the left at y ≈ 1.05 | on the hip line, y 1.25–1.27 | **on the hip line**, (·, 1.26, −0.05): g02's height came from its 0.98 hip estimate |
| Roller | Ø 0.08 × 0.25 (one leg), 0.85 out | Ø 0.10 × 0.40, 0.80 out, ±0.10 | **Ø 0.10 × 0.42 at 0.78**, ±0.10 rail: wide enough for both legs and for the single-leg reps |
| Lever range | stopper 10–15° forward, to ~60° back | top: hip flex −10..+5 (legs level) | **−10..100°** from plumb, stopper at −10° |
| Horn | 0.40 from the axle | — | 0.45 below the axle on the lever, pointing +X |

The center pendulum can't put a rigid strap on the legs: its pivot is not on the hip line (g02 and g19 both place it 0.25 m off), so a strap fixed to the arm would leave the legs as they swing. Real straps are loops that pivot and slide. The model's strap is a loop hinged at the pendulum's foot (`pivots.strap`): two side straps 0.45 long, inside the plate sleeves, to a padded round bar (Ø 0.07 × 0.36) behind the lower legs. `reverseHyperStrapPose(spec, target)` solves the pendulum swing and the strap turn that put the bar's axis (`points.strap_axis`) on a target (two-link inverse kinematics in the YZ plane). The bar is round because near the top of the rep the loop meets the legs up to 50° from square, where the first version's flat band dug 3.6 cm into the shanks. The pivot sits under the pad 0.10 in front of its rear edge so the hanging pendulum clears the hanging thighs, and the frame's rear cross member sits 0.14 under the pad, where it doesn't push the hanging thighs back.

**Dimensions not covered above.** Handles: neutral grips tilted 30° forward of vertical at (±0.22, 0.98, 0.98), reached with near-straight elbows (catalog: "mostly straight elbows"), plus vertical prongs `handle_near_L/R` at the pad's front corners for a bent-arm hold. Climbing step between the front legs at y 0.35. Pendulum model only: foot rails `step_L/R` at x ±0.50, y 0.58 for the free leg of the single-leg reps ("rest its foot on one of these steps").

**Settings.** Pendulum: `swingDeg` −40..110, `strapDeg` −120..120 (use `reverseHyperStrapPose`). Lever and pin: `swingDeg` −10..100 (the legs' swing back from plumb, since the axle is on the hip line), `rollerOffset` −0.10..0.10 along the arm (positive toward the heels).

**Moving parts.** `pendulum` and its child `strap`; `lever` and its child `roller` (rail `roller`); pin: `stack` (0.14 m per radian of swing, constant moment).

**Anchors.** Surfaces `pad`, `pad_edge` (the rear edge line, for the hip bones), pendulum: `strap` (on `strap`, normal toward the legs), `step_L/R`; levers: `roller` (on `roller`, normal toward the legs at bind). Handles `handle_L/R`, `handle_near_L/R`. Pivots `pendulum`, `strap` / `lever`. Rails `roller`. Points: pendulum `strap_axis` (on `strap`), `horn_L/R`, `hornTip_L/R` (the sleeves, `hornPlates` ready); lever `horn_L`, `hornTip_L`, `stop_lever`; pin `stop_lever`. Params `padTopY`, `padDepth`, `hipY`, `hipZ`, pendulum `pendulumArm`, `strapLength`, `strapRadius`; levers `rollerArm`, `rollerRadius`; pin `stackTravel`, `stackPerRad`.

**Exercises.** `center-pendulum-reverse-hyperextension`, `single-leg-center-pendulum-reverse-hyperextension` (`reverse-hyper`); `side-plate-loaded-reverse-hyperextension`, `single-leg-side-plate-loaded-reverse-hyperextension` (`reverse-hyper-lever`); `pin-loaded-reverse-hyperextension` (`reverse-hyper-pin`).

**For authors.**

- Pin `pelvisFront` to (0, 1.15, −0.03) and rest `belly` and `chestFront` on `pad`. Root hint: y 1.26, z −0.05, pitch 90.
- Pendulum: drive the machine from the frame with `reverseHyperStrapPose(spec, target)`, the target being `shinBack_L/R`'s midpoint pushed `strapRadius` (0.035) out along the legs' back (away from the shank's axis); the padded bar then rests on the backs of the lower legs every frame.
- Levers: drive `swingDeg` from `shinBack`'s angle about the axle (`pivots.lever`) less the roller face's angle at bind. The roller at bind sits behind the lower legs at `shinBack`'s height (0.34 down the shank, "slightly above your heels").
- The pad's contact allows the thighs 3.5 cm into it, since they fold over its rear edge.

## Fit evidence

Five uncommitted fit proofs posed the lifter at both ends of a rep on five of the models, and each passed `batch-qa` with no errors: no mesh, GLB or self clips, no floor contact, both hands on the grips (0–2 mm off the grip axis) and the feet on their plates. The remaining warnings are muscle mismatches, since no exercise carries its load yet (below), plus contact warnings on the reverse hypers, listed under that model. `render-3d --strip 8 --closeups` was run and viewed for each. The plate twins and `reverse-hyper-pin` share the posed geometry (seat, arms, pads, deck, table, lever), so their fit carries over. Their sheets were rendered and viewed.

| Model (proof) | What was measured | Result |
|---|---|---|
| `hip-abductor-adductor` (`seated-machine-hip-abduction`) | hip joint off its arm's vertical axle; arm travel; knee to pad; knee spread; posture | 2.3–2.6 cm; 0 → 40°; −0.1..0.1 cm the whole rep; knee centres 18.2 → 72.0 cm; knees 37–40°, hips 76°, elbows 37°, wrist deviation −21°, nothing at a joint limit |
| `hip-abductor-3d` (`upright-machine-3d-hip-abduction`) | hip joint off the tilted axle; arm travel; shin to pad; knee path; pelvis | 2.4 cm; 0 → 57°; 0.0 cm; knee centres 18.1 → 50.0 cm and 17.4 cm lower, feet at x ±11.3 cm, lowest ankle 18 cm off the floor; the belted pelvis moves 0.0 cm |
| `standing-hip-abductor` (`standing-pin-loaded-machine-hip-abduction`) | ankle joint off its arm's axle; arm travel; knee to pad; knee height on the pad; knee spread; reach | 0.5–2.9 cm; 0 → 20°; 0.0 cm; 0.5–3.3 cm below the pad centre; knee centres 28.0 → 56.2 cm; elbows 81–84°, shoulders 25° raised |
| `reverse-hyper` (`center-pendulum-reverse-hyperextension`) | hip line; leg swing; strap bar on the legs; pendulum and strap angles; toes off the floor | hip joints at y 126.2, z −3.4 cm; legs 12.1° → 100.2° behind plumb; bar surface on `shinBack` −0.0..0.0 cm every frame; pendulum −4.4..103.0° (limit 110), strap −51.0..25.4°; lowest toe 24.5 cm |
| `reverse-hyper-lever` (`side-plate-loaded-reverse-hyperextension`) | hip joint off the lever axle; lever travel; roller on the legs | 1.6 cm; 10.5..100.0° (limits −10..100); `shinBack` 0.1 cm from the roller face every frame; legs 12.1° → 100.1° |

The reverse-hyper proofs' warnings are all from lying on the pad. The thighs fold 5.1 cm into its rear edge on the drawn mesh at the bottom of the swing, where the contact allows 3.5 (they wrap round the edge). The head rests 3.6 cm into the pad's front with the neck at −10°. The thoracic spine sits at its −20° extension limit with the hands on the far grips. None is an error.

What changed to get there: the reverse hyper's pad came down to 0.55 deep (the face pressed into its front edge), the hip line moved to z −0.05 (the thighs pressed into the rear edge), the rear cross member moved 0.14 under the pad (it pushed the hanging legs 22° back), the strap became a round bar on 0.45 m links (a flat band dug 3.6 cm into the shanks near the top), the 3D seat was cut short at z 0.13 (the thighs dipped into its front), and the seated side grips moved under the shoulders (see the combo's entry).

## What the exercises are waiting for

Every exercise here moves a pad with a limb, which the engine cannot load yet:

1. **A lever driven by a limb contact** (dossier gap 1): `leverLoad` and `hornLoad` take a hand's `Grasp`. These exercises need the same lever moment from a pad pressed on the knee (`thighOuter/Inner` or a new `kneeOuter/Inner`), the outer shin, or `shinBack`. The fit proofs drive each arm from the body instead (an extra plus a pad-contact goal, or the frame directly) and carry no load.
2. **Anchors on the distal thigh and shin** (gap 2): `kneeOuter_L/R` and `kneeInner_L/R` (0.056 above the knee joint on the thigh's surface) for the combo and the standing abductor, `shinOuter_L/R` (0.14 below the knee) for the 3D abductor.
3. **A strap or second link** for the pendulum: a load attachment that hangs from the strap loop (`pivots.strap`) rather than from a node on the pendulum.
4. **Momentum** (gap 5) for the swinging pendulum; depict a controlled rep.
