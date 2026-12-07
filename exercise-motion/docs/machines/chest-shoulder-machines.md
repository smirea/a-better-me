# Chest and shoulder machines

The models the upper-body dossier ([`g17-upper-machines-built.md`](../research/g17-upper-machines-built.md), "Missing machines and parts", items 1–7 and 11) found missing, and the grips and pads it found missing on the built ones. Builders: [`scripts/machines/defs/chest-shoulder-machines.py`](../../scripts/machines/defs/chest-shoulder-machines.py) for the new models, [`scripts/machines/lever_machines.py`](../../scripts/machines/lever_machines.py) for the variants of the existing ones, [`scripts/machines/props.py`](../../scripts/machines/props.py) for the EZ bar. Factories: [`chest-shoulder-presses.ts`](../../src/machines/chest-shoulder-presses.ts), [`chest-shoulder-flyes.ts`](../../src/machines/chest-shoulder-flyes.ts), [`chest-shoulder-machines-props.ts`](../../src/machines/chest-shoulder-machines-props.ts), and the existing `pec-deck.ts`, `lever-press.ts`, `lever-arms.ts`.

Every position below is in the machine's frame: floor at y = 0, the lifter's working position faces +Z, the lifter's left at +X. Angles of a state are degrees.

## Conventions every model here follows

- **Grip variants are separate models.** Where two handle shapes would sit where the other's hand or forearm goes (overhand T-bars and vertical grips on a pec deck arm, overhand and neutral grips on a shoulder press arm, forearm pads on the pec deck), each shape is its own GLB from one parameterized builder. The original ids (`pec-deck`, `shoulder-press-machine`, `plate-loaded-shoulder-press`) are unchanged, byte for byte, so the reps already built on them are not affected.
- **Pin and plate are separate models** for the same reason: a stack tower behind a machine and horns on its arms are different parts in different places.
- **Every arm is a node at its axle** with identity rotation at bind, a `pivot` anchor with its axis and limits, and its handles' `grip_*` parts on it. Plate-loaded arms carry `horn_<side>` (the collar) and `hornTip_<side>` points for `hornPlates`. Pin-loaded models carry a `stack` node (or `stack_L`/`stack_R`) and a `stackTravel` param.
- **Press state.** The lever presses (`pressArms` in `chest-shoulder-presses.ts`) all take `pressDeg` / `pressDegL` / `pressDegR`, degrees the arms have turned off their stops toward the press, so 0 is the stretch. Exercise drives read the hand's turn with `handOnLever` and multiply by the machine's sign (below). The flyes (`flyArms` in `chest-shoulder-flyes.ts`) take `closeDeg` / `closeDegL` / `closeDegR`, degrees from the open bind position toward the middle.
- **Loads.** A shared stack: `leverLoad(grasp, lift / radius / 2, pivot, falls, "press")`, where `falls` is minus the press sign. A stack per arm (`seated-decline-press`): the same expression, since each arm lifts its own half of the logged total. Plates: `hornLoad(grasp, 0.5, pivot, hornAt, bindHandle, "press")` with `hornPlates(machine, kg / 2)`.
- **Shared exercise builders** that prove each model: [`_lever-chest-press.ts`](../../src/exercises/_lever-chest-press.ts) (seated, reclined, lying, decline and standing presses), [`_pec-deck-fly.ts`](../../src/exercises/_pec-deck-fly.ts) (pec deck variants), [`_machine-fly.ts`](../../src/exercises/_machine-fly.ts) (incline and standing flyes), [`_pad-curl.ts`](../../src/exercises/_pad-curl.ts) (curls with the arms on a pad, dumbbells or EZ bar).

## Additions to the built upper-body machines (dossier item 1)

### `pec-deck-overhand`, `pec-deck-arm-pads`, `plate-loaded-pec-deck`

