# Specialty bars, strongman implements, blocks and platforms

Builders: `scripts/machines/defs/specialty-bars.py`. TypeScript: `src/machines/specialty-bars-props.ts` (loading, plates,
plumb roll), `src/machines/pull-block.ts`, `src/machines/deficit-plate.ts`. Every length below is in metres, every
mass in kilograms.

## Loading any implement

`loadedImplement(id, glb, loadKg, { plates, maxPlateKg })` is `loadedBarbell` for every implement here: `loadKg` is the
total, implement included, split evenly over its sleeves. The convenience wrappers (`loadedCamberedSquatBar`,
`loadedCamberedBenchBar`, `loadedBuffaloBar`, `loadedSwissBar`, `loadedMarrsBar`, `loadedLog`, `loadedFarmerHandle`,
`loadedYoke`, `loadedTBell`, `loadedTrapBarHigh`, `loadedOpenTrapBar`) take the same arguments. It works for any
GLB with `sleeve_<tag>`/`sleeveTip_<tag>` points (the plates stack from `sleeve_` toward `sleeveTip_`), and for a straight
bar without them, from `params.collarX` and `params.length` (so `loadedImplement("bar", "prop-barbell", 100, { plates:
"bumper" })` loads the ordinary barbell with bumpers).

- It returns `props` (the implement, then one prop per plate), `states(implementState)`, `implementKg`, `totalKg`,
  `com` (centre of mass of implement and plates in the implement's frame) and `plates` (each plate, its sleeve and
  its centre in the implement's frame).
- Colliders are the GLB's own parts plus one cylinder per plate, all on the implement (as `loadedBar`).
- It throws when the load is under the empty implement, when the per-sleeve load can't be made from whole plates, and
  when the plates don't fit on the sleeve. Pick loads that split into whole plates: 56, 58, 62 and 105 work where 55
  doesn't.

### Plates an exercise can choose

`plateStack(kg, { plates, maxPlateKg })` is what it loads, heaviest first.

| Option | Plates | Why |
| --- | --- | --- |
| `plates: "iron"` (default) | `prop-plate-25` … `prop-plate-1_25`; diameter shrinks with the weight | the engine's plates |
| `plates: "bumper"` | `prop-bumper-25/20/15/10`, all 0.45 m across; iron change plates below 10 | a light floor pull still starts at 0.225 m |
| `maxPlateKg: 10` | no plate heavier than 10 (0.32 m across) | the catalog's "plates that do not weigh more than 25 lb (10 kg)", so the rear knee or the deficit reaches past where a 0.45 m plate would hit the floor |

Bumpers: Rogue KG Training 2.0 widths, 64.5 / 54 / 43.5 / 31 mm for 25 / 20 / 15 / 10 kg, 450 mm across, a chrome
hub (roguefitness.com, "Rogue KG Training 2.0 Plates"). Params: `kg`, `radius`, `thickness`.

### Hanging plumb

A bar whose weight sits off the line through its grips turns about that line until the weight hangs under it.
`carryPlumb(body, frame, loaded, grasps)` is `carryProp` followed by that roll; `rollPlumb(state, pivot, axis, com)` is
the roll alone (for a bar placed on the back). Use it for the cambered squat bar's drops, the buffalo bar's bow, the
farmer's handle's pipe, the T-bell's post, a trap bar on its high handles. `carryProp` alone sets the roll from the
palms, which is right when the lifter holds the bar's roll against gravity (the cambered bench bar, camber up).

A centre of mass within 2 cm of the grip line leaves the roll as `carryProp` set it: a closed grip holds that small a
torque, and the trap bars' frames sit 1 cm off their handles' line, which would otherwise hang them on edge.

## Bars

### `prop-cambered-squat-bar`

Rogue CB-1 cambered squat bar: 88 in (2.235 m), 39 kg, 30 mm shaft, the drops falling 14 in (0.356 m) at x = ±0.66
before the collars at ±0.74 and 16 in sleeves (roguefitness.com, "Rogue CB-1 Cambered Bar"). The research dossier's
0.30 m drop has no source; the 14 in is Rogue's.

- Frame: shaft along X at the origin, drops toward -Y. `params.com` is (0, -0.221, 0): the bar's own weight already
  hangs 22 cm under the shaft.
- Handles: `grip` (the whole straight shaft, 1.18 m: pass `at` for each hand, ±0.39 for the back squat's grip), `post_L`
  / `post_R` (the vertical drops, neutral, for the catalog's "or grasp the vertical posts").
- Colliders: `shaft`, `drop_L/R`, `collar_L/R`, `sleeve_L/R`.
- Exercises: `cambered-bar-squat` (proof). Also the catalog's Cambered Bar Good Morning.
- Author notes: the plates hang plumb whatever the torso does, so place it as a straight bar on the traps with an
  identity rotation (`specialtySquat` with `turnsWithBack: false`). The engine still puts the load at the traps
  (`loads: [{ anchor: "traps" }]`); a pendulum whose weight hangs 36 cm lower loads the trunk the same at rest but swings
  in motion, which the engine can't model (see Gaps).

### `prop-cambered-bench-bar`

EliteFTS 7 ft cambered bench bar: 2.134 m, 35 lb (16 kg), 29 mm shaft, a 3 in (0.076 m) U in the middle between the
hands (elitefts.com, "EliteFTS Cambered Bench Press Bar").

- Frame: straight outer shafts along X at the origin, the U toward -Y between x = ±0.22 (top) and ±0.12 (bottom).
  Collars at ±0.655.
- Handles (all overhand, palm toward -Y): `narrow_L/R` ±0.27, `grip_L/R` ±0.31, `wide_L/R` ±0.40, `outer_L/R` (the
  whole straight segment).
- Colliders: `u`, `bend_L/R`, `shaft_L/R`, `collar_L/R`, `sleeve_L/R`.
- Exercises: `cambered-bar-bench-press` (proof); the catalog's Cambered Bar Seal Row.
- Author notes: on the bench the catalog turns the camber "straight up", which is what `carryProp` gives from the
  palms (handles' palm is -Y, the U is at -Y, the hands are under the bar). The chest is touched by the bottom of the
  U, 7.6 cm under the hands: pass `[0, -0.076, 0]` as the touch point. Hanging (the seal row), use `carryPlumb`.

### `prop-buffalo-bar`

Rogue CB-4 38 mm buffalo bar: 95 in (2.413 m), 60 lb (27 kg), a 55 in bend dropping 4.4 in (0.112 m) at the sleeves, 16
in sleeves (roguefitness.com, "Rogue CB-4 Buffalo Bar").

- Frame: the bow's crown at the origin, falling as y = -0.112 (1 - cos(πx / 0.70)) / 2 to x = ±0.70.
- Handles (overhand, along the bow's tangent): `narrow_L/R` ±0.22, `grip_L/R` ±0.31, `wide_L/R` ±0.40.
- Colliders: `centre`, `bow_L0…3`, `bow_R0…3`, `collar_L/R`, `sleeve_L/R`.
- Exercises: `buffalo-bar-bench-press` (proof), the catalog's Buffalo Bar Squat.
- Author notes: free in the hands it hangs bow-up, the crown 4.6 cm above the hand line (`carryPlumb`). On the bench
  the hands hold it bow-down and the chest meets the bow wherever it is lowest, so pass points along it as touch
  points: `[0, 0, 0]`, `[±0.10, -0.0056, 0]`, `[±0.15, -0.0124, 0]`.

### `prop-swiss-bar`

Rogue MG-1 2.0 multi-grip bar: 82 in (2.083 m), 18 kg, two rails 10 in (0.254 m) apart with three pairs of neutral handles
whose inside spacing is 5.5 / 13.5 / 21.5 in (Rogue MG-1 product guide).

- Frame: rails along X at z = ±0.127 out to x = ±0.36, converging to the bar's line at x = ±0.52; a 31.8 mm shaft
  (`shaft_L/R`) runs from there to the collars at ±0.64, then about 16 in sleeves. The frame closes inside the power
  rack's uprights (inner faces at ±0.56), so the bar racks on J-hooks by its shafts.
- Handles (neutral, palms facing): `neutral1_L/R` ±0.086, `neutral2_L/R` ±0.187, `neutral3_L/R` ±0.289.
- Colliders: `rail_front`, `rail_back`, `end_L0/L1/R0/R1`, `shaft_L/R`, `neutral1…3_L/R`, `collar_L/R`, `sleeve_L/R`.
- Exercises: `swiss-bar-bench-press` (proof, `neutral3`).
- Author notes: the lowest metal over the chest is a rail or a handle; pass the rails' centres `(0, 0, ±0.127)` and the
  inner handles `(±0.086, 0, 0)` as touch points. Held mid-frame, the bar comes down about 4 cm nearer the head than a
  straight bar, onto the J-hooks' lips; `specialtyBench`'s `rackBack: 0.05` moves the rack toward the head to clear
  them. Set the safeties at 0.56.

### `prop-marrs-bar`

Marrs bar (Titan "Marrs Bar"): a safety-squat-style bar, 2.26 m, 29 kg, 38 mm shaft, a harness pad that sits on the
upper back and two handles that come forward over the shoulders; the ends bend 45° down 0.152 m before the sleeves.

- Frame: pad axis along X at (0, -0.02, -0.012) (radius 0.058, 0.44 wide), the lifter faces +Z, handles forward. Each
  arm leaves the shaft at x = ±0.13, runs level over the top of the shoulder to (±0.155, 0, 0.20), then falls in front
  of it to the handle.
- Handles: `grip_L/R` at (±0.17, -0.16, 0.33), neutral, pointing 50° down so a forearm rising from a low elbow closes
  its fingers along them.
- Colliders: `shaft`, `harness`, `camber_L/R`, `arm_L/R` (the level run), `armDrop_L/R` (the fall to the handle),
  `collar_L/R`, `sleeve_L/R`.
- Exercises: `marrs-bar-squat` (proof); the catalog's Marrs Bar Good Morning.
- Author notes: the bar turns with the thorax (`specialtySquat` with `turnsWithBack: true` sets its rotation to the
  thoracic segment's). Its weight forward of the trunk leaves the hips at about 19° at the top; a goal pulling them
  straighter there tips the solve into a basin with the hands twisted across the handles. Seat it on top of the traps, not behind them: `seat: { at: [0, -0.02, -0.012], offset: 0.064,
  upDeg: 50 }` puts the pad 50° up from the back, where the arms clear the shoulders. The J-hooks catch it where the
  ends bend down, about 5 cm under the pad, so set them lower than for a straight bar, as the catalog says.

### `prop-trap-bar-high`

The closed hex bar of `prop-trap-bar` with both handle sets: the low handles at the frame and the high handles 8 cm
above it. Dual-handle bars put the high handles 3 to 4 in above the low ones (Rogue TB-2/TB-3, REP; the open bar's
listing gives 8.3 and 11.3 in off the floor, a 3 in rise); 0.08 sits in that range. 25 kg, collars at ±0.46, sleeves to
±0.925.

- Handles (neutral): `grip_L/R` (low, at the frame), `gripHigh_L/R` (0.08 above).
- Colliders: the frame's segments plus `high_L/R`, `sleeve_L/R`.
- Exercises: `high-handle-trap-bar-deadlift`, `trap-bar-block-pull` (proofs); Low Handle Trap Bar Deadlift, Trap Bar
  Romanian Deadlift, Trap Bar Shrug, Trap Bar Farmer's Carry.
- Author notes: the high handles stand right over the low ones, so a hand on a low handle would close around both. Use
  the low handles as lifters do, with the bar turned over: each hand takes the far side's low handle (left hand on
  `grip_R`), and `carryProp` turns the bar 180° about Z, high handles underneath. `trapPull`'s `turnedOver: true` does
  this.

### `prop-open-trap-bar`

REP open trap bar: a U-frame open at the back, so a leg can step through it, 25 kg, the same handles and sleeves as the
closed bar (repfitness.com, "Open Trap Bar").

- Frame: the closed end at +Z (in front of the lifter), the open end at z = -0.20.
- Handles: `grip_L/R`, `gripHigh_L/R`.
- Exercises: `trap-bar-split-squat` (proof); Trap Bar Reverse Lunge, and every exercise the closed bar serves.
- Author notes: load it with `{ maxPlateKg: 10 }` for a split squat or lunge. Turn it over to use the low handles, as
  for `prop-trap-bar-high`; turning about Z keeps the open end at the back. The front crossbar is 0.32 m ahead of the
  handles and a parallel front thigh reaches about as far, so a split squat needs a goal keeping the front kneecap
  behind it (`trap-bar-split-squat.ts`).

## Strongman

### `prop-log`

Rogue LB-1 10 in log: 33 kg, 0.254 m across, 1.956 m long, handles 26 in apart on centre in pockets cut through the
shell's underside and back (roguefitness.com, "Rogue 10" Log").

- Frame: log axis along X at the origin; the lifter stands on its -Z side, and the pockets open downward and toward
  the lifter (-Y and -Z).
- Handles: `grip_L/R` at (±0.33, 0, 0.02), neutral.
- Colliders: `centre`, `end_L/R`, `pocketWall_L/R`, `collar_L/R`, `sleeve_L/R`.
- Exercises: `strict-log-press` (proof).
- Author notes: the shell passes in front of the face during a press. Keep it clear with goals on every pose: the
  distance from the log's axis to `mouth`, `forehead` and `headTop`, plus the log's centre in front of the forehead
  whenever its lower edge is below the crown. Without the second, the effort path takes the log back over the crown and
  down through the neck, where no face anchor sees it. The body anchors sit inside the drawn skin, so measure the
  shell's gap to them with the skin's thickness added: about 5 cm at `chestFront` for the rack, 8 cm at the face
  (`strict-log-press.ts`). Waypoints are no substitute here: their in-between poses follow a stiff blend of the
  waypoint poses and stop at each one, which made the press jerky.

### `prop-farmer-handle`

Rogue farmer's walk handles: 60 in (1.524 m), 9.75 kg each, a 1.9 in pipe with a raised 1.25 in handle on risers 0.10 m
above it and stops 0.457 m out (roguefitness.com, "Rogue Farmer's Walk Handles").

- Frame: grip at the origin along X, the pipe 0.10 below it (-Y).
- Handles: `grip` (overhand-or-neutral, one hand).
- Colliders: `pipe`, `handle`, `riser_L/R`, `collar_L/R`, `sleeve_L/R`.
- Exercises: Farmer's Handles Farmer's Carry. No committed spec: the carry is walking (see Gaps); the pick and stand
  were posed to check the fit.
- Author notes: one implement per hand (`loadedFarmerHandle("farmer_L", kg)` and `…("farmer_R", kg)`); `kg` is per
  handle. Hold with `carryPlumb` so the pipe hangs under the grip.

### `prop-yoke`

Rogue Y-1 yoke: 84 kg frame (Rogue lists 185 lb), uprights 76 mm square 1.18 m apart, 1.83 m tall, the crossbar 1.44 m
above the frame's feet, base runners 1.22 m long, loading horns 0.30 m up (roguefitness.com, "Rogue Y-1 Yoke"; crossbar
pin range 0.61–1.805 m from the Strength Shop yoke).

- Frame: origin at the crossbar's centre; the uprights at x = ±0.59; feet at y = -1.44.
- Handles: `upright_L/R` (neutral, 0.22 under the crossbar), `crossbar_L/R` (overhand, ±0.44).
- Colliders: `crossbar`, `upright_L/R`, `base_L/R`, `collar_L/R`, `sleeve_L/R`.
- Exercises: Yoke Walk. No committed spec (see Gaps); the pick was posed to check the fit.
- Author notes: the crossbar height is fixed at 1.44 (`params.crossbarY`): props can't take settings yet. A
  standing lifter under it lifts the frame about 5 cm.

### `prop-t-bell`

EliteFTS T-bell: 14 in post, 6 lb (2.7 kg) with a T handle 0.30 m wide and a base flange (elitefts.com, "EliteFTS
T-Bell").

- Frame: T handle along X at the origin, the post hanging to y = -0.356.
- Handles: `grip` (overhand, 0.24 long: two hands side by side at ±0.055).
- Sleeve: `sleeve_post` → `sleeveTip_post`, plates stack upward from the flange.
- Colliders: `t`, `post`, `stop`, `base`.
- Exercises: `ukranian-deadlift` (proof).
- Author notes: plates lie flat on it, so their full diameter has to fit between whatever the lifter stands on; two
  10 kg plates (0.32 m) clear a 0.40 m gap.

## Blocks and platforms

### `pull-block` (machine)

Rogue DC deadlift block, 2 in tier: 0.394 × 0.0508 × 0.483 (X × Y × Z) (roguefitness.com, "Rogue DC Blocks").

- Params: `height`, `size`. Surface `top`, footplate `stand`, part `block` (contacts: feet).
- `pullBlockStack(count, { pos, idPrefix })` stacks `count` instances (1–12) at `pos`, each its own machine
  (`${idPrefix}0`, `${idPrefix}1`, …); list them all in `machines`. The stack's top is `count × PULL_BLOCK_HEIGHT`.
- Exercises: `trap-bar-block-pull` (proof, two blocks a side under the plates); the barbell block pulls, deficit rows and
  deficit deadlifts (blocks under the feet).

### `deficit-plate` (machine)

A 20 kg iron plate lying flat to stand on: 0.45 m across, 0.038 m thick (the catalog's "near 1.5 in").

- Surface `top` (0.038 up), footplate `stand`, part `plate` (contacts: feet).
- Exercises: `barbell-deficit-romanian-deadlift` (proof); every catalog support label "Weight plate" / "Bumper plate"
  maps here.

## Catalog mapping

`src/machines/equipment-map.ts` sends each catalog label to these models: "Cambered squat bar", "Cambered bench press
bar", "Buffalo bar", "Swiss bar", "Marrs bar", "Strongman log", "Farmer's handles", "Yoke" and "T-bell" to their models; a
trap bar exercise named for its high handles to `prop-trap-bar-high`; "Open trap bar" to `prop-open-trap-bar`; deadlift
blocks to `pull-block`; a weight or bumper plate to stand on to `deficit-plate`. End-loaded baseball bat, hammer and
wrist bar stay on `prop-specialty-bar`.

## Gaps

- **Gait.** Farmer's carries, yoke walks and the trap bar farmer's carry walk. The engine solves one rep between two
  keys with fixed foot targets; a carry needs a contact schedule (each foot planted, lifted and replanted in turn) and
  a root that travels.
- **Pendulum loads.** The cambered squat bar's and the T-bell's weights hang on a lever below the hands or back; a
  load attachment at a prop point (the implement's `com`), with its swing, would load the body where the weight is.
- **Prop settings.** Props take no state, so the yoke's crossbar height is fixed.
- **Engine plates.** `loadedBar`/`platesFor` in `free-weights.ts` know iron plates only; the bumper and `maxPlateKg`
  options live in `loadedImplement`.
- **Contact against the drawn skin.** Goals and required contacts measure from anchors on the bone, while the
  mesh-clip check measures the drawn skin, which stands up to 5–8 cm proud of them at the chest and face. Seating a
  broad implement (the log on the chest) means guessing that offset per anchor; a signed distance to the drawn skin
  (or skin-thickness anchors) would let a goal say "touching".
- **Paths around obstacles.** The effort path relaxes every knot toward its neighbours and only goals on every pose
  keep a load out of the body, so going around the head takes a goal shaped to the head (`inFrontOfHead`). Waypoint
  paths follow a stiff blend between solved poses and hold at each one.
