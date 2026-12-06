# Leg press and squat machines

The leg press and squat machines from `docs/research/g18-leg-machines.md`: twelve models built in `scripts/machines/defs/leg-squat-machines.py`, with the changes that dossier asked of `leg-press-45` and `seated-leg-press` (in `scripts/machines/machines.py`). Coordinates are metres, +Y up, the lifter facing +Z with his left at +X. Every model is placed around the canonical lifter (`src/body.ts`): a design pose says where his ankle, hip and trunk sit at the ends of the rep, and the pads, axles and rails follow from it. So the geometry fits that body exactly, and dimensions marked as an estimate came from that fit, not from a spec sheet.

Shared conventions:

- **Bind** is the state the GLB is built in, and it is where the factory's defaults put the machine. For a sled or carriage it is the bottom stop. For a lever it is the stop the lever rests on.
- **Footplates** built with the module's `footplate()` helper are a part called `<name>_plate`. The rest name the part after the footplate. Every exercise's `required` contacts must use the part name the table below gives.
- **Pads that ride a driven node** (back pads, shoulder pads, seats on carriages and levers) can't carry trunk contacts in the engine yet. `src/exercises/_leg-machines.ts` works around this: `restOnMovingPad` moves the pad's plane by the same motion that drives the node, either `slideBy(rail.dir)` for a carriage or `turnAbout(pivot, angle)` for a lever. `rideBackAndShoulderPads` applies it to the back, sacrum and both shoulder tops. Drop these helpers once the engine carries pad contacts on driven nodes.
- **Levers follow the body, not an extra.** An arm angle solved as an extra unknown is interpolated separately from the pose between keys, so mid-rep the pads drift off the lifter. Each lever squat derives its arm angle from the body instead, and the factory's `drive` reads it every frame:
  - from the trunk's turn in `_lever-squat.ts` (`trunkTurn`);
  - from the shoulders in `leverage-machine-squat.ts`;
  - from the left hand in `machine-lunge.ts` (`handOnLever`).

  Sleds and carriages can stay extras, because a straight rail interpolates linearly.
- Adjustment nodes (footplate tilt, back recline, seat offset, safety arms, stops) are only given a node state when they differ from their default. Under `drive`, every listed node becomes an animated prop.

## Summary

| id | Triangles | Factory | Proof exercise | Result |
|---|---|---|---|---|
| `hack-squat` | 8,612 | `hackSquatMachine` | `hack-squat` | pass |
| `pendulum-squat` | 8,684 | `pendulumSquatMachine` | `pendulum-squat` | pass |
| `pendulum-squat-v-squat` | 8,000 | `vSquatMachine` | `machine-v-squat` | pass |
| `pendulum-squat-pin-loaded` | 9,156 | `pinLoadedSquatMachine` | `pin-loaded-machine-squat` | pass |
| `leverage-squat` | 4,284 | `leverageSquatMachine` | `leverage-machine-squat` | pass |
| `belt-squat-lever` | 3,676 | `beltSquatLeverMachine` | scratch pose only | waits on `prop-belt` and a pelvis load |
| `belt-squat-pulley` | 5,396 | `beltSquatPulleyMachine` | scratch pose only | waits on `prop-belt` and a pelvis load |
| `horizontal-hack` | 11,540 | `horizontalHackMachine` | `horizontal-hack-squat` | pass |
| `horizontal-hack-seated` | 6,088 | `seatedHackMachine` | `seated-hack-squat` | pass |
| `vertical-leg-press` | 4,936 | `verticalLegPressMachine` | `vertical-leg-press` | pass |
| `leverage-leg-press` | 6,012 | `leverageLegPressMachine` | `leverage-leg-press` | pass |
| `lunge-machine` | 4,864 | `lungeMachine` | `machine-lunge` | pass |
| `leg-press-45` (changed) | 7,720 | `legPress45Machine` | `45-deg-leg-press` | pass |
| `seated-leg-press` (changed) | 10,976 | `seatedLegPressMachine` | `pin-loaded-leg-press` | pass |

"Pass" means `batch-qa` reports no errors and every form check passes: no `mesh-clip`, `mesh-self` or `mesh-floor` error, hands and feet on the equipment through the whole rep, and full range. Muscle-load warnings were not worked on.

## `hack-squat`: 45° linear hack squat

Hammer Strength style. A carriage carries the back pad, two shoulder pads, the fixed handles and two plate horns up 45° rails. The lifter stands on a fixed footplate facing down the rails, his back on the pad.

