# Audit: c-lever-pin-machines (11 exercises)

28 defects: 0 blocker, 13 major, 15 minor. By kind:
- weird-motion: 9
- clip-body-equipment: 7
- posture: 6
- clip-fingers: 3
- clip-equipment-equipment: 2
- wrong-setup: 1

Ten of eleven reps have at least one major or minor defect. Only `pec-deck-fly` is clean. Today's gate passes all eleven, with err=0, glb=0 and every form check passing. Machine-readable list: `c-lever-pin-machines.json` (same directory).

## Method

All renders and scratch scripts are in `/tmp/motion-inspect/audit-c-lever-pin-machines/`.

For every exercise I ran four things:
- `batch-qa --explain`, saved as `qa-<slug>.txt`.
- The catalog brief and reference photos, saved as `briefs/`, `ref-<slug>.png` and `refs-*.png`. There are no photos for the chest press.
- An 8-frame full-rep strip from Side, Angle and Front, saved as `<slug>-views.png`.
- Zoom strips:
  - `<slug>-zoomA.png`: Back view, plus hands, hands-back, torso and torso-side.
  - `<slug>-zoomB.png`: Top view, plus torso-back, head, hips-side and feet.
  - The `--app` framing, saved as `<slug>-app.png`.
  - Frame-picked detail renders, saved as `d-*.png`, where something looked off.

