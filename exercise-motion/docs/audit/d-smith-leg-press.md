# Audit d-smith-leg-press: 9 reps, 19 defects

All 9 reps pass `batch-qa.ts` today with 0 errors, 0 GLB issues and every form check. The only warning in the group is `45-deg-leg-press` contact-slides on the Seat (1.6 cm). Every QA run also crashes after printing PASS, because `rsvg-convert` is missing when the mosaic is built (`batch-qa.ts:116`).

**Totals:** 3 blocker, 5 major, 11 minor.
- clip-body-equipment: 4
- posture: 4
- clip-fingers: 3
- weird-motion: 3
- wrong-setup: 2
- framing: 2
- floating: 1

**Method, for every exercise:**
- `batch-qa --explain`, the catalog brief and the reference photos.
- A 3-view, 8-frame strip (Side, Angle, Front), zoom strips (hands, torso, hips, knees, feet, head), detail frame-by-frame renders of suspicious stretches, and the `--app` opening view.
- Five scratch measurement scripts in `/tmp/motion-inspect/audit-d-smith-leg-press/scripts/`:
  - `measure.ts`: every capsule pair, including unlisted ones; raw capsule-in-part depth; signed capsule-in-GLB depth using ray parity on every frame; within-phase joint reversals; anchor travel.
  - `mesh.ts`: the CPU-skinned lifter (SkinPose CoR skinning plus `setGrip`) against the closed GLB primitives, both directions, every 3rd frame.
  - `curves.ts`, `stance.ts`, `gap.ts`, `pairs.ts`, `plate.ts`: per-frame angles and anchors, stance width, skin-to-pad gap, pair overlap, foot position on the plate.

All renders and measurement outputs are in `/tmp/motion-inspect/audit-d-smith-leg-press/`.

---

## smith-machine-shrug: FAIL (1 blocker)

**Blocker, clip-body-equipment, f0-125.**
- The bar runs through the front of both thighs for the entire rep. The orange sleeves vanish into the quads, and only the chrome centre shows between the legs (`shrug-detail.png`, `smith-machine-shrug-zoom.png`).
- Skinned mesh: the grip sleeve is 3.6 cm under the thigh skin (240 GLB vertices) on every frame.

**Why QA missed it:**
- The check and the goal both use `barLead = barZ − thighFront.z` (`smith-machine-shrug.ts:27-29`). That runs from the bar axis to a single anchor 8 cm in front of the femur (`body.ts:322`). It ignores the 1.45 cm bar radius and the real thigh bulge.
- The check passes at a 0.5 cm gap (`:80-81`).
- The thigh capsule is thinner than the mesh, so the capsule and GLB-axis layers never touch.
- `support.leans within 0.15` lets the hands sit on the thigh.

**Also checked, clean:**
- Grip rises 10 cm, which is a real shrug.
- shoulder.plane reverses 2°, which is negligible.
- Fingers are 0.5-0.6 cm into the grip, below the 0.8 cm I'd call visible.
- Feet are planted and the neck is neutral.

## smith-machine-romanian-deadlift: FAIL (1 blocker, 1 minor)

**Blocker, clip-body-equipment, f0-24 and f96-123.**
- At the standing top of the hinge the bar is buried in the thighs (`rdl-detail.png` hands f0, front f0).
- Mesh: the grip sleeve is 3.9 cm under the thigh skin.
- Root cause is the same as the shrug: `barLead` is axis to anchor (`smith-machine-romanian-deadlift.ts:47-51`), the goal is `CLEAR_OF_LEG 0.02` (`:211`) and `leans within 0.15` (`:245`).
- Mid-hinge frames are clean because the thighs travel back.

**Minor, clip-fingers.** Fingers are 0.8-0.9 cm inside the grip for the whole rep.

**Checked and refuted:**
- The suspected head clip through the upright is occlusion: the head is at x = 0 and the posts at ±0.6 m.
- The 4.8 cm "upper-arm capsule in thoracic skin" is capsule-vs-mesh mismatch. The arms render outside the torso in every view, so it is not reported.

**Also checked, clean:**
- Hinge depth: torso 72°, bar 12 cm below the knees.
- Spine and neck are neutral, and the hip path is smooth.

## smith-machine-overhead-press: FAIL (1 blocker, 2 major, 3 minor)

**Blocker, clip-body-equipment, f30-39 and f75-81.**
- The bar passes through the face. At f33 it crosses the nose and at f36 the mouth and chin; the same happens on the way up (`ohp-face.png`).
- Mesh: 2294 head-skin vertices are inside the bar, 1.4 cm deep.

