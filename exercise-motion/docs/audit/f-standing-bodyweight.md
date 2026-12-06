# Audit: f-standing-bodyweight

Read-only visual and motion audit of 10 exercises. Renders, measurements and scratch scripts are in `/tmp/motion-inspect/audit-f-standing-bodyweight/` (`*.png`, `measure/*.txt`, `scripts/`).

**Method.**
- **Renders.** Every exercise got:
  - a 3-view full-rep strip (front, side, top/back);
  - region zooms (hands, hands-back, head, torso-side, torso-back, hips, knees, feet);
  - an `--app` render.
- **Measurements.** Mesh-level numbers come from four scratch scripts that CPU-skin the actual `lifter.bin` mesh with `SkinPose`, the same skinning the viewer uses:
  - `scripts/measure.ts` tests skin vertices against the floor, the parametric equipment and prop shapes, and non-adjacent body capsules. It also reports raw capsule-pair penetration and flags pairs missing from `selfCollisionPairs`.
  - `scripts/glbskin.ts` tests skin vertices inside the real GLB meshes: 3-ray parity, with depth taken as the distance to the nearest triangle.
  - `scripts/anchors.ts` and `scripts/reversals.ts` give per-frame anchors and angles, and in-phase joint reversals.
- **QA baseline.** `batch-qa` passes all 10 with 0 errors. The `rsvg-convert` mosaic crash is unrelated.

**Totals.** 16 defects:
- By severity: 1 blocker, 10 major, 5 minor.
- Clean: 1 exercise (standing-dumbbell-calf-raise).
- Details for every defect are in `f-standing-bodyweight.json`.

---

## push-up

**Verdict: broken. The face goes through the floor, and the chest and fingers sink into it.**

1. **Blocker, clip-body-equipment: face below the floor**, f44-72 (held bottom f54-62).
   - The head is held neck-neutral while the chest is driven to the floor, so the face reaches the floor first.
   - Forehead anchor y = −0.2 cm, mouth +1.2 cm. Chin and neck skin reach 4.4 cm below y=0 at f54.
   - Images: `pushup-bottom.png`, `pushup-zoom.png`, `pushup-app.png`.
   - Why QA missed it: the floor test checks capsules only (`validate.ts:261-272`, limit −1.2 cm). The head capsule (`body.ts:262`, r 9.5 cm on the neck axis) bottoms at −0.9 cm, and the face sticks out past it. The spec only keeps `chestFront` ≥ 0 (`push-up.ts:209, 229`).
2. **Major, clip-body-equipment: pecs 2.4 cm below the floor**, f45-70.
   - QA's "Chest touches the floor: 0.6 cm above" reads the sternum-line `chestFront` anchor (`push-up.ts:74`), not the lowest point of the chest.
   - The chest capsule's lowest point is +0.7 cm.
3. **Major, clip-fingers: fingers 1.2-2.0 cm below the floor on every frame.**
   - Fingers have no collider. The palm capsule (`body.ts:268`) sits flush on the floor.
   - The flat-floor finger pose drops the fingers by roughly their full thickness.

## barbell-romanian-deadlift

**Verdict: the bar is buried in the thighs at lockout.**

1. **Major, clip-body-equipment: bar inside the thighs**, f0-22 and f98-125.
   - Thigh skin is 1.3-1.4 cm inside the 1.45 cm-radius shaft. GLB: 1.4 cm into the knurl at f98, 1.2 cm into the chrome at f22.
   - `brdl-f0.png` (hands row) shows the knurl vanishing into both legs.
   - Why QA missed it: `barGap` (`barbell-romanian-deadlift.ts:35-49`, goal at :286) aims the bar at 0.2-3 cm off the thigh capsule. The mesh is about 1.7 cm thicker than the capsule. Capsule-level clip sees +0.3 cm.
   - GLB check: 5 axis samples, with cutoff = capsule radius and depth > 1.5 cm (`glb-collision.ts:740-752`). It cannot see a bar 8.8 cm from the thigh axis.
   - The fingers sit 0.6 cm into the bar (a grip overlap), which is not reported separately.

## dumbbell-romanian-deadlift

**Verdict: the dumbbell heads cut into the thighs near the top.**

1. **Major, clip-body-equipment: inner heads 1.7 cm into the thighs** at f14-16 (GLB rubber), over 0.5 cm on most sampled frames near the top (f0-22, f96-125).
   - Capsule clearance is 2.2-3.7 cm.
   - Why QA missed it: `besideThigh` (`dumbbell-romanian-deadlift.ts:31-40`) places the handle relative to the `thighFront` anchor. The validators are capsule-based. The mesh is about 4 cm wider than the capsule here.

## dumbbell-bulgarian-split-squat

**Verdict: wrong rear-foot setup, plus several smaller clips and posture issues.**

1. **Major, wrong-setup: step too low and rear foot on its toe tops.**
   - The rear support is a 14 cm aerobic step, not a knee-height bench or roller.
   - At the top the rear foot is nearly vertical: heel 37 cm up, toe 15 cm, ankle −39°, toes −22°. The laces are not on the surface.
   - Images: `bss-side.png`, `bss-strip.png`.
   - Why QA missed it: no check looks at contact orientation or support height. The required "rear toes" contact is a single point.