- **What.** The `pec-deck` frame, seat (top 0.45, rail −0.08..+0.12), vertical back pad and vertical axles over the shoulders at (±0.19, 1.97, 0.01), arm radius 0.62, with other things on the arms. Sources: the dossier's photos for the overhand T (`1a05c6f170d880cfb83be785c3640967_*`, `1a15c6f170d88061a160d397574438af_*`), [Cybex Ion] for the arm pads.
- **`pec-deck-overhand`**: a horizontal T-bar under each arm's drop at y 0.955 (the dossier: "the T with horizontal handles, palms down"). Each half is its own handle, grip `bar`, palm down, 0.106 m long, radius 0.016: `overhand_L/R` is the outer half at bind (for the flye), `overhandRear_L/R` the half toward the middle (for the rear-delt flye, the lifter facing the pad). Each hand holds the half behind the drop in its sweep, so the web of the hand pushes the drop; a first build had them the other way round, and the hands met past the drops with nothing to push. At the T (`openDeg` 90) the bars run fore and aft, at the squeeze side to side, so no world-fixed grip style holds through the rep: the proof leaves `style` out and the handles' palm normal sets the grip. The drops meet with the hands about 13 cm apart (`meet` [0.125, 0.15] in `_pec-deck-fly.ts`).
- **`pec-deck-arm-pads`**: a forearm pad on each arm, 0.10 × 0.36 × 0.06 m, at 0.33 m from the axle, from y 0.95 to 1.31 (params `padRadius`, `padBottomY`, `padTopY`), its face on the closing side: surface `arm_pad_L/R` (normal facing away from the closing direction, up +Y). A short neutral handle on its top, `pad_handle_L/R` at y 1.345, over the forearm's line just off the pad's face (axis along Z at bind, palm toward the closing side, 0.12 m), and a point `elbowRest_L/R` at the pad's foot, where the elbow sits. The parts are `arm_pad_L/R`, so contacts on them are `pec-deck-arm-pads.arm_pad_`.
- **`plate-loaded-pec-deck`**: the neutral grips of `pec-deck`, and in place of the stack a horn lever per arm behind the frame: nodes `horn_lever_L/R` turning about X at (±0.10, 0.55, −1.01), 0..60°, lever 0.42 m (`hornLever`), horns at (±0.15..±0.33, 0.45, −1.43). An arm's vertical axle cannot lift plates by gravity, so each arm drives its own horn lever by `hornLift` (0.24 m) per radian it turns away from `restDeg`, the same lift the stack gets. What a hand carries is `PEC_DECK_LIFT / armRadius / 2` of the logged total, as on the pin deck; `hornPlates(machine, kg / 2)` puts the plates on the levers.
- **State.** `openDeg` / `openDegL` / `openDegR` (−30..215), `restDeg`, `seatOffset`, as on `pec-deck`.
- **Exercises.** `overhand-grip-pec-deck-fly` (proof), `overhand-grip-machine-rear-delt-fly`, `single-arm-machine-rear-delt-fly` (`pec-deck-overhand`, `overhandRear_*`, `yawDeg` 180); `machine-fly-with-arm-pads` (proof), `single-arm-machine-fly-with-arm-pad` (`pec-deck-arm-pads`); `seated-plate-loaded-machine-chest-fly` (proof), `single-arm-plate-loaded-machine-chest-fly`, `plate-loaded-machine-rear-delt-fly`, `single-arm-plate-loaded-pec-deck-rear-delt-fly` (`plate-loaded-pec-deck`).
- **Notes.** On the arm-pad deck the hands drive the arms through `pad_handle_*`, which the engine can already do; the forearm is held on the pad by a goal on the pad's plane turned with the arm (`forearmPads` in `_pec-deck-fly.ts`). It is not a required contact: the body's one forearm anchor (`forearmMid`) is on the back of the forearm, a forearm's thickness from the pad. The two pad frames meet with the hands about 25 cm apart, which is where the squeeze ends (`meet` [0.25, 0.28]); closing further crossed the arms. A rep driven by the forearm alone, hands open, needs a limb-driven pad (see "Engine features").

### `shoulder-press-machine-overhand`, `plate-loaded-shoulder-press-neutral`

