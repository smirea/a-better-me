# Arm machines

The `arm-machine` catalog cluster: single-joint curl, triceps, lateral-raise, flight, pullover and rotator-cuff machines. The specification and the exercises that use each model are in [`../research/g20-upper-machines-new.md`](../research/g20-upper-machines-new.md) ("`arm-machine`: twelve distinct models" and the families after it). Builders live in `scripts/machines/defs/arm-machines.py` (plus `preacher-curl-machine` in `scripts/machines/lever_machines.py`), factories in `src/machines/arm-*.ts` and `src/machines/lever-arms.ts`.

## What holds for all of them

- Coordinates are glTF: Y up, the lifter faces +Z, his left is +X. Every lever's axle lines up with the joint it turns, fitted to the 1.78 m lifter in `src/body.ts`. "Fitted" below means no manufacturer publishes that number and it was set so his joint lands on the axle.
- Each pivot's axis points so that a **positive angle is the working direction** (curl, raise, rotate in, bend). `leverNode` and `clampLever` in `src/machines/arm-levers.ts` turn a state angle into a node and clamp it to the pivot's limits (`pivotRange` in `core.ts`).
- Every model comes as a pin version (one id) and a plate version (`-plate`), with the same geometry, except where noted. Pin versions have a `stack` node that rises by `stackLiftPerRad` (0.12 m/rad) times each lever's travel away from its rest pin, capped at `stackTravel`. Plate versions export `horn_X` / `hornTip_X` points on the arm nodes for `hornLoad` and `hornPlates`.
- Seats are a `seat` surface on a `seat` node with a `seat` rail (Y). `seatOffset` in every factory moves it within the rail's limits.
- Where both arms ride one cam (pin preacher family, pin side curl and pushdown, pullover), drive both handles from one angle: `leverAngles` in `src/exercises/_arm-lever.ts` takes the mean when the rig is `shared`.
- Exercise helpers that already know these machines: `src/exercises/_pad-arm.ts` (pad-supported curls and extensions), `_g20-pad-curls.ts` (preacher and high curls), `_side-arm.ts` (curl and pushdown at the sides), `_overhead-triceps.ts`, `_standing-lateral.ts`, and `_arm-lever.ts` (`holdOnAxle`, `checkOnAxle`, `stackLoads`, `hornLoads`, `handleReach`, and `elbowBend`, an even progress measure for reps that lock out).
- Neutral grips on a turning lever: leave `holdGrasp`'s `style` unset. The style is read from the live handle axis and flips once the lever turns past about 90°. Hold the forearm with a `forearm_X.pron` goal instead. An overhand bar on a lever that turns past vertical needs `orient: false`.

## 1. Preacher, horizontal curl and triceps extension (pad-supported lever)

**What it is.** A seat facing a sloped arm pad. One lever turns about an axle through both elbows at the bottom edge of the pad, with two handles 0.36 m out. There are four models:

| id | Loading | Pad | Mode | Tris |
|---|---|---|---|---|
| `preacher-curl-machine` | one horn, on the lifter's left | 45° | `curl` or `extension` (state) | 4,984 |
| `arm-preacher-curl-stack` | stack tower ahead of the pad | 45° | curl | 8,356 |
| `arm-horizontal-curl` | stack | 18° | curl | 8,356 |
| `arm-triceps-extension` | stack | 35° | extension | 8,684 |

**Sources.** The plate preacher was already fitted (`docs/decisions/exercise-motion.md`). Pad angles come from the catalog reference frames:
- The horizontal curl's near-level pad has the armpits just behind its top edge.
- The Hoist-style triceps machine has a steeper pad, with the upper arms 30–40° below level.

The 0.36 m reach is the preacher's. Everything else is fitted.

**Settings.**
- The pad angle is fixed per model. It is the read-only `padAngleDeg` in `spec.params`. Separate GLBs were built because the pad, axle and stack tower all move together.
- `seatOffset`: −0.08..+0.12 m around 0.52 (preacher), 0.47 (horizontal) or 0.50 (extension).
- `restDeg` (stack models) sets where the pins rest the lever. A curl rests at 0. The extension rests at 140, so the stack rises as the elbows straighten.
- `preacher-curl-machine` only: `mode: "extension"` re-pins the handle arm 155° back (`PREACHER_EXTENSION_HORN_DEG`), so the horn rises as the elbows straighten.

