# Exercise motion

Generates a replayable 3D rep for an exercise from its instructions, with the muscles and tendons it loads, canonical single-instance GLB equipment, anatomical hand grips and toe-break feet, and automated parametric + 3D GLB mesh validation. Architectural decisions are in [`docs/decisions/exercise-motion.md`](../docs/decisions/exercise-motion.md) and the catalog clustering map is in [`docs/machine-catalog.md`](docs/machine-catalog.md).

## Commands

- How the muscle numbers are computed, with sources: [`docs/biomechanics.md`](docs/biomechanics.md).
- What proper form is for each movement family, measured and sourced, with what each rep was changed to match: [`docs/form/`](docs/form/).
- `bun run motion` (`scripts/build.ts`) builds the lazy-loaded library (`dist/library/`) and single-file viewers (`dist/exercise-motion.html`), running parametric, load, and 3D GLB BVH validators plus form checks. Pass `--library-only` for fast incremental viewer rebuilds. Each exercise is cached in `.cache/motion-build/` under a hash of the engine, its spec and its catalog entry; uncached exercises build in parallel, one process each, and every build on the machine shares one set of posing slots (a core each), so builds in several checkouts queue instead of piling onto the same cores.
- `bun run motion:serve` (`scripts/serve.ts`) builds the library, serves the live viewer at `http://localhost:6162/` on a pure white stage (`studio-light`) with live skin swapping, and rebuilds whenever `src/`, `viewer/`, `scripts/` or the app catalog change; the open viewer reloads itself within 3 s of a build.
- Scripts that need a generated rep (`measured.ts`, `review.ts`, `batch-qa.ts`, `render-3d.ts`, `sheet.ts`) take it from the build cache through `generated()` (`scripts/motion-cache.ts`), building what is missing in parallel, so a script over cached exercises runs in under a second.
- `bun exercise-motion/scripts/batch-qa.ts <slug>... [--out /tmp/motion-inspect/qa.png] [--explain]` validates specs (motion + load + real 3D GLB BVH collision + form checks) and writes a fast 2D QA mosaic; `--explain` prints key angles, joints near their limits, contact gaps and grasp offsets at the start and peak poses.
- `bun exercise-motion/scripts/heads.ts <slug> [--short]` names the torque generators behind a group's reading: each one's peak level through the rep and the frame it peaks at. `--short` adds the frame where the moving rep leaves a shoulder furthest short of strength, with the arm's angles there.
- `exercise-motion/scripts/measured.ts [slug]` compares the model's muscle activity with electromyography from the literature (`src/measured.ts`): which muscles lead, which stay quiet, and lowering against lifting.
- `bun exercise-motion/scripts/render-3d.ts <slug> --closeups [--out /tmp/motion-inspect/3d-<slug>.png] [--skin graphite]` renders real Three.js WebGL multi-view stills plus hand-grip and foot-contact close-ups on a pure `#ffffff` white stage. **Always inspect the 3D render + close-ups visually.** Add `--app` to render what the app's inline player shows instead: the spec's opening camera, in a frame of the detail sheet's shape, at the start, middle and peak of the rep.
- `bun exercise-motion/scripts/verify-machines.ts` validates every canonical GLB (`models/machines/*.glb`), its semantic materials, bounds and anchors, and every machine factory and prop.
- `blender -b --factory-startup -P exercise-motion/scripts/machines/build_machines.py` deterministically rebuilds every canonical GLB and `src/machines/anchors.json` in ~1 s.
- `scripts/figure-asset.ts` rebuilds `viewer/assets/lifter.bin` and `muscle-map.png` offline from MakeHuman's CC0 assets (~20 s). Run after changing body joints or the body map.
- `bun run motion:export` (`scripts/export-app.ts`) bakes every exercise in `src/exercises/` into what the iOS app plays, under `app-ios/Assets/ExerciseMotion/`, and refreshes `app-ios/Config/Assets.xcconfig`. It reads reps from the build cache, so it takes about 2 s once they are built. See "Shipping reps to the app" below.
- `scripts/env-asset.ts` rebakes `viewer/assets/environment.bin`, the app's copy of three's environment lighting, in headless Chrome (~6 s). Run after upgrading three or changing `STAGE_LIGHTS.environmentSigma`.

