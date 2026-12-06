# Exercise Authoring Guide

Read this and `exercise-motion/AGENTS.md` before writing or editing any file in `exercise-motion/src/exercises/`.

## Goal

Every exercise file `exercise-motion/src/exercises/<slug>.ts` exports `export const spec = composeExercise({...})` (`src/scene.ts`). The solver turns it into a natural, collision-free looping 3D rep on the canonical equipment that passes **every** validator with `0` errors and **every** catalog-quoted form check. There is no other authoring path: never write procedural stand-in equipment, copy a GLB, or hand-place a prop away from the hand or body part that carries it.

## Example: standing dumbbell curl

```ts
import { anchorPoint } from "../body";
import { carryProp, graspProp } from "../grasp";
import { dumbbellProp, propHandles } from "../machines";
import { checkJointRange, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { balance, mirrored } from "../solver";

export const spec = composeExercise({
  id: "standing-dumbbell-biceps-curl",
  catalogId: "...",
  name: "Standing Dumbbell Biceps Curl",
  defaultLoadKg: 12,
  loadUnit: "perSide",
  setup(body) {
    const handle = propHandles("prop-dumbbell").grip;
    const props = [dumbbellProp("dbL"), dumbbellProp("dbR")];
    // What each hand holds: sets the finger wrap and is what QA measures the hand against every frame.
    const grasps = [graspProp("L", "dbL", handle), graspProp("R", "dbR", handle)];
    const s = POSTURE_HINTS.standing;
    return {
      hints: {
        start: { ...s, "shoulder.elev": 8, "elbow.flex": 10, "forearm.pron": -80 },
        end: { ...s, "shoulder.elev": 14, "shoulder.plane": 80, "elbow.flex": 130, "forearm.pron": -80 },
      },
      goals: [
        ...plantBothFeet(body, 0.12, -0.02),
        balance(body, [{ anchor: "grip_L", kg: 12 }, { anchor: "grip_R", kg: 12 }], 0.07, 20),
        mirrored(body, 6),
      ],
      keyGoals: { start: [], end: [] },
      stiffness: { default: 1, lumbar: 8, thoracic: 8 },
      progress: (frame) => anchorPoint(body, frame, "grip_L").y,
      ground: "heel_L",
      props,
      // Hand-carried props sit exactly in the closed hands; the solver keeps limbs out of them.
      propState: (frame) => props.map((p) => carryProp(body, frame, p, grasps)),
      grasps,
      loads: [
        { anchor: "grip_L", share: 1, grip: "hang" },
        { anchor: "grip_R", share: 1, grip: "hang" },
      ],
      support: { kind: "standing" },
      required: [
        { label: "Left heel", anchor: "heel_L", surfaceY: 0 },
        { label: "Right heel", anchor: "heel_R", surfaceY: 0 },
      ],
      checks: [checkJointRange("elbow", "Full curl", "Curl the weights up toward your shoulders.", "elbow_L.flex", 95)],
    };
  },
});
```

## Holding things

- **Machine handles:** `machine.grasp(side, "handle_L")`, held with `...holdGrasp(body, grasp, ctx.live, { style: "overhand" | "underhand" | "neutral" })`. A handle on a driven node (a lever, a sled) is tracked live.
- **Hand-carried props** (dumbbells, kettlebells, a deadlifted bar, a cable attachment): `graspProp` each hand on the prop's handle (`propHandles("prop-barbell").grip`, `propHandles("prop-lat-bar").grip_L`), place the prop with `carryProp(body, frame, prop, grasps)`, and pose the hands with goals. Two hands on two handles of one prop also need `keepGraspSpan(body, gL, gR, prop)`. A cable attachment rolls in the hands to face its cable: pass `{ toward: machine.pulleys!.pulley.pos }` so its eye turns to the pulley.
- **Body-carried props** (a squat bar on the traps, a front rack): place the prop from body anchors in `propState`, and hold it with `holdGrasp(body, grasp, ctx.live, { at: ±halfWidth, style })`.
- **Free hands:** `palmOnFloor` / `braceHandOnSurface` / `braceBothHands` with `grips: "flat-floor"`; otherwise `grips` defaults to `"relaxed"`. A closed grip (`bar`, `press`, `neutral`, `hook`, …) without a grasp throws.

**What a grasp does by default.** Every grasp holds its hand the way a lifter's hand holds a handle, with nothing in the spec:

- **The wrist stays straight under the load.** The solve adds `straightWrists` (`src/grasp.ts`) for every grasp, a hand-carried prop included: free inside 10° of flexion and 8° of deviation (`WRIST_FREE`), steep past it, so the arm behind the hand turns until the forearm lines up with the handle and the load (elbows under a pressed bar, forearms along a cable, elbows under a squat bar on the back). In hand-posed reps (`!effort`, such as sled leg presses), the slope is gentler (`POSED_WRIST_STEEP`) and unloaded fixed handles use a bracing band (35° / 22°). `QUALITY_LIMITS` allows 25° and 15° (45° and 30° when bracing). Don't add wrist goals of your own, and don't pass `wrist` to `holdGrasp` (the option is gone).
- **The hand keeps its freedom.** A free bar, a dumbbell or a cable attachment rolls in the fingers. On a fixed machine handle the hand may roll 35° either way from the handle's `palmNormal` (`HANDLE_ROLL`) and hold the handle 8° across the fist (`HANDLE_ACROSS`) before either costs; the handle's line across the fist is stiffer than the wrist, so where the arm can't line up a real wrist deviates rather than the handle leaving the fist's crease. For `style: "neutral"`, the thumb follows the arm (picking the sign of `axis` whose forearm direction agrees with `elbow -> handle` on fixed handles) rather than a world direction, so supine, prone, reclined, and overhead lifters work without omitting `style`.
- **The hand stays on the handle.** In effort-posed reps, past 3 mm off the handle's axis, or off its `at` on a short handle (1.5 cm on a bar 30 cm or longer, where the hand finds its own spot near the mark), the grasp outweighs any wrist, roll or effort the miss would save. Hand-posed reps keep the spec's own linear `weight` so handles stay balanced against pad contacts.
- **Hands that hold nothing:** a `"relaxed"` hand keeps its wrist inside 20° and 12° and its forearm within 30° of palm-in; a palm braced on an upright (`braceHandOnSurface` on a wall or column) bends the wrist no more than 38°, so the arm meets the surface from below or above rather than square on. A palm the body's weight rests on (floor, bench) bends the wrist as far as the surface asks.

