# Pulldown machines, the loaded back extension, cable attachments and belts

Built by `scripts/machines/defs/pulldown-attachments.py` (machines and props) plus two edits in
`scripts/machines/machines.py` (`single_cable_tower`, `dip_pullup_station`). Factories: `src/machines/lever-pulldown.ts`,
`front-pulldown.ts`, `dual-cable-stations.ts`, `loaded-back-extension.ts`, `pulldown-attachments-props.ts`. Research:
`docs/research/g16-pulldown-row-backext.md`, `g06-*.md`, `g07-*.md`, `g12-*.md`.

Coordinates are machine-local metres, lifter facing +Z, his left at +X, floor at y = 0. "Derived" means computed from
the 1.78 m lifter's reach rather than read off a datasheet; no manufacturer publishes lever geometry for these machines.

How the levers are built: each arm is modelled at a design angle with its handle level with its axle, then turned to its
rest stop for the bind pose (`Lever` in the builder). So the pivot anchor's range runs from 0 at the rest stop, and the
handle anchors are where the hands find them on stepping in.

## lever-pulldown, plate-loaded-lever-pulldown

**What.** A seat with a thigh roller and two independent lever arms on axles in front of the lifter at head height, each
ending in a multi-grip handle bar; one stack (pin) or a plate horn on each arm (plate, iso-lateral). The catalog's photos
of `overhand-grip-plate-loaded-machine-lat-pulldown` show this layout: the axle well in front of the hands at about head
height, the arms rising and running back over the head, plates low in front.

**Dimensions.**

| Part | Value | Source |
|---|---|---|
| Seat | top 0.47, centre z 0, 0.36 deep; slides −0.06…+0.08 (`seatOffset`) | matches `lat-pulldown`; g16 0.45–0.50 |
| Thigh roller | node `thigh_pad` at (0, 0.66, 0.22), underside y 0.602, slides −0.10…+0.10 (`thighPadOffset`) | g16 "as `lat-pulldown`" |
| Axles | (±0.50, 1.344, 0.80), axis tilted 5° so the arms converge as they fall | derived from the hand arc (below); g16's guess of an axle behind the head (±0.15, 2.00, −0.25) does not fit the arc the catalog describes |
| Arm radius | 0.85 axle to grip bar | derived; g16 0.75–0.85 |
| Rest stop | grip bar 35° above the axle; travel 75° | derived |
| Grip bar | per arm, x 0.13…0.50, r 0.016; `overhand_` at ±0.27 (bind ±0.31), `wide_` ±0.38 (±0.42), `underhand_` ±0.23 (±0.27); hooked `neutral_` grip at ±0.17 | g16 handle table |
| Plate horns | `horn_L/R` 0.50 along a counter-arm 60° forward-down at rest | photos (plates low in front) |
| Stack (pin) | one tower at z 1.40, 0.74 travel, lifted 0.25 m per radian of the arms' mean turn | g16 "one stack" |

The hands ride from about (z 0.03, y 1.70), arms straight overhead with the bar 10° below its stop, to about (−0.03, 1.17),
handles by the ears. That is 10° to 47° of the 75° travel; the rest is for longer or shorter arms.

**Moving parts.** `arm_L`, `arm_R` (pivots `arm_L/R`, 0…75°, positive pulls down), `seat`, `thigh_pad`, `stack` (pin).
Factory state `pullDeg` (both arms) or `pullDegL/R`, `seatOffset`, `thighPadOffset`.

**Anchors.** Handles `bar_`, `overhand_`, `wide_`, `underhand_`, `neutral_` (each `_L/_R`, on the arm nodes); surfaces
`seat`, `thigh_pad_L/R`; rails `seat`, `thigh_pad`; pivots `arm_L/R`; points `barEnd_L/R`, and `horn_L/R`, `hornTip_L/R`
on the plate-loaded model.