2. **Minor, clip-body-equipment: toes into the step**, f0-12 and f98-118.
   - The toes go 1.2 cm into the step's frame rim (GLB). The toe capsule is 2.5 cm into the deck.
   - QA reports only a 0.5 cm warning, because the deck's 2 cm foot allowance is subtracted.
   - GLB skips the pair: toe radius 1.7 cm − 2 cm allowance ≤ 3 mm (`glb-collision.ts:747-748`).
3. **Minor, clip-body-equipment: dbR head 1.5 cm into the rear thigh**, f0-12 and f98-118.
   - `atSides` (`:93-102`) uses a fixed x offset from the hip joint. Capsule gap is 0.3-0.7 cm.
4. **Minor, posture: lateral spine S-bend through the whole rep.**
   - lumbar.bend is 14-21° one way, thoracic.bend −11 to −17° the other, with 7.5° in-phase wobble (`bss-spine.png`).
   - QA's "hip bones level: 3.4°" passes, because the two bends cancel at the ribcage.
5. **Minor, mesh-artifact: dark skin spikes at the front hip crease**, f40-66.
   - Hip flexion 85° with abduction 31° (`bss-rearhip.png`).

## standing-dumbbell-biceps-curl

**Verdict: the dumbbell heads sit in the thighs at the hang of every rep.**

1. **Major, clip-body-equipment: inner heads 1.8 cm into the outer thighs**, f0-4 and f102-118 (GLB).
   - Images: `curl-f0.png`, `curl-zoom.png`.
   - `dumbbellsClearOfBody` (`_dumbbells.ts:119-131`, used by `_standing-curl.ts:191`) uses the `thighOuter` anchor (`body.ts:323`, 8.2 cm). That leaves the head exactly touching the capsule (gap 0.0 cm), under the 0.4 cm threshold (`validate.ts:207`).
   - Otherwise the motion is smooth: no reversals, elbow fully extended (2.8°) at the bottom.

## standing-dumbbell-hammer-curl

**Verdict: the dumbbells sink into the chest during the top hold.**

1. **Major, clip-body-equipment: lower heads 1.8 cm into the pecs**, f34-56 (GLB), during the hold the viewer looks at.
   - The standing-curl builder keeps the dumbbells clear of the thighs only. `dumbbellsOffTrunk` exists (`_dumbbells.ts:205`) but isn't used, and it is capsule-based anyway.
   - Chest capsule clearance is 2.9 cm.
   - The white forearm stripes are activation colouring (`viewer/look.ts:52`), not an artifact. Pronation is steady.

## standing-dumbbell-lateral-raise

**Verdict: the arm path and the shoulder girdle both move wrong.**

1. **Major, weird-motion: arms sweep back, then forward**, f8-34 up and f74-100 down.
   - shoulder.plane goes +25° → −16° (f16-22, behind the body) → +24° at the top.
   - Each dumbbell travels 10 cm back, then 35 cm forward (`lat-path.png`, Top row).
   - Why QA missed it: the motion checks are speed, jump and acceleration only (`validate.ts:492-527`), the asymmetry check skips `.plane` (`:541-546`), and the form checks sample only the start and peak.
2. **Major, posture: shrug, then depression**, f10-28 and mirrored on the way down.
   - clavicle.elev goes 3.5° → 31.9° at f22 → −6.6° at the top. The traps bunch up halfway, then collapse.
   - Nothing bounds girdle elevation, and 32° is within the joint limits.
- No GLB or skin clips.

## standing-dumbbell-calf-raise

**Verdict: clean.**
- Checked:
  - 3-view full-rep strip;
  - hands, hands-back, hips, knees and feet zooms;
  - `--app` render;
  - CPU-skin vs parametric shapes, floor and capsules;
  - CPU-skin vs real GLBs (nothing inside).
- Heel rise is monotonic per phase, and the dumbbells are clear of the thighs.
- Naming only: the phase labels are swapped ("lower" is the heel rise). This doesn't show in the animation.

## hanging-knee-raise

**Verdict: the thighs pass into the trunk at the top.**

1. **Major, clip-body-body: thighs into the belly and chest**, f30-77 (held top f45-56).
   - Thigh skin is 8.7 cm inside the abdomen capsule and 3.0 cm inside the chest capsule (`hkr-top.png`, `hkr-zoom.png`).
   - Raw capsule pair thigh~abdomen overlaps 6.6 cm, and that pair is **not in** `selfCollisionPairs`.
   - The listed thighShaft~abdomen overlaps 3.7 cm, under its 4.0 cm tolerance (`body.ts:637-638`).
- The dip handles look like they cross the arms in the side view, but that is occlusion. They are at x ±0.275 and don't intersect.
- The GLB skin pass against the station mesh was still running at report time (large mesh); the parametric pass found no equipment clips.