- **Sources.** 216 × 155 × 153 cm overall and the 45° press angle come from [LF Hack]. The carriage's 45 kg comes from the dossier. The pad and plate sizes are estimates fitted to the canonical lifter: back pad 0.32 × 0.64 m, shoulder pads 0.10 × 0.22 m and 0.27 m apart centre to centre, footplate 0.74 × 0.55 m.
- **Settings.**
  - `footplateDeg`: 20 to 30° toes-up, default 25°. The `footplate` node hinges at the plate's heel edge.
  - `carriageTravel`: 0 to 0.70 m up the rails.
- **Moving parts.**
  - `carriage` slides along `rails.carriage`, direction (0, 0.71, −0.71), 0 to 0.70 m. Bind is the bottom stops, with the hips at their deepest.
  - `footplate` turns on `pivots.footplate`, ±5° about the default.
  - Params: `railDeg` 45, `lockoutTravel` 0.55 (the design pose with the legs fully straight), `carriageKg` 45, `footplateDeg` 25.
- **Anchors.**
  - surfaces: `back`, `head`, `shoulder_L`, `shoulder_R` (all on `carriage`), `footplate`
  - footplate: `footplate`, part `footplate_plate`
  - handles: `handle_L`, `handle_R`, which point forward beside the shoulder pads
  - points: `horn_L/R`, `hornTip_L/R`
  - parts: `back_pad`, `head_pad`, `shoulder_pad_L/R`, `carriage_spine`
- **Fit.** In `hack-squat`, the knee runs 10 → 110° while the carriage travels 0.46 → 0.08 m. So 0.46 m of the 0.70 m is used, and the stops sit about 8 cm under the deepest rep. The grips stay within 1 mm of the handle axis.
- **Exercises.** `hack-squat`, `pause-hack-squat`.
- **Notes.**
  - Hold the handles with **no grip style** (`holdGrasp(body, g, ctx.live)`). The fists sit beside the head with the elbows out and the thumbs pointing back at the pad, and the neutral style would force the thumb forward.
  - Use the arm hints in `HANDS_BY_HEAD`.
  - The shoulder pads tilt 20° outward so they sit on the tops of the shoulders, not the neck.

## `pendulum-squat`: pendulum squat

The back pad and shoulder pads hang on an arm from an axle in front of the lifter, past the footplate. As the arm swings down, the pads move down and forward.

- **Sources.** The overall shape follows [Nautilus Pendulum] and [Rogers PSP]: a three-sided frame, with plate horns behind the pad. The axle's place is computed. It is the one point that carries the canonical lifter's trunk from its bottom pose onto its top pose with his back fixed on the pad. That gives an axle at (y 0.75, z 1.24), lower and further forward than the dossier's 1.6 m estimate.
- **Settings.**
  - `footplateDeg`: ±10° about 20° toes-up.
  - `liftDeg`: 0 to 35°.
- **Moving parts.**
  - `arm` turns on `pivots.arm` about +X, 0 to 35°. Positive raises the pads. Bind is the bottom stop.
  - `footplate` turns on `pivots.footplate`.
  - Params: `lockoutDeg` 25, `footplateDeg` 20.
- **Anchors.**
  - surfaces: `back`, `head`, `shoulder_L/R` (on `arm`), `footplate`
  - footplate: `footplate`, part `footplate_plate`
  - handles: `handle_L/R`
  - points: `horn_L/R`, `hornTip_L/R`
- **Fit.** In `pendulum-squat`, the knee runs 8 → 122° and the arm 24.2° → 3.5°, out of 35° available.
- **Exercises.** `pendulum-squat`.
- **Notes.**
  - Build exercises with `leverSquat()` in `src/exercises/_lever-squat.ts`, which drives the arm from the trunk.
  - The arm's side beams run outside the hips. An earlier fork between the legs clipped the forearms.

## `pendulum-squat-v-squat`: V-squat

Hammer Strength style. The pads ride a lever pivoting low behind the lifter.

- **Sources.**
  - 247 × 107 × 205 cm overall, six 20 kg plates an arm, and a 24.5 kg starting resistance, from [LF V-Squat].
  - The axle at (y 1.37, z −1.37) is computed from the trunk poses, as for the pendulum.
- **Settings.**
  - `footplateDeg`: ±10° about 10°.
  - `liftDeg`: the factory takes it positive; the lever turns negative.