**Catalog slugs.** `overhand-`, `wide-`, `neutral-grip-pin-loaded-machine-lat-pulldown` (pin);
`overhand-`, `wide-`, `neutral-`, `underhand-grip-plate-loaded-machine-lat-pulldown` (plate).
Built: `overhand-grip-pin-loaded-machine-lat-pulldown`, `overhand-grip-plate-loaded-machine-lat-pulldown`
(`src/exercises/_g16-lever-pulldown.ts`).

**Author notes.** Drive each arm from its hand with `handOnLever`: the turn is positive as the handle comes down. A
stack loads with `leverLoad(grasp, share, pivot, -1)` (the arm falls back by turning negatively); plates with
`hornLoad`. `thighPadOffset` 0.012 seats the roller on the thighs within the pad's give. The inner end of the grip
bar passes beside the cheek at the finish; with an underhand grip at ±0.23 keep an eye on it in the closeups.

## front-pulldown, plate-loaded-front-pulldown

**What.** A chest-supported front pulldown: seat, thigh roller, an upright chest pad tilted 8° back, and two arms on
axles above and in front of the pad, each with an underhand handle angled 20° toward neutral. Pin: a stack per arm.
Plate: a horn per arm.

**Dimensions.**

| Part | Value | Source |
|---|---|---|
| Seat | top 0.47 at z −0.01, slides −0.06…+0.08 | g16 |
| Thigh roller | node at (0, 0.64, 0.26), slides −0.10…+0.08 | g16 |
| Chest pad | face centre (0, 0.865, 0.135), 0.28 wide × 0.27 tall, normal (0, −sin 8°, −cos 8°); slides along z −0.06…+0.12 | [LF Front Pulldown] "slightly angled"; g16 top at mid-sternum |
| Axles | (±0.46, 1.30, 0.88), axis −X | derived: g16 "0.35 m in front of the shoulders, above the front edge of the pad" |
| Arm radius | 0.82; rest 40° above the axle; travel 90° | g16 0.75–0.85, swing 80–90° |
| Handles | `handle_L/R` at x ±0.21, underhand, 20° toward neutral; palm normal "up" turned 65° about the handle, toward the lifter | g16 ±0.18–0.22; the roll is where the solved underhand hand settles with every form check passing (measured −60…−69° through the rep) |
| Centre handle | `center`, fixed at (0, 1.02, 0.44) along X, for the free hand of the single-arm pulldown | catalog |
| Stacks (pin) | `stack_L/R` towers at x ±0.22, z 1.55, 0.22 m per radian of each arm | catalog "each weight stack" |

**Moving parts.** `arm_L/R` (0…90°, positive pulls down), `seat`, `thigh_pad`, `chest_pad`, `stack_L/R` (pin). State
`pullDeg`/`pullDegL/R`, `seatOffset`, `thighPadOffset`, `chestPadOffset`.

**Anchors.** Handles `handle_L/R` (arm nodes), `center`; surfaces `seat`, `thigh_pad_L/R`, `chest`; rails `seat`,
`thigh_pad`, `chest_pad`; pivots `arm_L/R`; horns on the plate model.

**Catalog slugs.** `pin-loaded-machine-front-lat-pulldown` (built); `single-arm-front-lat-pulldown` (plate; not built:
one arm, free hand on `center`).

**Author notes.** The same `_g16-lever-pulldown.ts` builder with `kind: "chest"`: the chest rests on `chest` within the
foam's 1.5 cm, and the end key puts the elbows 0–8 cm behind the shoulders. The dossier's finish angles
(`shoulder.elev` 20–35, `elbow.flex` 110–125) put the hands at belly height; the arc reaches y ≈ 1.00 so either reading
fits. The levers bring the handles back to the face before they drop, so the arm bends its elbow first and then
lowers from the shoulder while the wrist turns about 100° from extended to flexed. The rep is spaced by that travel
(elbow bend + upper-arm drop + wrist turn) and the chest kind pulls in 2.0 s and returns in 2.5 s: at the shared 1.5 s
pull the elbow, then the shoulder and wrist, popped 9–11° a frame. The grasps use `orient: false`. This is the heaviest model (17.7k triangles, two stack towers); still under the 30k limit.