- **What.** The shoulder press frame (seat 0.44, back reclined 10°, rear axles (±0.42, 1.36, −0.92), pivot −60..12) with the other handle pair: the pin-loaded machine with the plate machine's overhand grips (`handle_L/R` at (±0.29, 1.07, −0.10), along X, 0.20 m) and the plate machine with the pin machine's forward-angled neutral grips (`handle_L/R` at (±0.27, 1.07, −0.08), axis (0, −0.34, 0.94), 0.175 m). Dossier rows 76–77 and photos `1a15c6f170d88076b7f5e24347a8d8a0_*`.
- **State.** `LeverPressState` (`lever-press.ts`): `pressDeg` (−12..60, negative X lifts), `seatOffset` (−0.08..0.12). The pin machine lifts its stack 0.30 m per radian.
- **Exercises.** `pin-loaded-machine-shoulder-press` and `neutral-grip-plate-loaded-machine-shoulder-press` (both proofs, on `seatedLeverShoulderPress`).

### `pin-loaded-incline-press`

- **What.** `plate-loaded-incline-press` (seat 0.44, back 15°, high rear axles (±0.44, 1.92, −0.70), overhand handles at (±0.29, 0.96, −0.07), pivot −40..8) with a cam stub on each arm and a 14-plate stack tower behind at z −1.36 in place of the horns. Stack 0.30 m per radian of the arms' mean press, travel 1.04 m (`stackTravel`).
- **Exercises.** `seated-pin-loaded-machine-incline-press` (proof); the plate machine keeps `seated-plate-loaded-machine-incline-press`, `seated-single-arm-plate-loaded-machine-incline-press`, `machine-super-incline-press`.

### `seated-dip-machine` (changed) and `pin-loaded-seated-dip`

