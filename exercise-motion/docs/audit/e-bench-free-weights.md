# Audit: e-bench-free-weights (9 exercises)

All 9 pass `batch-qa.ts` today with 0 errors and every form check green. I found **23 defects** in them: 0 blocker, 10 major and 13 minor. Every exercise has at least one; none is clean.

## What I ran and looked at

- `batch-qa.ts <all 9> --explain` (output: `/tmp/motion-inspect/audit-e-bench-free-weights/qa.txt`).
  - It only reports warnings: 1.1 and 1.4 cm pelvis-in-seat (low incline, barbell) and 0.9 cm upper-arm-in-pad (skull crusher).
  - Every slug then prints `CRASH ... ShellError`. This is the 2D mosaic step: `rsvg-convert` is not installed (`batch-qa.ts:116`). The validation itself completes, but the mosaic never renders, and a CRASH line follows every PASS.
- `exercise-brief.ts` for each exercise, and its reference photos (`ref-<slug>.png`, `refs-all.png`).
- Renders for every exercise, each read in full:
  - 8-frame strips from Side, Angle and Front (`<slug>-strip.png`)
  - Angle strip with zooms on torso, torso-side, hands, hands-back, head, hips-side and feet (`<slug>-zoom.png`)
  - Back and Top strips (`<slug>-backtop.png`)
  - The app's opening camera (`<slug>-app.png`, `app-all.png`)
  - Targeted frame-by-frame renders (`45-detail.png`, `neutral-shrug.png`, `skull-detail.png`, `sarow-detail.png`) and `--closeups` for 4 exercises.
- Scratch measurement scripts in `/tmp/motion-inspect/audit-e-bench-free-weights/scripts/`:
  - `glbmeasure.ts` skins the real lifter mesh on the CPU with the same `SkinPose` that `export-app.ts` bakes, labels each vertex by its dominant bone, and ray-parity tests it against the real GLB triangles of the static machines and props (also GLB props against static GLBs). Every 3rd frame.
  - `measure.ts` runs the same skinned vertices against the parametric equipment and prop parts (signed distance), the floor, and non-adjacent body capsules.
  - `motion.ts` reports per-DOF ranges, within-phase reversals, anchor travel, L/R mirror error, prop handle yaw and capsule-vs-prop clearance.
  - `path.ts` checks the hand path for within-phase reversals; `curve.ts` prints per-frame series; `which.ts` names the vertices that penetrate.
  - Outputs: `m-glb-<slug>.txt`, `m-par-<slug>.txt`, `m-mot-<slug>.txt`.

Skinned-mesh depths under about 2.5 cm into pads where the lifter rests (seat, back, chest) are normal upholstery compression, and I don't report them. The same goes for the 3-4 mm of palm in a dumbbell handle.

---

## 45-deg-incline-dumbbell-press: 2 defects (1 major, 1 minor)

- **major, weird-motion (f0-66, 75-146): the dumbbells spin about 84 deg every rep.**
  - They are across (in line with the upper arms) at the bottom: handle yaw -167 deg at f66. They turn to neutral, palms facing, at the top: -83 deg at f0 and f135.
  - The reference photo of the top keeps them across.
  - The "handles along the upper arms" check runs only at the bottom frame (`_dumbbell-press.ts:266`). The every-frame goal uses `handleOff`, which returns 0 when the upper arm and the forearm are parallel (`_dumbbell-press.ts:103`), so near lockout the yaw is free.
  - Evidence: `45-detail.png` Top row; strip Front row.
- **minor, clip-body-equipment (f54-84): the inner dumbbell head sinks 1.3 cm into the deltoid** at the bottom (mesh against the GLB). The upper-arm capsule clears it by 0.2 cm.

Checked and fine: L/R mirror error ≤ 1.4 cm, trunk, head and feet still (≤ 0.4 cm), soles flat, no prop-floor or prop-prop contact, grasp offsets 0 mm.

## low-incline-dumbbell-press: 1 defect (major)

- **major, weird-motion: the same dumbbell spin, about 80 deg per rep** (yaw -163 to -83 deg). Same cause in `_dumbbell-press.ts`.