## dual-cable-lat-pulldown

**What.** The lat-pulldown seat and roller under two booms, each with a stack and a pulley that swivels about Z (side to
side) so the cable can follow its hand.

| Part | Value | Source |
|---|---|---|
| Seat, roller | as `lat-pulldown`: seat surface (0, 0.47, −0.52), roller (0, 0.69, −0.12) slides −0.10…+0.12 | built station |
| Pulleys | exits (±0.25, 2.04, −0.26), straight down; swivel axles at (±0.25, 2.145, −0.26), ±60° | g16 outlets at (±0.25, 2.04, −0.26) |
| Stacks | `stack_L/R` at x ±0.24, z 0.50; 1:1, 1.14 travel | [LF CMPD] a stack per arm |

**Moving parts.** `pulley_L/R` (swivel about Z), `stack_L/R`, `thigh_pad`. State `stackL/R`, `swivelL/R`,
`thighPadOffset`; `dualCableLatPulldownMachine({ handles, restCable })` turns each swivel toward its hand
(`swivelToward`, any axle direction, measured in the world) and lifts each stack with its cable.

**Anchors.** Pulleys `pulley_L/R`; pivots `swivel_L/R`; surfaces `seat`, `thigh_pad_L/R`; rail `thigh_pad`.

**Catalog slugs.** `dual-handle-cable-lat-pulldown` (built), `dual-handle-cable-lat-pulldown-elbows-out`.

**Author notes.** A separate GLB, not a `cables: 2` option on `lat-pulldown` as g16 recommended: the second boom,
second stack and swivel housings change the frame enough that one model with optional parts would carry hidden geometry
in every single-cable rep. One load per hand toward its own pulley; `limbAlongForce` keeps each forearm on its cable.

## dual-cable-seated-row

**What.** The seated-cable-row bench and footplates in front of two stacks, each with a pulley that swivels about Y.

| Part | Value | Source |
|---|---|---|
| Seat, footplates | copied from `seated-cable-row`: seat (0, 0.44, −0.80), plates 20° back from vertical | built station |
| Pulleys | exits (±0.20, 0.60, 0.48) facing −Z; swivel axles (±0.20, 0.52, 0.56), ±60° | g16 "(±0.15, 0.60, 0.50)", spread to clear the feet |
| Stacks | x ±0.24, z 0.70, 0.64 travel | [LF CMPD] |

**Moving parts, anchors, state.** As the pulldown: `pulley_L/R`, `stack_L/R`, pivots `swivel_L/R`, surfaces `seat`,
`foot_L/R`, footplates `foot_L/R`; `dualCableSeatedRowMachine({ handles, restCable })`.

**Catalog slugs.** `seated-dual-handle-cable-row-elbows-in` (built), `seated-dual-handle-cable-row-elbows-out`.

## loaded-back-extension, plate-loaded-back-extension

**What.** The 45° back extension with a lever bar under the head that the lifter holds with straight arms and lifts
with the hinge. Pin: a stack it taps at the bottom. Plate: a horn each side.

| Part | Value | Source |
|---|---|---|
| Body line | `back-extension-bench`'s 45° line raised 0.35: foot plate surface (0, 0.467, −0.473), hip point `hip` (0, 1.22, 0.11) | bench geometry; raise derived |
| Hip pad | `hip_pad` node, slides along the body line −0.10…+0.12, surfaces `hip_pad_L/R`; face 8.8 cm in front of the line, top edge 8.7 cm below the hip joint | measured: the 1.78 m lifter posed on the line has the front of the thigh 8.0 cm in front of it and the back of the shin 6.4 cm behind, so the bench's own pad (12.2 cm out, top 3.7 cm under the hip) left a 3.7 cm gap and caught the pelvis |
| Ankle rollers | surfaces `ankle_roller_L/R` 0.17 up the line from the plate, at the lifter's lower calf | measured: the shin's rest anchor sits there; the bench's 0.09 left the calves 4.5 cm off |
| Lever axle | (0, 0.54, 0.11), 0.68 under the hip axis, axis −X | derived: an arm's length under the hip |
| Lever | 0.49 axle to bar (the hip-to-shoulder length), rest 40° below level, travel 95° | derived |
| Bar | `bar` 0.58 long, `grip_L/R` at ±0.20 | g16 "hands ±0.18–0.24" |
| Horns (plate) | radius 0.30 off the axle, 0.19 long, x ±0.37…±0.55 | derived |
| Stack (pin) | tower at z 1.30, 12 plates, 0.30 m per radian | [Booty Builder] footprint |