## barbell-back-squat

**Verdict: acceptable, with one minor posture issue.**

1. **Minor, posture: wrists bent back 72° standing, 56° at the bottom.**
   - The spec seeds −70 (`barbell-back-squat.ts:33`), and the rig allows −85 (`body.ts:186`).
   - That passes both joint-limit and pinned checks, but it is past a comfortable loaded range.
- Checked and not reported: belly–thigh compression at the bottom (looks natural), bar on the traps (no skin penetration in the parametric pass), knees and feet.
- The GLB skin pass against the rack mesh was still running at report time; the parametric pass found no equipment clips.

## Framing

`app-a.png`, `app-b.png` and `app-c.png` (`--app` renders) frame every exercise acceptably. No framing defects.

---

## Validator gaps

Ranked by how many of the 16 defects each one explains.

### G1. No test on the visible, skinned mesh (9 defects)
- **Explains:**
  - push-up face, chest and fingers;
  - BRDL bar;
  - DB RDL heads;
  - curl heads;
  - hammer heads;
  - BSS dumbbell and toes.
- **Cause:** every collision test runs on 16 coarse capsules. The muscular mesh is 1.5-4.7 cm wider at the thighs and chest, the face sticks out past the head capsule, and fingers have no collider.
- **Proposal:** add a `validateSkin` pass that CPU-skins `lifter.bin` per frame with `SkinPose`, which `export-app.ts:398` already does headless.
  - Test vertices against:
    - the floor;
    - parametric parts (`signedDistance`);
    - GLB meshes (parity inside test plus nearest-triangle depth).
  - Label each vertex by its dominant bone. Allow about 0.5 cm in declared contact regions (palms on grips, soles and toes on supports, glutes on seats), warn above 0.5 cm and error above 1 cm elsewhere.
  - My scratch implementations `measure.ts` and `glbskin.ts` run in about 10-60 s per exercise. That needs a BVH, or a coarse voxel SDF per GLB, to fit in batch QA.

### G2. Spec goals and form checks measure capsules and anchors, not skin (8 defects, overlapping G1)
- **Examples:**
  - `barGap`;
  - `besideThigh`;
  - `dumbbellsClearOfBody` / `thighOuter`;
  - the unused `dumbbellsOffTrunk`;
  - `atSides`;
  - push-up `chestFront`.
- **Effect:** the solver lands props exactly on the capsule, which is inside the skin.
- **Proposal:** generate a per-collider "mesh margin" table from `lifter.bin`: the max skin distance past the capsule radius per segment and direction, at bind pose. Use it to offset all clearance goals and anchors, or add surface anchors (`thighOuterSkin`, `pecFront`, `chin`).
- Contact checks ("chest touches the floor") should take the minimum over the region's skin vertices.

### G3. The GLB validator is structurally blind (5 defects, overlapping G1)
- 5 axis samples per capsule and `cutoff = radius − allowance`:
  - hand-on-grip pairs can never flag (cutoff 1.5 cm vs the 1.5 cm depth gate);
  - pairs whose allowance ≥ radius − 3 mm are skipped (BSS toes, `glb-collision.ts:747-748`);
  - only every 3rd frame is checked.
- **Proposal:** compute signed penetration of the capsule surface into the mesh (closest point on the segment to the mesh, minus the radius), never skip a pair, and compare against the allowance afterwards. G1 replaces this for visible skin.

### G4. Incomplete, generous self-collision pair list (1 defect, HKR)
- `selfCollisionPairs` (`body.ts:611-649`) leaves out thigh~abdomen, and gives thighShaft~abdomen a 4 cm tolerance.
- **Proposal:** auto-generate every non-adjacent pair, with tolerances from the measured mesh margin (G2), or use the G1 skin-vs-capsule self test with a fold zone around shared joints.

### G5. No motion-shape or posture envelope (4 defects)
- **Explains:** lateral-raise path, lateral-raise shrug, BSS spine S-bend, squat wrist.
- The motion checks are only per-frame speed, jump and acceleration (`validate.ts:492-527`). The asymmetry check skips `.plane`.
- **Proposal:**
  - Per-phase monotonicity: max excursion of each primary DOF and each end effector against the phase's net direction. Warn above 8° or 5 cm, error above 20° or 10 cm.
  - A posture envelope with comfortable ranges separate from hard limits: spine bend and twist under 8° unless declared, clavicle.elev tied to arm elevation, loaded wrist extension under 60°, and so on.

### G6. Warnings never fail, and contact allowances are large (1 defect, BSS toes)
- The 2 cm foot allowance on the step deck turns a 2.5 cm capsule penetration into a 0.5 cm warning.
- **Proposal:** fail equipment-clip warnings on parts that aren't declared supports, and cap allowances at about 1 cm.

### G7. No setup checks (1 defect, BSS)
- Nothing checks support height against the movement, or area contacts (foot dorsum flat on the surface).
- **Proposal:** allow required contacts to declare an area (two or more anchors within 2 cm of the surface), and let the catalog declare a support-height band that a check enforces.