Checked and fine: QA's 1.1 cm pelvis-in-seat warning is real but within compression (mesh 2.8 cm in the pad). Upper arm into the dumbbell head is only 0.7 cm. Trunk and feet are still and the two sides are symmetric.

## neutral-grip-dumbbell-bench-press: 1 defect (major)

- **major, posture (f25-110): the shoulders shrug from -6.6 to +31.6 deg of clavicle elevation** as the dumbbells come down, and stay hiked through the bottom (`neutral-shrug.png`, Top and Back f45/f70).
  - The spec and its check only constrain protraction.
  - 31.6 deg is the edge of least effort's cost-free comfort band (see gap 2 below).

Checked and fine: palms stay neutral (constant yaw), the trunk is still (≤ 0.2 cm), the sides are symmetric, and the shins touching the seat edge (0.6 cm) is acceptable.

## seated-dumbbell-overhead-press: 2 defects (2 major)

- **major, weird-motion (f48-90): the dumbbells bounce at the bottom.**
  - In the lowering phase they reach 132.3 cm at f48, then rise 5 cm back to 137.3 cm. At the start of the press they first drop 6.4 cm to 130.9 cm at f90.
  - Hand-path reversal is 6.6 cm in both phases.
  - The bounce is the girdle shrugging up (clavicle elevation 16 to 31.6 deg) and then letting go.
- **major, posture (f54-84): the shoulders are shrugged at the bottom.** Clavicle elevation is 31.6 deg with the dumbbells at ear height, and the neck is buried in the traps (zoom head row f55-f92).

Checked and fine: the back stays on the upright pad, the feet are flat, the sides are symmetric, and the dumbbells clear the head (> 5 cm).

## barbell-bench-press: 5 defects (5 minor)

- **minor, weird-motion: the shoulder blades wobble.** Protraction goes -10 to -24 deg mid-descent, back to -10 at the bottom, and again on the way up; elevation goes +12 to -6.6 deg. Least effort is flipping between the goal bound and the comfort-band edge.
- **minor, posture: the wrists bend sideways.** They swing from 7 deg radial to 21 deg ulnar deviation at the bottom. "Wrists reasonably straight" only reads extension.
- **minor, clip-fingers: the thumbs and fingers sit 5-7 mm inside the 14.5 mm-radius bar** for the whole rep.
- **minor, clip-body-equipment: the upper arms sink 1.8-1.9 cm into the bench pad edge** mid-rep. The spec declares a 2.5 cm upper-arm pad allowance, which hides it.
- **minor, framing: the rack blocks the views.**
  - In the opening camera the near uprights cross the left sleeve and plate.
  - The author's hand close-ups and the head and torso-side zooms are completely blocked by an upright or a plate, so nobody has ever seen the hands, the head or the bar-on-chest contact here.

Checked and fine: the bar path is monotonic and symmetric, the bar touches the chest (0.9 cm skin compression), and the plates and bar don't touch the rack (skinned and GLB check: no prop-in-rack vertex).

## ez-bar-skull-crusher: 3 defects (1 major, 2 minor)

- **major, clip-body-equipment (f48-75): the bar ends 1.4 cm inside the face at the bottom.**
  - It lies across the brow and nose bridge (bind height 1.63-1.66 m). At f60, 3,862 head vertices are inside the shaft (`skull-detail.png` hands and Top rows).
  - The head capsule reads only +0.1 cm.
  - The "bar stops before the forehead" check measures from the `forehead` anchor, above the brow, and reports 3.0 cm.
- **minor: the upper arms dip 0.9-1.1 cm into the pad edge.** QA warns about this, but only as a warning.
- **minor, clip-fingers: the fingers and thumb sit 3-5 mm inside the bar.**

Checked and fine: the upper arms stay vertical (4 deg), the trunk and feet are still, and the sides are symmetric.

## incline-dumbbell-biceps-curl: 2 defects (2 minor)

- **minor: the inner dumbbell heads sink 0.8 cm into the sides of the abdomen and hips** at the top of the curl.
- **minor, posture: the forearms sit 0.6 deg from the supination stop** through the top third. It is too short a share of the rep for the pinned-joint warning.

Checked and fine: the curl arc is a natural circle (the 7 cm hand z reversal is the arc itself), the upper arms stay fixed (2 deg of swing), the trunk is steady (≤ 3 deg), and the dumbbells hang 14 cm off the floor.