The lever and the torso turn about parallel axes 0.68 apart with the same radius, so the arms hang plumb through the
whole hinge: the bar sits at (y 0.225, z 0.485) at the bottom (hip flexed about 85°) and at (0.886, 0.456) with the torso
in line with the legs.

**Deviation.** g16 recommended a variant of `back-extension-bench`. On the bench's own height the bar would sit below
the floor at the bottom of the hinge for straight arms, so the whole body line is 0.35 m higher. Separate GLBs.

**Moving parts.** `lever` (pivot `lever`, 0…95°, positive lifts), `hip_pad`, `stack` (pin). State `liftDeg`,
`hipPadTravel`.

**Author notes.** The heels sit 0.045 along the footplate from its heel edge; its `up` runs toward the toes, which is where `plantFootFlat` points them. The arms stay
plumb while the lever turns 95° with the torso, so the bar turns in the hands: grasp it with `orient: false`.

**Anchors.** Handles `bar`, `grip_L/R` (lever node); surfaces `feet`, `ankle_roller_L/R`, `hip_pad_L/R`; footplate
`feet`; rail `hip_pad`; pivot `lever`; points `hip`, horns on the plate model.

**Catalog slugs.** `plate-loaded-machine-45-deg-back-extension-hip-hinge` (built),
`pin-loaded-machine-45-deg-back-extension-hip-hinge`.

## prop-parallel-bar

**What.** A crossbar with two pairs of parallel neutral handles and a centre cable eye. `prop-v-bar`'s convention:
grips along local Y, eye ahead (+Z), so `carryProp(..., { toward: pulley })` stands it up under the cable.

| Part | Value | Source |
|---|---|---|
| Handles | 32 mm (r 0.016), 0.13 long; `mid_L/R` at x ±0.21, `wide_L/R` at ±0.36 | g16; [MAG grip] medium ±0.28. The pairs sit 15 cm apart so a fist on one clears the other's posts (8 cm jammed the hands between them) |
| Crossbar | z 0.10 ahead of the grips, x ±0.405 with end caps | derived |
| Eye | `eye` (0, 0, 0.237) | |

**Anchors.** Handles `mid_L/R`, `wide_L/R` (grip `neutral`); points `midCentre_L/R`, `wideCentre_L/R`, `eye`.
**Slugs.** `neutral-shoulder-width-grip-cable-lat-pulldown` (built), `neutral-wide-grip-cable-lat-pulldown`,
`neutral-wide-grip-cable-row`. In `cablePulldown` pass `attachment: { kind: "prop-parallel-bar", handles: { L: "mid_L", R: "mid_R" }, clearance: 0.07 }`:
the crossbar rides 10 cm above the hands at the finish, so the hands stop 7 cm in front of the upper chest, not 2.

## prop-cable-ez-bar

**What.** A 0.70 m multi-grip curl bar on a centre swivel for a cable column.