**Why QA missed it:**
- The head capsule (`body.ts:262`) ends above the nose and chin, so it only grazes the bar by 1.1 cm. That is under the bar's `neck: 0.01` allowance (`smith-machine.ts:25`).
- The spec's face guard `barClearOfBody` (`smith-machine-overhead-press.ts:154-161`) is a soft goal on the forehead anchor only (`body.ts:296`).
- The GLB check samples only the head capsule axis.
- Nothing checks the catalog's "tuck your chin back" cue.
- The authors' stills were f0, f27 and f54, so the clip sits between them.

**Major, clip-body-equipment, f45-69.**
- The bar sinks 2.1 cm into the upper chest at the bottom.
- QA says "1.0 cm off the upper chest", because `offChest` measures to a fixed point behind the pec surface (`:36-41`) and the chest allowance is 0.02.

**Major, weird-motion, f15-50 and f75-105.**
- The elbows detour: the upper arms flare to horizontal mid-descent (elbow tip x 25 → 50 cm at f30), then tuck back in to 30 cm at the bottom.
- wrist.dev swings 42° between both limits, and shoulder twist reverses 16° (`ohp-detail.png` f25/f35).
- No motion check looks at reversals or path.
- The elbow-flare check runs only at the bottom frame (`:96-104`).

**Minor, posture, f40-75.**
- The elbows fold to 148.7° against the 150° limit, crushing the forearms into the biceps (capsule overlap 4.0 cm).
- The same-side upperarm/forearm pair is not in `selfCollisionPairs` (`body.ts:611-649`).
- The pinned warning needs 40% of the rep (`validate.ts:52`), and the bottom hold is about 30%.

**Minor, clip-fingers.** Fingers are 1.3 cm and wrist skin 1.4 cm inside the grip.

**Minor, weird-motion.** The hands slide 2.4 cm along the bar over the rep. No check measures grasp slide.

**Checked, acceptable:**
- Hips are 3.3-3.5 cm into the seat pad, which is pad squash within allowance.
- Seated posture, back on the backrest, feet flat.

## smith-machine-bench-press: PASS-WITH-MINORS (3 minor)

**Minor, floating.**
- The glutes hover: hip skin is 1.5 cm above the seat pad, and pelvis skin is 2.1-2.3 cm off the backrest (`bench-hips.png`, `gap.ts`).
- QA's "Buttocks" contact reads −0.8 cm because it tests the sacrum anchor against a parametric box (`smith-machine-bench-press.ts:229`). The GLB contact recheck tolerates 3 cm (`glb-collision.ts:57`).

**Minor, wrong-setup.**
- Feet very wide: heel centres 54 cm against 35 cm shoulder joints, toe-out 17°.
- The catalog says shoulder width, and there is no stance check.

**Minor, clip-fingers.** Fingers are 0.9-1.0 cm inside the grip.

**Checked, clean:**
- The bar touches the chest at 1.3 cm, an acceptable tap.
- The elbow path is smooth (x 42.6 → 41.3 cm); the joint-angle reversals are an Euler artefact.
- Grip width is 1.5x shoulder width.
- Head, upper back and feet are on their surfaces.

## smith-machine-back-squat: FAIL (1 major, 1 minor)

**Major, posture.**
- Both wrists are bent back 70° for the whole rep.
- The rig limit is −85 (`body.ts:186`; AUTHORING.md says −70), so the pinned check cannot fire, and there is no comfort-band check.

**Minor, wrong-setup.**
- Stance 1.4x shoulder width (heels 48 vs 34 cm, outer forefeet 72 cm), toe-out 27°, knees travel 12.6 cm outward.
- The catalog says near shoulder width.

**Checked, clean:**
- No bar-into-traps clip in the mesh; fingers 0.6 cm into the grip.
- Forearm-on-biceps capsule overlap is 2.8 cm at 139° elbow flexion, natural for a back rack.
- Depth, spine, neck and feet planted are fine.

## smith-machine-good-morning: FAIL (1 major, 1 minor)

**Major, posture.** The wrists are bent back 54-68° for the whole rep. The cause is the same as the back squat.

**Minor, framing.** The app's opening camera is behind and above the lifter, so the hip hinge is foreshortened.

**Checked:**
- Torso reaches 45° at the bottom, and hips travel back 36 cm. The reference photos don't show the bottom, so a short range of motion is not reported.
- The hand-near-head look in the head zoom is perspective (34 cm apart).
- Bar on the traps: shoulder skin 0.8 cm, a realistic squash.
- Fingers are 0.6-0.7 cm into the grip.
- No skin below the floor.

