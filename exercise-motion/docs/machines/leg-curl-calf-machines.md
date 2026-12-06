# Leg curl, sissy squat, calf, tibialis and Nordic machines

Canonical models built by `scripts/machines/defs/leg-curl-calf-machines.py`, with factories in `src/machines/` (`leg-curl-machines.ts`, `sissy-squat.ts`, `calf-machines.ts`, `tib-machine.ts`, `assisted-nordic.ts`, `leg-curl-calf-machines-props.ts`). Specifications: `docs/research/g18-leg-machines.md` (families 7, 8, 9, 15) and `docs/research/g19-lower-machines-new.md` (calf, tibialis and Nordic families). Coordinates are metres in the machine's own frame: `y` up from the floor, the lifter facing `+Z`, his left at `+X`.

What every model here shares:

- **Pin and plate twins share one builder.** The lifter's geometry is identical; the pin model has a `stack` node and the params `stackTravel` and `stackPerRad` (stack lift per radian the lever turns), the plate model has `horn_<tag>` / `hornTip_<tag>` points on the lever for `hornPlates` and `hornLoad`.
- **Settings are factory options.** Lever angles are in degrees, signed so that positive is always the working direction named in the option's doc comment, whichever way the lever turns about world X in the model. The options clamp to the pivot's and rails' limits, which come from `anchors.json`.
- **Bind pose is the rest.** At the factory's defaults the levers sit where a lifter starts the rep at the default pad settings (straight knees for curls, heels at the bottom of the stretch for calf machines), and the stack sits on its pin. The stack lifts only for positive angles.
- **One-sided models are built for the right leg.** The standing and kneeling curls are single-lever machines where the right leg works. A left-leg rep mirrors the whole scene (the catalog's unilateral reps all work the right side).
- **Rollers.** Every roller is a `mat_pad` revolve on a chrome axle, exported as a capsule part and a surface whose origin is on the roller's skin, normal pointing at the limb it pushes. Rollers that slide for fit are child nodes with a rail along the lever.

## Driving these machines from the body

Most of these machines are moved by a limb pressing a pad, not a hand on a handle. The engine can already express that, without `handOnLever`:

- **A pad driven by a body anchor.** Read the lever's angle from the anchor in the factory's `drive`: `leverAngle(pivot.origin, pivot.axis, bindPoint, anchorNow)` (from `src/lever-force.ts`), where `bindPoint` is where the anchor sits with the machine at its defaults. `standing-machine-calf-raise` drives the yoke from `shoulderTop_L/R`, `lying-hamstring-curl` the roller from `ankleCuff_L/R`. Only the angle about the axle counts, so the anchor needs no offset to the pad's skin.
- **An anchor-based lever load.** A `LoadAttachment` takes any body anchor with `grip: "rest"` and `lever: { pivot, axis }`, the axis signed the way the lever falls back (negate the pivot's axis when positive rotation lifts the stack). That is the stack's or the plates' moment pushing on the limb along the arc.
- **A body-carried prop.** `propState(frame)` may place a prop from body anchors each frame, as `standing-cable-leg-curl` places its ankle cuff; the tib bar rides `forefootTop_L`, turned with the foot (`loadedTibBar(id, kg).states(barState)`).

What does not work yet, and how the exercises work round it:

1. **The solver's obstacles are each machine at its factory state** (`scene.ts` builds them from `m.equipment` once). A pad the body drives stays where it rests in the solver's eyes and blocks the limb that pushes it. Give the moving part a generous allowance in the exercise's `contacts` (`{ "standing-calf.yoke_pad_": { girdle: 0.2, … } }`); the drawn-mesh check still measures the pad where the drive puts it, and that is the check a rep has to pass.
2. **Standing balance counts only floor-like contacts** (`biomech.ts`, `balance()`): a pad that holds a standing lifter (the sissy squat's calf pad, a calf yoke) adds nothing, so those reps report `off-balance` (sissy squat 26 cm, standing calf 11 cm at the stretch), and `effort: true` would lean the lifter over his feet to make up for it. The reps here are posed without effort.
3. **Without `effort`, every frame between the keys is solved again from a blend of the keys, with only the spec's `goals` and a weak prior** (`exercise.ts`, the sample loop). A goal that is cheaper with the body somewhere else pulls every frame there, and the keys' own goals no longer hold it. Three ways this bit:
   - `progress` must keep one direction through the rep, because the samples are placed by bisecting it. On a lying curl the cuffs' reach and height both turn back as the shins pass level, which started the rep at 23° of knee bend; the lever angle (`leverAngle` from the drive) is monotonic for any lever.
   - `plantFootOnEdge` pins the sole under the metatarsal heads, which rolls forward as the heel rises, so it settles every frame back onto the heel. Pin the toe joint and the toes instead and the ankle is free: `rollOverEdge` in `standing-machine-calf-raise.ts`.
   - A grasp on a driven handle must be reachable through the whole arc: the standing calf's first vertical grips put the hands above the shoulders, where the wrist and forearm hit their stops, and the frames settled at whatever yoke height suited the hands.
4. **The drawn skin stands well off the rig's anchors, and some anchors are missing.** Measured on the posed skin: the quadriceps bulge about 4 cm past `thighFront` (prone on a pad), the thigh's top stands 10 cm above the femur near the knee (seated, under a roller), and the upper calf's fullest point is 12.5 cm below the knee and 11 cm behind it, against `shinBack` at 4.6 cm. There is no upper-calf or lower-thigh anchor: the sissy squat holds a point on the knee joint against its pad through `worldPoint`, and the seated calf reads the thigh's top from the hip–knee line.

---

## `sissy-squat`: sissy squat stand

**What it is.** A floor deck with a post at the back carrying a calf pad behind the upper calves and, in front, a pair of foam rollers over the insteps that pin the feet down. Static during a rep. 3,004 triangles.

**Dimensions.** Titan sissy squat [Titan Sissy, g18 item 6]: footprint 0.46 × 1.17 m; calf pad 0.28 × 0.46 × 0.05 m set 0.41–0.51 m up; foot rollers 0.18 m long, Ø 0.10, set 0.13–0.20 m up. The deck top (0.10 m) is an estimate. Titan's heights read as measured from the floor: from the deck, the pad's range would put the pad's top level with the knee joint and the hamstrings run into it at the bottom (thighs level), which the catalog warns against ("the ideal pad height will allow your knees to move freely").

**Where the lifter is.** Standing on the deck, ankle joints on the line `z = 0` (point anchors `ankle_L/R` at x ±0.088, y 0.1735), feet hip width under the rollers, back to the post. With the shins vertical the fullest point of the calves (12.5 cm below the knee joint, 11 cm behind it on the drawn skin) touches the pad's face at `z = −0.08`.

**Settings.** `calfPadOffset` −0.09..0.01 m (pad top 0.31..0.41 above the deck, 0.41..0.51 above the floor; default 0.40 above the deck, 0.11 below the knee joint). `footRollerOffset` 0..0.085 m (roller centre 0.115..0.20 above the deck; 0 is snug over this lifter's insteps).

**Moving parts.** `calf_pad` (rail `calf_pad`, vertical), `foot_roller` (rail `foot_roller`, vertical). Both are settings, not motion.

**Anchors.** Footplate `deck` (0.42 wide, along −0.29..0.29). Surfaces `calf_pad` (face, normal +Z), `foot_roller_L/R` (undersides, normal −Y). Parts `deck`, `post`, `calf_pad`, `foot_roller_L/R`.

**Exercises.** `bodyweight-machine-sissy-squat` (authored here), `weighted-machine-sissy-squat` (add `prop-kettlebell` in a goblet grip).

**Author notes.** Fit proof `bodyweight-machine-sissy-squat`: no mesh errors, 8 of 8 form checks (calves 1.1 cm into the pad, soles within 3 mm of the deck, knees 5° → 90°); `off-balance` 26.5 cm is the balance limit above. `shinBack` sits low where the calf tapers, about 4 cm in front of the skin that meets the pad, so the exercise holds a point on the knee joint against the pad (`CALF_BELLY`) and checks the contact itself instead of declaring `shinBack` a required contact. The catalog's form (trunk vertical, thighs level, knees and hips about 90°) keeps the shins vertical, so the pad holds the whole lean of the body behind the ankles.

---

## `lying-leg-curl` and `lying-leg-curl-plate`: lying leg curl

**What they are.** A humped bench the lifter lies on face down, knees just past the thigh pad on the lever's axle, the roller on the Achilles. `lying-leg-curl` is pin-loaded with one lever across both legs (Insignia style, stack beside the legs on the lifter's right, 8,912 triangles). `lying-leg-curl-plate` is iso-lateral with a lever per leg, each with its own roller and an outboard plate horn (Hammer Strength style, 6,892 triangles).

**Dimensions.** [LF Lying] via g18 item 4: pin 1.59 × 1.06 × 1.48 m with a 85–100 kg stack; plate 1.75 × 1.45 × 1.04 m. Pad heights, hump and handles are fitted to the lifter and checked against the catalog's reference photos (`1a35c6f170d8800bab2dca0110e26c4a`, `1a35c6f170d8805d8db1ecd651309719`): the hips flex about 20–35° over the hump (g18: estimate from the photos).

**Where the lifter is.** Prone, head toward +Z, the hip joints over the hump's crest (surface `hip_crest`, y 0.70 at z 0), the thighs sloping 11.6° down to the knee axle at (0, 0.72, −0.43), the chest on the front pad sloping 24° down toward the handles.

**Settings.** `curlDeg` −5..135 (knee flexion from straight; `curlDegL` / `curlDegR` per leg on the plate model). `rollerOffset` −0.06..0.06 m along the lever (+ toward the heels).

**Moving parts.** `lever_arm` (pin) or `lever_L` / `lever_R` (plate): pivots of the same names about world X through the knees, positive curls the rollers up toward the buttocks. `roller` / `roller_L` / `roller_R`: child nodes sliding along the lever (rails of the same names). `stack` on the pin model: `stackPerRad` 0.09 (cam), `stackTravel` 0.57. A rubber stop under each arm holds it at the straight-knee bind.

**Anchors.** Surfaces `thigh_pad`, `chest_pad`, `hip_crest`, `roller` (pin) or `roller_L/R` (plate; their skins at x ±0.11, 0.17 long). Handles `handle_L/R`: vertical neutral grips under the front of the chest pad at (±0.22, 0.285, 0.64). Points `horn_L/R`, `hornTip_L/R` (plate). Parts `thigh_pad`, `chest_pad`, `rear_column`, `front_column`, `roller_pad` (or `roller_L_pad` / `roller_R_pad`), `stack_tower`, `grip_handle_L/R`.

**Exercises.** `lying-hamstring-curl` (pin), `lying-plate-loaded-hamstring-curl` (plate, both levers together), `lying-single-leg-hamstring-curl` (pin, one leg; the free leg lies straight beside the roller), `lying-single-leg-plate-loaded-hamstring-curl` (plate, one lever).

**Author notes.** Fit proof `lying-hamstring-curl` (pin): no mesh errors, 6 of 6 form checks, knees 2° → 120°, the roller driven from `ankleCuff_L/R`; the only errors are `overload` at 40 kg. Rest `thighFront` 1.8 cm above the thigh pad (the quadriceps' skin bulges about 4 cm past it), keep the knees and ankles a hip width apart or the shins meet as they curl, and read `progress` from the lever angle. At 135° the roller reaches the back of the thighs; the catalog's end is 120–130°. The single-leg pin variant has one roller across both legs: the free leg must lie under it, still straight, so its heel sits just below the roller's line at the start.

---

## `standing-leg-curl` and `standing-leg-curl-plate`: standing leg curl

**What they are.** A standing single-leg curl: the lifter leans onto a chest pad, the front of his working thigh against a thigh pad, the working knee on the lever's axle and the roller on the back of the lower calf. Pin model with the stack ahead (8,640 triangles); plate model with a horn on a short arm behind the axle (4,952 triangles).

**Dimensions.** Built from the catalog's standing-curl photos and g18 item 5; the deck (0.08 m) and pads are fitted to the lifter.

**Where the lifter is.** On the deck (top 0.08) facing +Z, the stance (left) foot at x +0.176, the working (right) knee at x = 0, on the axle (0, 0.592, 0). x = 0 is the working knee, not the lifter's midline.

**Settings.** `curlDeg` −5..135. `thighPadOffset` −0.06..0.08 m (vertical). `chestPadOffset` −0.08..0.08 m (fore and aft). `rollerOffset` −0.06..0.06 m down the lever.

**Moving parts.** `lever_arm` (pivot about world X through the working knee; positive curls the heel back and up), `roller` (child, along the lever), `thigh_pad`, `chest_pad` (settings), `stack` (pin; `stackPerRad` 0.09, `stackTravel` 0.62). Rubber stop at the straight-leg bind.

**Anchors.** Footplate `deck` (0.60 wide). Surfaces `thigh_pad` (face at z 0.068, normal −Z), `chest_pad` (tilted 26° from vertical), `roller` (normal +Z, on the back of the leg). Handles `handle_L/R` vertical at (±0.25, 1.205, 0.36). Points `horn_R`, `hornTip_R` (plate).

**Exercises.** `standing-pin-loaded-hamstring-curl`, `standing-plate-loaded-hamstring-curl`.

**Author notes.** Fit proof (scratch, `standing-pin-loaded-hamstring-curl`): no mesh errors, right knee 2° → 115°, chest on its pad, roller driven from `ankleCuff_R`; errors are `overload` and `muscle-flicker` only. The chest pad's centre is on the working knee's line, about 0.09 m right of the lifter's sternum: lean on it with the torso turned a few degrees, or set the scene so the lifter's pelvis sits at x +0.088.

---

## `kneeling-leg-curl` and `kneeling-leg-curl-plate`: kneeling leg curl

**What they are.** The left knee and shin rest on a knee pad, the forearms on pads ahead; the right (working) thigh leans 30° forward against a thigh pad, its knee on the lever's axle, the roller on the back of the lower calf. Hammer Strength's kneeling curl is iso-lateral with two levers; this model has one lever for the right leg (the catalog's reps all work one leg at a time, right side). Pin model with the stack on the right (9,512 triangles); plate model with a horn behind the axle (5,732 triangles).

**Dimensions.** Hammer Strength IL-KLC 1.02 × 1.37 × 1.24 m [HS Kneeling, g18 item 5]; equipment photos `3065c6f170d880b9a838d409e2e025cd`, `3065c6f170d88098bed9d683b7898904`. Pad heights are fitted: knee pad top 0.45, hip joint 0.941.

**Where the lifter is.** Left knee on `knee_pad` at (0.088, 0.45, 0), that shin back along the pad; right hip at (−0.088, 0.941, 0), the right thigh 30° forward of vertical to the knee on the axle (−0.088, 0.563, 0.218); forearms on `forearm_pad_L/R` (top 0.90, z 0.38–0.68), hands on `handle_L/R` (vertical, at the pads' front ends).

**Settings.** `curlDeg` −5..130. `rollerOffset` −0.06..0.06 m.

**Moving parts.** `lever_arm` (pivot through the working knee; positive curls), `roller` (child), `stack` (pin; `stackPerRad` 0.09).

**Anchors.** Surfaces `knee_pad`, `thigh_pad` (normal (0, −0.5, −0.866), on the front of the right thigh), `forearm_pad_L/R`, `roller`. Handles `handle_L/R`. Points `horn_R`, `hornTip_R` (plate).

**Exercises.** `kneeling-pin-loaded-hamstring-curl`, `kneeling-plate-loaded-hamstring-curl`.

**Author notes.** Fit proof (scratch, `kneeling-pin-loaded-hamstring-curl`): no mesh errors, right knee 2° → 115°, left knee and forearms on their pads; `overload` only. Read `progress` from the lever angle: the heel's height turns back partway through the curl. Thigh angle 30° is a param (`thighDeg`); the hip stays at about 30° flexion through the rep.

---

## `standing-calf` and `standing-calf-plate`: standing calf raise

**What they are.** A toe block and a shoulder yoke. The pin model's yoke hangs from a lever whose axle is on the front column above the stack (8,344 triangles). The plate model's yoke is carried by two side arms from an axle behind the lifter, with plate horns ahead of his face; the arms rest on rubber bumpers on an A-frame ahead of the lifter, just under them at the stretch (5,900 triangles).

**Dimensions.** g19 `standing-calf`: Hammer Strength Select Standing Calf (195 kg stack); LF Signature PL standing calf 1.62 × 1.38 × 1.73 m. Toe block 0.60 × 0.25 m, top 0.12, rear edge at z = 0; yoke pads 0.26 × 0.09 m, 0.07 thick, centred at x ±0.16 and z 0.03 (over the shoulder joints of a lifter balanced on the balls of his feet); grips at x ±0.27 pointing forward from 0.06 to 0.20 m ahead of the pads at the height of the shoulder joints (0.08 below the pads' undersides), on a drop ahead of the hand. Vertical grips beside the pads, as first built, put the hands above the shoulders, where a palms-in grip runs the forearm and wrist to their stops. g19 gives 0.11 m wide pads at x ±0.14; on the drawn lifter the skin over the traps inside x 0.11 belongs to the neck and gives like a skull, so the pads are narrowed and moved out to bear on the trap and deltoid skin from x 0.115 to 0.205. The yoke underside is 1.57 at the stretch (g19 gives 1.52): this lifter's `shoulderTop` reads about 1.55 at 22° of dorsiflexion on the block, and the skin under the pads stands 2 cm above that anchor.

**Where the lifter is.** Balls of both feet on the block's rear edge (footplate `block`, along 0..0.25 from z 0), heels hanging toward −Z, shoulders under `yoke_L/R`.

**Settings.** `raiseDeg`: how far the lever has turned in the raising direction (pin −5..25, plate −22..25). `padOffset` (pin only): the yoke's height in the lever's sleeve, −0.20..0.20 m (underside 1.37..1.77 at bind). The plate model has no yoke slide: its height comes from where the lever rests, so use `raiseDeg` below 0 for a shorter lifter.

**Moving parts.** Pin: `lever` (axle (0, 1.66, 0.60); positive raises), `yoke` (child, vertical rail), `stack` (`stackPerRad` 0.57, `stackTravel` 1.10). Plate: `lever` (axle (0, 1.50, −0.58); the factory turns it negative to raise; `leverRadius` 0.61 to the pads). A raise of 0.128 m (g19 ankle geometry) turns the pin lever 12.9° and the plate lever 12.0°.

**Anchors.** Footplate `block` (0.56 wide). Surfaces `yoke_L/R` (undersides, normal −Y, on the yoke or lever node), `block`. Handles `handle_L/R` (pointing +Z, ride the yoke; hold them without a `style`, palms in and thumbs back, since `neutral` turns the thumbs forward). Points `horn_L/R`, `hornTip_L/R` (plate).

**Exercises.** `standing-machine-calf-raise`, `standing-single-leg-machine-calf-raise`, `standing-accentuated-eccentric-machine-calf-raise` (pin); `standing-plate-loaded-machine-calf-raise`, `standing-single-leg-plate-loaded-machine-calf-raise`, `standing-accentuated-eccentric-plate-loaded-machine-calf-raise` (plate).

**Author notes.** Fit proof `standing-machine-calf-raise` (pin): no mesh errors, 8 of 8 form checks, ankles 25° → −36°, shoulders rise 12.8 cm with the yoke, which is driven from `shoulderTop_L/R` with the load on those anchors; `off-balance` 11.3 cm at the stretch is the balance limit above. Stand the feet with `rollOverEdge` (in that exercise), not `plantFootOnEdge`. The plate twin shares the yoke and grip geometry.

---

## `donkey-calf` and `donkey-calf-plate`: donkey calf raise

**What they are.** A toe block, a forearm pad with vertical handles ahead, and a hip pad on a lever pressing down on the sacrum. Pin model: lever from an axle on the stack tower behind (8,512 triangles). Plate model: lever from an axle beside the forearm pad on the lifter's right, running back over the hips to a horn behind them (4,716 triangles).

**Dimensions.** g19 `donkey-calf`: block as the standing calf; forearm pad 0.50 × 0.20 m, top 0.80, rear edge 0.55 m ahead of the hip joints (z 0.62); handles at x ±0.20 at its front edge; hip pad 0.40 × 0.20 m, underside 1.13 at the stretch (g19: 1.12), adjustable 0.96–1.30; pin axle (0, 1.45, −0.78) (g19: (0, 1.45, −0.75)).

**Deliberate deviation (plate model).** g19 and the reference frames put the plate model's axle low at the front, (0, 0.55, +0.35). From there the arm meets the pad steeply, and a 0.13 m rise slides the pad about 0.25 m along the lifter's back. The axle here is beside the forearm pad at hip-pad height, (−0.34, 1.00, 1.08), so the pad's arc is nearly vertical over the sacrum and slides about 0.02 m; the horn rides above and behind the hips at (−0.38, 1.33, −0.45) as on the real machine. It is a single side arm, so the model is asymmetric.

**Where the lifter is.** Balls on the block's rear edge, hips at about z 0.07, trunk horizontal, forearms on `forearm_pad` (y 0.80), hands on `handle_L/R`, the hip pad on `sacrum`.

**Settings.** `raiseDeg` (pin −12..20, plate −12..20, positive raises the pad). `padOffset` (pin only): hip pad height on the lever, −0.17..0.17 m.

**Moving parts.** Pin: `lever` (negative rotation raises; the factory signs it), `hip_pad` (child, vertical), `stack` (`stackPerRad` 0.88). Plate: `lever` (positive rotation raises).

**Anchors.** Footplate `block`. Surfaces `forearm_pad`, `hip_pad` (underside, normal −Y). Handles `handle_L/R` (static). Points `horn_R`, `hornTip_R` (plate).

**Exercises.** `pin-loaded-machine-donkey-calf-raise`, `plate-loaded-machine-donkey-calf-raise`.

**Author notes.** Fit proof (scratch, `pin-loaded-machine-donkey-calf-raise`): no mesh errors (grip warnings only), ankles 24° → −34°, the hip pad driven from `sacrum` with the load there; feet stood with `rollOverEdge`. A 0.13 m rise turns the pin lever 10.7° and the plate lever about 9°.

---

## `seated-calf` and `seated-calf-plate`: seated calf raise

**What they are.** A seat, a toe block under the knees and a thigh roller across the lower thighs on a lever. Pin model with the stack behind on the right (7,824 triangles); plate model with a horn at the lever's front end ahead of the shins (3,936 triangles).

**Dimensions.** g19 `seated-calf`: Hammer PL seated calf 1.24 × 0.84 × 1.12 m; seat 0.35 × 0.35 m, top 0.56; toe block 0.50 × 0.20, top 0.12, its rear edge 0.14 ahead of the ankle line; roller Ø 0.10, 0.45 wide, 0.08 behind the knee joints, its underside 0.71 at the stretch (the drawn thighs' skin stands 10 cm above the femur there; first built at 0.665, 5.5 cm inside them); vertical grips at the roller's ends (x ±0.27), as the reference photos show.

**Deliberate deviation.** g19 puts the plate model's axle low in front of the knees. The axle here is beside the seat at hip height, (−0.34, 0.645, −0.58), so the pad turns about the same line the thighs do as the heels rise and stays on the lower thigh instead of sliding along it. Both models share it.

**Where the lifter is.** Seated on `seat` (centre z −0.55), balls on the block's rear edge (z 0), ankles and knees at z ≈ −0.14, the roller's underside on the thighs 0.08 m behind the knees.

**Settings.** `raiseDeg` −10..25 (positive raises the roller). `padOffset`: roller height on the lever, −0.10..0.15 m (underside 0.61..0.86 at bind; default 0.71, snug at the stretch).

**Moving parts.** `lever` (negative rotation raises; the factory signs it), `thigh_pad` (child, vertical), `stack` (pin; `stackPerRad` 0.36). A 0.12 m rise at the knees turns the lever about 16°.

**Anchors.** Footplate `block` (0.46 wide). Surfaces `seat`, `thigh_pad` (roller underside). Handles `handle_L/R` (vertical, ride the roller). Points `horn_R`, `hornTip_R` (plate).

**Exercises.** `seated-pin-loaded-machine-calf-raise`, `seated-single-leg-pin-loaded-machine-calf-raise` (pin); `seated-plate-loaded-machine-calf-raise`, `seated-single-leg-plate-loaded-machine-calf-raise` (plate).

**Author notes.** Fit proof (scratch, `seated-pin-loaded-machine-calf-raise`): no mesh errors (one grip warning), ankles 16° → −30°. Drive the roller from the thighs, not the hands: the scratch reads the thighs' top under the roller from the hip–knee line plus 10.2 cm, since no lower-thigh anchor exists, and loads `kneeFront`.

---

## `tib-machine`: tibialis dorsiflexion machine

**What it is.** A low floor unit: a footplate pivoting about the ankles, an instep roller over the forefeet and two plate sleeves ahead of the axle, all turning together. Stub shafts run from the housings to the footplate's side plates, so nothing crosses between the ankles. 3,376 triangles.

**Dimensions.** g19 `tib-machine`: Hammer PL tibia dorsiflexion 0.86 × 0.41 × 0.36 m; footplate 0.45 × 0.30; axle at ankle height y 0.17 (sole on the plate at 0.10); roller Ø 0.08, 0.40 wide, 0.12 ahead of the axle; sleeves Ø 50 mm (Titan: 49 mm).

**Where the lifter is.** Seated behind it on a flat `adjustable-bench` (seat top 0.45, front edge about 0.45 m behind the axle, knees about 80°), soles on the footplate, ankle joints on the axle (0, 0.17, 0), the roller over `forefootTop_L/R`.

**Settings.** `dorsiDeg` −40..25 (toes up positive). `rollerOffset` −0.03..0.04 m.

**Moving parts.** `footplate` (pivot about world X through the ankles, limits −25..40°; the factory turns it negative to lift the toes), `roller` (child, along the plate's normal). At −40° (toes fully down) the sleeves drop to y 0.17: a 5 kg plate clears the floor by 0.055, a 10 kg plate does not, which matches the catalog's limit (`maxPlateKgPerSide` 5).

**Anchors.** Footplate `footplate` (0.41 wide, along −0.05..0.22 from the heel lip). Surfaces `roller` (underside). Points `horn_L/R`, `hornTip_L/R` on the footplate node.

**Exercises.** `machine-tib-raise`, `single-leg-machine-tib-raise`.

**Author notes.** Fit proof (scratch, `machine-tib-raise`, on `adjustable-bench` at z −0.95): no mesh errors (sole warnings), ankles −38° → −5°, the footplate driven from `forefootTop_L/R` with the load there. Keep the ankles near neutral inversion and the toes a hip width apart, or the plantarflexed feet roll into each other.

---

## `prop-tib-bar`: tib bar

**What it is.** A prop: a crossbar with a foam roller over each forefoot, a lower roller under each forefoot's ball, and a stem forward to a loading sleeve. 1,936 triangles.

**Dimensions.** g19 `prop-tib-bar`: crossbar 0.40 m class, rollers Ø 0.06 × 0.12, Ø 50 mm sleeve; mass 2.5 kg (g19: unsourced).

**Frame.** Origin on the top rollers' axis (along X), which rests on `forefootTop_L/R`; +Y is the top of the foot, +Z toward the toes. Rollers at x ±0.10.

**Anchors.** Points `roller_L/R` (top roller axes), `under_L/R` (lower roller axes, 0.115 below and 0.07 ahead), `horn_C` / `hornTip_C` (the sleeve, along +Z). Surfaces `roller_L/R` (undersides, on the instep), `under_L/R` (tops, under the ball). Params `barKg`, `rollerRadius`, `rollerSpanX`.

**TypeScript.** `tibBarProp(id)` and `loadedTibBar(id, plateKg)` in `leg-curl-calf-machines-props.ts`: the plates are visual props sharing the bar's state, offset and turned onto the sleeve (it holds up to 0.17 m of plates).

**Exercises.** `tib-bar-tib-raise` (seated on `plyo-box` on its 0.61 m face, a 5 kg plate).

**Author notes.** Fit proof (scratch, `tib-bar-tib-raise`): the bar rides `forefootTop_L` turned with the left foot and the right foot stays under its roller; ankles −35° → 12°, feet and shins clear of the box with the hips 0.03 m ahead of the box's centre. Not passed: hands braced on the box top with `braceHandOnSurface` sink 5 cm into it and hold the wrists at their stops; hands on the thighs crossed the arms through the trunk.

---

## `assisted-nordic`: assisted Nordic hamstring curl

**What it is.** Knee pads on the line of a lever's axle, ankle rollers behind, and a chest pad on the lever with counterweight horns on its short end below and behind the axle: plates there push the chest pad back up and assist the lifter. 6,296 triangles.

**Dimensions.** g19 `assisted-nordic`: Hammer Strength Assisted Nordic Ham 1.96 × 1.36 × 1.47 m; knee pads at x ±0.11, the knee joints on the axle (0, 0.555, 0) ("knees at the pivot point"); ankle rollers Ø 0.08 0.38 m behind the knees.

**Deliberate deviation.** g19 gives the chest pad 0.55–0.65 m from the axle. With the knees on the axle and the trunk upright, this lifter's chest is 0.82 m from it, so the pad sits 0.82 along a lever leaning 15.5° forward (range 0.60–0.88).

**Where the lifter is.** Kneeling on `knee_pad_L/R` (top 0.50), knees on the axle, shins back along the pads, the ankle roller over the lower calves at z −0.38, chest on `chest_pad` (face z 0.134 at bind), hands on `handle_L/R` beside the pad.

**Settings.** `leanDeg` −5..80 (body and lever lean forward). `padOffset` −0.22..0.06 m along the lever. `rollerOffset` −0.02..0.05 m.

**Moving parts.** `lever` (pivot about world X through the knees; positive leans forward and lifts the counterweight), `chest_pad` (child, along the lever), `ankle_roller` (vertical).

**Anchors.** Surfaces `knee_pad_L/R`, `ankle_roller` (underside), `chest_pad` (face, normal −Z). Handles `handle_L/R` (vertical, on the chest pad). Points `horn_L/R`, `hornTip_L/R` (counterweight, on the lever).

**Exercises.** `machine-assisted-nordic-hamstring-curl`.

**Author notes.** Fit proof (scratch, `machine-assisted-nordic-hamstring-curl`): no mesh errors, knees 77° → 22° (lean 13° → 68°), grasps exact, knees within 1 cm of their pads; `overload` only. The body turns about the knees as one plank with the chest pad, so the lever's angle is the trunk's lean from vertical: `handOnLever` on the pad's handles drives it. The counterweight assists (it pushes the chest back): its moment is the opposite sign of a `hornLoad` on a working lever.

---

## `seated-leg-curl`: lower stop fix

g18's audit: with the thigh level on the seat, the calf pad's bind leaves the knee about 24° bent and the lever stopped at −5°, so the catalog's "knees fully straightened" start was out of reach. The lever's lower stop is now −30° and the factory's default `curlDeg` is −30 (the lever on its stop, legs straight). The stack lifts from the stop: `stack = 0.09 × (curlDeg + 30)` in radians. `curlDeg` keeps its meaning (0 is the bind pose).