| Part | Value | Source |
|---|---|---|
| Length, grip | 0.70 overall, 25.6 mm grip (r 0.0128) | [Curl bar attachment] 0.69 m / 25.5 mm; [SMAI] 0.74 m / 25 mm |
| Camber | (x, z): (0, 0), (0.08, 0), (0.13, 0.04), (0.19, 0.04), (0.25, 0), (0.35, 0) | `prop-ez-bar`'s bends, shortened |
| Grips | `grip_L/R` on the outer falling sections centred ±0.22, 34° off the bar: the near-shoulder-width semi-underhand grip; `straight_L/R` at ±0.30 | g06 "semi-underhand … ±0.15–0.17" moved out to shoulder width, which the catalog asks for |
| Eye | `eye` (0, 0.08, 0) on a swivel | g06 |

**Slugs.** `cable-ez-bar-biceps-curl` (not built); the catalog also allows it for `cable-shrug` and the straight-bar
overhead extensions.
**Engine gap.** A cable attachment is carried with its eye aimed at the pulley (`carryProp` `toward`; QA's cable check
fails an eye facing away from its cable), so the bar's pitch follows the cable, not the hands. A straight bar doesn't
care: the hands roll round it. The 34° grips do: through a curl the forearms swing about 130° while the cable turns the
bar about 20°, and mid-curl the grips run 35° across the closed fingers. Aiming the eye with the hands instead trips the
cable check over the top half of the rep. A real cable bar's eye hangs from a ring that lets the bar pitch in the hands,
so the curl waits for a cable attachment whose eye can swing off the bar's pitch. At the bottom of the rep the hands sit
on the angled grips 0 mm off axis; the bar also presses 3.2 cm into the thighs there, which the curl's start pose (copied
from the straight-bar curl) would need to clear.

## prop-dual-cable-bar

**What.** A 1.02 m straight bar with a swivel eye on each end cap, one cable to each.

| Part | Value | Source |
|---|---|---|
| Length | 1.02, 28 mm grip (r 0.014) over 0.80 | g07 [Tonal deck] |
| Eyes | `eye_L` (+0.53, 0, 0), `eye_R` (−0.53, 0, 0) | g07 |

**Anchors.** Handle `grip` (0.80, `bar`); points `eye_L/R`. There is deliberately no `eye`: `carryProp` with `toward`
uses `points.eye`, and a bar pulled from both ends has no single eye to turn toward a pulley. Place it from the hands
without `toward`, and read each end with `dualCableBarEyeAt(prop, state, side)`.
**Slugs.** The 14 "Dual Cable Bar …" exercises in g07 (deadlift, RDL, rows, squats, presses). None built: each needs a
load on two eyes of one prop (g07 "Engine gap"), and the stand-in (one load per hand) is an authoring choice for that
family's agent.

## prop-wrist-cuff

**What.** An ankle-and-wrist cable cuff strapped 5 cm above the wrist, D-ring on the palm side.

| Part | Value | Source |
|---|---|---|
| Strap | inner r 0.031, 0.06 tall | lifter's forearm 5 cm above the wrist measures r 0.015–0.029 (skinned mesh); g06 "0.06 m tall" |
| D-ring | `eye` (0, −0.025, 0.065) | |