**Moving parts.**
- `lever`, about −X through the elbows: 0 is straight elbows, 150° is the stop.
- On `preacher-curl-machine` the pivot axis is +X with a range of −150..+10°. That is the original GLB, so its factory negates the angle for you.
- `horn_arm` (preacher), `stack` (the others), `seat`.

**Axle position.** On every model the axle sits 0.19 m down the pad from its top edge. The dossier asked for 0.30–0.31 m on the horizontal curl. At 0.30 m his upper arm (0.331 m to the elbow) would hang off the pad's top edge into his chest, so 0.19 m was kept, matching the preacher.

**Anchors.**
- Handles `handle_L` / `handle_R`:
  - curl models: bar (Ø 34 mm, 0.20 m long, x = ±0.18), grip `hang`;
  - triceps extension: neutral stubs off each side arm (Ø 34 mm, 0.11 m, x = ±0.15). The crossbar was dropped because it hit the head at full bend.
- Surfaces `seat` and `arm_pad` (normal up the pad).
- Rail `seat`, pivot `lever`, points `horn_L` / `hornTip_L` (preacher only).

**Exercises.**

| Exercise | Machine | Status |
|---|---|---|
| `plate-loaded-machine-preacher-curl` | `preacher-curl-machine` | existing |
| `pin-loaded-machine-preacher-curl` | `arm-preacher-curl-stack` | proof |
| `machine-horizontal-biceps-curl` | `arm-horizontal-curl` | proof |
| `machine-triceps-extension` | `arm-triceps-extension` | proof |
| `plate-loaded-machine-triceps-extension` | `preacher-curl-machine` in `mode: "extension"` | proof; the overhand bar is the only handle it has |
| `single-arm-pin-loaded-machine-preacher-curl` | | not written: one `handle_R`, `perSide`; the free hand braces on `arm_pad` |
| `single-arm-plate-loaded-machine-preacher-curl` | | not written |

**For authors.**
- The shoulders must sit behind the pad's top edge. The helper's `shouldersBehindPad` window keeps the chest off the pad: [−0.16, −0.08] at 45°, [−0.24, −0.14] at 18°.
- The pin preacher's stack tower blocks a camera placed straight in front; use an angled view.

## 2. Iso-lateral high biceps curl: `arm-high-curl`, `arm-high-curl-plate`

**What it is.** A central seat with a small chest pad and two arm pads out at 45° at shoulder height, one lever per arm.

**Sources.**
- Hammer Strength MTS Iso-Lateral Biceps Curl, 97 × 148 × 150 cm.
- War Strength Iso High Bicep Curl, 102 × 157 × 150 cm.
- The pad and axle geometry is fitted.

**Tris.** 13,144 (two stacks) and 5,800 (plate).

**Settings.**
- Seat 0.45–0.60 m (`seatOffset` −0.05..+0.10 around 0.50). At 0.50 the shoulders sit at y 1.07.
- `curlDeg`, or `curlDegL` / `curlDegR` for independent arms.

**Moving parts.**
- `arm_L` / `arm_R` turn about horizontal axles square to each upper arm through the elbow: (0.425, 1.087, 0.223), axis (−0.707, 0, 0.707) on the left.
- Range 0..140°.
- `stack_L` / `stack_R`, one stack per arm on the pin version.

**Anchors.**
- `handle_L` / `handle_R`: bar, 0.355 m out, set palms up.
- Surfaces `seat`, `chest_pad`, `arm_pad_L`, `arm_pad_R`.
- Rail `seat`, pivots `arm_L` / `arm_R`.
- Plate version: `horn_L`, `hornTip_L`, `horn_R`, `hornTip_R`.

**Exercises.** Both proofs: `pin-loaded-machine-high-biceps-curl` and `plate-loaded-machine-high-biceps-curl`, `perSide` loading.

**For authors.** The front floor beam sits at z 0.62, so the feet are planted at or behind about 0.5.

## 3 and 5. Curl and pushdown with the arms at the sides

**Models.**

| id | Use | Tris |
|---|---|---|
| `arm-side-curl` | curl | 9,228 |
| `arm-side-curl-plate` | curl | 6,016 |
| `arm-triceps-pushdown` | pushdown | 9,444 |
| `arm-triceps-pushdown-plate` | pushdown | 6,232 |

**What it is.** A seat and an upright backrest: 8° back for the curl, 4° for the pushdown. A pad sits behind each lower upper arm, and a lever on each side has its hub outside the hip.