## chest-supported-dumbbell-row-elbows-out: 3 defects (1 major, 2 minor)

- **major, posture (f24-110): the shoulders shrug at the top.** Clavicle elevation hits 31.6 deg while protraction sits at -24.0 deg, both comfort-band edges, so the shoulders hunch up around the neck (zoom torso and head f52/f69).
- **minor, floating/sunk: the skinned toes sit 2.3 cm and the forefoot 1.5 cm below the floor** all rep.
- **minor: the thighs press 3.5 cm into the incline pad, and 0.6 cm into its steel frame.** The chest is also 3.5 cm in, the full allowance.

Checked and fine: the hand path is monotonic, the sides are symmetric, the dumbbells clear the floor (16 cm) and the bench frame (no prop-in-GLB vertex), and the trunk is still.

## single-arm-dumbbell-row-elbow-in: 4 defects (3 major, 1 minor)

- **major, clip-body-equipment (f24-87): the dumbbell's inner head goes 4.4 cm into the standing thigh** during the pull (`sarow-detail.png` hips f54/f72; closeups Right hand peak). The thigh capsule reads 0.0 cm.
- **major, weird-motion: the standing leg pumps every rep.** The knee straightens from 17.6 deg to 5.0 deg on every pull and back on the way down. The knee travels 4.3 cm, the pelvis 2.1-2.6 cm sideways and the head 5.2 cm. "Torso stays put" only measures chest rotation.
- **major, posture: shrugged shoulders.** The working shoulder shrugs to 30.9 deg at the top, and the bracing shoulder is held at 31.6 deg all rep.
- **minor, clip-fingers: the bracing hand's fingers sink 3.5 cm into the seat pad**, the thumb 1.5 cm.

Setup note: the reference photos show both feet on the floor, but the catalog text says to kneel on the bench. The rep follows the text, so I don't count it as a defect.

---

## Validator gaps (ranked by how many of the 23 defects each explains)

1. **The body is coarse capsules, and nothing tests the drawn mesh (9 defects).**
   - Affected: skull bar in the brow, dumbbell in the thigh, dumbbell head in the deltoid, dumbbell in the abdomen, barbell fingers, skull-crusher fingers, fingers in the pad, toes under the floor, thighs in the pad.
   - The head capsule (`body.ts:262`) sits behind the face. Thigh and upper-arm capsules (`body.ts:265`, `269`) are slimmer than the muscular mesh, and fingers and thumb have no collider at all (`body.ts:268`).
   - The parametric clip needs more than 0.4 cm of capsule depth (`validate.ts:53`, `207`).
   - The GLB layer samples 5 points on the capsule axis and needs `radius - allowance` plus 1.5 cm (`glb-collision.ts:698`, `740-752`). An axis point deep in a pad reads far from any surface, and pairs with `cutoff <= 3 mm` are skipped (`:748`).
   - Measured gaps: the capsule reads 0.0-0.3 cm where the skinned mesh is 0.8-4.4 cm in.
   - **Proposal:** add a skinned-mesh layer to `validateGlbMotion`.
     - Pose `lifter.bin` with `SkinPose` (already used by `export-app.ts`), label each vertex by its dominant bone, and run a signed inside test (ray parity or nearest-triangle normal) against every GLB and parametric part, the floor, and non-adjacent body capsules.
     - Use per-region allowances: face and fingers about 3 mm, resting trunk on a pad 3.5 cm, limbs on pad edges 0.8 cm, steel 0.
     - My scratch `glbmeasure.ts` does this in about 6 s per exercise at every 3rd frame.
     - Also refit capsule radii to the mesh (a high percentile of vertex distance per bone) so the solver's own collision term sees what is drawn.