- **Moving parts.**
  - `lever` on `pivots.lever`, −32 to 0°. Negative raises the pads.
  - `footplate` on `pivots.footplate`.
  - Params: `lockoutDeg` 23, `footplateDeg` 10, `startKg` 24.5.
- **Anchors.** The same names as the pendulum. The pads ride `lever`.
- **Fit.** `machine-v-squat`: knee 6 → 104°, lever −22.2° → −1.5°, out of −32° available. The heels sit 0.22 m up the plate. Lower placements hit the ankle's 35° dorsiflexion limit.
- **Exercises.**
  - `machine-v-squat`.
  - `reverse-v-squat`, which faces the pad and has no back contact. That needs a chest contact on the shoulder pads and isn't proven.

## `pendulum-squat-pin-loaded`: pin-loaded (selectorized) squat

The back and shoulder pads ride an arm pivoting at a weight-stack tower behind the lifter. The footplate is flat.

- **Sources.** The catalog's equipment photo `3c85c6f170d8808f88fde7aabc5fa9af`. No spec sheet was found, so the sizes are estimates fitted to the lifter. The axle at (y 1.21, z −1.07) is computed.
- **Moving parts.**
  - `arm` on `pivots.arm`, −34 to 0°. Negative raises.
  - `stack` lifts 0.09 m per radian of arm turn (`camRadius`), up to `stackTravel` 0.45 m.
  - Params: `lockoutDeg` 25, `footplateDeg` 0.
- **Anchors.** The pendulum's names, but the platform's footplate part is `footplate_plate`.
- **Fit.** `pin-loaded-machine-squat`: knee 6 → 108°, arm −24° → 0°, out of −34° available. The stack lifts 0.038 m.
- **Exercises.** `pin-loaded-machine-squat`. The catalog has no instructions for it, so the spec's cues are the standard squat cues.

## `leverage-squat`: leverage squat (shoulder-pad lever, facing the column)

Titan style. A column stands in front of the lifter, with a lever pivoting on it. The lever runs back to a yoke of two shoulder pads with handles. There is no back pad: the trunk leans forward as in a free squat.

- **Sources.** The equipment photo `2fc5c6f170d8809a90dddd5c9867f948` (62 in tall). The geometry is computed from the canonical lifter's shoulder path: standing at (y 1.59, z 0.00), deepest squat at (1.08, −0.05). That puts the axle at shoulder height on the column, at (y 1.22, z 1.15), with a 1.21 m radius. The dossier's estimate had a low pivot; a low pivot can't carry the yoke nearly straight down over the feet.
- **Settings.** `liftDeg`, 0 to 36°. Positive raises the yoke.
- **Moving parts.**
  - `lever` on `pivots.lever`, 0 to 36°. Bind is the stopper, a little below the deepest squat.
  - Params: `lockoutDeg` 28.5 (the canonical lifter standing), `platformY` 0.10.