**Sources.** All fitted. The dossier offers two pushdown layouts, axles at the elbows or axles behind the seat. It chose the elbow-axle layout because the catalog asks for still upper arms.

**Settings.**
- Seat 0.39–0.55 m (`seatOffset` −0.06..+0.10 around 0.45).
- `bendDeg`, or `bendDegL` / `bendDegR` (plate, independent arms).
- `restDeg`: where the pin rests the lever. For the pushdown it is the bent start.

**Moving parts.**
- `arm_L` / `arm_R` turn about −X. The hub pivots sit at x = ±0.335, y 0.70, z 0.045.
- Range: 0..135° for the curl, 0..130° for the pushdown.
- The pin version has one `stack` and both arms on one cam: drive them together, with `shared: true` in the rig.

**Anchors.**
- `handle_L` / `handle_R`, 0.355 m out:
  - curl: horizontal underhand bars at x = ±0.245;
  - pushdown: neutral stubs at x = ±0.20.
- Surfaces `seat`, `back`, `arm_pad_L`, `arm_pad_R`.
- Rail `seat`, pivots `arm_L` / `arm_R`.
- Plate version: the four horn points.

**Exercises.** All four are proofs:
- `machine-biceps-curl-with-arms-at-sides`
- `plate-loaded-machine-biceps-curl-with-arms-at-side`
- `pin-loaded-machine-triceps-pushdown`
- `plate-loaded-machine-triceps-pushdown`

**For authors.**
- The lever pivots are the hubs, outside the elbows. The elbow joint itself must sit at |x| ≈ 0.21–0.245 on the axle line (y 0.70, z 0.045). `_side-arm.ts` holds it there; without that window the elbows drift out to the hubs.
- The straight-arm hands pass beside the seat's front corners, so keep the feet behind the front floor beam at z 0.66.

## 4. Overhead triceps extension: `arm-overhead-triceps`, `arm-overhead-triceps-plate`

**What it is.** A seat with a tall backrest reclined 10°. A lever above and ahead of the head has its axle across both raised elbows.

**Sources.** Fitted to the catalog photos.

**Tris.** 9,128 (pin) and 5,636 (plate).

**Settings.**
- Seat 0.42–0.55 m (`seatOffset` −0.05..+0.08 around 0.47).
- `bendDeg`, or `bendDegL` / `bendDegR` on the plate version.
- `restDeg`: the pin rest at the stretch.

**Moving parts.**
- Pin: `lever` about −X at (0, 1.43, −0.055).
- Plate: `arm_L` / `arm_R` at x = ±0.31 on the same line.
- Range 0..145°: 0 is locked out overhead, 145 is the handles behind the head.

**Anchors.**
- `handle_L` / `handle_R`: angled neutral stubs, 0.355 m out, at x = ±0.14.
- Surfaces `seat`, `back`.
- Rail `seat`.
- Pivots: `lever` (pin) or `arm_L` / `arm_R` (plate).
- Plate version: the horn points, behind the arms.

**Exercises.** Both proofs: `pin-loaded-machine-overhead-triceps-extension` and `plate-loaded-machine-overhead-triceps-extension`.

**For authors.**
- The elbows must sit 0.10–0.17 m off the midline, so the head clears the stubs at the stretch.
- The collarbones need 12–24° of elevation to get the elbows up to the axle.

## 6. Seated lateral raise: `arm-seated-lateral-raise`, `arm-seated-lateral-raise-plate`

**What it is.** A seat with the back to the machine. Two levers have fore-aft axles through the shoulders, with a roller pad outside each elbow and a short vertical handle ahead of it.

**Sources.**
- Plate: Hammer Strength PL-LR, 114 × 142 × 119 cm, back pad at 25°.
- Pin: from the catalog reference frame, with an upright back (6°).
- The axle and pad positions are fitted.

**Tris.** 9,676 (pin) and 6,204 (plate).

**Settings.**
- Seat 0.42–0.55 m (`seatOffset` −0.03..+0.10 around 0.45).
- `raiseDeg`, or `raiseDegL` / `raiseDegR`.

**Moving parts.**
- `arm_L` / `arm_R` turn about axles square to the back pad, through the shoulder joints at x = ±0.19.
- Range 0..83°. 0 is the rest stop, with the upper arm 12° off the side.
- The pin version has a `stack`.