**Stating an exception.** A grip that bends the wrist by design is skipped: `"false"` (wrist over the bar), `"cup"`, `"palm"` and `"ball"` (a palm laid on a surface). An exercise that trains the wrist names it in `support.working` or carries a cue as a range (`angleWithin(body, "wrist_L.flex", -60, -40, 60)`), which outweighs the default; waive `wrist-bent` only with the instruction that asks for the bend. When a rep still reports `wrist-bent`, look at the handle before the spec: a `palmNormal` or `axis` that doesn't match how the handle is held, or an `at` the arm can't reach straight, puts the bend there (`render-3d.ts <slug> --closeups`, and `batch-qa.ts --explain` for each grasp's offset). A fixed handle's `palmNormal` is where a fist on it faces through the working part of the rep, not where the handle's mount points: the chest-pad crunch's posts beside the roller face back and in, because the elbows stay out round the roller, and squared straight in, they rolled the hands 56° and then crossed the forearms under the pad. A handle its lever turns further than the forearm turns can't stay in a straight wrist's fist the whole rep (the low-to-high row's neutral grips turn about 35° with the arm while the forearm barely tilts, so the wrist deviates 23°): aim it at mid-rep so the free bands cover both ends, or give it a swivel.

## Grips for awkward things

Each grip is a `HandGrip` (`src/contracts.ts`) with a finger pose and an anchor in the hand; `gripAnchor(grip, side)` names the anchor to load and pin. Every grip keeps the wrist straight by default ("What a grasp does by default" above) except the four whose hold sets it: `"false"`, `"cup"`, `"palm"` and `"ball"`. The `handles` helpers (`src/grasp.ts`) build the handle a prop doesn't have yet, in the prop's own frame:

- **Kettlebell:** `graspProp(side, id, propHandles("prop-kettlebell").grip, "rack")` holds the handle in a front rack, the bell on the back of the forearm; `"bar"` with `carryProp(..., { bell: "fist" })` is a bottoms-up hold, the bell straight up over the fist. `handles.kettlebellHorn(±1)` holds one horn from outside; `{ bell: "inverted" }` turns the bell up over the horns.
  ```ts
  propState: (frame) => [carryProp(body, frame, kb, grasps, { bell: "rack" })],
  loads: [{ anchor: gripAnchor("rack", "L"), share: 1, grip: "hang" }],
  ```
- **Dumbbell by its head:** `handles.dumbbellHead(handleLength, headRadius, ±1, z)` cups a palm under one head (`"cup"`): a goblet hold is both palms under the same head at `z = ±0.035`, loaded `{ anchor: "palm_L", with: "palm_R", grip: "press" }`, with `keepGraspSpan`.
- **Plates:** `handles.plateRim(radius, thickness, angleDeg, face)` pinches the rim (`"pinch"`), `angleDeg` round the rim (90 is the top); `handles.plateFace(thickness, [y, z], face, thumb)` lays a palm flat on a face (`"palm"`) for a plate hugged to the chest or pressed out.
- **Balls:** `handles.ball(radius, at, thumb)` puts a palm on a medicine ball at the unit direction `at` from its centre (`"ball"`, fingers spread on it); two of them hold a ball between the palms.
- **Bars:** `"false"` sets the bar on the heel of the hand with the wrist over it (ring and bar muscle-ups), `"hook"` traps the thumb under the fingers, `"fingers"` holds the bar in the last finger joints (a finger roll). `handles.fat(handle)` thickens any handle to a fat-grip sleeve; `handles.towel(over, drop)` hangs a towel end below a bar for a towel grip.
- **Open hands on the body:** `grips: { L: "open" }` for a palm laid on the body (a hand on the hip, behind the head).

A prop's `handles` entry is the cleaner home for these once the prop has it: plates expect `rim_*` handles (0.85 r out, axis tangent to the rim, radius half the thickness), the kettlebell `horn_L/R` at (±0.063, −0.025, 0) with axis +Y and radius 0.016, the dumbbell `head_*` at (±handleLength/2, 0, 0) with the palm along ±X.

## One part of the body on another

A brace presses a body anchor on a skin anchor of another part (one with a `normal`, listed below), keeps them touching, and lets them push on each other in the load analysis, equal and opposite, so a braced arm takes load off the shoulder and hands it to the thigh. `src/postures.ts` has the common ones; each returns `{ goals, brace }`:

```ts
const elbow = elbowOnThigh(body, "R");           // concentration curl
const knee = handOnThigh(body, "L");              // the free hand on the knee
goals: [...elbow.goals, ...knee.goals, ...],
grips: { L: "open", R: "bar" },
support: { kind: "seated", contacts, braces: [elbow.brace, knee.brace] },
```

`handOnHip`, `handOnShoulder`, `handBehindHead`, `armsCrossed` (both palms on the opposite pecs) and `supportArm` / `clasp` (a hand gripping a wrist or the other hand, `kind: "hold"`, which can pull too) cover the rest; `bodyBrace(body, anchor, on, options)` makes any other. The self-collision allowance stays as it is: a brace keeps the surfaces touching, not sunk.

## Contacts the solver can't hold by itself

- **Sliders, wheels and rollers:** `slip: "free"` on a contact pushes only along its normal (sliders, a towel on a smooth floor); `slip: [x, y, z]` rolls along that direction and grips across it (an ab wheel, a ball rolled forward).
- **Curved surfaces:** `curve: { center, radius, axis? }` pushes along the line from the centre (a stability ball) or square to the axis (a foam roller), and an anchor carries while it is `radius` out. `restOnBall(body, anchor, center, radius)` is its goal.
- **Part of a foot or a palm:** `footContact(side, { points: HEEL_ONLY })` (heel walks, heels on a bench) and `TOES_ONLY` (on the toes), and `palmContact(side, { points })` the same way.
- **Bands, cuffs and belts:** a cable or band anchored off the body is a load with a `pulley`, on whichever anchor it pulls: `ankleCuff_L`, `wristCuff_L`, `beltFront`, `beltBack`, `beltSide_L`. A band looped round both thighs or both ankles is one load on one end with `toward` the other end, which it pulls back just as hard (see "Bands" under "Machine interactions" for its stretch):
  ```ts
  loads: [{ anchor: "thighOuterLow_L", share: 1, grip: "rest", toward: "thighOuterLow_R" }],
  ```
- **Twisting exercises:** the load analysis leaves most of a twist to the joint itself (pronation, wrist deviation, hip and trunk rotation, neck twist). An exercise that trains one names it in `support.working: ["forearm.pron"]` (or one side's `forearm_R.pron`), so that torque counts in full and a shortfall on it is reported.

## Floor and body postures

The posture helpers in `src/postures.ts` return a `Posture` with everything the position implies: `hints`, the `goals` that put its contacts on the floor and keep the joints that least effort would let collapse in range, the `contacts` to stand it on, the `required` contacts QA checks, `braces`, and `grips` for hands it lays on the floor. Spread each into the plan and add the exercise's own goals:

```ts
const lying = lyingOnBack(body, "bent");
return {
  hints: { start: { ...lying.hints, ...hipsUp }, end: lying.hints },
  goals: [...lying.goals, ...ownGoals],
  required: lying.required,
  grips: lying.grips,
  support: { kind: "planted", contacts: lying.contacts, braces: lying.braces },
};
```

Lying: `lyingOnBack(body, "straight" | "bent")`, `lyingOnFront(body)` (head held just off the floor). Sitting: `longSit`, `crossLegged`, `vSit(body, "bent" | "straight")`. Kneeling: `tallKneel`, `halfKneel(body, front)`, `quadruped`, `bear(body, hover)`. `sidePlank(body, down, "forearm" | "hand")`. Kneeling leaves the arms to the exercise. Setups that also need a place: `hangFromBar(body, barY, halfWidth, grip)` (returns `grasps` too), `backAgainstWall(body, wallZ, { part })`, `lieOnBenchHeadOff(body, back, endAlong)` and `sitOnBall(body, center, radius)` (with `stabilityBallProp`).

Least effort lets anything a posture doesn't hold fall to its cheapest place: a head hangs to the end of the neck's range, knees fall together, arms on the floor spread to a T. A hint won't move a joint a posture holds in a window: an exercise that needs it elsewhere builds its own posture from the helper's parts.

## Moving machine parts

Pass `drive` to the machine so its sled, lever, stack or swivel moves each frame. Cables come from `cableTether(id, machine, pulleyKey, attachmentProp, props)` (outlet to attachment eye, checked every frame). Read anchors from the static instance and let them ride: `plantBothFeetOnPlate(body, m.footplates!.sled.surface, stanceX, along, toeOut, weight, carried(m.carrier("sled")!, ctx.live))`, and the same `carry` option on `plantFootOnToeBreak`. Use `m.atFrame(frame, extras, propStates)` for anything else that moves.

A sled or carriage whose travel the lifter decides (leg press, hack squat, Smith machine) is an extra unknown the solver finds with the pose. The machine stops it at its limits, and `composeExercise` already penalizes travel past them, so don't add your own rail penalty:

```ts
const machine = legPress45Machine({ drive: (_frame, extras) => ({ sledTravel: extras[0] }) });
// in setup: extras: 1, extraStart: [0.5], and seed each key pose's travel with a weak key goal if it helps:
keyGoals: { start: [({ q, push }) => push(q[body.dofCount] - 0.5)], end: [lockAngle(body, "knee_L.flex", 92, 10)] },
```

Cable stacks rest on their pins at the rep's slackest frame automatically; `restCable` only needs to be roughly right.

## Anchors a machine must export

What a machine modeller writes (`scripts/machines/defs/<family>.py` plus `src/machines/<id>.ts`) so a spec can say what touches what and what drives what, with no coordinates of its own. Every anchor is in the machine's bind pose, metres, lifter facing +Z; `node=` puts it on the moving part that carries it, and it then rides that part in every frame.

- **One state per moving part.** Each lever, carriage, platform or stack is a node (`m.node("lever_arm", pivot)`), and the TS definition moves it from one numeric state key (`extensionDeg`, `carriageTravel`, `padDeg`), which `normalize` clamps to the part's mechanical stops. A pad kept level by a parallelogram is a child node that the same state counter-rotates: one state still moves both.
- **`rest`: where the weight sits on its stop.** In the TS definition, `rest: { extensionDeg: 0 }` is the state in which the stack is on its pins, the arm on its stop or the carriage on its safety. Loads read it: at that state the load is zero (see "Machine interactions").
- **Axles and rails.** `m.pivot(name, origin, axis, lo_deg, hi_deg, node="lever_arm")` for a part that turns, `m.rail(name, origin, dir, lo, hi, node="carriage")` for one that slides; `lo`/`hi` are the stops. Lever loads push about the pivot, carriage loads along the rail.
- **Every face the body touches is a `surface`** on the node that carries it: `m.surface("shin_pad", origin, normal, up, node="lever_arm")`, with `normal` out of the pad toward the body and `origin` where the limb sits at bind. A roller also passes `radius=` (the roller's radius; its axis runs across the face, square to `up` and `normal`, so give `up` along the limb), so a limb is held tangent to the roller and not to a plane through it. This covers thigh, shin, calf, shoulder, forearm, elbow, chest, back, head and knee pads, foot bars, seats and back pads on carriages, and assisted knee platforms.
- **Every such face also has a collider part with a stable id** on the same node (`part="shin_pad"`), and the TS definition lists its contact allowance by that id (`[`${p}.shin_pad`]: SHINS`): a spec's `required` contact names it (`part: "leg-extension.shin_pad"`) and the validators measure the limb against it every frame.
- **Belts, straps, chains and harnesses** attach at a `point` on what pulls them: `m.point("belt_hook", pos, node="lever")` where a belt squat's chain hooks to the lever, `m.point("strap_ring", …)` on a multi-hip arm, `m.point("harness_ring", …)` on a head harness prop. A cable that comes up through a platform is a `pulley` whose outlet is where it leaves the deck.
- **Cables.** `m.pulley(name, pos, exit_dir, node=…, stack="stack", ratio=…, stack_travel=…)`. A pulley carried by a lever names that lever's node; two cables into one stack are two pulleys naming the same `stack`; `ratio` is metres of stack per metre of cable (0.5 for a 2:1 stack).
- **Band pegs and band anchors** are `point`s: `m.point("band_peg_FL", pos)`.

## Machine interactions

`src/machine-contacts.ts` turns the anchors above into what a spec needs: which state a limb drives, which goal keeps the limb on its pad, which load the pad puts on it, and which contact the pad pushes with. Every helper reads the machine's anchors and `rest`, so a spec writes no coordinates.

**A pad driven by a limb** (leg extension, leg curl, pec deck pads, a hip arm's roller). `padOnLimb` finds, every frame, the state at which the pad's face (or roller) touches a skin point; drive the machine with it from a still instance, keep the limb on the live pad with `restOnPad`, and load it with `padLoad`:

```ts
const still = legExtensionMachine();
machines: (body) => {
  const lever = padOnLimb(body, still, "ankle_pad", "extensionDeg", "shinFront_L");
  return legExtensionMachine({ drive: (frame) => ({ extensionDeg: lever(frame) }) });
},
// in setup:
goals: SIDES.flatMap((s) => restOnPad(body, machine, "ankle_pad", ctx.live, `shinFront_${s}`, { lateral: s === "L" ? [0.06, 0.16] : [-0.16, -0.06], weight: 300 })),
loads: SIDES.map((s) => padLoad(machine, "ankle_pad", "extensionDeg", `shinFront_${s}`, 0.5)),
required: SIDES.map((s) => ({ label: `${s} shin on the pad`, anchor: `shinFront_${s}`, part: "leg-extension.ankle_pad" })),
```

`on` is an anchor, a `SkinPoint` (`{ joint, local }`, anywhere on the skin), or two of them along a limb for a pad that rolls along it. `restOnPad` is needed even on a driven pad: to `padOnLimb` the face is an unbounded plane, and `along`/`lateral` keep the limb on the pad's real extent. A lever load pushes about the part's pivot, so the axle takes every other push. A body anchor that sits too far from where the pad meets the limb on the real machine (a `shinFront` 34 cm down the shin against a 40 cm roller arm) makes the lever's angle wrong; match the anchor to the arm, or pass a `SkinPoint`.

**Riding a moving part** (hack squat or pendulum carriage, an assisted platform). The seat and back pads are `rideContact`s: they push square to the way the part moves and never along it, so the rails hold the lifter on but don't lift him; only the load does that. Plates loaded on the carriage itself resist with their share along the rail (`plates: true`), and `kg` is the carriage's own weight:

```ts
machines: (body) => { const travel = padOnLimb(body, still, "back", "travel", "upperBack"); return carriageMachine({ drive: (f) => ({ travel: travel(f) }) }); },
goals: [...restOnPad(body, machine, "seat", ctx.live, "pelvisBottom", { along: [-0.05, 0.05] }), ...restOnPad(body, machine, "back", ctx.live, "upperBack")],
loads: [padLoad(machine, "seat", "travel", "pelvisBottom", 1, { kg: 25, plates: true })],
support: { kind: "planted", contacts: [footContact("L"), footContact("R"), rideContact(machine, "seat", "travel", ["pelvisBottom"]), rideContact(machine, "back", "travel", ["upperBack", "sacrum"])] },
```

**Assistance** (assisted dip or pull-up knee pad, a band under the knees). `padLoad(..., { assist: true })` marks the logged weight as help: the pad pushes the lifter up with it, and the hands carry bodyweight minus it (measured on a scratch dip platform: 394 N per grip at 0 kg, 250 N at 30 kg, 106 N at 60 kg).

**Pulled toward a point** (belt squat, hip belt, head harness, ankle strap on a cable). A strap is taut, so its length sets the machine state: `strapOnLimb` drives the part from the body anchor the strap clips to, `strapLoad` pulls that anchor toward the strap's point on the part (about the part's pivot when it turns), and `strapTether` draws the strap or chain for QA:

```ts
machines: (body) => { const lever = strapOnLimb(body, still, "belt_hook", "leverDeg", "pelvisFront", 0.45); return beltMachine({ drive: (f) => ({ leverDeg: lever(f) }) }); },
// in setup:
const chain = strapTether("belt-chain", body, machine, "belt_hook", "pelvisFront");
loads: [strapLoad(machine, "belt_hook", "leverDeg", "pelvisFront", 1, 0.45)],
tethers: [chain.def],
tetherState: (frame, extras, propStates) => [chain.state(frame, extras, propStates)],
```

An ankle strap on a cable is the cable case below: a `pulley` load at `ankle_L` with the strap as the attachment prop.

**Iso-lateral levers and alternating reps.** Give each arm its own state (`pressDegL`, `pressDegR`) and drive each from its own hand with `handOnLever`. Write the alternation as `waypoints`, each with its own goals, and hold the waiting arm on its stop with a two-sided goal on its lever angle (`push(200 * (turn(frame) - 0.01))`). Each arm's load names its own stop, so the waiting arm carries nothing:

```ts
loads: grasps.map((g) => ({ ...leverLoad(g, share, pivots[g.side], 1, "press"), stop: restStop(machine, `handle_${g.side}`, `pressDeg${g.side}`) })),
```

Every part of a waypoint rep is solved with effort like a two-key rep (see "A rep in several parts").

**Two machines in one scene** (a bench between the posts of a cable crossover, a step in front of a column). `machines` returns an array (`[adjustableBenchMachine(), cableCrossoverMachine({ pos: [0, 0, 0.92] })]`), `setup` reads them from `ctx.machines` in that order, their parts are named `<id>.<part>`, and the scene throws when two use one id or when their colliders run more than 2 cm into each other ("bench and crossover run 3.0 cm into each other; move one machine"), so place them with offsets from the anchors, not by eye.

**A weight resting on a stop** (a stack on its pins, an arm on its stop, a carriage on its safety, a bar on the safeties). A definition's `rest` is the state in which the weight sits on its stop. `padLoad` and `strapLoad` read it, and any other load takes `stop: restStop(machine, key, state)`: at the stop the load is zero, and it reaches full over the first 1.5 cm (`STOP_FADE`, `src/load-force.ts`), so the muscles don't switch on in one frame. A load that should not stop (a lever that never reaches its stop in the rep) passes `stop: false`.

**Cables.**
- *A pulley on a lever* (a pec deck's cable arms, a lat pulldown's swivel) is a `pulley` with `node=` its lever; the drawn cable and its outlet follow the lever every frame. A load's `pulley` point is fixed for the rep, so give it the outlet's position mid-rep; a pull whose direction swings a lot through the rep isn't modelled yet.
- *Two cables into one stack* (a dual-handle row on one stack): two pulleys naming the same `stack`, each load carrying its half (`share: 0.5`). `stackLift` gives the lift from one cable, so the definition's `drive` sets the stack from both itself; no machine in the library does this yet.
- *A cable clearing the frame* is checked: `cable-clip` in `glb-collision.ts` flags a drawn cable through a frame mesh. Route it with more pulleys (each a `pulley` anchor) rather than moving the frame.
- *A stack ratio* is `ratio` on the pulley (metres of stack per metre of cable): the load's `share` is that ratio, so a 2:1 stack is `share: 0.5`.

**Bands.** A band load (`band: { rest, rated? }`) pulls toward its `pulley` point, or toward another body anchor with `toward`, with a force that grows with stretch along a measured band curve (Uchida et al., 2016): zero shorter than `rest` (the slack length), `share` of the logged weight at `rated` (twice `rest` unless given, where bands are rated), and more past it. Log a band by the kilograms it pulls at its rated stretch. A band between two body anchors pulls both and moves no weight:

```ts
const band = bandTether("band", body, "grip_L", "grip_R");
loads: [{ anchor: "grip_L", share: 1, grip: "hang", band: { rest: 0.6 }, toward: "grip_R" }],
tethers: [band.def],
tetherState: (frame) => [band.state(frame)],
```

A pull-apart posed this way pulls 12 N with the hands 0.55 m apart, 46 N at 0.72 m, 97 N at 1.18 m and 112 N at 1.35 m for an 8 kg band 0.6 m long (78.5 N at its rated 1.2 m).

A band from a rack peg to the bar is a band load per hand with the peg as its `pulley`; the force path is built and no spec uses it yet.

## Sitting on a machine

`POSTURE_HINTS` are built for equipment at the origin. On a machine, take the root position from its seat anchor so the solve starts in the right place: `"root.y": seat.origin[1] + 0.09, "root.z": seat.origin[2]`, and pitch the trunk to the backrest. Hints pick the solver's basin for every goal, not just the posture: when a spec that passed starts failing after a hint change, the hint moved the basin.

## Racks

Set J-hooks and safeties from the bar's solved height, not from the cradle: `rackHeightsFor(standingUnderside, bottomUnderside)` (`src/machines/power-rack.ts`) puts the hooks where the standing bar clears their lips and the safeties just under the bottom of the rep. A bar resting on the traps is placed from body anchors in `propState`, and the hands `holdGrasp` it through `ctx.live` with `{ at: ±halfWidth, style: "overhand" }`; keep the grip close enough that the shoulders aren't held at their rotation limit (QA warns when a joint sits at its limit for most of the rep).

## Loads, contacts and muscles

The muscle numbers come from the forces on the body, so say what those are and nothing else.

- **`loads` are known forces:** a weight at an anchor (`share` of the logged weight), a cable (`pulley`, the point it pulls toward), or a push in a fixed `direction`. A cable pulls each hand parallel to the cable, so on a wide bar give each hand its own `pulley` point offset by its grip width, not the pulley's centre.
- **`support.passive` is for joints something else holds.** A pad under the trunk, and also shoulder blades pinned between a bar's push and a bench, or a rear foot's ankle lying at the end of its range on a step: without it, least effort holds them with muscle a lifter wouldn't use.
- **`support` says what holds the lifter up.** `seated`, `lying` and `supported` rest the pelvis on a seat, bench or pad; list in `passive` the joints that pad carries. `standing` (the feet) and `hanging` (the hands) have their contacts built in. `planted` is everything else on the floor: list `contacts` with `footContact(side)` and `palmContact(side)` (push-ups, planks, hip thrusts). Never state how much a contact carries: balance works it out.
- **A plate on rails** (a leg press sled) is a contact with a `normal` and a `share`: the fraction of the logged weight it presses with along that normal.
- **A Smith machine bar** is the carriage's height as one extra (`src/exercises/_smith.ts`: `smithCarriage`, `barGrasp`, `barOnBack`). `support.rail` lets the rails push it front to back: on a bar in two hands (`with`) they push the bar, on a bar resting on the traps they push there. Set `support.leanOnRails` only when the lift can't keep the weight over the midfoot (feet out in front of the bar, hips sitting back behind a bar over the midfoot); otherwise the standing balance rule stays. On rails, a split stance's share between the feet is free and least effort splits it evenly, which overloads the trailing leg.
- **Two hands on one bar** go in `support.bars: [["grip_L", "grip_R"]]`, so they can push or pull along it. Without it a wide grip loads the shoulders as if each hand hung from its own rope.
- **A bar hung from a cable** is one load on one hand with the other named in `with`: `{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang", pulley, eye, rest }`. `eye` is how far the bar's eye rides above the grips and `rest` how much cable is paid out with the stack on its pin. The bar is then one rigid body: the cable pulls its eye, each hand's share is solved, and a cable shorter than `rest` is slack and carries nothing.
- **A weight resting on the body** goes in `support.leans`: dumbbells or a bar against the thighs at the top of a deadlift (`{ anchor: "grip_L", on: "hip_L", within }`, with `within` the distance from the thigh's axis to the hand when they touch). Without it the shoulders hold the weight out in front at lockout.
- **Line limbs up with their loads.** A forearm held off the line of its cable, or an arm trailing behind a dumbbell, puts the work in the wrong muscle. `limbAlongForce(body, "elbow_L", "grip_L", force)` (`src/solver.ts`) holds a limb along the force on its end.

**Posing by least effort (`effort: true`).** A spec can leave the posture between its constraints to the muscles: every pose is then the one that costs the least muscle effort among those that meet the goals. List only what the exercise fixes (contacts, grasps, the instruction's cues as ranges, where the rep starts and ends) and nothing that follows from the load: no elbow line, no hand path, no lean angle inside its allowed range. `steady: [(frame) => quantity]` holds a quantity the instructions say to maintain (a torso lean, the pelvis on a seat) at one value through the rep without saying which: least effort picks the value and every frame holds it, to about a millimetre or a tenth of a degree, in whatever unit the read returns. The engine adds what every such rep needs: cables stay taut, a hanging hand lines up with its load, a standing lifter's weight stays over the middle of his feet, joints stay out of the last of their range, the joints the exercise doesn't work sit at neutral (`NEUTRAL_POSTURE`, `src/postures.ts`: the collarbone no higher than scapulohumeral rhythm raises it with the arm, the neck straight, and on a two-sided lift the spine untwisted and both sides alike), and a hand stays at one place along its handle. Don't add goals for those; a cue that asks for something else ("shrug the shoulders", "tuck the chin") is a range that outweighs them. When `support.contacts` lists what carries a standing lifter (the balls of the feet in a calf raise, a front foot and a rear foot up on a step in a split squat), the weight is only kept inside the base those contacts make, and where in it is the instruction's cue to write ("most of your weight on the front foot" is a range on the front foot's share). Write each cue as the range it allows with `within(read, lo, hi, weight)` or `angleWithin(body, "clavicle_L.elev", -5, 12, 40)` (`src/solver.ts`), and give a finish the range its cue allows too ("the upper chest" is a band, "fairly close to parallel" is a few centimetres): where in it the rep ends is the lifter's choice. Least effort takes the cheapest posture a cue's range allows, so write the range the instruction means: "bend your knees mildly" is 9 to 20°, and at 28° the Romanian deadlift turns into a squat. Every exercise but the two leg presses is posed this way; each takes 10 to 15 s to build against under 1 s for a hand-posed rep, on a core of its own, and after that it comes from the build cache.

QA holds the result against the catalog's muscles, plus any muscle that studies of the exercise found working (`src/measured.ts`). `./scripts/measured.ts [slug]` prints the model beside the measured activity for the exercises that have been studied; add an exercise's studies there when they exist. `muscle-flicker` (error) is a muscle that switches on more than once each way: look for a joint that pops, a hand that shifts or a load that changes direction. `muscle-mismatch` (warning) is a muscle the exercise doesn't list out-working the ones it does, a listed prime mover left idle, or a muscle that works hardest while the lifter rests at lockout (a bar behind the spine, a weight held out from the body): fix the pose or where the lifter sits on the machine, and never touch the muscle model to quiet it. An `overload` error is often a load pointing the wrong way before it is too heavy. How the numbers are computed is in [`docs/biomechanics.md`](docs/biomechanics.md).

## Form checks

Each check tests the cue it quotes, exactly as written, on both sides when the cue applies to both, and over every frame when the cue is about the whole rep ("keep", "throughout"). Never widen a range, swap a check for an easier one, or drop a check to get green. If the body or the machine can't meet a cue, leave the check failing and say why in your report: that is how a machine or rig problem gets fixed. Contact checks ("chest touches the floor", "bar to upper chest") measure the gap from the body surface the cue names, not from a nearby anchor with a generous distance.

- `checkJointWithinAt(id, label, cue, angleKey, "start" | "peak", loDeg, hiDeg)` — `"start"` evaluates frame 0, `"peak"` evaluates the end of phase 1 (the lockout or the stretch, whichever the rep moves to first).
- `checkFlatBack`, `checkNeutralNeck`, `checkJointRange`, `checkAnchorTravel`, `checkFeetPlanted`.

## Movement and posture validation

`src/motion-quality.ts` and `src/scene-quality.ts` judge every rep against default rules, and every rule that fires is an error. Limits live in `QUALITY_LIMITS` and `SCENE_LIMITS`; they were calibrated so the reps the audits call clean pass and the defects they name fail. Never raise a limit to pass a rep.

- **Motion shape, per phase:** `reversal` (a joint, the pelvis or the pelvis path turns back mid-phase by more than 5° / 8° for forearm and wrist / 3 cm, or a quarter of its range; the upper arm and thigh are read along their sweep, `src/limb-path.ts`: how far they have swung along the circle through their start and end directions and how far they have rolled about their own length, never the shoulder's or hip's own angles, which mix as the limb travels), `drift` (a joint the exercise doesn't name moves, or the head or pelvis travels), `spike` (a one-frame jump far above its neighbours), `load-path` (a load doubles back more than 1.5 cm along its path inside a phase), `asymmetric-path` (in a two-sided lift the mirrored elbows, wrists, knees or ankles sit more than 4 cm apart), and the sweep part of `reversal` (the upper arm or thigh leaves the plane through its start and end directions by more than 15°).
- **Posture on joints the exercise doesn't work:** `shrug` (shoulder elevation above 12° unless the exercise names it), `wrist-bent` (flexion 25° / deviation 15° on a loaded hand, 45° / 30° on a free one), `neck-off` (flexion 20°, extension 12°, side bend or turn 8°), `trunk-twist` (spine twist 10°, side bend 5°, the line through the hips turned off its heading at the start hints 10°, 20° in a staggered stance, at any pitch), `elbow-flare` (elbows past 45° from the trunk where the instructions say to tuck them), `knee-line` (knees caving or bowing off the foot), `toe-out` (planted feet turned out past 30°), `heel-lift` (a planted sole tilts more than 1 cm off its surface).
- **Hands and equipment:** `grip-slide` (a hand slides along its handle), `grip-place` (a hand sits away from the handle's `at`), `equipment-overlap` (two pieces of equipment pass into each other; pairs whose relative position never changes through the rep and permanently joined parts are skipped), `prop-floor` (a prop sinks below the floor).
- **Setup:** `seat-place` (the pelvis sits more than 60% of the way from the seat's centre to its edge), `stance-width` (planted heels outside the shoulder- or hip-width stance the instructions name), `cable-short` (a cable attachment comes within 15 cm of its pulley), `framing` (a working joint, grip or prop leaves the frame, is mostly hidden, or moves edge-on to the camera).

When a rule is wrong for one exercise, waive it in the spec by name and quote the instruction or image that makes the posture right. There is no blanket switch; an unknown rule, or a reason that quotes nothing, throws.

```ts
waivers: [{ rule: "asymmetric-path", reason: "The arms start crossed: \"Return to being centered between the cables with your arms crossed in front of your torso\"." }],
```

**The gate.** `gate()` in `src/validate.ts` turns the warnings the audits found to be defects every time into errors: `jerky`, `off-balance`, `mesh-floor`, and `contact-slides` past 2.5 cm. Clipping is judged on the drawn mesh: `mesh-clip`, `mesh-self`, `mesh-floor` and `cable-body` errors fail a rep, and their warnings are what to judge in the render. The rules on the solver's own stand-ins are advice where the mesh measures the same contact: `self-collision` (its capsules), `floor` (its skin probes) and `equipment-clip` against equipment a GLB draws name the capsule pair or collider part the solver saw, and never fail a rep. `equipment-clip` still fails on a bar, a dumbbell or a parts prop, which no GLB draws and only it sees. `asymmetric` and `muscle-mismatch` stay warnings because they also fire on correct reps. `bun run motion` and `batch-qa.ts` both apply the gate, and `src/faults.ts` injects one fault per rule class to prove the validators still catch it.

### What the solver keeps apart, and what a spec must hold

- **Kept apart by every solve** (keys, waypoints, the path solve and the samples between keys): the body's capsules from each other, each pair to its measured allowance (`src/body-contact.ts`); the capsules from the equipment's colliders and props, the skin on the surface of hard equipment and of a pad, except where the machine or spec declares a part to rest on that pad, which presses in as far as its foam and the flesh give (or the declared allowance, if more); the skin's lowest points above the floor. Frames between solved poses are interpolated, so they stay clear when the poses either side do. A body part that rests on a pad the machine doesn't declare it on is held off that pad's surface, so declare it in the machine's `contacts`.
- **These terms are soft.** Where effort or a goal pulls the other way, they give by centimetres, and a hold made of them broke more reps than it fixed. A limb the spec leaves free collapses into the body: an arm free in its plane swings into the chest (`bodyweight-bulgarian-split-squat`), and an arm hanging straight down presses the drawn hand 3.5 cm into the thigh where 2° of `shoulder.elev` clears it. Hold free limbs with an angle window, and keep named pairs apart with `keepApart`.
- **Fingers wrapped round a handle collide with nothing**: the grasp places them. A bar or handle held against the body (a pushdown's lockout, a shrug's bar by the thighs) must be kept off it by the spec.
- **Measure a clearance to the skin.** Use the skin anchors listed below, never `thighFront`, `shinFront`, `occiput` or `upperBack`: a window that keeps the grip 3 cm ahead of `thighFront` (4.1 cm inside the skin) finishes a pushdown's fingers 4 cm into the drawn thigh, where the same window ahead of `thighFrontMid`, its twin on the skin, clears it. From a capsule, take its `slack` off its surface. A pad that rests on the body holds the skin anchor about 2 cm into it (`restOnPlane(body, "thighFrontMid_L", origin, normal, 50, 0.02)`), which is what flesh gives; the foam takes the rest.
- **Keep every goal continuous.** The path solve stalls (no step taken, the relaxed path kept) when a goal's value jumps with a tiny move: a read that flips its direction as two mirrored vectors cancel, a sign chosen by which side a vector falls on. Read such quantities from something that changes smoothly through the rep.

## A rep in several parts

Alternating sides, a lift with stages, a step out and back: list the keys as `waypoints` and the rep plays them in order, looping from the last back to the first (`loopMode: "cycle"`, the default) or back the way it came (`"pingpong"`). Each part, the travel from one key to the next, is posed like a two-key rep: grown from the key before with least effort, relaxed toward its neighbours, and solved with the whole path at once, so in-between frames are as good as the keys.

- **Key 1 is the peak.** Checks, renders and `bottom` read the rep's second key as its deepest or highest point. Order the keys so the loop starts one part before it.
- **What each part holds.** A waypoint's `goals` hold at its key only. `along` holds through the part that arrives there and at both of its keys, such as the resting arm staying down. `still` holds a read at one value through that part, as `steady` does for the whole rep.
- **Timing.** `duration` is the travel into the key and `hold` the pause at it. `ease` is `smooth` (from rest to rest), `linear`, `in` or `out`. In a cycle, waypoint 0 carries the timing of the last part, the one that returns to it.
- **Which side works.** `side` poses that part as one-sided, and `progress` names what moves in it (that hand's height). Where the progress barely changes, the part follows the blend of its keys.
- **Joints stay between their keys.** Mid-part, every joint is held within a couple of degrees of the range its two keys span. A joint that should go past both, such as a knee folding to clear a step, needs its own key. A lifted foot or hand on its path through the air is exempt.

```ts
waypoints: [
  { hints: hang, goals: armDown(body, "L"), along: armDown(body, "R"), still: resting(body, "R"), duration: 1.8, hold: 0.2, progress: grip("L"), side: "L", label: "Left lower" },
  { hints: curled("R"), goals: armUp(body, "R"), along: armDown(body, "L"), still: resting(body, "L"), duration: 1.3, hold: 0.3, progress: grip("R"), side: "R", label: "Right curl" },
  { hints: hang, goals: armDown(body, "R"), along: armDown(body, "L"), still: resting(body, "L"), duration: 1.8, hold: 0.2, progress: grip("R"), side: "R", label: "Right lower" },
  { hints: curled("L"), goals: armUp(body, "L"), along: armDown(body, "R"), still: resting(body, "R"), duration: 1.3, hold: 0.3, progress: grip("L"), side: "L", label: "Left curl" },
],
```

From `alternating-dumbbell-biceps-curl.ts`.

**Loads that change within the rep.** A load can act only while a touch is down (`touch` on the load), and loads that name one `pool` share what they carry between them in proportion to the share each acts with. A leg extension that kicks up on two shins and lowers on one puts half the stack on each shin and lets the one that stays on the pad take it all once the other leaves. A load comes on over `TRANSFER` (0.2 s) after its touch lands and goes off over as long before it lifts, so no muscle and no pose jumps at the boundary. The pose solve, the balance plan, the load analysis and the exported activations all read it frame by frame (`loadScales`, `src/schedule.ts`); a load out of the hands (`releases`) is the same thing at zero. A touch on something that moves, such as the pad on its lever, sets `riding: true`: its goals keep it on the pad, and it isn't pinned where it landed as a foot on the floor is.

```ts
touches: [{ name: "left shin on the pad", goals: restOnPad(body, machine, "ankle_pad", ctx.live, shinUnderPad("L")), contacts: [],
            required: [{ label: "Left shin on the pad", anchor: "shinFront_L", part: "leg-extension.ankle_pad" }], riding: true }],
loads: [
  { ...padLoad(still, "ankle_pad", "extensionDeg", "ankleCuff_L", share), stop, pool: "pad", touch: "left shin on the pad" },
  { ...padLoad(still, "ankle_pad", "extensionDeg", "ankleCuff_R", share), stop, pool: "pad" },
],
waypoints: [
  { hints: bent, touching: ["left shin on the pad"], goals: knees(SIDES, START_KNEE), duration: 0.8, hold: 0.3, label: "Free leg back" },
  { hints: straight, touching: ["left shin on the pad"], goals: knees(SIDES, TOP_KNEE), duration: 1.2, hold: 0.2, label: "Kick" },
  { hints: { ...straight, "knee_L.flex": 110 }, touching: [], goals: [...knees(["R"], TOP_KNEE), ...tucked("L")], duration: 1, side: "R", label: "Free leg off" },
  { hints: { ...bent, "knee_L.flex": 110 }, touching: [], goals: [...knees(["R"], START_KNEE), ...tucked("L")], duration: 3, side: "R", label: "Lower on one leg" },
],
```

From `_g18-leg-extension.ts` (`eccentric`). The right shin carries 20 kg of a 40 kg stack while both push and 40 kg once the left has left the pad.

**A lifted limb a key poses.** A foot or hand off its touch is posed by any key it passes in the air: that key's goals hold it, and its hints hold that limb's joints (a key on the ground takes its hints only as a place to start). On either side of such a key the limb keeps the joint angles the key gave it, so it moves with the body: its joints turn to that pose at about 2 rad/s after leaving its rest (in 0.3 s at least), keep it until as long before it lands, and between two such keys turn from one to the other. With no key on the way its anchors follow one lifted curve at the part's eased pace (`lift` above the higher rest halfway). To hold a free foot behind the working ankle through a three-second one-legged lowering, give the key at the bottom of the lowering the foot's place: the timeline holds it there from just after it leaves.

```ts
const oneFoot = { ...bottom, "knee_L.flex": 50, "hip_L.flex": 5, "ankle_L.dorsi": -10 };
waypoints: [
  { hints: bottom, touching: ["left foot on the plate"], goals: stretched(SIDES), duration: 0.6, hold: 0.4, label: "Free foot back" },
  { hints: top, touching: ["left foot on the plate"], goals: raised(SIDES), duration: 1.5, hold: 0.2, label: "Raise" },
  { hints: oneFoot, touching: [], goals: [...stretched(["R"]), angleWithin(body, "knee_L.flex", 40, 60, 60), footClear("L", 0.03)], duration: 3, hold: 0.3, side: "R", label: "Lower on one foot" },
],
```

From `_g19-standing-calf.ts` (`eccentric`).

## Stepping, lifting a hand, touching down a knee

A foot that steps, a hand that leaves the floor and comes back, a knee that taps down: each place it rests is a **touch**, and each waypoint lists the touches down at that key in `touching`. Between two keys a touch is down only if both keys list it.

- **A touch** has a `name`, the `goals` that hold it where it rests, the `contacts` it pushes with while down (balance solves their forces like any contact's), and the `required` points QA holds to the surface while it is down.
- **One foot or hand, several touches.** Touches that share a required anchor are one limb to the schedule. A foot that rolls from flat onto its toes is never in the air, so list a point the two share, such as `toe_R`. A foot on its toes pushes with `footContact(side, { points: TOES_ONLY })`: the toes alone are a base a centimetre wide, which nothing can stand over.
- **What always stays down** goes in `support.contacts` and `required` as usual. List only what never lifts; the touches add the rest.
- **Stays.** A touch that stays down across keys is pinned where it landed, so it cannot slide between keys. One on a moving part sets `riding` instead ("Loads that change within the rep" above).
- **In the air**, a touch's anchors follow one lifted curve from where they left to where they land, travelled at the part's eased pace and raised as a whole until the lowest point clears the higher rest by `lift` halfway (6 cm unless given). A key it passes in the air poses it instead ("A lifted limb a key poses" above). The limb's joints may fold past both keys, and QA does not read that as a reversal. A touch marked `free` goes wherever the poses take it instead (hands that reach overhead between leaving the floor and coming back).
- **Balance moves with the weight.** Any rep with touches that carry the lifter (touches with `contacts`) is balanced dynamically ("Balance while the weight moves" below): each key stands over what is down at it, and the plan carries the weight from one base to the next while the limbs move. Land a step moving (`ease: "in"` into the landing, `"out"` from it), as a lifter does: a smooth ease stops the body at the key, and a body stopped over a foot that is only just down has to stand over it.

```ts
touches: [
  { name: "right floor", goals: plantFootFlat(body, "R", 0, new Vector3(-0.1, 0, -0.34), 0, 300), contacts: [footContact("R")], required: sole("R", "Rear", { surfaceY: 0 }) },
  { name: "right step", goals: plantFootFlat(body, "R", 0.1, new Vector3(-0.14, 0.1, 0), 0, 300), contacts: [footContact("R")], required: sole("R", "Rear", DECK), lift: 0.1 },
],
waypoints: [
  { hints: below, touching: ["right floor"], goals: [angleWithin(body, "knee_R.flex", 0, 6, 60)], along: overLeadFoot, duration: 1.5, hold: 0.3, label: "Lower" },
  { hints: onTop, touching: ["right step"], goals: [angleWithin(body, "knee_L.flex", 2, 6, 60)], along: overLeadFoot, duration: 1.3, hold: 0, label: "Step up" },
],
support: { kind: "standing", contacts: [footContact("L")], stance: "staggered" },
required: sole("L", "Lead", DECK),
```

From `dumbbell-step-up.ts`: the lead foot stays on the step, the rear foot steps from the floor to the step and back, and both parts are in the air. `overLeadFoot` holds the centre of mass over the lead foot through both steps; without it least effort leaves the weight over the heel. A foot that only touches down (`hold: 0`) keeps the weight off it; a pause shares the weight onto it. A dead stop (a bar set on the floor or a pin between reps) needs no touch: a load's `stop` already drops it to nothing at rest ("A weight resting on a stop" above). Stand a foot on equipment with `{ part: "<machine>.<collider>" }` as its required surface, as `DECK` does on the aerobic step.

## Balance while the weight moves

A rep with touches that carry the lifter, a flight, `travel`, a `momentum` load or a release is balanced the way it moves: where the floor pushes is the centre of mass less what its acceleration takes (the zero-moment point), with every moving mass's pull in it, and it must stay 1 cm inside the base of whatever is down at that frame (`off-balance`). The solve plans this before it poses: it slides each knot across the floor as little and as slowly as keeps that point 3 cm inside the base and steady (`planBalance`, `src/dynamics.ts`), then poses each knot with its centre of mass there. The load analysis reads the same accelerations, so a step's push-off, a swing's pull and a landing show as forces. Reps that stand still are untouched.

What it asks of a spec:

- **Give the weight somewhere to go.** The plan only moves the body across the floor; it can't make a base bigger. Each key must be one a lifter could pass through moving: a reverse lunge's rear foot lands behind a front foot the weight is still moving toward, not one it must already stand over.
- **Land moving, push off moving.** `ease: "in"` into a key where a foot lands, `"out"` from it; a smooth ease stops dead at every key.
- **Keep a double support.** Where the weight passes from one foot to the other, give a part with both down (a tenth of a second in a walk): the point where the floor pushes can't jump between feet.
- **A hand on a fixed handle steadies**, in any standing rep. A `hold` contact in `support.contacts` (a bolted handle, a machine's frame) pulls or pushes sideways up to 80 N a hand, just enough to bring the centre of pressure 2 cm inside the feet, wherever balance is read: the plan, the analysis and `off-balance`. A lifter on one foot holding a multi-hip machine's frame needs no foot placed to the millimetre; one hanging off a handle still fails. A rep on rails (`support.rail`) is not read for balance at all, as before.
- **Don't add balance goals.** `overMidfoot`, a centre of mass held over a foot, a lean added to stay on the feet: the plan does it. A cue's own range (a torso upright within 10°) is still a goal.

## Lunging with a step

```ts
waypoints: [
  { hints: split, touching: ["right toes"], goals: [frontHeelDown], duration: 1.1, hold: 0, ease: "in", label: "Step back" },
  { hints: bottom, touching: ["right toes"], goals: tap, duration: 1.1, hold: 0.15, ease: "out", label: "Lower" },
  { hints: split, touching: ["right toes"], goals: [frontHeelDown], duration: 1.0, hold: 0, ease: "in", label: "Rise" },
  { hints: upright, touching: ["right foot"], goals: [angleWithin(body, "knee_L.flex", 2, 8, 60)], duration: 1.0, hold: 0.35, ease: "out", label: "Step forward" },
],
support: { kind: "standing", contacts: [footContact("L")], stance: "staggered" },
```

From `_drafts/dumbbell-reverse-lunge.ts`, which doesn't pass yet (around the bottom hold its centre of pressure lands 5 to 10 cm behind the front heel, see the decision record): the front foot never lifts, the rear foot is a flat touch and a toes touch 68 cm back, and "steps 1 and 2 as a smooth and continuous movement" is the ease into and out of the landing. Key 1 is the bottom.

## Walking, carrying, lunging across the floor

A carry, a walk or a walking lunge is authored on the floor, a cycle whose last key is its first moved forward by `travel`. The rep plays on the spot: the lifter stays in frame and the floor passes under the feet, and a planted foot stays planted as it goes by. Each foot lands once a loop: author its touch where it lands in the loop, and the loop's wrap carries it a `travel` on.

```ts
waypoints: [strike("R"), loading("R"), midstance("R"), strike("L"), loading("L"), midstance("L")],
touches, // a flat foot and its toes for each side, so a heel rising is the foot rolling, not leaving
travel: [0, 0, 2 * STEP],
```

From `_drafts/dumbbell-farmers-carry.ts`: heel strike, a tenth of a second of double support while the rear foot pushes off its toes, midstance over one foot with the other swinging through, and the heel staying down until a tenth of a second before the other lands, on each side. On its toes alone a foot is a base 8 cm long, and a carry that rose onto them at midstance couldn't be balanced. The carry is balanced (1.7 cm) but doesn't pass yet: its hips and ankles are overloaded at 24 kg a hand and the trunk drifts. `_drafts/walking.ts` is the same loop with swinging arms and `_drafts/dumbbell-walking-lunge.ts` with a lunge in each stance; neither passes yet.

## Swinging a weight

A load that swings pulls the hands with its weight and with what it takes to speed it up and turn it round. Mark it `momentum: true`; the solve balances that pull and the analysis loads the muscles with it. A pendulum turns round at each end, so each half of the swing starts and stops at rest (the default ease).

```ts
loads: [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang", momentum: true }],
waypoints: [
  { hints: hiked, goals: backswing, duration: 0.55, hold: 0.04, label: "Hike" },
  { hints: floated, goals: float, duration: 0.55, hold: 0.04, label: "Drive" },
],
```

From `_drafts/kettlebell-swing.ts`: balanced with 8 cm to spare and all its form checks passing, but not through the gate yet. At 0.7 s a half the shoulders and forearms still pop 18 to 24° a frame (their twist and pronation, which nothing steers), and the chest, front delts and lats switch on three times a rep.

## Throwing or slamming a ball

A ball that leaves the hands is a `release`: the prop, the index of its load, the waypoint the hands let go of it as they leave (`from`), the one where they hold it again (`to`), and where it comes to rest. Between, its load is off the hands and out of the balance, and it flies on its own: it leaves at the speed the hands gave it, falls to its rest height, crosses to where it rests in that time and lies there. The key at `to` must put the hands on it there. A release needs `loopMode: "cycle"`; give the throw `ease: "in"` so the hands are moving when they let go.

```ts
releases: [{ prop: "ball", load: 0, from: 2, to: 4, rest: { pos: [0, RADIUS, 0.42], quat: [0, 0, 0, 1] } }],
waypoints: [pickUp, overhead, { hints: letGo, ease: "in", duration: 0.2, label: "Slam" }, { hints: swept, ease: "out", label: "Follow through" }, { hints: squatToBall, goals: ballAt(REST), label: "Squat to the ball" }],
```

From `_drafts/overhead-medicine-ball-slam.ts`: balanced (3.6 cm) with the ball's flight and pick-up working, but not through the gate yet: squatting to the ball, the arms press into the thighs and the back rounds past the catalog's limit.

## Jumping and landing

Mark the waypoint a jump lands on with `flight: true`. Between the key before it and this one nothing touches, every touch lands here, and the centre of mass follows the one free fall that joins the two keys in the part's `duration`; the part keeps one pace, so give it no `ease`. The key before a flight is the take-off, so pose it as the last instant on the floor with `ease: "in"` into it, and give the flight the time the jump's height takes (0.4 s is about 20 cm). Land into an `ease: "out"` part, which absorbs the landing.

```ts
{ hints: takeOff, touching: ["balls"], duration: 0.4, ease: "in", label: "Drive up" },
{ hints: landing, touching: ["feet", "balls"], flight: true, duration: 0.4, label: "Jump" },
{ hints: squat, touching: ["feet", "balls", "hands"], duration: 0.5, ease: "out", label: "Squat down" },
```

From `_drafts/burpee.ts`, whose hands are a `free` touch so they can go overhead in the jump; it doesn't pose yet (its plank doesn't reach the feet's spot). `_drafts/jump-rope.ts` is the simplest jump: two-footed hops on the balls of the feet, a landing that absorbs and a push-off into 0.2 s of flight. It is balanced (1.7 cm) with its checks passing, and fails the gate only on the knees' and wrists' quick changes of speed, and on its pelvis rising and falling inside what the timeline calls one phase. A flight lifts everything: a spec whose own `support.contacts` would stay down through it (a plyometric push-up's toes) is refused, because the body would turn about them under its weight, which posing can't keep balanced.

## Goals, key goals and extras

- `goals` apply to every solve: both key poses and every frame between them. `keyGoals.start` and `keyGoals.end` apply only to their key pose; the frames between are blended from the two keys and re-solved with `goals` alone.
- So anything that must hold mid-rep (a contact, a bar path, a knee line) belongs in `goals`. A goal that switches on a joint it also moves (for example "pull the bar to the chest once the elbows pass 90°") is bistable and pops; drive such a thing with an extra unknown instead.
- An extra (`extras: n`) is an unknown the solver finds with the pose, such as sled travel. `extraStart` seeds both key solves; seed the end key with a `keyGoals.end` residual on `q[body.dofCount + i]`. `path(s, start, end)` sets the extras between the keys (linear by default).

## How the rep moves between its keys

An effort-posed rep is finished by one solve over its whole path (a timeline's too, part by part). Besides the goals and effort, it pays for three kinds of motion no lifter makes:

- **Turning back.** Each joint angle, the pelvis's turn and its place keep the way they go from one key to the next: inside a part nothing reverses. A moving upper arm or thigh swings one way along the circle through its two directions, rolls one way about its own length, and keeps to that circle.
- **Moving what the rep doesn't move.** A motion no key's hints change (by more than 5°, or 3 cm for `root.x/y/z`) is held to one place through the rep: the arms of a squat, the knees of a chest fly, the pelvis of a curl, the neck and free arm of a one-armed machine. A held arm is held by where it points. The collarbone is held at its height over scapulohumeral rhythm, so it still rides with a moving arm. Forearms and wrists follow the hand and are never held, and a leg any of whose motions is hinted is free as a whole.
- **Bunching its motion.** A moving joint pays for any knot step past one and a half times its even share of the part, so it can't save its whole travel for the few knots the timing plays fastest.

So the hints say what the rep moves: hint every joint the exercise works with a different value at the keys it moves between, even in an effort-posed spec where hints are only where the key solve starts. A rep that must move something the hints don't (a spec whose goals bend the knees mid-rep) still can, since goals outweigh the hold, but the motion rules will call it drift; hint it instead. A coordinate that truly turns back inside a part (a wrist following a handle round its arc) costs, and the handle's grasp wins; if the rule then fires, waive it with the reason. A key goal the body can't reach (elbows behind the torso with the handles stopped 24 cm in front of the shoulders) pulls the end key off the rest of the rep, and the path turns back to meet it: the fix is the machine or the goal, not the solver.

## When the solve fights you

Run `bun exercise-motion/scripts/batch-qa.ts <slug> --explain`. For the start and peak poses it prints the key joint angles, every joint within 3° of a limit, each required contact's signed gap and each grasp's offset, plus every check's measured value. A joint pinned at its limit is usually the reason a contact won't close or a depth target won't reach: fix the placement (foot height on a plate, grip width, seat position) rather than the weights.

## Coordinate system & body conventions (`src/body.ts`)

- **World axes:** Y up (`y = 0` is floor), figure faces `+Z`, figure's left is `+X`, figure's right is `-X`.
- **Turning the lifter:** hint `root.yaw: 180` to face `-Z` rather than turning the machine, and hint `root.pitch` alone for a body pitched past vertical (a GHD hinge reaches 155°). `mirrored` and the neutral posture hold the hips square to either facing.
- **1.78 m body geometry:** `root.y = 0.943` standing; horizontal-thigh seated with flat feet on `y = 0` needs **`seatY ≈ 0.43–0.44 m`** (`root.y ≈ 0.50`). Always start from `POSTURE_HINTS` (`standing`, `seated`, `seatedLeanBack`, `incline45`, `incline30`, `supineFlat`, `supineFloor`, `pronePlank`, `kneeling`, `hanging`).
- **Root DOFs (`hints`):** `root.x/y/z` (m), `root.pitch` (deg, `+` forward lean, `-80..-90` supine, `+80..+90` prone), `root.yaw` (`+` turns left), `root.roll` (`+` right ear down / side plank).
- **Joint angle hints (degrees; omit `_L`/`_R` for both sides):**
  - `hip.flex` (`-20..125`), `hip.abd` (`-25..45`), `hip.rot` (`-35..45`), `knee.flex` (`0..150`), `ankle.dorsi` (`-45..35`), `ankle.inv` (`-20..30`)
  - `lumbar.flex` (`-25..50`), `lumbar.bend` (`-25..25`), `lumbar.twist` (`-10..10`), `thoracic.flex` (`-20..35`), `thoracic.bend` (`-25..25`), `thoracic.twist` (`-35..35`), `neck.flex` (`-60..50`)
  - `clavicle.prot` (`-28..25`, `-` retracted), `clavicle.elev` (`-10..35`, `+` shrug)
  - `shoulder.elev` (`0..180`), `shoulder.plane` (`-180..180`, `0` side, `90` forward, `-90` back), `shoulder.twist` (`-100..100`, `+` internal); how high the arm can go depends on its plane (`shoulderElevationLimit`): 180 to the side and forward, 80 straight behind (a bench dip's bottom)
  - `elbow.flex` (`0..150`), `forearm.pron` (`-85..85`, `+` overhand, `0` neutral, `-` underhand), `wrist.flex` (`-85..80`), `wrist.dev` (`-30..20`)

## Available body anchors (`body.anchors`)

- Trunk/Head: `traps`, `upperBack`, `sternum`, `chestFront`, `belly`, `sacrum`, `pelvisBottom`, `pelvisFront`, `occiput`, `mouth`, `forehead`, `headTop`, `headSide_L/R`, `frontRack_L/R`, `shoulderTop_L/R`
- Arms (`_L`/`_R`): `grip_L/R`, `press_L/R`, `palmFlat_L/R`, `palmHeel_L/R`, `knuckles_L/R`, `fingertips_L/R`, `elbowTip_L/R`, `forearmMid_L/R`, `upperArmBack_L/R`
- Legs (`_L`/`_R`): `thighBack/Front/Outer/Inner_L/R`, `kneeFront/Back_L/R`, `shinFront/Back_L/R`, `ankleCuff_L/R`, `instep_L/R`, `forefootTop_L/R`, `toesTop_L/R` (top of the foot), `heel_L/R`, `ballIn_L/R`, `ballOut_L/R`, `forefoot_L/R`, `toe_L/R`, `secondToe_L/R`
- Grip anchors in the hand (`_L`/`_R`): `grip`, `press`, `rack`, `false`, `fingers`, `palm`; read the right one with `gripAnchor(grip, side)`.
- Skin anchors, measured on the drawn mesh, each with the `normal` a brace or a floor rest presses along (`_L`/`_R` unless centred):
  - Head and trunk: `skullBack`, `headBack`, `neckBack`, `brow`, `nose`, `temple`, `chest`, `pec`, `blade`, `flank`, `bellyFront`, `bellyLow`, `lowBack`, `iliac`, `beltFront`, `beltBack`, `beltSide`, `seat` (the sitting bones), `glute`, `gluteLow`
  - Arms: `shoulderSide`, `upperArmOuter/Inner/Front`, `upperArmBackHigh`, `upperArmBackLow`, `elbowCrook`, `forearmProx` (a forearm plank), `forearmFront/Back`, `handBack`, `fistKnuckles`, plus `wristCuff` (not skin)
  - Legs: `hipOuter`, `thighFrontMid/Low`, `thighBackMid/Low`, `thighOuterMid/Low`, `thighInnerMid/Low`, `kneeOuter/Inner`, `kneecap`, `shin`, `calfTop`, `calf`, `ankleInner/Outer`, `heelBack`, `heelOuter`, `footOuter`, `soleMid`
  - `occiput`, `shinFront` and `upperBack` sit 2 to 3 cm inside the skin and `thighFront` 4.1 cm: rest on and measure from the skin anchors instead (`thighFrontMid` is `thighFront` moved out onto the skin).

## Mandatory verification loop

1. Read the exercise's brief (`bun exercise-motion/scripts/exercise-brief.ts "<name>"`) and look at its reference images. If the instructions or images are unclear, check standard form online.
2. Write `exercise-motion/src/exercises/<slug>.ts` (don't edit `src/exercises/index.ts`; `scripts/sync-exercises.ts` regenerates it).
3. Run `bun exercise-motion/scripts/batch-qa.ts <slug>`. It must report `0` errors (which include the movement and posture rules and the promoted warnings in [Movement and posture validation](#movement-and-posture-validation)) and pass every form check; treat each remaining warning as a defect unless you can say why it is right. Add `--explain` when something fights you.
4. Run `bun exercise-motion/scripts/render-3d.ts <slug> --closeups` and look at the PNG: full views, hand close-ups and foot close-ups. Compare with the reference images. Check that the equipment is right and set up correctly, that nothing floats, sinks or clips, that the fingers wrap what they hold and the soles sit flat, and that the motion matches the instructions.
5. Fix every error, failed check and visual defect at its cause (pose, placement, equipment state), never by widening a contact allowance or loosening a check, until both are clean.
6. Run `bun check` and `bunx oxlint exercise-motion/src/exercises/<slug>.ts`, and leave no untracked temp files.