- **Anchors.**
  - surfaces: `shoulder_L/R` (on `lever`, normal −Y), `footplate`
  - footplate: `footplate`, whose part is `platform`
  - handles: `handle_L/R`, vertical, beside and ahead of the pads
  - points: `yoke` (the pads' midpoint at bind), `horn_L/R`, `hornTip_L/R`
- **Fit.** `leverage-machine-squat`: knee 2 → 109°, hip 18 → 118°, lever 27.2° → 4.9°, out of 36° available.
- **Exercises.**
  - `leverage-machine-squat`.
  - `leverage-squat-machine-good-morning`: a hip hinge under the same pads, which should fit.
  - `leverage-squat-machine-lunge`: a multi-stage step-back, not feasible.
  - `pro-power-squat`: the facing direction is unconfirmed.
- **Notes.**
  - The vertical handles put the forearms at full supination and the wrists at their deviation limit. That is a warning, not an error.
  - Moving the handles fore and aft beside the pads made things much worse: the fists crowd the head, and the lever beam strikes it.

## `belt-squat-lever`: lever-arm belt squat

A raised platform. A lever pivots low at the front and runs back between the feet to a chain hook under the hips, with a plate horn near its end, a swing-out safety arm and a handlebar in front.

- **Sources.**
  - Platform 1.24 × 0.61 m and lever 0.99 to 1.24 m long, from [Titan Belt]. The model's lever is 1.15 m.
  - 198 × 160 × 132 cm overall, from [HS Belt].
  - Platform height 0.20 m is an estimate.
- **Settings.**
  - `leverDeg`: −12 to 22°. Positive raises the hook.
  - `safetyDeg`: 0 to 90°.
- **Moving parts.**
  - `lever` on `pivots.lever` at the front pivot (y 0.45, z 1.10). Bind is level.
  - `safety_arm` on `pivots.safety_arm`, about +Y.
  - Params: `platformY` 0.20, `leverLength` 1.15.
- **Anchors.**
  - surfaces / footplates: `platform`
  - hooks: `chain` (the belt chain's end, on `lever`)
  - points: `hook`, `horn`, `hornTip`, `grip_L`, `grip_R` (bar grip positions at ±0.22)
  - handles: `bar`, along X at (y 1.40, z 0.55), 0.84 m usable
- **Fit (scratch pose, not committed).** The lifter squats with his feet either side of the lever and his hands on the bar at ±0.22. The lever follows the hips through a 0.30 m chain. Knee 5 → 110° with no errors.
- **Exercises.** `lever-arm-machine-belt-squat`, plus the two lever-arm Romanian deadlifts.
- **Waits on:**
  - `prop-belt`;
  - an engine load at a body anchor (`pelvisFront`), pulling toward a point (`hooks.chain`).

  Without them nothing loads the body. The Romanian deadlifts also need a bar hung from the chain.

## `belt-squat-pulley`: pulley belt squat

An upright frame. The cable comes straight up through the middle of the platform from a pulley and lifts a plate trolley behind. The handles are on the uprights.

- **Sources.** The catalog's equipment photo `2685c6f170d880648f67d1ece3a70bb2`. The sizes are estimates. The trolley rises one for one with the cable.
- **Settings.** `trolleyTravel`, 0 to 0.9 m.
- **Moving parts.** `trolley` on `rails.trolley`, straight up, 0 to 0.9 m.
- **Anchors.**
  - surfaces / footplates: `platform`, 1.1 m wide
  - pulleys: `belt` at (0, 0.22, 0), exit straight up, `stackNode` `trolley`, `travelRatio` 1
  - handles: `handle_L/R`, vertical neutral grips at (±0.38, 1.05, 0.15)
  - points: `horn_L/R` (on `trolley`)
- **Fit (scratch pose, not committed).** At the bottom, the feet straddle the cable exit and the hands are on the handles. With no belt pulling the hips down, the top leans back and the centre of pressure falls 18.6 cm outside the feet. The engine gap shows up directly as an off-balance error.
- **Exercises.** `pulley-machine-belt-squat`, plus the two pulley Romanian deadlifts.
- **Waits on:** the same as the lever model, with the cable as a tether from `pulleys.belt` to the belt.

## `horizontal-hack`: horizontal (pin-loaded) hack squat

The lifter lies on a carriage with his head toward −Z and his shoulders under shoulder pads. His feet are on an upright plate at +Z. He presses himself and the carriage away up a 10° rail. The stack stands on his left beside the plate.

- **Sources.** The catalog's equipment photo `3575c6f170d880d9bbd6f988ea55aba3`. Its recline (0 to 15° from level) and its roughly 0.5 m of travel are dossier estimates. The rest is fitted to the lifter.
- **Settings.** `carriageTravel`, 0 to 0.62 m.
- **Moving parts.**
  - `carriage` on `rails.carriage`, direction (0, 0.17, −0.98), away from the plate.
  - `stack` rises one for one with the carriage, up to 0.59 m.
  - Params: `railDeg` 10, `lockoutTravel` 0.38, `stackTravel` 0.59, `stackRatio` 1, `asymmetric` (the stack is on the left).
- **Anchors.**
  - surfaces: `back`, `head`, `shoulder_L/R` (on `carriage`), `footplate`
  - footplate: `footplate`, part `footplate`, 0.62 m tall
  - handles: `handle_L/R`, beside the head
- **Fit.** `horizontal-hack-squat`: knee 10 → 103° (hip 16 → 72°), carriage 0.34 → 0 m, out of 0.62 m available. The stack touches down at the bottom.
  - The heels sit 0.38 up the plate. Lower placements max the ankle and lift the back off the pad.
  - The toes are turned out only 0.10 rad. Wider settings push the knees off the foot line.
- **Exercises.** `horizontal-hack-squat`. The calf raise is not built; see the notes.
- **Notes.**
  - The design stroke was 0.48 m. It's now 0.38 m, because at the old bind the knees reached 125° with the heels off the plate.
  - Hold the handles like the hack squat's (no grip style, `HANDS_BY_HEAD`).
  - `rest` is travel 0, the stack on its pins. Specs drive `carriageTravel` from the shoulders with `padOnLimb` on `shoulder_L`: the back pad runs along the rail, so it can't read the travel. The stack loads the shoulders through `padLoad` on both shoulder pads, and the back pad is a `rideContact`.
  - The rubber stops end 0.30 m below the hips, where the carriage's foot blocks reach at bind. They used to overlap the blocks by 2 cm.
  - The calf raise isn't built. With the balls of the feet on the plate's lower edge, straight legs need about 25° of hip extension, past the body's 20°. The pelvis lifts off the pad and the ankles never dorsiflex.

## `horizontal-hack-seated`: seated hack squat

A seat and back pad (20° off upright) on a carriage that slides up and back along 35° rails. The footplate is fixed in front, and the plates load on the carriage's horns.

- **Sources.** The catalog's equipment photo `2f65c6f170d880b4ba50fbd9b02ab069`. The dossier estimates about 30° rails. The rest is fitted to the lifter:
  - Footplate 65° from level, its ankle point at (y 0.52, z 0.42), so the leg line at lockout runs about 22° below level.
  - Seat only 0.26 m deep, so the sloping thighs clear its front edge.
  - Handles beside the hips at (±0.32, 0.59, −0.14), their grips rising 45° toward the plate. At z −0.04 they sat 0.66 m from the shoulder, past a straight arm. Level, they lay 55° off the forearm, which reaches down and forward about 36° off vertical. Either way, the wrists sat at their 30° deviation limit.
- **Settings.** `carriageTravel`, 0 to 0.50 m.
- **Moving parts.**
  - `carriage` on `rails.carriage`, direction (0, 0.57, −0.82). Bind is the bottom stop.
  - Params: `railDeg` 35, `seatTopY` 0.62, `footplateDeg` 65, `carriageKg` 40.
- **Anchors.**
  - surfaces: `seat`, `back` (on `carriage`), `footplate`
  - footplate: `footplate`, part `footplate_plate`
  - handles: `handle_L/R`, along Z
  - points: `horn_L/R`, `hornTip_L/R`
- **Fit.** `seated-hack-squat`: knee 15 → 89° (hip 62 → 106°), carriage 0.27 → 0 m, out of 0.50 m available. Grips stay within 1 mm.
  - The heels sit 0.18 up the plate. At 0.12 the top stops at 22°: the carriage settles near 0.26 m whatever the start key asks, so lower feet only bend the knees more.
- **Exercises.** `seated-hack-squat`.
- **Notes.**
  - Use `ground: "heel_L"`. The feet are the part fixed to the world.
  - `rest` is travel 0, the carriage on its bottom stop. Specs drive `carriageTravel` from the pelvis with `padOnLimb` on `seat`. The plates load the seat through `padLoad(..., { kg: 40, plates: true })`, and the seat and back pads are `rideContact`s.

## `vertical-leg-press`: vertical leg press

The lifter lies on his back on a pad 0.32 m up, with his hips under a footplate. The sled rides vertical rails overhead, and the plates load on its horns.

- **Sources.** 135 × 157 × 183 cm overall, from [Vertical LP] (Body-Solid GVLP). The pad height and the footplate (0.62 × 0.46 m) are estimates fitted to the lifter.
- **Settings.** `sledTravel`, 0 to 0.62 m straight up.
- **Moving parts.**
  - `sled` on `rails.sled`. Bind is the bottom stop, with the plate at y 0.92, z −0.05.
  - Params: `sledKg` 30.
- **Anchors.**
  - surfaces: `back` (normal +Y, up −Z), `head`, `sled`
  - footplate: `sled`, its normal pointing down and its up toward the head, so the toes point at the head; the part is `footplate`
  - handles: `handle_L/R` beside the hips, their tops tilted 30° toward the head
  - points: `horn_L/R`, `hornTip_L/R`
- **Fit.** `vertical-leg-press`: knee 10 → 66° with the hip at 92 → 120°, sled 0.45 m of 0.62 m.
  - The depth is limited by the hip. At knee 72° the hip reaches its 125° limit and the thighs press into the abdomen past the soft-tissue allowance.
  - The proof's depth check accepts 60° and up ("as far as the hips allow").
- **Exercises.** `vertical-leg-press`, `single-leg-vertical-leg-press`.

## `leverage-leg-press`: plate-loaded leverage leg press

The lifter reclines on a seat with a 35° back. The footplate hangs from an overhead axle on two arms and swings up and away from him.

- **Sources.** The catalog's equipment photo `3105c6f170d880578cb1eb08794ed431`. The rest is fitted to the lifter.
  - An earlier version put the pivot low in front. Its 0.6 m radius turned the plate 40° over the stroke and drove the ankle past its −45° limit at lockout.
  - The overhead axle (y 1.60, z 0.37, radius about 0.95 m) turns the plate only about 16° over the stroke, which the knee's own straightening cancels at the ankle.
- **Settings.** `pressDeg`: 0 to 35° in the factory. The arm turns negative.
- **Moving parts.** `arm` on `pivots.arm`, −35 to 0°. Negative swings the plate up and away. Bind is the arms on their rubber stops, with the plate nearest the seat.
- **Anchors.**
  - surfaces: `seat`, `back`, `footplate` (on `arm`)
  - footplate: `footplate`, part `footplate`
  - handles: `handle_L/R` beside the seat, axis 55° from level
  - points: `horn_L/R`, `hornTip_L/R`
- **Fit.** `leverage-leg-press`: knee 6 → 96°, arm −16.5° → 0°, out of −35° available.
- **Exercises.** `leverage-leg-press`, `single-leg-leverage-leg-press`. The catalog maps both to `seated-leg-press` today; remap them to this model.
- **Notes.**
  - The load on the soles runs square to the arm, not to the plate: `[0, −sin 10°, −cos 10°]`.
  - Using the plate's own normal made the adductors and glutes flicker mid-rep.

## `lunge-machine`: lunge machine

A fixed front platform, plus a rear footplate gliding on rails behind it. Two levers pivot on a rear axle and carry low neutral handles beside the front knee, with horns.

- **Sources.** [Lunge machines] (Precor Glute Lunge, Hammer Strength Squat Lunge) and the catalog's equipment photo `3aa5c6f170d88041afb0fd81d2c0f5ce`. The sizes are estimates fitted to the lifter: platform 0.14 m high, front plate 0.50 × 0.44 m, slider 0.36 × 0.30 m.
- **Settings.**
  - `liftDeg`: 0 to 35°, both levers together (they are linked).
  - `sliderTravel`: −0.35 to 0.30 m.
- **Moving parts.**
  - `lever_L/R` on `pivots.lever_L/R` at (±0.40, 0.62, −0.95), −35 to 0°. Negative lifts.
  - `slider` on `rails.slider` along Z.
  - The levers rest on rubber stops at y 0.355.
- **Anchors.**
  - surfaces / footplates: `front` (part `platform`), `slider` (part `slider`, on `slider`)
  - handles: `handle_L/R`, along Z, palms in
  - points: `horn_L/R`, `hornTip_L/R`
- **Fit.** `machine-lunge`: front knee 8 → 92°, rear forefoot on the slider, levers −30.2° → −14.0°, out of −35° available.
  - The levers never reach their stops, which is what the catalog asks: set the handles low enough that the arms don't touch the stoppers.
  - The grips stay within 3 mm.
- **Exercises.** `machine-lunge` (left leg forward; mirror for the right).
- **Notes.**
  - Drive the levers from the hand with `handOnLever`.
  - Keep the slider fixed with a strong pull to its start. Left free, it slides forward at the top and the thighs cross.

## `leg-press-45` (changed)

These are the dossier's "Existing machines" changes.

- The back pad is now a node, `back`, on `pivots.back` at the seat's back edge, 0 to 20°. The factory's `backDeg` runs from 30° (bind, most reclined) to 50° above level.
- A ratchet ladder and a strut ride the back node.
- Two safety latches, `stop_L/R`, sit beside the rails and turn about them to clear the sled: L from −90 to 0°, R from 0 to 90°. They export the points `stop_L/R` and `release_L/R`. The factory's `safetyEngaged` swings them in.
- Params: `backDeg` 30, `safetyTravel` 0.10.

The existing `45-deg-leg-press` still passes.

## `seated-leg-press` (changed)

- The seat, back and handles now ride a `seat` node on `rails.seat`, along +Z (toward the plate), from −0.20 to +0.12 m, over a static seat track.
- The factory's `seatOffset` sets it.

`pin-loaded-leg-press` still passes.

## Not built

- **Step-up machine and power runner.** The dossier lists both as "Not feasible": no source describes how the step-up loads the lifter, and no description of the power runner was found.
- **`leverage-squat-machine-lunge`.** An alternating step-back lunge is multi-stage, so the leverage squat can't serve it yet.