**Anchors.**
- `handle_L` / `handle_R` on the arm nodes: neutral, upright.
- Surfaces `seat`, `back`.
- `arm_pad_L` / `arm_pad_R`: roller surfaces on the arm nodes, with normals facing the arm.
- Rail `seat`, pivots `arm_L` / `arm_R`.
- Plate version: the horn points.

**Exercises.**
- `seated-machine-lateral-raise` (pin)
- `seated-plate-loaded-machine-lateral-raise`
- `seated-single-arm-plate-loaded-machine-lateral-raise`

**For authors.**
- **The engine cannot drive these yet.** The rollers on the outside of the elbows carry the load, so the lever has to follow the upper arm, a limb-driven pad. A scratch pose with the hands on the handles driving the levers reaches both ends of the range but loads the wrong limb point. The levers also need an `upperArmOuter` (lateral elbow) body anchor to press the pad against.
- The plate horns sit low behind the 25° backrest, which is where the photo has them.

## 7. Standing lateral raise: `arm-standing-lateral-raise`, `arm-standing-lateral-raise-plate`

**What it is.** The lifter stands on a raised foot plate facing the column. Two bent levers hang from hubs on fore-aft axles 0.36 m ahead of the shoulders, with neutral handles in front of the thighs.

**Sources.**
- Atlantis E252, 69 × 206 × 127 cm, adjustable foot platform.
- Precor RSL0502, 173 × 102 × 163 cm.
- The hub height (1.60 m) and the 0.655 m reach are fitted.

**Tris.** 7,636 (pin) and 4,356 (plate).

**Settings.**
- `footPlateY` 0.10–0.25 m. At 0.164 his shoulders sit on the axles.
- `raiseDeg`, or `raiseDegL` / `raiseDegR`.

**Moving parts.**
- `arm_L` / `arm_R` about +Z / −Z at (±0.19, 1.60, −0.01).
- Range −10..85°. 0 is the rest stop at 10° of abduction.
- `foot_plate` slides on Y. The pin version has a `stack`.

**Anchors.**
- `handle_L` / `handle_R`: neutral, axis along −Z, 0.14 m long.
- Surface and footplate `foot_plate`, 0.56 m usable width.
- Rail `foot_plate`, pivots `arm_L` / `arm_R`.
- Plate version: the horn points.

**Exercises.**

| Exercise | Status |
|---|---|
| `standing-machine-lateral-raise` | proof |
| `standing-plate-loaded-machine-lateral-raise` | proof |
| `standing-single-arm-machine-lateral-raise` | not written: right arm only, `perSide` |
| `standing-single-arm-plate-loaded-machine-lateral-raise` | not written: right arm only, `perSide` |

**For authors.** Plant the feet with `surfaceY` at the plate's top, and pass it to `checkFeetPlanted` too. The camera reads best from behind (`view: "Back"`).

## 8. Standing multi flight: `arm-multi-flight` (pin only)

**What it is.** One column at the back (−Z). Two carriages slide on it, each with an arm that swings in the plane of the column face and ends in a long straight handle pointing +Z. A floor deck sits in front.

**Sources.**
- Technogym Selection 900 Multi Flight (130 kg).
- Panatta Monolith Standing Multi Flight.
- The reach is fitted to the long end of the dossier's 0.60–0.66 m: 0.66 m, so the straight arm reaches the handle.

**Tris.** 7,264.

**Settings.**
- `axleYL` / `axleYR`: the carriage axle height, 0.85–1.75 m.
- `restDegL` / `restDegR`: the start pins. They are 15° steps on the real machine; the factory doesn't snap them.
- `swingDegL` / `swingDegR`.

**Moving parts.**
- `carriage_L` / `carriage_R` slide on Y.
- `arm_L` / `arm_R` are children of the carriages, about +Z / −Z, ±180°. 0 is hanging straight down; positive swings out to the arm's own side.
- One `stack`.

**Anchors.**
- `handle_L` / `handle_R`: neutral, 0.38 m long, along +Z. Grip anywhere along them.
- Surface and footplate `deck`, 0.74 m wide.
- Rails `carriage_L` / `carriage_R`, pivots `arm_L` / `arm_R`.

