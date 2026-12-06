# Torso-rotation and abdominal machines

Twelve canonical machines built by `scripts/machines/defs/torso-ab-machines.py`, with factories in
`src/machines/torso-rotation.ts`, `src/machines/seated-back-extension.ts` and `src/machines/ab-crunch-variants.ts`.
Research: `docs/research/g20-upper-machines-new.md` (§ `torso-rotation`, families "upper/lower torso rotation" and
"combo twist") and `docs/research/g17-upper-machines-built.md` (§ Missing machines 8–10, families "Seated crunch
machines", "Seated machine back extension", "Kneeling carriage crunch").

Frame: glTF, Y up, the lifter faces +Z, his left is +X. Angles in factory state are degrees; positive `rotX` turns
+Y toward +Z, positive `rotY` turns +Z toward +X (the lifter's left). Every dimension not listed under a source is
**fitted** to the 1.78 m lifter from `body.ts` (seated chest front at seat + 0.475 m, 0.125 m ahead of the root;
knee front 0.49 m ahead; shoulder at seat + 0.57 m), the way `preacher-curl-machine` was.

## Shared conventions

- **Rotation axis.** The four rotary-torso machines turn about a vertical axis at x = 0, z = 0. The seated lifter's
  root sits at z ≈ +0.02, so the axis runs through the lumbar spine (body `lumbar` joint at root + (0, 0.09, −0.02)).
- **Range and start.** Every rotary part is built −60..+60° (Nautilus Inspiration's published range); the
  `startDeg` state is the selector pin: the stack rests with the part there and rises 0.30 m per radian it turns away
  either way (`params.stackLiftPerRad`, a 0.30 m cam). Rotary-torso exercises start at ±40° (Hoist's first start
  position; the engine's trunk twist is ±45°).
- **Upper-torso hub.** The upper-torso models hang their turning yoke from a bearing over the head (boom at 1.92 m,
  hub at y 1.82 on the axis), so nothing turns through the knees; the yoke drops in front of the face to the pad.
- **Stacks** are `assemblies.stack_tower` towers behind the seat (z −0.85) or, on the kneeling machine, in front.
- **Plate horns** are `horn_*`/`hornTip_*` points that `hornPlates` loads. Plate storage horns on frames are drawn
  without points (`_storage_horn`), so `hornPlates` never hangs plates on them.

## 1. `torso-rotation-chest-pad`: upper torso rotation with chest pad (pin)

- **What.** Seat with knee pads and a footplate holding the pelvis; a chest pad with a handle each side hangs from an
  overhead turning yoke; stack behind. Equipment photo 28c5c6f170d88079a2c1e6f85986c2c3.
- **Sources.** Ranges from Cybex Eagle NX Torso Rotation (117 × 119 × 200 cm, starts every 10°), Nautilus
  Inspiration Rotary Torso (−60..+60°), Hoist RS-1602 (starts 40–100°). Pad 0.32 × 0.22 m, chest-pad offset 0.145 m
  from the axis and handle spacing are fitted.
- **Settings.** `seatOffset` 0..0.12 m (seat top 0.48–0.60; knee pads and footplate ride the seat). `startDeg`
  −60..60.
- **Moving parts.** `column` (rotY about (0, 1.82, 0), pivot `column` ±60°) carries `chest_pad`, `handle_L/R`;
  `seat` (slide Y, rail `seat`); `stack`.
- **Anchors.** Surfaces `seat`, `knee_pad_L/R` (face z 0.52, normal −Z), `footplate` (y 0.051, footplate 0.46 wide,
  ±0.16 along), `chest_pad` ((0, 0.96, 0.145), normal −Z). Handles `handle_L/R` vertical neutral at x ±0.26,
  y 0.885–1.04, z 0.38, on a crossbar 0.235 m ahead of the pad face so the forearms reach forward past the pad. Params `seatTopY`, `padY`, `stackTravel`, `stackLiftPerRad`.
- **Exercises.** `machine-upper-torso-rotation-with-chest-pad`.
- **Notes.** Drive `turnDeg` from the hands with `handOnLever` on pivot `column` (axis +Y) plus `startDeg`; the chest
  load is a `lever` load at `chestFront` about +Y.

## 2. `torso-rotation-arm-pads`: upper torso rotation with arm or shoulder pads (pin)

- **What.** Fixed seat (catalog: not adjustable) with knee pads and footplate; a turning frame overhead with two
  upright padded rollers the arms spread around, and neutral handles in front. Photo 19e5c6f170d880018ac7fbba68e74a58.
- **Sources.** Same rotary ranges; seat 0.50 m and the uprights' spacing fitted.
- **Settings.** `startDeg` only.
- **Moving parts.** `frame` (rotY about (0, 1.82, 0), ±60°) carries `arm_pad_L/R` and `handle_L/R`; `stack`.
- **Anchors.** `seat` (0.50), `knee_pad_L/R`, `footplate` (y 0.102), `arm_pad_L/R` (roller axes at x ±0.20, z 0.27,
  y 0.86–1.14, r 0.055; surfaces on the outer faces at x ±0.255, normal ±X). Handles vertical at
  (±0.26, 1.14–1.29, 0.50): the upper arms rest on the rollers and the forearms reach forward and in to them.
- **Exercises.** `machine-upper-torso-rotation-with-arm-or-shoulder-pads` (arm-pad sub-variant only).
- **Notes.** The engine has no inner-upper-arm anchor: the exercise measures the closest point of the
  shoulder→elbow segment to the roller's axis. The shoulder-pad sub-variant is not modelled.

## 3. `torso-rotation-seated-lower`: seated lower torso rotation (pin)

- **What.** The seat, knee pads and footplate turn on a turntable under the spine; a fixed chest pad with handles
  holds the chest. Photo 28b5c6f170d880319249e0b7e5d8423c.
- **Settings.** `seatOffset` 0..0.12, `startDeg`.
- **Moving parts.** `turntable` (rotY about (0, 0.10, 0), ±60°) with child `seat` (slide Y) carrying seat pad, knee
  pads, footplate; `stack`.
- **Anchors.** As model 1, but `chest_pad` and `handle_L/R` are fixed (no node) and the seat-side surfaces ride
  `seat` inside `turntable`.
- **Exercises.** `seated-machine-lower-torso-rotation`.
- **Notes.** Waits on an engine feature: the pelvis and legs must ride the turntable (`carrier("turntable")` exists,
  but nothing turns the root with a carrier and drives the machine from the pelvis' yaw rather than a hand).

## 4. `torso-rotation-kneeling`: kneeling lower torso rotation (pin)

- **What.** Tall-kneeling cradle (shin pad and a thigh pad in front of the thighs) on a turntable; a fixed column in
  front with a height-adjustable chest pad and handles; stack in front. Photo 25c5c6f170d880e88a88e19b0209324c.
- **Sources.** g20: shin pad top 0.25 m, chest front ≈ 1.11 m kneeling, pad 1.00–1.25 m.
- **Settings.** `padOffset` −0.13..0.12 (pad centre 1.00–1.25 m), `startDeg`.
- **Moving parts.** `turntable` (rotY about (0, 0.10, 0), ±60°) with `shin_pad`, `thigh_pad`; `chest_pad` (slide Y,
  rail `chest_pad`) with the handles; `stack`.
- **Anchors.** `shin_pad` ((0, 0.25, −0.15), up; pad z −0.38..0.08), `thigh_pad` ((0, 0.54, 0.11), normal −Z),
  `chest_pad` ((0, 1.13, 0.145), normal −Z), `handle_L/R` at x ±0.26, z 0.38 riding `chest_pad`.
- **Exercises.** `kneeling-machine-lower-torso-rotation`.
- **Notes.** Same engine gap as model 3, plus a kneeling support on a moving pad.

## 5. `torso-rotation-combo-twist`: plate-loaded combo twist

- **What.** Standing platform between two independent arms, each pivoting low on its side frame with an upright
  handle at chest height and a pendulum plate horn under its pivot; two frame storage horns. Photo
  3a65c6f170d880439875d0ff20895169.
- **Sources.** Hammer Strength Ground Base Combo Twist footprint 150 × 150 × 122 cm; the rest fitted. The pivots sit
  at 0.62 m (g20 suggested 0.25) so the hanging horns clear the side floor rails at every angle.
- **Settings.** None.
- **Moving parts.** `arm_L`, `arm_R` (rotX about (±0.56, 0.62, 0), ±35°; positive swings the handle forward).
- **Anchors.** `platform` surface and footplate (top 0.0615, 0.80 wide, ±0.38 along). Handles `handle_L/R` neutral,
  (±0.40, 1.22..1.38, 0.04..−0.02). Points `horn_L/R`, `hornTip_L/R` (below the pivots, at y 0.35).
- **Exercises.** `combo-twist` (`perSide` load: one arm's plates).
- **Notes.** The pendulum horns resist each arm's swing either way from upright; `hornLoad` follows the geometry.

## 6. `seated-back-extension` (pin) and `plate-loaded-seated-back-extension`

- **What.** Seated back extension with a hip pad behind the sacrum, a tilted foot bar, and a back roller on a lever
  about an axle at the lifter's lumbosacral level. The pin model is the ab/back combination machine: separate
  front-handle arms share the axle for the straight-elbow crunch. Photos 25c5c6f170d880f28855f3b2e31ed739 (pin),
  28a5c6f170d880dcbd8ad6a43b56a31c (plate), reference frames 1a45c6f170d8801cbc4de021fccb0fd8_a/b/c.
- **Sources.** g17 §8 estimates (seat 0.50, foot bar ±0.10 m, axle beside the hips, roller 0.40 × 0.12 m); Hammer
  Strength Select Back Extension as the selectorized example.
- **Settings.** `footBar` −0.10..0.10 m along Z; `backStartDeg`; pin only: `mode` "extension" | "crunch",
  `handleStartDeg`.
- **Moving parts.** `lever` (rotX about (0, 0.65, −0.03), −25..45°: negative swings the roller back as the spine
  extends) with `roller`; `foot_bar` (slide Z, rail `foot_bar`); pin only: `handle_arm_L/R` (same axle, −20..50°,
  positive pushes the handles forward and down) and `stack`. Plate only: one horn on a forward lever extension, on
  the lifter's left (`params.asymmetric`).
- **Anchors.** `seat` (0.50, z 0.035), `hip_pad` ((0, 0.70, −0.13), normal +Z), `foot_bar` surface and footplate
  ((0, 0.231, 0.639), tilted 40°, 0.46 wide), `roller` ((0, 1.04, −0.11) at bind, normal +Z), handles
  (±0.30, 0.86..1.00, 0.60..0.55). Points `horn_L`/`hornTip_L` on the plate model.
- **Exercises.** `machine-back-extension`, `plate-loaded-machine-back-extension` (extension mode),
  `machine-crunch-with-straight-elbows` (crunch mode: roller parked at −25°).
- **Notes.** The stack lift reads whichever part the mode loads. Back extensions wait on an engine feature: a pad
  driven by the back (a lever driven from a body anchor, not a grasp).

## 7. `ab-crunch-chest-pad` (pin) and `plate-loaded-ab-crunch-chest-pad`

- **What.** The `ab-crunch-machine` frame and seat (`lever_machines.ab_crunch_frame`) with a padded roller across
  the chest on the arm instead of overhead handles; grips hang from the pad's crossbar. Photos
  25c5c6f170d8808e9f87fc4a815d8ba5 (pin), 2855c6f170d880d58346f130edb1cb13 (plate).
- **Sources.** g17 §9 (pad 0.35 × 0.12 m at sternum height); the frame is `ab-crunch-machine`'s.
- **Settings.** `seatOffset` −0.08..0.12.
- **Moving parts.** `arm` (rotX about (0, 0.76, −0.06), −5..50°) with `chest_pad` and grips; `seat`; pin: `stack`
  (0.35 m per radian, as `ab-crunch-machine`). Plate: horns `horn_L/R` behind the axles.
- **Anchors.** `seat`, `back` (the hip pad), `chest_pad` ((0, 0.885, 0.135), normal −Z), handles `handle_L/R`
  (±0.26, hanging down-back from (0.925, 0.265) to (0.785, 0.185)).
- **Exercises.** `pin-loaded-machine-crunch-with-chest-pad`, `plate-loaded-machine-crunch-with-chest-pad`.
- **Notes.** The axle sits level with the mid back, so the pad tracks a curl about there; the arm stops at 50°, which
  caps the curl the pad can follow.

## 8. `plate-loaded-ab-crunch`: plate-loaded crunch with overhead handles

- **What.** Fixed reclined back pad and overhead handles; the seat, footplate and ankle roller ride a lever pivoting
  under the front of the seat, so the crunch lifts the knees toward the chest. One horn on the lever's left. Photo
  25c5c6f170d88064b8d6e03f2a66cbcf, reference frames 1a35c6f170d880f6bb05c7fcf46c4aa9_a/b/c.
- **Sources.** g17 §9 estimates (back pad reclined ≈10°, handles beside the head, axle ≈ (0, 0.45, 0.20), travel
  0–25°).
- **Settings.** None.
- **Moving parts.** `seat_lever` (rotX about (0, 0.44, 0.20), −28..2°; factory `liftDeg` 0..28 maps to −rotX).
- **Anchors.** `back` (reclined 10°), `seat` (0.50), `footplate` (0.082, z 0.52), `ankle_roller` ((0, 0.192, 0.62),
  facing down), handles (±0.16, 1.39..1.43, −0.03..0.13), `horn_L`/`hornTip_L`.
- **Exercises.** `plate-loaded-machine-crunch-with-overhead-handles`.
- **Notes.** Waits on an engine feature: the pelvis rides a lever (a seated support carried by a node).

## 9. `ab-coaster`

- **What.** A knee carriage rides concave-up curved rails rising to the front; the knee pad swivels for obliques; a
  plate horn on the carriage; fixed forearm pads and handles in front. Photo 25c5c6f170d88078a9acf581484a67c0.
- **Sources.** Ab Coaster CS3000: 155–175 × 71–84 × 147 cm. Arc and pad heights fitted (g17 §10).
- **Settings.** None (the swivel is a state).
- **Moving parts.** `carriage` (rotX about the arc centre (0, 1.302, −0.404), R 0.80 m, −32..0°; factory `travel`
  0..0.447 m maps to −travel/R) with child `swivel` (about the pad normal, ±45°, `swivelDeg`).
- **Anchors.** `knee_pad` ((0, 0.55, −0.13), normal tilted 20° back), `arm_pad_L/R` (top 1.25, x ±0.19, z −0.01..0.31),
  handles (±0.19, 1.26..1.41, 0.36..0.39), `horn_L`/`hornTip_L` on the carriage, point `arc_centre`.
- **Exercises.** `ab-coaster-exercise`, `ab-coaster-oblique-exercise`.
- **Notes.** Waits on an engine feature: kneeling on a moving carriage (a kneeling support carried by a node).

## 10. `sliding-core-trainer`: incline sliding core trainer

- **What.** A straight rail inclined 20° up toward the front, a knee carriage on it, a fixed forearm pad and a bar at
  its head. Photo 3095c6f170d8801888bad1e928aaf7f0.
- **Sources.** Total Gym Core Trainer as the reference (g17 §10): rail 1.55 m, 20°. The forearm pad sits at 0.72 m,
  lower than g17's 0.95–1.05 estimate, as in the equipment photo, where the pad caps the rail's head.
- **Settings.** `params.inclineDeg` (fixed in the GLB).
- **Moving parts.** `carriage` (slide along rail `carriage`, dir (0, 0.342, 0.940), 0..0.60 m).
- **Anchors.** `knee_pad` ((0, 0.429, −0.484) at bind, normal along the rail's normal), `arm_pad` (0.72, z 0.38),
  bar handles `handle_L/R` at (±0.10, 0.83, 0.548), grip "bar".
- **Exercises.** `incline-sliding-core-trainer-crunch` (bodyweight).
- **Notes.** Same engine gap as the Ab Coaster.

## Exercise status

Shipped, each passing `batch-qa` with no errors and every form check:
`pin-loaded-machine-crunch-with-chest-pad` and `plate-loaded-machine-crunch-with-chest-pad` (one builder,
`src/exercises/_chest-pad-crunch.ts`) and `machine-crunch-with-straight-elbows`.

Authored but not shipped, because the solver lands in a wrong basin:

- `machine-upper-torso-rotation-with-chest-pad`. The rep starts asymmetric at 40°, and the left upper arm folds into
  the pad and the yoke while the chest overshoots to 65°. The pose wants a goal that keeps each upper arm outside
  the pad's ends. A lighter load (25 kg) and `lockTorsoPitch` were needed even to get near.
- `machine-upper-torso-rotation-with-arm-or-shoulder-pads`. With no inner-upper-arm anchor, the segment-to-roller
  goal leaves the arms sinking into the rollers and the hands twisting off the grips (64 errors).
- `combo-twist`. The chest turns 28° where the check asks for 40, and the rep pops and tips: two independent levers
  driven from two hands give the solver no single turning coordinate to follow.

The seven body-driven models (3, 4, both of 6 in extension mode, 8, 9, 10) were posed at both ends as scratch specs that drive
the node from a body anchor. Each waits on the support it needs being carried by that node: a seat on a turntable,
a seat on a lever, a kneeling pad on a carriage, a back pad pushed by the back.

## Not built

- **Plate-loaded bench ab crunch** (`plate-loaded-bench-ab-crunch`). No instructions or exercise photos; g17
  recommends leaving it out until the machine is confirmed. The equipment photo 3aa5c6f170d880c79d4de59b689a38f9
  shows a decline bench with a lever arching over it, which a later model can start from.
- **`src/machines/equipment-map.ts`** still maps "back extension" and the crunch labels to `ab-crunch-machine`; it
  was not edited here.