## Authoring an exercise (Canonical Scene Composition)

**Never duplicate or hand-edit GLB files per exercise.** Every exercise selects shared canonical machine(s) and prop(s) from `src/machines/` and wires them via `composeExercise()` (`src/scene.ts`):

1. **Read the exercise brief & reference frames** (`app-ios/Assets/ExerciseImages/`). Confirm exact start/peak posture, grip style, foot contact, range of motion, and every form cue.
2. **Pick canonical equipment from `src/machines/`:**
   - Machines (`src/machines/index.ts`): e.g. `adjustableBenchMachine({ backAngleDeg: 45 })`, `powerRackMachine({ hookY, safetyY })`, `latPulldownMachine({ bar: ... })`, `dualAdjustablePulleyMachine({ pulleyY, handles: ... })`, `legPress45Machine({ sledTravel, drive: ... })`. Pass `pos` / `yawDeg` to place them; pass `drive` when a sled, carriage, lever arm, pulley swivel, or weight stack animates during the rep.
   - Props (`src/machines/free-weights.ts`): `loadedBarbell("bar", kg)`, `loadedEzBar("bar", kg)`, `dumbbellProp("db")`, `kettlebellProp("kb")`, `cableAttachment("bar", "prop-lat-bar" | "prop-d-handle" | "prop-v-bar" | "prop-rope")`, `medicineBallProp`, `stabilityBallProp`, `abWheelProp`. Draw a cable with `cableTether(id, machine, pulleyKey, attachmentProp, props)`: list its `def` in `tethers` and return its `state` row from `tetherState`. It runs from the swivelled outlet to the attachment eye, and QA holds a cable's end to what it says it is clipped to.
   - Use the machine's exported anchors (`machine.surfaces`, `machine.footplates`, `machine.handles`, `machine.pulleys`, `machine.rails`, `machine.pivots`, `machine.hooks`) instead of hardcoding magic coordinates!