`scripts/measure.ts` skins the real MakeHuman lifter (`SkinPose`) on every frame and measures four things. Results are in `m-<slug>.txt`.
- **Skinned vertices inside each GLB primitive.** A 3-axis ray-parity vote decides inside or outside. Depth is the distance to the closest triangle. This measures the drawn mesh, not the capsules.
- **Body versus body.** For each vertex, the nearest vertex of another region is found and a normal-sign test decides whether it is behind that skin.
- **GLB driven nodes versus other primitives.**
- **Motion.** Joint back-travel within each moving phase (more than 1.5 degrees against the phase's net direction), and the range of anchors that should stay still.

`scripts/forearm-width.ts` measures the skinned forearm cross-section, used to rule out a collapse on the dip.

Two classes of hit appear in every file and are not reported as defects:
- **Upper arm versus head, 1-4 cm.** `scripts/probe-head.ts` showed these are shoulder and trapezius skin-fold vertices near the neck, about 20 cm from the mouth. Nothing is visible in any head zoom.
- **Thighs and pelvis 1.2-2.5 cm into the seat pad.** Plausible flesh compression on a padded seat, and not visible.

Equipment-vs-equipment overlaps that are assembly by design are also excluded: seat post in its sleeve, stack guide rod through the stack, and lever axles inside the pivot housing (row 3.1 cm, chest press 2.4 cm). None is visible in any render.

---

## pec-deck-fly
**Verdict: clean.**

What I checked:
- A 5-view full-rep strip (`pec-deck-fly-strip.png`) and the A/B zoom strips (hands, hands-back, torso, torso-side, torso-back, head, hips-side, feet, Back, Top).
- The app framing.

Measurements (`measure.ts pec-deck-fly`):
- Upper trunk 1.9 cm into the back pad, within tissue and not visible.
- The arm accent sits 0.7 cm in the frame at the pivot, not visible.
- Trunk, pelvis, head and heels are perfectly still (0.0-0.1 cm range).
- Wrist flex back-travel is 3.3 degrees and clavicle.elev bobs 3.6 degrees. Both are below anything a viewer can see.

QA: no warnings.

## neutral-grip-machine-rear-delt-fly
**Verdict: 1 major, 2 minor.** The lifter is seated too far forward, so the torso goes through the chest pad.

- **major, clip-body-equipment, f0-125.** The belly is 4.0 cm into the chest pad and the lower chest 3.6 cm. The pad edge visibly cuts across the abdomen (`rdf-detail.png`, hips-side).
  - QA reports this only as a WRN equipment-clip "Abdomen 1.1 cm", under-reported four times because the capsule is thinner than the skinned mesh.
  - The GLB pass is silent: it allows 3.5 cm on pads plus a 1.5 cm warn margin (`glb-collision.ts:575, 752`).
- **minor, clip-body-equipment, f0-125.** Both inner thighs are 1.6 cm into the steel pad post between the knees (`d-rdf-legs.png`). The thigh capsule is narrower than the mesh.
- **minor, wrong-setup.** The lifter perches on the front edge of the seat with the seat empty behind them. The photos show the pelvis centred (`rdf-detail.png` against `ref-…png`). Seen in renders; I did not quantify it. Nothing checks where on the seat the pelvis sits.

## chest-supported-overhand-grip-t-bar-row
**Verdict: 2 major, 1 minor.**

- **major, clip-body-equipment, f0-135.**
  - The chin rests on the pad top and sinks 1.0 cm into it. The pad top is 4.5 cm above the collarbones (`d-tbar-head.png`, `d-tbar-dark.png`).
  - The upper trunk is 3.5 cm into the pad, and the upper arms 2.2 cm into its sides at the bottom.
  - The GLB pass needs more than 5 cm on a pad to warn.
- **major, posture, f0-135.** A shrug held for the whole rep: clavicle.elev 31.6-31.7 degrees against a 35 degree max.
  - The pinned check needs a joint within 1.5 degrees of its limit (`validate.ts:50`).
  - The spec checks clavicle.prot only.
- **minor, weird-motion.** shoulder.elev reverses within the pull (69, 34, then 40 degrees).

QA warns "Rear delts barely work (12%)". That is consistent with the arm path the solver chose, but I could not separate it into a visual defect.

The white patches on the back are muscle tint. I confirmed this on a dark stage; it is not a mesh defect.

## neutral-grip-plate-loaded-machine-row
**Verdict: 2 major, 2 minor.**

- **major, posture, f20-100.** A hard shrug at the finish: clavicle.elev goes from -7 to 33 degrees, 2.5 degrees from max. The shoulders ride up to the ears (`d-row-arms.png`, Side f20/f35). The catalog asks for the shoulder blades squeezed together.
- **major, weird-motion.**
  - clavicle.prot reverses by 15 degrees within the pull (10, -18, then -9 degrees): the blades retract, then slide forward again.
  - The wrists wobble: dev back-travel 14.5 degrees, flex 8.6 degrees.
- **minor, posture, f0-15.** At the reach the arm is candy-wrapped: shoulder.twist -70 degrees against forearm.pron +72 degrees, with the elbow crease up and the elbows flared (`d-row-arms.png`, hands f0/f10). The catalog wants the elbows tucked with this grip.
- **minor, clip-body-equipment, f0-135.** Both thighs are 2.2 cm into the steel upright at the knee (`d-row-legs.png`).

## pin-loaded-machine-chest-press
**Verdict: 2 major, 1 minor.**

- **major, posture.** wrist.dev is -27.5 degrees at the start (the limit is -30), swinging to +6 at lockout. The wrists-straight check passes because it reads flex only (`pin-loaded-machine-chest-press.ts:84-88`).
- **major, weird-motion.** The elbows drop and then rise mid-press: shoulder.elev goes 63, 53, then 74 degrees, and twist reverses by 17.7 degrees.
- **minor, clip-fingers.**
  - The hands slide 5 cm along the handles (grip centre +1.0 cm at the start, -4.0 cm at the peak) into the rubber end caps, with the fingers 0.6 cm inside the rubber.
  - The left thumb is 1.6 cm in the grip at f0.
  - `validate.ts:378-379` checks overhang past the handle end only, and the fingers have no colliders.

## neutral-grip-pin-loaded-machine-shoulder-press
**Verdict: 1 major, 1 minor.**

- **major, weird-motion.** The elbows swing out from in front of the body to the sides mid-press: shoulder.plane goes from 2 to 55 degrees, making a W shape in Front f16-f24 (`d-nsp-hands.png`). The catalog says to keep the elbows stacked under the handles and tucked. In the same phase:
  - shoulder twist reverses by 29 degrees;
  - wrist flex reverses by 28 degrees;
  - wrist dev swings from -19 to +17 degrees;
  - pronation back-travels 11 degrees.

  QA's forearm muscle-mismatch warning is a symptom of this.
- **minor, clip-body-equipment.** At the bottom the upper arms are 1.9 cm into the back pad and the trunk 2.8 cm.

The handles seem to pass close to the face in some angles, but I measured no head contact. Not a defect.

## plate-loaded-machine-shoulder-press
**Verdict: 2 major, 1 minor.**

- **major, weird-motion.** Arm roll and wrist wobble, the same pattern as the neutral press: twist back-travel 28.6 degrees, wrist.dev 25.6, pronation 14.5, wrist.flex 13.8.
- **major, weird-motion.** The head nods: neck.flex goes from 3.5 to 14.8 degrees and back within a phase, and the head touches the pad (0.9 cm in at f18-24 and f87-93).
- **minor, clip-body-equipment.** At the bottom the upper arms are 2.8 cm into the back pad and the trunk 3.7 cm.

## seated-plate-loaded-machine-incline-press
**Verdict: 1 major, 1 minor.**

- **major, posture.** wrist.dev is -26.5 degrees at the bottom, swinging to +10. The wrists-straight check reads flex only (`seated-plate-loaded-machine-incline-press.ts:127-131`). QA's forearm (70%) and biceps (45%) mismatch warnings line up with it.
- **minor, clip-body-equipment.** The upper arms are 1.9 cm into the back pad at the bottom.

I measured no head-vs-lever contact. The white forearms are muscle tint.

## seated-plate-loaded-machine-triceps-dip
**Verdict: 2 major, 1 minor.**

- **major, posture, f0-12 and f110-125.** At the top the elbows are flared wide and hoisted to shoulder height behind the trunk (shoulder flex -50, elev 53 degrees).
  - The forearms lie along the top of the lever beam (`d-dip-f0.png`, Side and Top).
  - The wrists sit at -27 degrees ulnar deviation.
  - The catalog says to keep the elbows behind the handles and tucked, and not to force them back.
  - From the front the forearm reads as a thin ribbon. `forearm-width.ts` shows the mesh cross-section is normal (6.1-7.4 cm): it is the forearm seen end-on behind the beam, not a skin collapse.
- **major, weird-motion.** The arm path detours: shoulder.plane back-travels 13.8 degrees and shoulder.flex 10.8 degrees. Forearm pronation reverses by 35 degrees (-56, -29, -34, then -72), and twist climbs from 0 to 71 degrees.
- **minor, clip-fingers.** Thumb 1.2 cm and fingers 1.0 cm into the handles for the whole rep.

QA also warns contact-slides on the back pad (1.5 cm) and forearms 78% (frames 8, the bad start pose).

## plate-loaded-machine-preacher-curl
**Verdict: 2 minor.**

- **minor, clip-equipment-equipment.** The plate is 2.4 cm inside the frame upright for the whole rep, visible from Top and Front (`d-preacher-plate.png`).
- **minor, clip-equipment-equipment.** At the bottom stop the lever chrome is 1.5 cm inside the frame (f0-9, f99-117). Measured only.

QA warns contact-slides of 1.6 cm on both upper arms, which reads as acceptable.

Two things that look wrong are not defects:
- The upper arms looking "hidden" in the pad is white biceps tint against the white pad. The measured depth is 1.1 cm.
- At the peak the bar passes in front of the mouth with no contact.

## machine-crunch-with-overhead-handles
**Verdict: 3 minor.**

- **minor, weird-motion.** At the start the arms dip and come back (shoulder.elev 72, 63, then 69 degrees). The thoracic spine extends 4 degrees before it flexes.
- **minor, weird-motion.** The pelvis skids 2.9 cm along the seat during each crunch. QA warns contact-slides, but only as a warning.
- **minor, clip-fingers.** Fingers 1.0 cm into the grips.

The lever crossing the lap at the bottom (f47/f63) is in front of the body. I measured no body contact.

---

## Validator gaps (ranked by defects explained)

Leads from the brief, checked against this group:

- **Confirmed:** capsule thinner than the mesh; pad allowance; no GLB-vs-GLB check; no reversal, still-part or posture checks; fingers without colliders; authors only ever saw stills.
- **Refuted as a cause here:** the 3-frame stride. Every defect spans at least 6 frames, so a stride of 3 would still catch it.
- **Not a cause here:** the `cutoff <= 3 mm` skip at `glb-collision.ts:748`. It matters only for thin limbs on pads, and those defects are already explained by gap 2.

**1. No check on how motion unfolds within a phase: 8 defects.**
Affected: t-bar elev; row prot and wrist; chest press elbows; neutral shoulder press arm roll; plate shoulder press arm roll; plate shoulder press head nod; dip arm path; crunch start.
- `validate.ts:480-560` checks only per-frame jump (9 degrees), speed (260 degrees/s), acceleration and left/right asymmetry. A smooth 10-35 degree reversal, or a 10 degree head nod, passes all of them.
- The root cause in the generator: each of the 33 knots is solved independently and then Catmull-Rom interpolated, so solver drift between neighbouring knots becomes wobble.

*Proposal:*
- (a) **Monotonicity check.** For every major joint in each moving phase, compute back-travel against the phase's net direction. Warn above max(3 degrees, 15% of the net travel) and error above 25%.
- (b) **Still-parts check.** Joints the spec doesn't drive (neck, lumbar, hips and knees on seated machines) warn when their range exceeds 5 degrees.
- (c) **Fix at the source.** Seed each knot's solve from its neighbour and add an inter-knot smoothness term.

`measure.ts` (the reversal block) is a working prototype of (a) and (b).

**2. Collision is measured on capsules, and pad allowance applies to every region: 7 defects.**
Affected: rear-delt fly belly and thighs; t-bar head on pad; row thighs; upper arms into back pads on both shoulder presses and the incline press.
- The capsules are thinner than the skinned muscular mesh: the abdomen reads 1.1 cm when the skin is 4.0 cm in.
- `glb-collision.ts:575` gives any body region a 3.5 cm allowance on `mat_pad`. `:752` needs another 1.5 cm to warn and `:850` 3 cm to error, measured as unsigned distance from capsule-axis samples (`:527`). So up to 5 cm of pad sink, and any mesh-only penetration of steel, is silent.

*Proposal:*
- Add a skinned-mesh-vs-GLB pass: skin the lifter per frame and test vertex-in-primitive by ray parity. Report signed depth per body region, with allowances by material and region:
  - about 1.5 cm on a pad, and only for regions with a declared contact on it;
  - 0.5 cm for other soft contact;
  - 0 for rigid materials and for the head or face.
- Warn above 1 cm and error above 2.5 cm.
- `measure.ts` runs this in about 1.5 min per rep on a CPU with a 2 cm binned triangle grid. Precomputing a per-primitive voxel occupancy grid would make it fast enough for the gate.

**3. No generic posture rules: 6 defects.**
Affected: t-bar shrug; row shrug; row twisted arm; chest press wrist deviation; incline wrist deviation; dip elbows flared behind.
Wrist deviation also contributes to both shoulder presses.
- Form checks are per spec and read wrist.flex only: `pin-loaded-machine-chest-press.ts:84-88`, `_machine-shoulder-press.ts:121`, `seated-plate-loaded-machine-incline-press.ts:127-131`, `_arms.ts:56-69`.
- Shrug, twist and elbow flare are unchecked unless a spec adds a check.
- The pinned-joint safety net (`validate.ts:50-52, 459-460`) needs a joint within 1.5 degrees of its limit for 40% of the rep. The joints here sit 2.5-3.3 degrees from the limit.

*Proposal:* a default posture rule set run for every exercise, with per-spec opt-outs (for example, a shrug exercise turns off the shrug rule):
- clavicle.elev above 20 degrees;
- |wrist.dev| above 20 degrees;
- |shoulder.twist| and |forearm.pron| both above 45 degrees with opposite signs;
- neck.flex outside -15..25 degrees;
- elbow lateral offset above 12 cm where the spec declares a tucked grip.

Warn on each, and error when it is held for more than 60% of the rep. Also make the shared wrist check use max(|flex|, |dev|), and widen the pinned margin to 3 degrees.

**4. Fingers and thumb have no colliders, and grasp slide is untracked: 3 defects.**
Affected: chest press, dip, crunch.
- `body.ts` colliders (about lines 225-277) stop at the hand.
- The grip block (`validate.ts:378-379`) flags overhang only. A hand sliding 5 cm along a handle is invisible to it.

*Proposal:*
- Include finger and thumb bones in the skinned-mesh pass from gap 2, with a 0.5 cm allowance on grips.
- Add a grasp-slide check: the range of the "along" coordinate over the rep stays under 1.5 cm unless the spec declares a sliding grip.

**5. No equipment-vs-equipment check: 2 defects.**
Affected: preacher plate in the upright; preacher lever in the frame at the bottom stop.
- `validateGlbMotion` tests body capsules only.
- `validate.ts:249, 266` covers props against shapes and the floor, but not GLB nodes or plates loaded on a machine horn.

*Proposal:* a GLB-vs-GLB pass for driven nodes and loaded plates against static parts (vertex-in-primitive), with a per-machine allow-list for intended overlaps (axle in housing, guide rod in stack, seat post in sleeve). Error above 1 cm.

**6. Warnings never fail the gate: 1 defect directly.**
Affected: the crunch pelvis skid, QA's 2.9 cm contact-slides warning. Also the rear-delt "Abdomen 1.1 cm" clip.
- Of the 10 warnings QA printed for this group, 6 point at a real defect listed above: crunch slide, rear-delt abdomen, and the forearm or biceps mismatches on the neutral shoulder press, dip and incline press.
- `batch-qa.ts:95` passes on `errors.length === 0`.

*Proposal:*
- contact-slides on seat and back-pad contacts becomes an error past 2.5 cm.
- equipment-clip on a declared pad contact becomes an error past 1 cm.
- Print a per-batch count of warnings so they stop being ignored.

**7. Seat placement is not checked: 1 defect.**
Affected: rear-delt fly perched on the seat edge.
- The required seat contact (`validate.ts:448`) checks only the gap.

*Proposal:* require the pelvisBottom anchor's projection inside the central 60% of the seat pad's footprint.

**Process gap (no code location).** Authors saw three stills plus hand and foot close-ups. Every major defect above is a mid-rep or whole-rep issue that the new `--strip` plus `--zoom` renders show immediately, and that one of the motion or mesh checks would catch. Making a strip render part of the authoring loop (AUTHORING.md) would catch the rest.

**Tooling friction.** `batch-qa.ts:116` exits 1 for every slug when `rsvg-convert` is missing, because the mosaic step crashes after validation has already printed. The validation output is complete, but the exit code is wrong. Make the mosaic best-effort, or check for the binary at startup.