- **What changed on `seated-dip-machine`.** A second grip pair, `wide_L/R`, 6 cm outside the narrow ones and 14 cm lower at (±0.30, 0.80, −0.03), same 55° nose-up tilt and length (0.175 m), on a bracket below the arm: the chest dip's outward grips. The arms' beams and axles moved out from x ±0.37 to ±0.45 (the uprights and floor frame with them): at the chest dip's stretch the elbows ride back and up level with the beams, and at ±0.37 the forearms sank 2.3 cm into them. Earlier builds of the grips at x ±0.32–0.34 and 2–10 cm below the narrow grips put the backs of the hands, then the forearms, into the beam and its bracket. The proof holds the elbows within 3 cm of over the wrists (`elbowFlare` −0.03..0.03), as the cue's "tucked" asks; a wider window let them flare onto the beams. A thigh roller over the thighs (node `thigh_pad`, rail `thigh_pad` along +Y, −0.08..+0.10; bind leaves the rollers 3 cm over a seated lifter's thighs at seat 0): two pads `thigh_pad_L/R` at x ±0.12, y 0.60, z 0.20 (surfaces facing down, colliders as capsules r 0.05), on a post from the lifter's left rail with a pop pin.
- **`pin-loaded-seated-dip`.** The same with a stack tower behind the axles at z −1.66 in place of the horns: the arm's rear end carries a cable point `cable_L/R`. Stack `DIP_LIFT` (0.35 m) per radian of the arms' mean push, travel 0.58 m.
- **State.** `SeatedDipState`: `dipDeg` (−12..40, positive X pushes the grips down), `seatOffset`, `thighPadOffset` (−0.08..0.10).
- **Exercises.** `seated-pin-loaded-machine-triceps-dip` (proof, narrow grips), `seated-plate-loaded-machine-chest-dip` (proof, wide grips and thigh roller), `seated-pin-loaded-machine-chest-dip`, and the existing `seated-plate-loaded-machine-triceps-dip`, re-checked after the change.

## New machines

### Lying chest press: `lying-chest-press`, `lying-chest-press-neutral`, `plate-loaded-lying-chest-press`, `plate-loaded-lying-chest-press-neutral`, `lying-decline-press`

- **What.** A flat bench with two press arms on axles at the head end: the Hammer Strength Iso-Lateral Horizontal Bench is the reference ([HS Horizontal Bench], 153 × 175 × 146 cm). The arms hang forward from axles at (±0.45, 0.95, −0.95) to handles resting over the lower chest at y 0.87, z −0.17; radius 0.784 m, so the handles rise within about 7° of plumb over the 0.33 m press.
- **Bench.** Pad 0.30 m wide, 0.07 m thick, top at y 0.45 (`padTopY`), from z −0.66 (head) to +0.52 (feet). Surface `back`: origin (0, 0.45, 0.15), **the point under the sacrum** (`restBackOnPad(..., { sacrumAlong: 0 })` puts the lower chest under the handles), normal +Y, up −Z (toward the head). The foot end keeps x ±0.27, z 0.35–0.60 clear for the feet: its cross foot spans only x ±0.15.
- **Handles.** Overhand (`lying-chest-press`, `plate-loaded-lying-chest-press`): `handle_L/R` along X from x ±0.42 to ±0.18 (centre ±0.30, 0.24 m long, radius 0.016), palm (0, 0.42, 0.91), facing the feet and up, as the heel of the hand sits under a pressed handle. Parallel (`-neutral`): `handle_L/R` along Z at x ±0.26, 0.16 m long, palm (∓0.87, 0.5, 0).
- **Moving parts.** `arm_L/R` about X, pivot −35..8: negative X lifts. `pressDeg` 0..35 (the arms rest on rubber stops on the uprights at 0). Pin models: a 14-plate stack tower behind the head end, `LYING_PRESS_LIFT` (0.35 m) per radian of the mean press, travel 0.58 m. Plate models: horns on each arm 30% of the way from the axle to the handle, pointing out.
- **Decline (`lying-decline-press`, plate-loaded, overhand).** The bench tilted 18° head down, sacrum point at (0, 0.66, 0.20) (`back`, normal (0, 0.95, −0.31)), a thigh pad rising 28° toward the feet (`seat`, origin (0, 0.66, 0.22)), and the knee and ankle rollers of `decline-bench`: `roller_0` (the knees bent over it) and `roller_1` (the shins behind it), colliders `roller_0`/`roller_1`, placed from a solved lifter: the knee roller deep in the crease of the knees, 15 cm from the joint and touching both thigh and calf (nearer the joint it sinks into one of them), the shin roller in front of the shins just above the ankles. The proof pins the knee joints relative to the knee roller and requires the shins on the shin roller. The thigh pad is 0.38 m long, ending short of the knee roller. Axles at (±0.45, 1.07, −0.88), handles at y 0.99, z −0.10. Param `declineDeg` 18.
- **Exercises.** `lying-pin-loaded-machine-chest-press`, `lying-neutral-grip-pin-loaded-machine-chest-press`, `lying-plate-loaded-machine-chest-press`, `lying-neutral-grip-plate-loaded-machine-chest-press`, `lying-machine-decline-press` (all proofs), `lying-single-arm-plate-loaded-machine-chest-press`, `lying-feet-up-plate-loaded-machine-chest-press`.
- **Notes.** Lie with the sacrum at `back.origin` (the builder's `sacrumAlong: 0`); the handles then start over the lower chest with the forearms plumb. The catalog's "multi-press with an adjustable backrest" is modelled as two machines, this one and the reclined press below, rather than one with a backrest setting.

### Standing chest press: `standing-chest-press`, `standing-chest-press-neutral`

- **What.** Plate-loaded standing press: the lifter stands on a footplate, back against a tall upright pad, the arms rising from axles low in front to handles beside the lower chest. Dossier item 3; the catalog's photos show the footplate's foot pedal and safety arm, which are scenery here.
- **Footplate.** Top y 0.10, 0.58 × 0.46 m centred at z 0.16: surface and footplate `footplate` (width 0.58, along −0.23..0.23). Back pad 0.30 m wide from y 0.78 to 1.86, face at z = 0: surface `back` at (0, 1.30, 0), normal +Z.
- **Arms.** Axles at (±0.42, 0.38, 0.64), radius 1.09 m to handles at y 1.38, z 0.20; pivot −5..35, **positive X presses** (forward and about 9 cm up over 0.40 m). Overhand: `handle_L/R` along X, centre ±0.28, 0.22 m, palm (0, −0.98, 0.17). Neutral: `handle_L/R` long upright grips leaning back 10° at x ±0.24, 0.36 m long (the hand's place along it sets its height), palm (∓0.94, 0, 0.34). Horns 45% of the way up each arm.
- **Exercises.** `standing-plate-loaded-machine-chest-press`, `standing-neutral-grip-plate-loaded-machine-chest-press` (proofs).

### Seated decline press: `seated-decline-press`, `plate-loaded-seated-decline-press`

- **What.** A seated press whose handles travel forward and down, from axles high in front: the dossier's estimate, after the Hammer Strength Iso-Lateral Decline [HS Decline]. Seat top 0.46 at z −0.01..0.29 on a rail (−0.06..0.14); back pad 8° from vertical, `back` origin (0, 0.50, −0.03).
- **Arms.** Axles at (±0.40, 1.93, 0.72), radius 1.05 m to overhand handles at (±0.27, 1.02, 0.20) (along X, 0.20 m, palm (0, −0.94, 0.34)). Pivot −40..8, negative X presses: the path starts about 29° below level and flattens to about 8° at a 0.40 m press. Use `seatOffset` 0.10 so the handles start at the lower chest.
- **Load.** Pin: one 15-plate stack per arm (`stack_L`/`stack_R` behind the seat at x ±0.27, z −0.80), `DECLINE_PRESS_LIFT` (0.42 m) per radian of that arm's press, travel 0.99 m; the catalog: "this style of machine normally has two weight stacks". Plate: a horn on an extension of each arm above and behind its axle.
- **Exercises.** `pin-loaded-machine-decline-press`, `plate-loaded-machine-decline-press` (proofs), `single-arm-plate-loaded-machine-decline-press`.

### Viking press: `viking-press`

- **What.** A standing overhead press on one lever frame (two rails joined by cross bars) hinged at hip height behind the lifter. Sources: [Strength Shop Viking] (handle height 93–154 cm over 13 settings), the dossier's item 5.
- **Hinge behind the lifter.** The dossier puts the hinge in front of the lifter but also says the handles move toward the lifter at lockout, and its estimate (hinge at y 0.15, 1.0–1.2 m lever) cannot reach its own 1.95 m lockout. A lever whose handles move toward the lifter as they rise must be hinged behind the lifter, as the strongman machines are (the hinge at the machine's front, the lifter facing away from it). So: hinge at (0, 0.85, −2.60), levers 2.85 m to the handles, the lifter facing +Z away from the hinge. A first build hinged the levers at y 0.25, 2.0 m back: the handles then moved 0.45 m back over the rise, the lockout landed behind the head and the solved lifter arched and tipped (centre of pressure 15.7 cm off the feet). Raising the hinge to hip height and lengthening the levers keeps the arc near vertical.
- **Platform.** Top y 0.06, 0.96 × 0.76 m: surface and footplate `platform`.
- **Lever.** Node `lever` about X, pivot −24..6: **negative X raises** (`raiseDeg` 0..24). At bind the handles rest on rubber stops at y 1.47, z 0.18, in front of the shoulders; about 12° raises them to y ≈ 2.02, moving 0.18 m back toward the hinge. Handles: `handle_L/R` neutral grips along the rails at x ±0.22 (0.16 m, radius 0.017), and `pronated_L/R`, the outer ends of the front bar at x ±0.27..0.38 (0.11 m, radius 0.0205). Horns at 1.15 m from the hinge, behind the lifter. The model is asymmetric in Z only (`asymmetric` param set so the x-centring check is skipped: it is centred in X).
- **Exercises.** `machine-viking-press` (proof).

### Incline fly: `incline-fly-machine`

- **What.** Plate-loaded incline fly: a 40° backrest with two fly arms on axles along the backrest through the lifter's shoulders. Dossier item 6.
- **Bench.** Seat top 0.44 (`seat`, (0, 0.44, 0.17), fixed); backrest 0.85 m at 40° from (0, 0.45, −0.02) (`back`, normal (0, 0.77, 0.64)). Where a reclined lifter's shoulder joints sit is a param, `shoulder` (0.19, 0.89, −0.37), measured from a solved pose on it. The floor frame's front cross sits under the seat (z 0.17), so the planted feet are clear of it.
- **Arms.** Hubs 0.95 m up the backrest's axis past each shoulder at (±0.19, 1.50, −1.10), axis (0, 0.64, −0.77) (the backrest's up). Radius 0.62 m to neutral grips along the backrest axis at the shoulders' level (`handle_L/R` at (±0.81, 0.88, −0.35), 0.22 m, palm (0, 0.77, 0.64), off the backrest). `closeDeg` 0 holds them out to the sides in the backrest's plane, 90 over the hubs, about 108 together over the chest; −25..115 (arm_L turns negatively about its axis to close; `turnAbout` converts the tilted turn to Euler XYZ). Horns on counter-arms 30° behind each handle, so the plates rise as the arms close.
- **Exercises.** `incline-machine-fly` (proof), `single-arm-incline-machine-fly`.

### Standing pec fly: `standing-pec-fly`

- **What.** Pin-loaded standing fly: arms on axles along Z in front of the shoulders, sweeping from level out to the sides down and in to in front of the hips. Dossier item 7.
- **Footplate.** Top y 0.10, 0.66 × 0.46 m centred at z 0: `footplate`. Param `shoulder` (0.19, 1.50, 0.02): the shoulder joints of the lifter on the plate with a 15° hip hinge and soft knees.
- **Arms.** Hubs at (±0.19, 1.50, 0.48) on a column in front, axis +Z, radius 0.62 m to horizontal handles running back toward the lifter (`handle_L/R` at (±0.81, 1.50, 0.29), axis −Z, palm down, 0.22 m). `closeDeg` 0 = level out to the sides, about 105 = handles together low in front; −30..115. Stack tower in front (z 1.05), `STANDING_FLY_LIFT` (0.24 m) per radian of the mean sweep.
- **Exercises.** `standing-machine-chest-fly` (proof), `standing-single-arm-machine-pec-fly`.

### Reclined incline press: `incline-bench-press-machine`, `pin-loaded-incline-bench-press`, `pin-loaded-incline-bench-press-neutral`

- **What.** The "lie down on the machine's back pad" incline press: backrest 40° above the floor, seat 0.44 (rail −0.06..0.10), axles low behind the head at (±0.44, 0.92, −1.02), handles resting over the middle of the chest at y 1.10, z −0.16 (radius 0.88 m); the press runs within 10° of plumb. Dossier family "Incline lever press, seated and reclined".
- **Handles.** Overhand (`incline-bench-press-machine` plate-loaded, `pin-loaded-incline-bench-press`): along X, centre ±0.29, palm (0, 0.5, 0.87). Parallel (`pin-loaded-incline-bench-press-neutral`): along the backrest's up at x ±0.25, 0.16 m, palm (∓0.87, 0.5, 0).
- **Moving parts.** Pivot −40..8, negative X presses. Pin: `LYING_PRESS_LIFT` per radian, travel 0.58 m.
- **Frame.** Side rails and their front cross run out to z 0.90, past the lifter's feet, and the centre beam stops at z 0.30, so the feet stand between the rails; a first build crossed at z 0.50, under the heels.
- **Exercises.** `plate-loaded-machine-incline-bench-press`, `reclined-pin-loaded-machine-incline-press`, `reclined-neutral-grip-pin-loaded-machine-incline-press` (proofs), `single-arm-plate-loaded-machine-incline-bench-press`.

## Props and stands (dossier item 11)

### `tall-back-pad`

- A standing preacher stand for `standing-back-supported-dumbbell-biceps-curl` (no passing proof yet, see below): pad 0.50 × 0.48 m, its top at 1.45 m, leaning back 10°, on a post with an open U-shaped floor frame: side rails at x ±0.34 run 0.34 m forward of the post, so the lifter stands between them. Surface `back` at (0, 1.25, −0.02), normal (0, 0.17, 0.98): the upper back and the backs of the upper arms rest on it. Dossier: pad top 1.35–1.45 m, triceps on it from about 1.05 to 1.40 m. Static (`tallBackPadMachine`).

### `prop-dumbbell-fat`

- `prop-dumbbell` at 22.5 kg with a 57 mm (2.25 in) rubber sleeve on its handle: `grip` radius 0.0285, 0.122 m long. Use `fatGripDumbbellProp(id)` and `propHandles("prop-dumbbell-fat").grip`; `holdGrasp`/`carryProp` take the radius from the handle. Proved on `standing-fat-grip-dumbbell-hammer-curl` (the standing curl builder `_standing-curl.ts` takes a `dumbbell` override); it is the prop for `fat-grip-dumbbell-preacher-hammer-curl` and `single-arm-fat-grip-dumbbell-preacher-hammer-curl`, whose preacher posture does not pass yet (below).

### `prop-ez-bar` outer camber

- The outer camber now runs from x ±0.27 (z 0.038) to ±0.35 (z 0), 25° off the shaft, and carries a grip sleeve over its whole length: new handle `outerAngled_L/R` at (±0.31, 0, 0.019), axis toward the centre ((∓0.90, 0, 0.43)), 0.075 m. Hands on it are 0.62 m apart (1.6 shoulder widths), semi-supinated. Its palm normal is +Y (palms up with the bar resting as built): the catalog's "you may have to rotate it" is the point, the outer camber is held with the bar turned over, and a first build with the palms facing −Y twisted the hands 30–90° across the sleeve. `outer_L/R` (straight, 0.47 m apart) and `inner_L/R` (angled, 0.31 m) are unchanged. Proved on `wide-grip-ez-bar-biceps-curl`; `wide-grip-ez-bar-preacher-curl` waits on the preacher posture (below).

## Fit evidence

`bun exercise-motion/scripts/batch-qa.ts <slug> --explain` on the proofs, every one with 0 errors, 0 GLB or cable clips and every form check passing; contact gaps are at the start and peak, negative into the pad; grasps are off-axis / along the handle. Each was rendered with `render-3d.ts <slug> --strip 8 --closeups` and looked at.

| Model | Proof | Range and fit |
| --- | --- | --- |
| `pec-deck-overhand` | `overhand-grip-pec-deck-fly` | T at the start (upper arms 4° forward of the shoulders), hands 12.5 cm apart at the squeeze; seat and back pad −0.8 cm; grasps ≤ 3 mm off-axis |
| `pec-deck-arm-pads` | `machine-fly-with-arm-pads` | T to hands 28 cm apart at the pads' meeting; seat −0.8, back −0.8..−1.1 cm; grasps ≤ 0.4 cm along |
| `plate-loaded-pec-deck` | `seated-plate-loaded-machine-chest-fly` | T to hands 0.4 cm apart; seat and back −0.8 cm |
| `shoulder-press-machine-overhand` | `pin-loaded-machine-shoulder-press` | handles 5.5 cm over the shoulders to elbows at 4°; backrest −0.6..−1.1 cm |
| `plate-loaded-shoulder-press-neutral` | `neutral-grip-plate-loaded-machine-shoulder-press` | 5.2 cm over the shoulders to 4°; backrest −0.7..−1.0 cm |
| `pin-loaded-incline-press` | `seated-pin-loaded-machine-incline-press` | handles at 99 cm in the 91–102 cm chest band, forearms 45° at the start, elbows to 5°; head, back and hips on the pad |
| `seated-dip-machine` (wide grips, thigh roller) | `seated-plate-loaded-machine-chest-dip` | elbows 115° and 28 cm behind the shoulders to 8°, arms 15° from hanging at the finish, trunk lean ≤ 18.3°; seat −0.8, back pad −0.8..−1.4 cm |
| `pin-loaded-seated-dip` | `seated-pin-loaded-machine-triceps-dip` | 118° to 10°, elbow flare ≤ 2.1 cm, trunk lean ≤ 1.8° |
| `lying-chest-press`, `-neutral`, `plate-loaded-lying-chest-press`, `-neutral` | `lying-pin-loaded-machine-chest-press`, `lying-neutral-grip-pin-loaded-machine-chest-press`, `lying-plate-loaded-machine-chest-press`, `lying-neutral-grip-plate-loaded-machine-chest-press` | elbows to 5–6°, forearms within 5.1 cm of plumb under the handles; upper back and buttocks −0.8..−1.0 cm |
| `lying-decline-press` | `lying-machine-decline-press` | elbows to 5°, forearms within 5.0 cm of plumb; upper back −0.7 cm, shins 0.9 cm off the shin roller (required contact) |
| `standing-chest-press`, `-neutral` | `standing-plate-loaded-machine-chest-press`, `standing-neutral-grip-plate-loaded-machine-chest-press` | elbows to 5°, elbows within 5.4 cm of the handles' level; back pad −0.7..−0.8 cm |
| `seated-decline-press`, `plate-loaded-seated-decline-press` | `pin-loaded-machine-decline-press`, `plate-loaded-machine-decline-press` | elbows to 5°, within 5.4 cm of the handles' level; seat −0.7..−1.0, back −1.1..−1.2 cm |
| `viking-press` | `machine-viking-press` | elbows 135° at the rack to 12° at lockout, shoulders 53° to 166°; heels and balls 0.1–0.2 cm off the platform; centre of pressure ≥ 3.7 cm inside the feet |
| `incline-fly-machine` | `incline-machine-fly` | open to hands 0.4 cm apart; seat and back −0.7 cm |
| `standing-pec-fly` | `standing-machine-chest-fly` | level out to the sides to hands 3.0 cm apart in front of the hips |
| `incline-bench-press-machine`, `pin-loaded-incline-bench-press`, `-neutral` | `plate-loaded-machine-incline-bench-press`, `reclined-pin-loaded-machine-incline-press`, `reclined-neutral-grip-pin-loaded-machine-incline-press` | elbows to 5°, forearms within 5.2 cm of plumb; seat and back −0.6..−0.8 cm |
| `prop-dumbbell-fat` | `standing-fat-grip-dumbbell-hammer-curl` | 7° to 131°, neutral grip throughout, upper arms swing 1° |
| `prop-ez-bar` outer camber | `wide-grip-ez-bar-biceps-curl` | 3° to 127°, hands 62 cm apart, upper arms ≤ 8.4° forward |

Re-checked after the shared changes, all passing: `pec-deck-fly`, `seated-plate-loaded-machine-triceps-dip`, `seated-plate-loaded-machine-incline-press`, `neutral-grip-pin-loaded-machine-shoulder-press`, `plate-loaded-machine-shoulder-press`, `pin-loaded-machine-chest-press`, `plate-loaded-machine-preacher-curl`, `machine-crunch-with-overhead-handles`, `ez-bar-skull-crusher`. `neutral-grip-machine-rear-delt-fly` fails as before (abdomen 6.6 cm into the `pec-deck` chest pad, audit `docs/audit/c-lever-pin-machines.md`); the `pec-deck` model is unchanged.

## Proofs that do not pass yet

- **Curls with the arms on a pad** (`_pad-curl.ts`): `fat-grip-dumbbell-preacher-hammer-curl` and `wide-grip-ez-bar-preacher-curl` on `preacher-bench`, `standing-back-supported-dumbbell-biceps-curl` on `tall-back-pad`. On the preacher bench the solver cannot hold the backs of both upper arms on the sloped pad with the armpits over its edge while keeping the chest, the forearms and the weights out of the pad; on the tall pad a flat pad cannot carry both the upper back and the backs of the arms hanging beside the trunk, so the arms or forearms sink into it. Both need a body-to-pad contact that lets the arm settle onto a surface it presses (a soft-contact or "rest on pad" constraint for limbs, not only for the trunk), which `restOnPlane` on one anchor does not give. The specs stay out of the tree until then; the fat dumbbell and the EZ camber are proved standing instead.

## Engine features these models wait for

- **Limb-driven pad.** `pec-deck-arm-pads` (and `single-arm-machine-fly-with-arm-pad`) drive the arm from the forearm on the pad. The proof drives it through the pad handle the hand holds; an open-handed rep needs a pivot whose angle follows a body anchor in contact with a pad.
- **Tilted axles** work in the factories (`turnAbout` in `chest-shoulder-flyes.ts`) since a node's rotation is an Euler XYZ offset; `handOnLever` already reads a turn about any axis.
