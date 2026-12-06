# Small props and floor pieces

Builders: `scripts/machines/defs/small-props.py`. Factories: `src/machines/<id>.ts` for the floor pieces and the seal-row bench. Prop helpers: `src/machines/small-props.ts`. Dossiers: `docs/research/g22-props-new.md` (most of these), `g03-bench-press-row-shoulders.md` (seal-row bench), `g01-bodyweight-core.md` / `g02-bodyweight-other.md` (foot anchor, wall) and `g13-bands.md` (band grip).

Conventions shared by every model here:

- The lifter faces +Z, X is the lifter's left and Y is up. Floor pieces sit on y = 0 and are centred on x = 0; place them with the factory's `pos`.
- Props are placed by the exercise through `propState`. Hand-held props use `carryProp`. A prop with an `eye` point hangs from a tether, so `carryProp` needs `toward` (the tether's other end). Worn props have their own state helper.
- `smallProp(id, glb)` builds a prop from any id in `SMALL_PROPS`, with the GLB's measured parts as its colliders (`{ colliders: false }` drops them). `smallPropPoint(glb, name)` reads a point in the prop's own frame.
- Hanging straps (rings, suspension trainer) are tethers. `hangingStrap(id, prop, top)` returns `{ def, state(propState) }` for a strap from a fixed `top` to the prop's `eye`. Straps don't stretch, so add a goal that keeps the hand a strap's length from `top` (see `ring-pull-up.ts`, `suspension-trainer-inverted-row.ts`). A cable tether must name its attachment. A band tether need not.

## Fit summary

| Model | Proof | Result |
|---|---|---|
| `prop-weighted-vest` | `weight-vest-squat` | PASS, 8/8. Panels 1 cm off the chest and back at their closest, through the whole squat. |
| `prop-push-up-handle` | `neutral-grip-deficit-push-up` | PASS, 10/10. Handles at x ±0.27 m, z 0.25 m. Chest below the grips at the bottom. Elbows flare 32–55°. |
| `prop-bench-board-1` (all boards share the geometry) | `one-board-press` | PASS, no errors (one pelvis-on-pad warning, as in the barbell bench press). The board's `touch` point meets the chest band. |
| `seal-row-bench` | `barbell-seal-row` | PASS, 8/8. Prone on the 1.13 m pad. The bar reaches `bar_stop` at the top, 2–10 cm in front of the chest. Straight arms clear the floor. |
| `bosu-balance-trainer` | `bosu-ball-push-up` | PASS, 10/10. Platform up at z 0.37 m. The chest stops 2–3.5 cm above the platform. |
| `prop-ankle-weight` | `ankle-weight-hip-flexion-straight-leg-raise` | PASS, no errors. Hip reaches 80° with the cuff on. The cuff clears the floor and the other leg. |
| `prop-gym-ring` | `ring-pull-up` | PASS, 8/8. Straps over the power rack's pull-up bar at x ±0.23 m. The hands stay within 0.5 cm of the straps' length. Straps at most 3° off plumb fore and aft and 4° sideways. At the top the rings are 9 cm above the sternum with the elbows at 142°. Feet 6.6 cm clear of the floor with the knees bent. |
| `prop-suspension-anchor`, `prop-suspension-handle` | `suspension-trainer-inverted-row` | PASS, 10/10. One anchor over the rack's pull-up bar. Handles at waist height (1.0 m). Straps 3° off plumb at the start and 32° at the top. Heels within 0.2 cm of the floor. Chest 6 cm below the handles at the top. |
| `wall-panel` | `bodyweight-wall-sit` | PASS, 4/4. Sacrum and upper back on the face. Thighs 4° off level. |
| `foot-anchor` | `bodyweight-sit-up-with-hands-on-floor` | PASS, 6/6. Insteps within 1.4 cm under the rollers with the soles flat. Upper back 42 cm off the floor at the top. |
| `split-squat-stand` | `bodyweight-bulgarian-split-squat` | Geometry clean, 11/11 checks. One muscle-flicker error (calves), left for the stricter gate. Laces within 0.6 cm of the roller. Rear kneecap 2.2 cm above the floor at the bottom. |
| `prop-slider` | scratch `slider-leg-curl` (not committed) | Both ends fit: a bridge with the heels on the discs under the knees, then the legs straight with the hips 2–8 cm off the floor. Waiting on a frictionless contact. |
| `push-pull-sled` | scratch `straight-arm-sled-push` (not committed) | Both stride ends fit: straight arms with the hands near the tops of the posts at a forward lean. The feet sink between the two keys. Waiting on locomotion. |
| `battle-rope-anchor`, `prop-battle-rope-end` | scratch `battle-rope-double-arm-wave` (not committed) | No errors. The ends sit in the hands at 1.2 m and 0.75 m, with the rope drawn straight to the anchor 5 m out. Waiting on a wave tether. |
| `prop-wrist-roller`, `prop-wrist-roller-pin` | scratch `wrist-roller-wrist-curl-with-arms-directed-down` (not committed) | No errors. The roller is level in front of the thighs with both wrists at their stroke ends, and the strap runs to the pin and a 5 kg plate between the shins. Waiting on a spinning prop and a winding strap. |
| `prop-band-grip` | scratch `band-pull-apart` (not committed) | The grips sit in the hands at both ends. At the end the band, drawn as a polyline through two points in front of the chest, still clips the chest by 2 cm. Waiting on elastic loads and band routing around the body. |

## Engine features the rest wait for

1. **Strap contact.** A strap pulls only toward its anchor and only in tension. Today a grasp on a ring or handle can push and pull in any direction, so balance may lean on forces a strap can't give. The proofs hold the strap's line with goals instead. Ring dips, ring flys and inverted ring rows need this the most.
2. **Frictionless contact** (sliders): a contact that carries only the floor's normal force.
3. **Locomotion** (sled pushes and drags, walking lunges): a stride cycle with feet that plant and lift, and a sled that travels with it.
4. **A prop that spins in the hands and a strap whose free length changes with that spin** (wrist roller).
5. **A wave tether** (battle ropes): a travelling sine from the hand to the anchor.
6. **Elastic band loads and band routing around the body** (band grip): a band's pull isn't a gravity load, and a tether can't wrap the chest.
7. **A floor-clearance goal.** Several floor specs carry their own `offFloor` capsule goal (sit-up, slider leg curl, straight-leg raise); it belongs in the solver.
8. **BOSU rocking** isn't modelled. The dome is static.

## Models

### `seal-row-bench`

A tall flat pad on a frame, with bar cradles under its head end. The lifter lies prone along the pad, head toward +Z past its end, and rows a barbell from the cradles to the steel plate under the pad.

- **Sources:** Rogue Seal Row Bench: pad top 44.5 in (1.13 m), pad 47 × 12 × 2.5 in (1.19 × 0.30 × 0.064 m), footprint 53 × 60 in (g22 and g03 sources). Eleiko: pad 0.675–0.945 m, so the pad slides down. Cradles about 0.35–0.45 m under the pad (unsourced in g22). Built at 0.403 m.
- **Settings:** `padTop` 0.70–1.13 m (default 1.13). `cradleY` (bar-rest height) within `cradleRange` 0.303–0.503 m. Out-of-range values throw.
- **Moving parts:** node `top` (rail `pad_height`) carries the pad and the stop plate. Nodes `cradle_L/R` (rails `cradle_L/R`) carry the J-cradles.
- **Anchors:** surfaces `pad` (top face, normal +Y) and `bar_stop` (underside of the steel plate under the head half, normal −Y). Hooks `cradle_L/R`. Point `head_end`. Params `padLength`, `padWidth`, `padThickness`, `headZ` 0.30, `tailZ`, `barStopBelowPad` 0.0765, `cradleZ` 0.24, `uprightX` 0.45.
- **Used by:** `barbell-seal-row` (built), `cambered-bar-seal-row`.
- **Notes:** rest the chest, belly, pelvis front and thighs on `pad` as `rest` contacts with small sinks (see `barbell-seal-row.ts`). Lock the knees a little off straight or they press into their limit. Hold the elbow flare in a band through the whole rep or they pop past 140°. The bar tops out on `bar_stop`, not on the chest.

### `push-pull-sled`

A sled with two vertical posts at the rear, a centre plate horn, low push bars, and strap eyes at the front and rear.

- **Sources:** StrengthShop Elite push/pull sled: rear push handles 95 cm, front low handles 30 and 50 cm, about 1 × 1 m, 32 kg. Rogue Dog Sled: posts 1.0 m, 40 × 24 in footprint (g22 sources).
- **Settings:** `travel` (m along +Z) within the ±3 m `travel` rail.
- **Moving parts:** node `sled` translates the whole sled along Z.
- **Anchors:** handles `post_L/R` (vertical, x ±0.25, z −0.40, centred 0.80 m up, 0.40 m long, neutral grip), `bar_low` (0.21 m) and `bar_high` (0.44 m), both running along X. Points `horn_C` / `hornTip_C` (plates go here with `hornPlates`), `eye_front`, `eye_rear` (strap attachments). Params `emptyKg` 34, `postTop` 1.0.
- **Used by:** `straight-arm-sled-push`, `bent-arm-sled-push`, `backward-sled-drag-with-handles`, `backward-sled-drag-with-belt`. All wait on locomotion.
- **Notes:** in the scratch pose the hands sat 0.14 m above the posts' centres, near their tops, with the lifter's hips about 1.4 m behind the posts at a forward lean. Drags will need a strap tether from `eye_front` to a belt or handles.

### `bosu-balance-trainer`

A flat 0.65 m platform on a 0.25 m-high dome.

- **Sources:** g22: 0.65 m platform, 0.25 m high.
- **Settings:** `up: "dome" | "platform"`. The factory flips the model about X for `"platform"`, so the platform faces up for push-ups.
- **Anchors:** surfaces `dome` (top of the dome), `platform` (its face), `rim_L/R` (moulded hand holds on the rim). `finish` sets `surfaces.top` to whichever side faces up. Params `diameter`, `height`, `platformThickness`, `domeRadius`.
- **Used by:** `bosu-ball-push-up` (built).
- **Notes:** platform up, place it far enough forward (z ≈ 0.37 m with the hands on its front half) that the abdomen clears the rim at the bottom. Raise the palm target about 1 cm above the face, or the heel of the hand sinks into it. Static: rocking isn't modelled.

### `battle-rope-anchor` and `prop-battle-rope-end`

A short floor post the doubled rope wraps, and the rope's handle sleeve.

- **Sources:** g22: rope 38–50 mm, 9–15 m, doubled round an anchor about 0.30 m off the floor, each end 4.5–7.5 m long.
- **Anchors:** anchor points `rope_L/R` at y 0.30 m, where each half leaves toward −Z. The end has handle `grip` (sleeve along its Y, neutral grip, r 0.0205) and point `rope` (0.13 m up the sleeve, where the rope leaves). It has no `eye`, so `carryProp` takes it without `toward`.
- **Used by:** `battle-rope-double-arm-wave`, `battle-rope-alternating-wave`. Both wait on a wave tether.
- **Notes:** place the anchor 4.5–7.5 m in front. A straight cable tether fails QA because a cable must name its attachment, so the scratch pose drew a `band` tether from `rope` to `rope_<side>`.

### `split-squat-stand`

A padded roller across X between two uprights, for the rear foot's laces.

- **Sources:** Titan single-leg squat roller: 12–25 in high (0.30–0.64 m), 4 in (0.10 m) roller, 16 in (0.40 m) long (g22 sources).
- **Settings:** `rollerY` (axle height) 0.30–0.64 m, default 0.47. Out of range throws.
- **Moving parts:** node `post` (rail `roller_height`) carries the roller. Node `roller` spins about X (pivot `roller`).
- **Anchors:** surface `roller` (the roller's top, on node `roller`). Params `rollerRadius` 0.05, `rollerLength` 0.40.
- **Used by:** `bodyweight-bulgarian-split-squat` (built) and every Bulgarian split squat that lists "Split squat roller stand".
- **Notes:** the catalog suggests knee height, but from a 0.47–0.52 m roller a 0.43 m shin can't bring the rear kneecap to the floor, and the instructions ask for that tap. The lowest setting (`rollerY: 0.30`, roller top 0.35 m) gives the tap with the rear knee bent about 130°. Keep the rear foot's capsules on the roller's padding with a cylinder goal (`onRollerNotThrough` in the spec), not a plane: the foot rolls over it. The uprights stand at the roller's ends because the toes hang behind it and the shin runs in front.

### `foot-anchor`

Two foam rollers on a low axle, for hooking the insteps in sit-ups.

- **Sources:** g01: 0.15 m rollers, placed past the toes, with a `hold` contact at `instep_L/R`. g01 put the axle at 0.20 m (roller tops at 0.20 m), which doesn't add up. Built with the axle at 0.15 m (roller bottoms 0.075 m), where the rollers meet the lifter's insteps with the soles flat. Checked in the sit-up.
- **Anchors:** surfaces `roller_L/R` (the rollers' undersides, x ±0.105, normal −Y). Params `axleY` 0.15, `rollerRadius` 0.075, `rollerBottom` 0.075.
- **Used by:** `bodyweight-sit-up-with-hands-on-floor` (built), the other sit-ups (`…-hands-behind-head`, `…-hands-on-shoulders`, `weighted-sit-up`), and anything that needs the feet held down.
- **Notes:** place it at heel z + 0.15 m. Hold the instep 0–2 cm under `rollerBottom` rather than pressing it in, or the heels lift.

### `wall-panel`

A free-standing 1.40 × 2.40 m panel. Its face is at z = 0, facing +Z.

- **Sources:** g02: the catalog photos show a white panel about 1.2 × 2.2 m between rack uprights.
- **Anchors:** surface `face` (origin (0, 1.2, 0), normal +Z). Params `width`, `height`.
- **Used by:** `bodyweight-wall-sit` (built), `bodyweight-wall-squat`, `single-leg-wall-sit`, `single-leg-wall-squat`, `scapular-wall-slide`, `standing-tib-raise`, `handstand-push-up`.
- **Notes:** its feet run back behind it (−Z), clear of the lifter. The factory's contact allowances cover the back, hands, feet, shins, thighs and upper arms resting on it.

### `prop-gym-ring`

One wooden ring on its strap's buckle. The origin is the middle of the lower arc, the ring lies in the X-Y plane, and the eye is above.

- **Sources:** FIG: 18 cm inner diameter, 2.8 cm profile, straps 50 cm apart. g22: straps from the rack's pull-up bar at x ±0.25.
- **Anchors:** handles `hang` (palm up into the lower arc, hang grip) and `support` (palm down on it, for dips and push-ups). Points `eye` (0.402 m above the grip, the strap's buckle) and `centre`. Capsule colliders.
- **Used by:** `ring-pull-up` (built), `ring-chin-up`, `bodyweight-ring-dip`, `pause-ring-dip`, `weighted-ring-dip`, `ring-fly`, `inverted-ring-row`.
- **Notes:** carry each ring with `carryProp(body, frame, ring, [grasp], { toward: strapTop })`, and draw the strap with `hangingStrap`. On a 2.2 m bar the rings hang at about 1.8 m, so the knees bend about 115° to keep the feet off the floor (allowed). Free rings swing until the body's centre of mass is under the straps' tops, so hold that and the straps' fore-and-aft lean. At the top of a pull-up, turn the palms in (thumbs back) so each ring's plane turns fore and aft beside the shoulder instead of across it. Ring dips and flys are unproved: they need the strap contact above.

### `prop-suspension-anchor` and `prop-suspension-handle`

The anchor strap's loop over a bar, and one foam handle on its webbing triangle.

- **Sources:** g22: a handle about 0.13 m long, 32 mm (unsourced), one anchor at x = 0.
- **Anchors:** anchor point `split` (0.355 m under the loop, where both arms leave). Handle `grip` (along X, r 0.016, hang grip) and point `eye` (0.205 m above the grip).
- **Used by:** `suspension-trainer-inverted-row` (built).
- **Notes:** place the anchor at the bar's top with an identity rotation, and hang both handles from `split` with `hangingStrap`. With handles at waist height the chest only reaches them once the body is about 40° up. The body pivots on the heels, so the chest moves about 0.3 m toward the feet and the straps lean about 30° at the top: that's the geometry, not slack. Widen the hands at the top (x ±0.25–0.30 m) so the webbing triangles pass outside the shoulders.

### `prop-weighted-vest`

Front and back weight panels joined over the shoulders, modelled in the thoracic joint's frame.

- **Sources:** g22: panels about 0.30 × 0.25 m, 3–4 cm thick, load split front and back. ACSM: 5–20% of body mass. Shape measured on the lifter's bind-pose mesh.
- **Placement:** `weightedVestState(body, frame)` every frame.
- **Anchors:** points `chest` and `back`. Params `panelWidth` 0.28, `panelThickness` 0.035.
- **Used by:** `weight-vest-squat` (built), `weight-vest-forward-lunge`, `weight-vest-reverse-lunge`, `weight-vest-walking-lunge`, `weight-vest-bulgarian-split-squat`, `weighted-inverted-row`.
- **Notes:** load half at `chestFront` and half at `upperBack` (`grip: "rest"`). There are no side straps, so the arms hanging at the sides don't clip them.

### `prop-ankle-weight`

A sand cuff round the lower shin.

- **Sources:** g22: 0.25–0.30 m around, about 0.06 m tall, 0.5–5 kg. Sized to the lifter's lower shin, 2.5 cm clear of the skin.
- **Placement:** `ankleWeightState(body, frame, side)` rides the knee joint at `kneeOffset` (−0.375 m).
- **Anchors:** point `load`. No colliders: it's worn.
- **Used by:** `ankle-weight-hip-flexion-straight-leg-raise` (built), `weighted-bicycle-crunch`.
- **Notes:** load at `ankleCuff_<side>` (`grip: "hang"`).

### `prop-slider`

A 0.18 m furniture slider disc.

- **Sources:** g22: 0.18 m discs, about 5 mm thick (built at 9.6 mm with its tread).
- **Anchors:** surface `top`. Cylinder collider.
- **Used by:** `slider-leg-curl`, `single-leg-slider-leg-curl`. Both wait on a frictionless contact.
- **Notes:** place each disc under its heel every frame: `{ pos: [heel.x, 0, heel.z] }`. Rest `heel_<side>` on `top` (y 0.0096).

### `prop-bench-board-half`, `-1`, `-2`, `-3`, `-4`

A stack of 2×6 boards strapped under the bar's middle.

- **Sources:** Rogue Board Press: one board 1.5 in (3.8 cm). Half board 3/4 in.
- **Placement:** the bar's state with an identity rotation (the bar runs along X).
- **Anchors:** surface `face` (the chest face, normal −Y) and point `touch` (where the chest meets it). Params `thickness` (0.019, 0.038, 0.076, 0.114, 0.152), `faceBelowBar`. Box collider.
- **Used by:** `one-board-press` (built), `half-board-press`, `two-board-press`, `three-board-press`, `four-board-press`.
- **Notes:** `benchBoardProp(id, boards)`. Constrain `touch` into the lower-chest band, or the board's edge reaches the chin. Allow the board on the chest with a contact allowance (`"board.board": { chest: 0.01 }`).

### `prop-push-up-handle`

A foam grip on two U-shaped steel feet.

- **Sources:** g22 makes it optional (hex dumbbells are allowed). Grip height 0.111 m, foam 0.12 m long.
- **Anchors:** handle `grip` (along X, palm −Y, bar grip). Point `floor`.
- **Used by:** `neutral-grip-deficit-push-up` (built).
- **Notes:** yaw the handles 90° (quat [0, √½, 0, √½]) for a neutral grip. Hold the grasp hard (weight about 250) with the wrists within ±20°, or the solve takes the hand off the grip.

### `prop-wrist-roller` and `prop-wrist-roller-pin`

The 51 mm roller with its strap, and the plate pin that hangs from the strap.

- **Sources:** Rogue/Titan wrist roller: 2 in handles 6 in long, 15.5 in overall, 58.5 in (1.49 m) strap (g22 sources).
- **Anchors:** roller handles `grip_L/R` (x ±0.1175, bar grip, palm −Y). Points `strap_near` (−Z side: curls) and `strap_far` (+Z side: extensions). Param `strapLength` 1.49. Pin points `hang` (its eye, at the origin) and `plate` (0.20 m below, where the plate rests).
- **Used by:** the six `wrist-roller-wrist-*` exercises. They wait on a spinning prop and a winding strap.
- **Notes:** carry the roller with both grasps and `keepGraspSpan`, and hold both grips level and square or it tips diagonally. Hang the pin straight below the strap point, the unwound length down. Put a `prop-plate-*` on it with its X axis turned to vertical (quat [0, 0, √½, √½]).

### `prop-band-grip`

The doubled end of a resistance band bunched in the fist.

- **Sources:** g13 (bands need a grip prop).
- **Anchors:** handle `grip` (along X, hang grip). Point `eye` (where the band leaves the fist, 3.5 cm below).
- **Used by:** band exercises (g13).
- **Notes:** it has an eye, so `carryProp` needs `toward`: the other end of the band (the other hand, a door anchor, a rack peg).
