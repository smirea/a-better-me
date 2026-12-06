# Existing equipment: anchors, the wall, and dossier fixes

What the research dossiers (`docs/research/g*.md`) asked of the equipment that was already built, and the one new
static piece they needed, the wall. Builders: `scripts/machines/props.py`, `scripts/machines/machines.py` (existing
models), `scripts/machines/defs/existing-equipment.py` (new: wall, step heights, bar pad, landmine handles). Factories:
`src/machines/*.ts`; prop placement helpers: `src/machines/existing-equipment-props.ts`.

Conventions every anchor here follows (`src/grasp.ts`): a handle's `axis` runs along the shaft the fingers wrap, its
`palmNormal` is the way the palm faces (from the palm toward the handle), `radius` sets the finger wrap and `length`
how far along the axis the hand may sit. A handle made with `m.handle` also gets a `grip_<name>` collider part; the
ones made with `grip_anchor` (`props.py`) have none, because the thing held is already a collider (a plate's disc, a
dumbbell's head, a ball) or the hand is pushed through a window (the kettlebell rack).

## Handle anchors added (for the grasp engine)

Positions and directions are in the prop's own frame (metres). "Part" says whether the anchor brings its own collider.

| Prop | Anchor | Position | Axis | Palm normal | Radius | Length | Grip | Part |
|---|---|---|---|---|---|---|---|---|
| prop-kettlebell | horn_L | 0.065, −0.035, 0 | 0, 1, 0 | −1, 0, 0 | 0.0165 | 0.06 | neutral | yes |
| prop-kettlebell | horn_R | −0.065, −0.035, 0 | 0, 1, 0 | 1, 0, 0 | 0.0165 | 0.06 | neutral | yes |
| prop-kettlebell | rack_L | 0, 0, 0 | 0.707, 0, 0.707 | 0, 1, 0 | 0.0165 | 0.0975 | hook | no |
| prop-kettlebell | rack_R | 0, 0, 0 | 0.707, 0, −0.707 | 0, 1, 0 | 0.0165 | 0.0975 | hook | no |
| prop-plate-* | rim_L | 0, 0, r − 0.02 | 0, 1, 0 | 0, 0, −1 | t / 2 | min(0.09, r) | pinch | no |
| prop-plate-* | rim_R | 0, 0, −(r − 0.02) | 0, 1, 0 | 0, 0, 1 | t / 2 | min(0.09, r) | pinch | no |
| prop-plate-* | rim_top | 0, r − 0.02, 0 | 0, 0, 1 | 0, −1, 0 | t / 2 | min(0.09, r) | pinch | no |
| prop-plate-* | rim_bottom | 0, −(r − 0.02), 0 | 0, 0, 1 | 0, 1, 0 | t / 2 | min(0.09, r) | pinch | no |
| prop-dumbbell | head_end_L | 0.113, 0, 0 | 0, 0, 1 | −1, 0, 0 | 0.081 | 0.096 | pinch | no |
| prop-dumbbell | head_end_R | −0.113, 0, 0 | 0, 0, 1 | 1, 0, 0 | 0.081 | 0.096 | pinch | no |
| prop-dumbbell | cup_L | 0.065, 0, 0.045 | 0, 1, 0 | 1, 0, 0 | 0 | 0.07 | open | no |
| prop-dumbbell | cup_R | 0.065, 0, −0.045 | 0, 1, 0 | 1, 0, 0 | 0 | 0.07 | open | no |
| prop-medicine-ball | palm_L | 0.14, 0, 0 | 0, 0, 1 | −1, 0, 0 | 0 | 0.10 | open | no |
| prop-medicine-ball | palm_R | −0.14, 0, 0 | 0, 0, 1 | 1, 0, 0 | 0 | 0.10 | open | no |
| prop-barbell | sleeve_L | 0.8875, 0, 0 | 1, 0, 0 | 0, −1, 0 | 0.025 | 0.425 | bar | no |
| prop-barbell | sleeve_R | −0.8875, 0, 0 | 1, 0, 0 | 0, −1, 0 | 0.025 | 0.425 | bar | no |
| prop-landmine-viking-handle | grip_L | −0.11, −0.22, 0.225 | 0, 1, 0 | 0, 0, −1 | 0.016 | 0.18 | neutral | yes |
| prop-landmine-viking-handle | grip_R | −0.11, −0.22, −0.225 | 0, 1, 0 | 0, 0, 1 | 0.016 | 0.18 | neutral | yes |
| prop-landmine-row-handle | grip_L | −0.09, −0.12, 0.275 | 0, 0, 1 | 0, −1, 0 | 0.016 | 0.145 | bar | yes |
| prop-landmine-row-handle | grip_R | −0.09, −0.12, −0.275 | 0, 0, 1 | 0, −1, 0 | 0.016 | 0.145 | bar | yes |

Plate sizes (r, t): 1.25 kg 0.08/0.014, 2.5 kg 0.095/0.018, 5 kg 0.115/0.024, 10 kg 0.16/0.03, 15 kg 0.20/0.034,
20 kg 0.225/0.038, 25 kg 0.225/0.045. The barbell's `_L` is its +X end, as everywhere in the repo: on a landmine
the +X sleeve (`sleeve_L`, `tip_L`) is the free end.

What the grasp engine must know about them:

- **Two hands on two handles of one prop** (horns, rims, palms on a ball, the landmine handles' grips): `carryProp`
  builds the prop's frame from the two grip centres and, because the palms face each other, the thumbs. Opposite
  handles therefore share an axis direction (both horns and both rims run +Y), so the thumbs agree on which way is up,
  and their palm normals must cancel: `carryProp` switches to the thumbs only while the palms' sum is under 0.5, and
  horns that leaned in 15° (palms tilted with them) summed to 0.52 and turned the bell 90° in the hands.
  `keepGraspSpan` holds the hands that far apart. Nothing else holds the hands' roll, so a spec must: left free, the
  solver turns the thumbs toward each other as on a bar (the horns then lie across the closed fingers, QA's 90° `grip`
  twist) or lets them swing (a plate held at its sides lies flat halfway up). `kettlebell-hammer-curl` holds the palms
  facing across the bell; `plate-front-raise` holds the thumbs within 37° of up (the hands' shafts run square to the
  forearms, so arms hanging 20-28° forward tip the thumbs that far; asking for 18° leaned the lifter back off the
  heels). Two hands on handles close together (the horns' 13 cm) also need the straight arms to cross in past straight
  ahead (shoulder plane over 90°) at the bottom and come back out to 60-80° once curled, or the hands slide off the
  horns at the bottom and the upper arms sink into the chest at the top. The engine could do this itself in `carryProp`'s
  caller: a two-handle carry goal that holds each hand to its handle's frame, as `holdGrasp` does for a fixed handle.
- **`carryProp` turns any kettlebell bell-down under the hand**, whichever handle is held (`src/grasp.ts:186`). That is
  right for `grip` and wrong for the horns and the rack. `carryRigid` (`existing-equipment-props.ts`) places a
  kettlebell by the hands alone; it is the workaround until the engine keys the hang rule off the `grip` handle.
- **`radius: 0` handles** (cups, palms on a ball) are flat palms on a surface, not a wrap. QA's grasp check measures
  the grip centre to the axis; for these the hand's palm should be measured to the anchor instead (a "face" grasp
  mode the engine doesn't have).
- **Pinch anchors** (plate rims, dumbbell head ends) put fingers on one face and the thumb on the other, so the hand's
  capsule straddles the plate. `plateRimContacts(prop)` gives the spec the contact allowance that implies (the plate's
  thickness, for each hand).
- **The rack anchors** are for a kettlebell resting on the forearm: the handle runs diagonally across the palm and
  the bell lies on the back of the forearm. Nothing places a prop "resting on the forearm" yet; `carryRigid` with one
  grasp on `rack_*` turns the bell the way the palm and thumb say, which is close for the rack and the press lockout.

## Wall (`wall-panel`, new)

- **What:** a stretch of gym wall, 1.40 m wide × 2.40 m tall, 0.08 m thick (painted slab, a pad-coloured face so
  contacts read), with feet behind it to stand on. 840 tris.
- **Sources:** no dimension matters but the plane; the size covers a lifter's back, a handstand and a wall slide's
  reach (g01/g02 bodyweight dossiers).
- **Settings:** none. Place with `wallPanelMachine({ pos, yawDeg })`; the face is the plane z = 0 of the machine, facing
  +Z.
- **Anchors:** surfaces `face` (origin 1.2 m up, normal +Z) and `top`.
- **Contacts:** every body part may touch `wall-panel.face` (pelvis, trunk, head, arms, hands, feet).
- **Catalog:** Bodyweight Wall Sit, Bodyweight Wall Squat, Single Leg Wall Sit, Single Leg Wall Squat, Weighted Wall
  Sit, Weighted Wall Squat, Scapular Wall Slide, plus the wall-supported handstand and calf work in g01/g02.
- **Author notes:** rest a back on it with `restOnPlane(body, anchor, face.origin, face.normal)` and a `support.contacts`
  rest contact with `normal: [0, 0, 1]`; mark sliding contacts `allowSlide`. Proof: `bodyweight-wall-squat`.

## Adjustable bench (`adjustable-bench`)

- **Changed:** new state `declineDeg` (0–5°) pitches the whole bench head-down about the rear foot's back edge
  (`tip_rear`), the way a plate under the front foot does. `riserDeclineDeg(kg)` gives the angle for a plate of that
  weight under `foot_front` (20 kg plate, 38 mm: 1.8°) and `benchRiserPlate(bench, id, kg)` the plate itself, lying
  flat under the foot. 4236 tris (unchanged mesh).
- **Sources:** catalog Slight Decline Dumbbell Bench Press ("a plate with a thickness of approximately 1-2in (2.5-5cm)
  ... 10-20kg plates" under the foot end); g03/g04 dossiers.
- **New anchors:** surfaces `back_head` (the backrest's head end), `back_under` (under the backrest's centre beam, for a
  chest on the upright back), `seat_front`, `back_side_L/R`, `seat_side_L/R`; points `foot_front`, `foot_rear`,
  `tip_rear`. Params `backLength`, `seatLength`, `padWidth`.
- **Catalog:** every slight-decline dumbbell press; bench dips and hip thrusts (side and end faces); chest-supported
  work over the upright back.
- **Author notes:** `dumbbellPress({ ..., riserKg })` (`src/exercises/_dumbbell-press.ts`) builds the declined bench
  and its plate. Proof: `slight-decline-dumbbell-bench-press`.

## Power rack (`power-rack`)

- **Changed:** safeties range to 2.0 m (was 1.6) for pin presses from lockout, under the 2.225 m top crossmembers;
  J-hooks range 0.35–1.85 m; band pegs: one off each upright's outer face front and back and one off each side base
  rail at mid-depth, 0.10 m up (chrome peg with an accent cap); upright faces for a hand brace or a band round a post.
  8580 tris.
- **Sources:** g11a rack dossier (pin presses "from lockout", band-resisted lifts), g13 bands dossier (peg position).
- **Settings:** `hookY` and `safetyY` clamp to `hookMin..hookMax` and `0..safetyMax` from the builder's params.
- **New anchors:** points `bandPeg_{F,B,C}_{L,R}`; surfaces `post_front_L/R`, `post_back_L/R`,
  `post_inner_{front,back}_{L,R}` (origin 1.2 m up).
- **Catalog:** Overhead Lockout / Midpoint / Low Pin Press, rack pulls, band-resisted squats and presses.
- **Author notes:** set heights from the bar with `rackHeightsFor`. A bar resting on the safeties between reps (a dead
  stop) needs the bar to change support mid-rep, which the engine can't do: author pin presses as touch-and-go above the
  pins.

## Olympic incline bench (`olympic-incline-bench`)

- **Changed:** the uprights stood where the bar passes on the way to the chest. They now stand behind the head (posts
  at z −0.62, 1.72 m), and the J-cradles hang on sliding brackets cantilevered forward over the face, where the
  locked-out bar is set down; spotter catch arms 0.45 m over the seat reach forward from the posts past the touch
  point. The seat came down from 0.50 m to 0.42 m and its tilt from 10° to 6°: the front edge carries the thighs, and a
  1.78 m lifter's thighs clear only about 0.46 m there with the shins vertical; from 0.50 m the heels hung 4 cm off the
  floor. 5340 tris.
- **Sources:** g11b dossier (bar path of the 45° press: shoulders near z −0.33, touch near z −0.22; cradle "about 5 cm
  under the locked-out bar", near 1.07 m above the shoulders' line).
- **Settings:** state `hookY` (default 1.43, 1.15–1.60; 5 cm under a 50th-percentile lifter's locked-out bar).
- **Moving parts:** nodes `jhook_L/R` slide on rails `jhook_L/R`.
- **Anchors:** hooks `jhook_L/R` (cradles), `catch_L/R` (catch arms); the old `lowhook` anchors are gone.
- **Contacts:** hands may touch the cradles and catch arms.
- **Catalog:** 45° Incline Barbell Press; the high and low incline presses where a gym uses a fixed-angle bench. Proof:
  `45-deg-incline-barbell-press`.

## Decline bench (`decline-bench`)

- **Changed:** the leg hold now adjusts: `roller_0` over the thighs is fixed; `roller_1` rides a telescoping post
  (`leg_slide`, down the post) and an arm (`leg_roller`, out), from behind the calves (press station) to over the front
  of the ankles (sit-ups and crunches). J-cradles gained brackets, colliders and a rail. The roller surfaces' origins
  sit 0.10 m out along the roller, on the foam: at the centre line a contact probe met the chrome hub. 5528 tris.
- **Sources:** g03/g04 decline dossiers (the catalog's "hook your feet under the ankle pads" for sit-ups, the shin
  hold for presses).
- **Settings:** state `hookY` (default 1.12, 0.90–1.22) and `legRoller` (0 behind the calves, 1 over the ankles).
- **Anchors:** surfaces `back`, `seat`, `roller_0`, `roller_1`; rails `leg_slide`, `leg_roller`, `jhook_L/R`; hooks
  `jhook_L/R`. Params `declineDeg` 20, `hipPoint`.
- **Contacts:** feet and shins on both rollers.
- **Catalog:** Decline Barbell / Close Grip / Wide Grip / Pause Press, Decline Dumbbell Press variants, Decline Crunch
  and Sit-Up variants. Proof: `decline-barbell-press` (`legRoller: 1`, the fronts of the ankles hooked under
  `roller_1`).

## Dual adjustable pulley (`dual-adjustable-pulley`)

- **Changed:** the columns were 1.6 m apart for good. They now hang from a top track and ride a base track, each on a
  node `column_L/R`, and the chin-up bar hangs forward of the track (2.24 m) so the columns pass under it. 14832 tris.
- **Sources:** g06/g07 cable dossiers (narrow-column presses and the "between the columns" setups).
- **Settings:** optional state `halfWidth` (0.25–0.80 m, default 0.80, the old fixed spacing).
- **Moving parts:** rails `column_L/R` (along ∓X); carriages, pulleys and stacks ride the columns.
- **Author notes:** every existing cable spec keeps 0.80 and is unchanged. Pulleys straight under flared elbows run the
  cable up through the elbow; for an overhead press set them at least 0.6 m out. Proof: `cable-shoulder-press`.

## Smith machine (`smith-machine`)

- **Changed:** points `horn_L/R` (the plate horns at ±0.685) and `hornTip_L/R` (±1.0), on the carriage, so plates can
  be loaded and a hand can hold a horn. 9052 tris.
- **Sources:** g14 Smith dossier.

## Aerobic step (`aerobic-step`, `aerobic-step-10/20/25/30`)

- **Changed:** one height became five: a 0.10 m platform and 0–4 riser blocks of 0.05 m, as real steps stack. 888
  (10, 15 cm) to 1536 (30 cm) tris.
- **Sources:** g15 dossier (catalog step-ups name 4–12 in).
- **Settings:** `aerobicStepMachine({ height, ...placement })` with `height` one of 0.10, 0.15, 0.20, 0.25, 0.30.
- **Anchors:** surfaces `top`, `edge_front`, `edge_back` (the long edges, for a forefoot with the heel hanging off),
  `end_L/R`. Proof: `standing-on-step-bodyweight-calf-raise` (balls of the feet on `edge_back` with `plantFootOnEdge`,
  a palm on a `wall-panel`).

## Plyo box (`plyo-box`)

- **Changed:** surfaces `face_bottom`, `face_front`, `face_right` (the faces opposite the landing faces), and the
  factory names whichever faces end up on top, in front, behind and to either side for the face it rests on. 996 tris.
- **Sources:** g15 dossier (box step-downs and hands on the box's side).
- **Settings:** state `height` 0.51, 0.61 or 0.76: the face it rests on. No committed proof: the single-leg box
  squat the dossier asks for needs a support that takes weight only in the bottom key (see the list below). Its
  faces and settings were checked in the scratch pose instead.

## Landmine (`landmine`)

- **Changed:** point `bar_end` (where a bar's end rests, 3 cm out from the pivot), params `barEndOffset`,
  `sleeveLength`. 1108 tris.
- **Helpers:** `loadedLandmineBar` (plates on the free +X sleeve), `landmineBarState` (the bar from the pivot toward a
  point), `landmineRadius`, `onLandmineArc` (a hand on the bar's sphere), `landmineHandKg` (the moment of bar and
  plates at the hand), `landmineAttachmentState` / `landmineAttachmentProp` (Viking and row handles on the free sleeve).
- **New props:** `prop-landmine-viking-handle` (1256 tris: a sleeve with two vertical grips 0.45 m apart, 0.10 m below
  the bar) and `prop-landmine-row-handle` (1092 tris: a crossbar under the bar with two overhand grips 0.55 m apart).
- **Sources:** g15 dossier ("A lever load about a ball joint", Viking press and Meadows/T-bar row handles).
- **Author notes:** drive the landmine with `barEnd` set to the bar's free tip (`tip_L`). The load is a lever about the
  sleeve's hinge: `{ lever: { pivot, axis, horn: { at, handle } } }` with `at` the bar-and-plates' effective arm. Proof:
  `single-arm-landmine-press`.

## Props

- **Kettlebell (`prop-kettlebell`, 2156 tris):** rebuilt to a 16 kg cast-iron bell (0.20 m bell, 0.25 m tall, 33 mm
  handle 0.13 m wide; g10 dossier, "Kettlebell dimensions"); horn and rack anchors above; point `bell`; surface `base`.
  The horns' grips run 60 mm down the posts from the handle's corner, vertical with level palms: `carryProp` takes the
  roll of a prop held in two facing palms from the thumbs only while the palms' sum is small. Carry a bell held by the horns or in the rack with `carryRigid`: `carryProp` hangs every bell under
  its handle. Proof: `kettlebell-hammer-curl`.
- **Plates (`prop-plate-*`, 1536 tris):** rim anchors above; surfaces `face_L/R` (the outer ring of each face) and point
  `hole`. `plateStack` lays plates flat in a stack (a hand platform, a step), `PLATE_FLAT` is the flat turn. Proof:
  `plate-front-raise`.
- **Dumbbell (`prop-dumbbell`, 640 tris):** hex heads turned so a flat faces down; head end faces (`end_L/R`), head
  centres (`head_L/R`), head-end pinches and the two-palm cup under one head.
- **Medicine ball (`prop-medicine-ball`, 3056 tris):** palms at its sides; surfaces `top_L/R` (hand platform), `top`.
- **Barbell (`prop-barbell`, 1848 tris):** sleeve grips; points `tip_L/R`, `collar_L/R`, `ring_L/R` (the knurl marks).
- **Bar pad (`prop-bar-pad`, 384 tris, new):** a 0.40 m foam pad round a bar's middle (hip thrusts), surface `top`.
  `barPadProp(id)`; give it the bar's state.
- **Stability ball:** `rollingBall(id, start)` rolls it along Z with the turn its travel implies (ball leg curls).

## What proves each change

Each proof is a catalog exercise that passes `batch-qa` and was rendered with `render-3d --strip 8 --closeups`:
`bodyweight-wall-squat` (wall), `slight-decline-dumbbell-bench-press` (adjustable bench on a riser plate),
`45-deg-incline-barbell-press` (Olympic incline), `decline-barbell-press` (decline bench and roller),
`cable-shoulder-press` (dual pulley at 0.6 m), `standing-on-step-bodyweight-calf-raise` (aerobic step and the wall),
`single-arm-landmine-press` (landmine lever), `kettlebell-hammer-curl` (horns), `plate-front-raise` (plate rims).

No new exercise proves the rest. Pin presses from the pins need dead stops; hip thrusts on the bar pad need a weight
resting on the body; cups on the medicine ball and the dumbbell's ends need face grasps; the Viking press and
Meadows row fit the landmine's lever load but weren't authored; the plyo box's single-leg box squat needs a keyed support (all in the list below).
Band-resisted lifts on the rack's pegs and work off the Smith horns weren't attempted: the engine pulls a band anchor
like a cable (`pulley`), with a fixed force rather than one that grows as the band stretches. The existing specs on
the rack, Smith machine, benches, dumbbells and barbell were re-run through `batch-qa` against the commit before these
changes: none changed between pass and fail.

## Exercises a model can't serve yet, and why

- **Ballistic lifts** (kettlebell swing, cleans, push press, medicine-ball throws): the load is mostly the weight's
  acceleration, and the engine has only static loads.
- **A weight resting on the body that the hands also hold** (a kettlebell on the pubic bones in a bridge, a bell racked
  on the forearm): the engine's `support.leans` only rests a hand on a limb.
- **Dead stops** (pin presses from the pins, bar set on safeties): the bar changes support mid-rep.
- **Landmine rotations, anti-rotation and two-handed landmine work** off the vertical plane: the lever load turns about
  one fixed axis; a ball joint needs the axis to follow the bar (`landmineHandKg` gives the size of the push).
- **Viking press and Meadows row** need two hands on a landmine handle whose bar turns with both hands; they fit the
  same lever load but haven't been authored.
- **Box squats with a pause on the box** (single-leg box squat, box squats): the box should carry the hips only in
  the bottom key, and the engine's `support` holds for the whole rep. Held over the standing foot instead, the
  solver can't bring the hips down to a 0.51 m box: the best attempt hovered 7 cm over it, sat 6.3 cm off balance,
  lifted the heel 1.3 cm and put the free leg through the floor. It needs a keyed support (a contact and its share
  of the load switched on per key).
- **Face grasps** (cups, palms on a ball, a palm on a dumbbell's end): QA measures them as wraps.
- **The goblet hold** (goblet squat, carries, lunges): the hands cup the horns pointing up beside the bell, so the horn
  runs along the hand rather than across the closed fingers. A wrap grasp on the horn twists the hand 90° (QA's `grip`
  error), or the solver tips the torso forward until the forearms lie level. With the palms held facing (as in the
  hammer curl) the wrap holds, but the wrists extend 56-68° to stand the horns up, and the standing start folds to
  116° of hip flexion; held upright by a start-key goal, the hips pop 13° in a frame leaving it. The scratch spec is
  outside the repo. It needs the face grasp above, or a cup style whose axis runs along the hand.