## smith-machine-split-squat: FAIL (1 major, 2 minor)

**Major, posture.** The wrists are bent back 70-71° for the whole rep, as in the back squat.

**Minor, weird-motion, f12-54 and f72-102.**
- The rear leg wobbles sideways while its toes are planted.
- The rear knee drifts 4.5 cm in and back out (x −9.1 → −4.6 → −8.1 cm). The rear heel swings out 2.3 cm, then in 4.9 cm.
- hip_R.abd reverses 5.7° and ankle_R.inv reverses 13°.

**Minor, framing.** In the app view a Smith upright runs down the middle of the torso and front leg (`app-all.png` row 3).

**Checked and refuted:** the rear shin against the rack's rear base tube. The mesh check finds no skin inside any frame primitive; it only looked close in the zoom.

**Checked, clean:**
- Fingers are 0.6 cm into the grip.
- Front foot planted, torso upright, depth to about 99° front knee.

## 45-deg-leg-press: CLEAN

**Looked at:**
- 3-view strip, zooms, `lp45-detail.png` (Front/Top/Back/torso-side/knees/head) and the app view.

**Measured:**
- Skin is 0.9-1.4 cm into the pads, which is squash.
- No equipment inside the skin, no limb clips.
- Feet centred on the 62 cm plate: heel at −7 cm, toe at +15 cm from its centre (`plate.ts`). The suspicion that the feet sit high on the plate is refuted.
- Thigh-to-chest capsule clearance is 12.9 cm at the bottom.
- Arms on the handles throughout, with arm reversals under 2.5°.

**Noted but not reported:**
- hip.flex 125° and ankle.dorsi 35° touch their maximum only at the bottom. The pose still reads naturally.
- Knees travel 10 cm outward at the bottom (hip abduction 13 → 28°), with heels 44 cm apart and 23° toe-out. That is a plausible leg-press stance.
- The Seat slide warning (1.6 cm) is not visible in any render.

## pin-loaded-leg-press: CLEAN

**Looked at:**
- 3-view strip, zooms, `pin-detail.png` (Side/Top/Back/torso-side/feet) and the app view.

**Measured:**
- Pelvis, hip and thoracic skin 1.6-1.7 cm into the pads, which is squash.
- No equipment inside the skin, and no capsule pair or parametric-part clips.
- Arms hang to the handles, still (elbow 12-13°).
- Spine and neck dead still; knee 7° to 92°; heels on the plate (0.3-0.5 cm).
- The earlier suspected backrest gap is refuted: thoracic skin is 1.5 cm into the pad.

---

## Validator gaps (ranked by defects explained)

### 1. No validator looks at the drawn body. Explains 8.

Shrug bar-in-thigh, RDL bar-in-thigh, OHP face, OHP chest, bench floating, and fingers in OHP, RDL and bench.

What the layers check today:
- The solver, `validateMotion` and `validateGlbMotion` all reason about 16 capsules plus anchors.
- `validateGlbMotion` samples 5 points on each capsule's axis, with unsigned distance (`glb-collision.ts:698-752`), and skips pads where `r − allowance ≤ 3 mm`.
- The muscular skinned mesh is wider than the capsules at the thighs, pecs and face, and it has fingers and a nose.

Measured, the capsule layers saw at most a 1.1 cm graze where the mesh was 1.4-3.9 cm through.

**Proposal:** a `validateSkin` pass in batch-qa.
- Skin the lifter per frame on the CPU, using the same SkinPose CoR formula the viewer uses, including `setGrip`.
- Run two-way inside tests with ray parity on closed GLB primitives:
  - skin vertex inside equipment;
  - equipment vertex inside closed skin.
- Use per-material, per-region allowances: pad 3.5 cm; grip and chrome 0.5 cm for fingers and palm, 0.3 cm for bony regions such as the face, clavicle and shins; 0 for frame tubes.
- Warn at the allowance plus 0.5 cm and error at the allowance plus 1.5 cm.
- Every 3rd frame is enough: the prototype (`scripts/mesh.ts`) ran all 9 reps in a few minutes and found every clip above.
- Also check skin below the floor, and a skin contact gap for each required contact (see gap 2).

### 2. Form checks, solver goals and contacts measure axes and anchors, not surfaces. Explains 5.

Shrug and RDL: `barLead` from the bar axis to the `thighFront` anchor. OHP face: only the forehead anchor is guarded. OHP chest: the `UPPER_CHEST` point sits behind the pec surface. Bench: the sacrum against a parametric box.