**Exercises** (builders in `src/exercises/_g20-multi-flight.ts`).
- Side-on (`yawDeg: 90`), the right arm's axle through the right shoulder: `lateral-raise-machine-front-raise`, `multi-flight-machine-pullover`, `single-arm-lateral-raise-machine-shoulder-extension`.
- Facing the column (`yawDeg: 180`) in a hip hinge, both carriages lowered to the shoulders: `multi-flight-rear-delt-fly`, `single-arm-multi-flight-rear-delt-fly`.

**For authors.**
- Place the machine with the factory's `pos` / `yawDeg` so the working shoulder lands on an axle line, then set `axleY` to the shoulder's height.
- The handle runs parallel to the axle, so nothing in the lever's geometry fixes where the hand sits on it: pass `at` to `holdGrasp`, or the solve slides the hand off an end. Side-on, the hand takes the handle near its tip, beside the thigh, so the rest of the handle runs out away from the body.

## 9. Pullover: `arm-pullover`, `arm-pullover-plate`

**What it is.** A Nautilus-style machine:
- a seat, a back pad reclined 10° and a lap belt;
- a U-shaped lever on an axle through both shoulders, with an elbow pad on each side and a curved bar across;
- a foot pedal and foot bar, both static.

**Sources.**
- Nautilus Inspiration Pull Over, 147 × 147 × 163 cm, 91 kg stack.
- The pad reach (0.29 m) and bar reach (0.46 m) are fitted.

**Tris.** 10,364 (pin) and 6,472 (plate).

**Settings.**
- Seat 0.42–0.55 m (`seatOffset` −0.06..+0.07 around 0.48).
- `raiseDeg`.
- `restDeg`: the stretch, pin version.

**Moving parts.**
- `lever` about −X at (0, 1.06, −0.11).
- Range 0..150°: 0 is the elbows by the sides, 150 the stretch overhead.
- The pin version has a `stack`; the plate horn sits on a long arm behind.

**Anchors.**
- `handle_L` / `handle_R`: bar grip positions, x = ±0.12. The catalog has the hands grasp the bar, overhand or semi-neutral.
- Surfaces `seat`, `back`, `elbow_pad_L`, `elbow_pad_R` (on the lever).
- Rail `seat`, pivot `lever`.
- Plate version: the horn points.

**Exercises.** `pin-loaded-machine-pullover` and `plate-loaded-machine-pullover`.

**For authors.** **The engine cannot drive this yet.** The elbow pads carry the load and the hands only rest on the bar, so the lever has to follow the upper arms (a limb-driven pad). The lap belt needs a belt contact as well. A scratch pose with the hands driving the bar reaches the 150° stretch and the end with the elbows at the sides.

## 10. Rotator cuff machine: `arm-rotator-cuff` (pin only)

**What it is.** A seat with an upright backrest. Each side has a vertical upper-arm pad outside the trunk and a lever on a vertical axle through the elbow, with an upright neutral handle at the wrist.

**Sources.**
- Cybex Classic Shoulder Internal/External Rotation.
- Power Body #06050, 137 × 61 × 135 cm, 18 kg stack.
- Arm at the side with a pad between arm and ribs, per Reinold 2004.
- The axle and pad positions are fitted.

**Tris.** 9,224.

**Settings.**
- Seat 0.40–0.55 m (`seatOffset` −0.05..+0.10 around 0.45).
- `direction: "external" | "internal"`: which way the stack resists.
- `rotateDeg`, or `rotateDegL` / `rotateDegR`.
- `restDeg`, or `restDegL` / `restDegR`: each arm has its own pin.

**Moving parts.**
- `arm_L` / `arm_R` about vertical axles at (±0.197, 0.703, 0.07).
- Range ±80°. 0 points the forearm ahead; positive turns it in across the belly.
- One `stack`, which rises with each arm's travel away from its own rest, in the resisted direction.

**Anchors.**
- `handle_L` / `handle_R`: neutral, upright, 0.345 m out.
- Surfaces `seat`, `back`, `arm_pad_L`, `arm_pad_R` (vertical, normal toward the arm).
- Rail `seat`, pivots `arm_L` / `arm_R`.

**Exercises.**
- Proof: `rotator-cuff-machine-external-rotation`.
- Not written: `rotator-cuff-machine-internal-rotation` (the same machine with `direction: "internal"`).

**For authors.**
- Pin the idle arm out of the way, or the two levers cross in front of the belly: `restDegL: -60, rotateDegL: -60` when the right arm works externally.
- With no upper-arm-outer body anchor, keep the elbow 0.035–0.05 m from the pad's plane, measured on the elbow joint.