2. **Least effort parks the shoulder girdle at its comfort-band edge, and no validator checks posture (6 defects).**
   - Affected: the shrugs in the neutral-grip press, the overhead press (two defects), the chest-supported row and the single-arm row, plus the barbell blade wobble.
   - `effort.ts:12-13` (COMFORTABLE = 0.85) makes the inner 85% of each range free. For clavicle elevation (-10..35, `body.ts:175`) the band edges are -6.6 and 31.6 deg, and for protraction -24.0 and 21.0 deg; these exact values recur in 6 of the 9 reps.
   - Elevation is cheap under load (`biomech.ts:286`, 40% passive suspension), so the solver uses it freely.
   - The only posture validator is "pinned within 1.5 deg of the limit for 40% of the rep" (`validate.ts:48-52`, `460`), and 31.6 deg is 3.4 deg from the limit.
   - **Proposal:**
     - (a) Warn when a DOF sits within 1 deg of the comfort edge for more than 25% of the rep, or at any key pose.
     - (b) Add default scapular checks per family: presses and rows keep elevation at or below 12-15 deg except at an overhead lockout.
     - (c) In `effort.ts`, cost clavicle elevation from neutral rather than from 85% of its range.
3. **Checks are evaluated at one frame, or on measures that turn degenerate (4 defects).**
   - Affected: the dumbbell spin in both incline presses, the barbell wrist deviation, and the curl's pinned supination.
   - `_dumbbell-press.ts:266` checks the handles only at the bottom. `handleOff` returns 0 (passing) when the projection degenerates (`:103`). "Wrists reasonably straight" covers 1 of 2 wrist DOFs. The pinned share is counted over the whole rep, not per hold.
   - **Proposal:**
     - Add a prop-orientation stability check: a held prop's rotation about the forearm, or its yaw in the torso frame, stays within 30 deg unless the spec declares otherwise.
     - Degenerate measures report "unknown" as a failure.
     - Cover every DOF of a joint in "straight" checks.
     - Count the pinned share per phase and hold.
4. **Motion checks are only speed, jump, acceleration and asymmetry (3 defects).**
   - Affected: the overhead-press dumbbell bounce (a 6.6 cm hand reversal), the single-arm row's standing-leg pump (12.6 deg, head 5.2 cm), and the barbell blade wobble.
   - These are the only motion checks (`validate.ts:480-520`, limits at `:73-77`). Nothing checks that the load moves monotonically within a phase or that parts which should stay still do.
   - **Proposal:**
     - (a) The spec's `progress` and every prop centre must not reverse by more than 1.5 cm (or 3 deg) inside a lower or raise phase.
     - (b) Add a stillness set per support kind (both legs and the pelvis for braced or seated lifts, the head and thorax unless the instructions move them), warning at more than 1.5 cm of travel or more than 5 deg of range. Specs can opt parts in or out.
     - (c) Within-phase joint reversal of more than 5 deg warns.
5. **Allowances are blanket, and warnings don't block (3 defects).**
   - Affected: barbell upper arm in the pad (an author-declared 2.5 cm upper-arm allowance), skull-crusher upper arm in the pad (warned, ignored), chest-row thighs in the pad (3.5 cm default).
   - Sources: `glb-collision.ts:575` gives every pad 3.5 cm for any body part, and `validate.ts:209` errors only past 2 cm.
   - **Proposal:** allow full compression only for declared supports (required contacts), about 0.8 cm for everything else. Turn non-support clips over 0.8 cm into errors.
6. **Form checks use anchors as proxies for surfaces (1 defect, plus the toes).**
   - The skull-crusher "before the forehead" check measures from the `forehead` anchor (`body.ts:296`; `ez-bar-skull-crusher.ts:31-33`) and reads 3.0 cm clearance while the bar is 1.4 cm into the brow.
   - The chest-row foot contact reads 0.5 cm above the floor while the toe mesh is 2.3 cm below it.
   - **Proposal:** contact and clearance checks take the nearest skinned vertex of the named region.
7. **The renders authors rely on can be blind (1 defect, and it hid the barbell bench's other 4).**
   - `render-3d.ts` close-ups and zooms (head, torso-side, hands) point a fixed-offset camera at an anchor with no occlusion test. In the rack every hand close-up and the head zoom show only an upright.
   - **Proposal:** ray-cast from each close-up and opening camera to the hands, the load and the head, then rotate or hide the occluders, and warn when the opening view sees less than about 80% of the grips and the load.
   - Also: `batch-qa.ts:116` requires `rsvg-convert`, which isn't installed here, so every run prints a CRASH after each PASS and the mosaic is never made. Fall back to `magick` (installed) or fail at startup.