Each check reports a comfortable number ("1.0 cm off", "−0.8 cm in contact") while the mesh is through, or off.

**Proposal:**
- Give spec helpers a `skinGap(region, shape)` that returns the signed distance between a body region of the skinned mesh and a part's surface. The bar surface means radius included.
- Make bar-near-body checks and required contacts use it, failing below −0.5 cm (through) or above +0.5-1 cm (floating).
- Until then, every bar check should subtract the bar radius.
- Add face anchors (nose and chin) and protect them in any bar-past-the-face exercise, as a hard constraint rather than a weighted goal.
- Tighten the stacked allowances that hide these, so neither the declared contacts nor `leans` can license a pass-through:
  - bar `neck 0.01`, `chest 0.02`, hands `0.02` (`smith-machine.ts:25`);
  - `leans within 0.15`.

### 3. No comfort or key-pose posture checks. Explains 4.

Wrists at 54-71° extension for whole reps in the back squat, split squat and good morning. OHP elbow pinned at 148.7° at the bottom.

The pinned warning needs 40% of the rep within 1.5° of a hard limit (`validate.ts:49-52`). The wrist's hard limit is −85 (`body.ts:186`; AUTHORING.md wrongly says −70).

**Proposal:**
- Per-DOF comfort bands separate from hard limits, for example wrist flex −45..45, wrist dev ±15, neck ±20. Warn when a DOF is outside its band for more than 30% of the rep, with an explicit per-spec exemption (e.g. a front rack).
- A "pinned at a key pose" warning: within the pinned margin at the bottom or top key frame, regardless of share.
- Fix the AUTHORING.md / `body.ts` mismatch.

### 4. Motion checks ignore path shape. Explains 3.

OHP elbow detour and wrist swing, split-squat rear-leg wobble, OHP grip sliding along the bar.

Only speed, jump, acceleration and asymmetry are checked (`validate.ts:73-77`).

**Proposal:**
- **Monotonicity:** within each lower/raise phase, flag a DOF reversal larger than max(5°, 25% of its phase range), and a DOF that touches both limits within one phase.
- **Corridor:** elbows, knees, hands and heels must stay within about 5 cm (2 cm laterally for sagittal lifts) of the straight start-to-end path of their phase.
- **Grasp slide:** warn when a grasp's along-handle coordinate ranges over more than 1 cm. This is the same rule as contact slide (`LIMITS.slide`).

### 5. No stance-width check unless the author wrote one. Explains 2.

Bench feet 1.5x shoulder width; back-squat feet 1.4x with 27° toe-out.

**Proposal:** a default stance check derived from catalog text. When "shoulder width" or "hip width" appears near "feet" or "stance", check that heel-centre width divided by shoulder-joint width falls in 0.9-1.3 or 0.7-1.1, and toe-out is 0-25°. Specs opt out explicitly.

### 6. Framing is never checked. Explains 2.

Split-squat upright across the working leg; good morning shot from behind.

**Proposal:**
- From the app camera on key frames, raycast to the working joints (from the catalog's primary joint actions) and to the load. Warn when more than 30% are occluded.
- Warn when the camera views the primary motion plane at more than about 50° off its normal.

### 7. `selfCollisionPairs` is hand-picked. Explains 1, and masks others.

Same-side upperarm/forearm and thigh/shank are never measured (`body.ts:611-649`). The OHP's 4 cm forearm-in-biceps went unseen.

**Proposal:** test every non-adjacent pair by default. For adjacent pairs, test the distal 50% of each segment with a flesh tolerance of about 2.5 cm. Keep the hand-picked list only for tolerances.

### Leads from the brief

**Confirmed:**
- Mesh wider than the capsules (gap 1).
- The GLB axis-point and unsigned-distance design (gap 1).
- Contact allowances larger than tissue gives (gap 2).
- Motion checks blind to reversals and posture (gaps 3 and 4).
- Authors saw only stills: the OHP face clip falls between the f27 and f54 stills.
- A required contact exists only where declared, and even the declared one (bench Buttocks) is anchor-based.

**Refuted for this group:**
- Pad over-allowance hiding sinks: every pad sink was at most 3.5 cm and looked like squash.
- Props or plates through the floor, or GLB through GLB: the stacks, sleds and carriage stay put, and no skin goes below the floor.
- The 3.5 cm soft-tissue tolerances: no visible arm-in-torso defect, even where capsules overlapped thoracic skin by up to 4.8 cm.

**Friction found:** `batch-qa.ts:116` crashes on every run because `rsvg-convert` is not installed, after printing the result. The exit code is therefore non-zero on a PASS.