**Placement.** `wristCuffState(body, frame, side)`: on the forearm's axis 5 cm up from the wrist joint, turning with
pronation, ring toward the palm ("facing the same direction as your palm").
**Slugs.** `single-arm-cable-cuffed-lateral-raise`, `behind-the-back-cable-cuffed-y-raise`.
**Engine gap.** A cable load needs a body anchor to pull on; the body has `ankleCuff_*` but no `wristCuff_*` (E3's).
Until it exists the cuff can be drawn but not loaded.

## prop-belt

**What.** The dip/pull-up belt. The same id serves the belt squat: `equipment-map.ts` already maps "Dip belt|Pull-up
belt" and the belt squat to `prop-belt`, and they are the same object, so there is no separate `prop-dip-belt`.

| Part | Value | Source |
|---|---|---|
| Band | a closed padded band fitted to the lifter's skinned waist at three heights (pelvis joint −0.01, +0.035, +0.08), 3 mm off the skin, 1 cm thick | measured on `viewer/assets/lifter.bin` (table `WAIST` in the builder); re-measure if the mesh changes |
| D-rings | `ring_L/R` at the front, ±25° off centre, just below the band | [Rogue Echo dip belt] |

**Placement.** `beltState(body, frame)` rides the pelvis frame; `beltRingAt(prop, state, side)` gives each ring.
Worn through a whole neutral-grip pull-up, with both wrist cuffs on, it adds no clip or contact finding. Deep hip
flexion is another matter: in a hanging knee raise the thighs fold 5–7 cm into the band, which the pelvis frame keeps
rigid, so a belt worn through a knee raise needs the band to give with the hip.
**Slugs.** The weighted dips, pull-ups, chin-ups and hanging raises (g12) and `cable-belt-squat`.
**Engine gap.** The chain and plate hang from the rings under gravity while the pelvis turns: that needs a hanging-load
prop (a pendulum from two points) and a load applied at the pelvis rather than a hand. Neither exists, so no weighted
belt exercise is built.

## single-cable-tower (edited)

Added grab bars for the free hand ("grasp part of the cable station for stability"): `upright_L/R`, vertical tubes
32 mm, y 0.99…1.61 at (±0.10, ·, −0.07) on 22 mm standoffs from the column's sides, set back of the carriage's path.
Grip `neutral`, length 0.52. Factory contacts now include `grip_` (HANDS). g06 placed them at x ±0.075 on the column
face; at ±0.10 the fingers get 3.9 cm behind the bar. Checked by holding both bars 12 cm below their centre (y 1.18)
through the standing cable leg curl in place of its palms on the column (a scratch rep, not committed).
**Slugs.** `leaning-cable-lateral-raise` and the five single-arm raises in g06, the kickbacks and glute kickbacks (g07).

## dip-pullup-station (edited)

- **Back pad** raised to y 1.00…1.70 (was 0.90…1.40), surface `back` origin y 1.00: with the forearms on the arm pads
  the 1.78 m lifter's upper back sits at 1.57 (g12's 0.95…1.55 left it 2 cm over the top edge).
- **Arm pads** `arm_pad_L/R`: 0.10 W × 0.06 T × 0.30 L over the back of each dip tube, centre x ±0.275, z −0.20…+0.10,
  top y 1.30, surfaces `arm_pad_L/R` (normal +Y). Factory contacts `arm_pad_` (ARMS).
- **Captain's handles** `captain_L/R`: upright grips on short brackets off the front end of each dip tube, centre
  (±0.32, 1.35, 0.30), axis Y, 0.14 long, r 0.0175, `neutral` (thumbs up). Upright because the forearm lies along the
  tube: a fist can't close round a bar parallel to it. At z 0.30 they stand ahead of a dipping hand (centre z 0.165);
  4.5 cm outboard of the tube the captain's chair rep runs with no errors (on the tube line it had a triceps flicker).
- **Parallel pull-up handles** `neutralClose_L/R` (x ±0.10) and `neutralMid_L/R` (x ±0.21), y 2.195, z 0.585…0.735,
  r 0.016, grip `hang`, on two ladders hung forward of the pull-up bar from side rails at x ±0.30; their centre is 0.37 in front of the bar, so the head clears it rising between the handles. Nothing crosses
  above x ±0.085, so the head rises between the close pair.

All from g12 ("Missing 1" and "Missing 2"). `hanging-knee-raise` re-checked after the change: its abdomen/thigh overlap sat
at 6.5 cm, on the 6.5 cm error line, and any rebuild of the station (each of the three changes alone, none of them near
the hanging body) tipped the solve to 6.8 cm. Its end key now caps hip flexion at 110° (was 125°; the check asks for
100°), which leaves it at 6.3 cm, a warning, with one warning fewer than before.

**Slugs.** The captain's chair raises (`captains-chair-straight-leg-raise` built), `neutral-grip-pull-up`,
`neutral-close-grip-pull-up`, `neutral-grip-weighted-pull-up`, `negative-neutral-grip-pull-up`.