3. **Wire the body with anatomical foot & hand primitives (`src/solver.ts`, `src/postures.ts`):**
   - **Feet:** `plantFootFlat` / `plantBothFeet` / `plantBothFeetOnPlate` (flat sole on floor or tilted footplate), `plantFootOnToeBreak` / `plantBothToes` (metatarsal toe-break with raised heel — push-ups, planks, lunges, split squats), `plantFootOnEdge` (calf raises on a step edge). For toe-break contacts in `required`, check `forefoot_L/R` (or `toe_L/R`), not `ballIn_L/R`.
   - **Hands:** declare what each hand holds as a grasp (`src/grasp.ts`) and list them in `grasps`; never set `grips` for a hand that holds something. `machine.grasp(side, key)` for a machine handle (live when the handle's node is driven), `graspProp(side, propId, propHandles(glbId).grip)` for a prop. Hold machine handles with `holdGrasp(body, grasp, ctx.live, { style })`; seat hand-carried props with `propState: (frame) => props.map((p) => carryProp(body, frame, p, grasps))` (add `keepGraspSpan` for two handles on one prop). A prop carried by the body (a squat bar on the traps) is placed from the body and the hands `holdGrasp` it through `ctx.live`. Free hands: `braceHandOnSurface` / `palmOnFloor` / `braceBothHands` with `grips: "flat-floor"`.
   - **Moving footplates/pads:** pass `carried(machine.carrier("sled")!, ctx.live)` as the `carry` argument of `plantFootFlat` / `plantBothFeetOnPlate`; the targets come from the machine's static anchors and ride with the node. `machine.atFrame(frame, extras, props)` gives the driven machine for anything else that moves (pulley outlets for tethers).
4. **Hints, key goals, loads, contacts & checks:**
   - Start from `POSTURE_HINTS` (`src/postures.ts`) so hints land in the right solver basin (note: `standing` has `root.y = 0.947`, `pronePlank` sets `toes.ext = 60`).
   - Say what holds the lifter up in `support` and list only known forces in `loads`: contact forces are solved from balance, never asserted (`AUTHORING.md`, "Loads, contacts and muscles").
   - Add `required` contacts for every grounded foot and pad contact (hands are covered by their grasps). On a driven machine, name the part (`part: "leg-press-45.footplate"`): it tracks the moving node every frame, and sliding is measured across the part itself.
   - Add one `FormCheck` per measurable instruction cue, quoting the catalog instruction.
   - Set the camera the rep opens on (`cameraHint`), which is all the app's tiles and inline player ever show. Pick the named `view` nearest to it, then turn it with `azimuthDeg` (round the lifter from straight in front, positive toward his left; `Angle` is -42) and `elevationDeg`, crop in with `zoom`, and move `target` if the fit centre is off. The working joints, the path of the load and the hands and feet on the equipment should all be in view through the whole rep, with no upright, plate or limb in front of them. Check it with `render-3d.ts <slug> --app`.
5. **Verify numerically AND visually:**
   - Run `bun exercise-motion/scripts/batch-qa.ts <slug>` — must pass with **0 errors**, **0 GLB/cable clips**, and **100% form checks passing**. A `muscle-mismatch` warning means the pose loads a muscle the exercise isn't for: fix the pose.
   - Run `bun exercise-motion/scripts/render-3d.ts <slug> --closeups` and inspect BOTH full views and hand/foot close-ups against the reference frames. Fix any floating/clipping hands, unnatural thumb/wrist twist, heel lift, or misaligned equipment before finishing.

## Shipping reps to the app

The app plays baked reps, never a `Sequence` ([decisions](../docs/decisions/exercise-motion.md#playing-a-rep-in-the-app)). A new or changed exercise reaches it with no app code change:

1. Run `bun run motion:export` and commit `app-ios/Assets/ExerciseMotion/` and `app-ios/Config/Assets.xcconfig` with the exercise. The export covers every exercise the build produces, drops reps and equipment meshes nothing uses any more, and writes the same bytes for the same sources. Pre-commit's `generated` check fails while `Assets.xcconfig` is stale.
2. Push. CI uploads the new asset packs when the PR merges, and the next TestFlight build downloads them.
3. Two PRs that both export conflict in `Assets.xcconfig` only. Resolve by taking either side and running `bun run motion:export` again, which rewrites it for the merged tree. When several exercise PRs are in flight, one export on `master` after they merge does the same job.

To see a rep in the app: `bun run start:server`, `app-ios/scripts/run -t "$(agent-simulator udid)" --headless --no-watch`, tap Settings > Assets once, then open the exercise. To check it against the viewer, launch the app with `-motionFrame 54 -motionView Angle` (Debug builds hold every inline player on that frame and view) and open the viewer at `#id=<slug>&frame=54&play=0&view=Angle&clean=1` in a window of the same shape (the detail sheet's player is 362 by 420 points); add `&setting=<stage>&skin=<skin>` for another look. The two should differ by antialiasing only. Anything the look is made of (stages, lights, skins, tint ramps, camera views) lives in `viewer/look.ts`, which the viewer draws from and the export ships, so change it there and export.

## Conventions

- The figure stands on the floor (`y = 0`, Y up) facing `+Z`, so its left is `+X`. Joint angles are anatomical and positive in the named direction on both sides (`body.ts`).
- Every canonical machine uses exclusively the 11 `SEMANTIC_MATERIALS` (`src/contracts.ts`) so runtime skinning (`src/skin.ts`) works without editing meshes.
- `composeExercise()` automatically merges machine GLBs, articulated `glbState`, moving hidden collider props for animated nodes, static colliders, and default pad/grip/foot contact allowances.
- Never silence a real collision by inflating contact allowances past soft-tissue compression (~3–4 cm for pads, ~2 cm for grips/feet) — fix the pose or placement instead.
