# Audit: a-cable-tower (11 exercises)

**Totals: 42 defects.** By severity: 1 blocker, 17 major, 24 minor. By kind: 14 weird-motion, 9 clip-body-body, 6 posture, 4 clip-body-equipment, 2 clip-fingers, 2 floating, 2 wrong-setup, 1 mesh-artifact, 1 clip-cable, 1 framing. Every defect is in `a-cable-tower.json` with frames, evidence, and file:line reasons.

Today's gate: all 11 exercises pass with 0 errors and 0 GLB issues, and every form check passes. QA flags only 4 of the 42 defects directly, and only as warnings, which never fail the gate (`batch-qa.ts:92-95`):

- the rope-pushdown wrist jerk;
- the rope-pulldown twitch;
- the curl trunk clips;
- the bar-pulldown off-balance.

For 10 more, a form check that measures a nearby quantity passes.

## Method

- **QA and references.** Ran `batch-qa.ts --explain` (output in `/tmp/motion-inspect/audit-a-cable-tower/qa.txt`) and `exercise-brief.ts`, and checked the reference photos.
- **Renders**, all under `/tmp/motion-inspect/audit-a-cable-tower/`:
  - For every exercise: a full-rep strip (8 frames × Side/Angle/Front/Back) in `<slug>-strip.png`, and the app camera in `<slug>-app.png`.
  - Region zooms: `*-zoom.png`, `*-back.png`, `freehand-back.png`.
- **Measurement**, with scratch scripts in `/tmp/motion-inspect/audit-a-cable-tower/scripts/` and output in `measure/`:
  - `measure.ts` skins the 55,784-vertex MakeHuman mesh per frame, as `SkinPose` does, and runs four checks on it:
    - body-vs-body: signed depth along the nearest vertex's normal, per region pair;
    - body-vs-GLB: 3-ray parity inside-test through a BVH. I first checked that the GLB primitives are closed and outward-wound.
    - cable-vs-mesh;
    - equipment-in-body.
  - `curves.ts`: in-phase reversals of 1.5° or more, joint ranges, and pelvis and neck-base travel.
  - `series.ts`: per-frame angles and anchor positions.
  - `clear.ts`: prop-to-pulley clearance and cable length.
- **Calibration note.** Every exercise, including ones with the arms hanging still, shows the upper-arm mesh 3.4-5 cm "inside" the chest/abdomen at the armpit and lat. This is the mesh's rest-pose baseline, and I did not report it. Any mesh-level validator needs a per-region-pair baseline measured on the rest pose, not one tolerance. Likewise, rope strands sitting 1.9-2.8 cm inside the curled fingers are the grip itself and are not reported.

---

## cable-shoulder-external-rotation-with-arm-at-side

**Verdict: blocker.** The free hand's fingers are buried in the back, the left shoulder candy-wraps, and the free wrist is bent to 68°.

- **BLOCKER, clip-body-body** (f0-125, worst f112). The free left hand rests behind the lower back with its fingers sunk up to 5.0 cm into the trunk: 1682 finger vertices are inside the chest and 289 inside the abdomen. See `extrot-back.png` and `extrot-zoom.png`.
  - Why missed: the hand collider covers only the palm (`body.ts:268`), and fingers have no collider at all. The spec's `forearmOnLowerBack` (`…external-rotation….ts:87`) pins only the forearm and leaves `wrist_L` free.
- **MAJOR, mesh-artifact** (f0 and f112, the whole rep). The left shoulder, posed with plane -95° and twist 70°, shows a torn crease over the posterior deltoid and armpit (`extrot-back.png`). Nothing inspects skinning quality.
- **MINOR, posture.** The free wrist is flexed to 68° all rep. The wrist check reads `wrist_R` only (`:124-132`).
- **MINOR, weird-motion** (f10-31). The working elbow wobbles 87 → 85 → 87 → 82 → 85° inside the outward phase. It stays under the jump and acceleration limits, and nothing checks for reversals.

## single-arm-underhand-grip-cable-triceps-pushdown

**Verdict: major.** The idle hand is inside the thigh, and the head sways side to side.

- **MAJOR, clip-body-body** (f7-97). The idle left fingers sink 5.0 cm into the back of the thigh and glute (978 vertices); see `sapush-back.png` and `freehand-back.png`. The free arm is set only by soft lockAngles (`…pushdown.ts:162-167`).
- **MAJOR, weird-motion** (whole rep). `neck.bend` swings from +8.6° to -21.1° (30°), the neck base sways 8 cm and the pelvis 4 cm sideways, while only the forearm should move.
  - The spec locks `neck.flex` and `neck.twist` but not `neck.bend`.
  - The asymmetry check is skipped for unilateral sequences (`validate.ts:529`) and never looks at unsided DOFs.
- **MINOR, weird-motion** (f10-30). The wrist flaps -15 → +12 → -9°, and `shoulder_R.plane` wanders 49 → 78 → 60 → 95°.

## cable-shoulder-internal-rotation-with-arm-at-side

**Verdict: major.** The working shoulder is shrugged all rep and its deltoid is pushed into the neck.

- **MAJOR, posture** (whole rep). `clavicle_R.elev` sits at 20.6-32° (the limit is 35°) while the left side sits at -5°, so the shoulders are visibly uneven (`introt-zoom.png`). The spec has no shoulder-set goal or check, and nothing generic bounds a shrug.
- **MAJOR, clip-body-body** (f30-77). The right deltoid mesh is 4.2 cm into the neck and head. `selfCollisionPairs` has no upper-arm vs neck/head pair (`body.ts:611-649`).
- **MINOR, clip-body-body.** The free left fingers are 3.8 cm into the outer thigh (503 vertices).
- **MINOR, floating.** The left foot is sunk 0.5-0.7 cm and the right foot hovers 0.4-0.7 cm. Contact tolerance is ±1.2 cm (`validate.ts:54`, floor check at `:264`).
- **MINOR, weird-motion.** The neck base travels 3.1 cm sideways and 4.0 cm forward/back. The "still" check measures only tilt.

## cable-front-raise

**Verdict: major.** The shoulders are shrugged to the ears all rep and roll 45°. The arms push into the neck, and the trunk side-bends in a symmetric lift.

- **MAJOR, posture** (whole rep). `clavicle.elev` is about 32° on both sides, even hanging at f0 (`frontraise-zoom.png`, head row). The spec's single clavicle hint (`cable-front-raise.ts:203`, 10° at the top) is overridden by the solver.
- **MAJOR, weird-motion.** `clavicle.prot` goes from +21° (rounded forward) to -24° (pinched back) on every rep. `torso-still` measures only lean (`:87`).
- **MAJOR, clip-body-body** (f12-101). The upper arm and deltoid are 3.0 cm into the neck and head. There is no upper-arm vs neck/head pair.
- **MINOR, weird-motion.** In a two-arm lift the trunk side-bends (lumbar -2.3° and thoracic -2.6° at f11 and f102), and the neck base sways 3.4 cm sideways.
- **MINOR, clip-body-body.** At the bottom the fingers are 2.1 cm into the thighs (930 vertices).
- **MINOR, clip-body-equipment.** At the bottom the handle is 1.1-1.6 cm inside the thighs.
- **MINOR, clip-cable** (f9-105). The cable runs 0.5 cm through the left thigh mesh. The cable check needs more than 1.5 cm against a capsule (`validate.ts:339`).

## cable-rope-overhead-triceps-extension

**Verdict: major.** The head is tucked and tilted for the whole set, and the shoulder girdle bobs.

- **MAJOR, posture** (whole rep). `neck.flex` is 28-30° (chin to chest) and `neck.bend` 13-20° sideways in a symmetric lift. The spec explicitly allows a 0-30° tuck (`…overhead….ts:213`) and has no `neck.bend` goal. See `overhead-zoom.png` and the app view.
- **MAJOR, weird-motion.** `clavicle.prot` goes +21 → -24° and `clavicle.elev` -6.6 → 17.6° with every extension, while the upper arms are meant to stay fixed. The "Elbows stay high" check reads only the arm direction.
- **MINOR, clip-body-body.** At full flexion the forearm is 2.4 cm into its own upper arm. There is no forearm vs own upper-arm pair.
- **MINOR, framing.** At the top of the rep the face is hidden behind the arms in the app camera; this is a consequence of the tucked head.
- **Checked:** the cable clears the head by 2.4 cm.

## cable-rope-triceps-pushdown

**Verdict: major.** The shoulders roll forward 39° and the hands take a detour, yet the shoulders-set check passes.

- **MAJOR, weird-motion.** The scapulae protract from -25° to +14°, carrying the elbows 11 cm forward. The spec widened the allowed band to [-27, 16]° (`ROPE_SHOULDERS`, `cable-rope-triceps-pushdown.ts:31`), so the check reads 0.0° outside it.
- **MAJOR, weird-motion.** Shoulder twist goes 10 → 56 (f23) → 36° and abduction 9.7 → 16 → 3.8°. The hands converge to about 14 cm apart near the crotch, then flick out to 42 cm. QA reports only a jerky wrist warning at f14.
- **MINOR, clip-fingers** (f9-94). One rope strand runs 2.7 cm through the left palm instead of lying in the finger curl.

## cable-straight-bar-triceps-pushdown

**Verdict: major.** The head tips back 19° at every lockout. QA reports 0 warnings.

- **MAJOR, posture** (f24-72). `neck.flex` goes from +3.7° to -15.6°. There is no neck goal; the rope variant locks it (`cable-rope-triceps-pushdown.ts:186`).
- **MINOR, weird-motion.** `clavicle.prot` goes -12.4 → +6.6° (the elbows move 5 cm forward). Shoulder twist reverses 9 → 28 → 17° and pronation 80 → 62 → 73° at f20-21. The shoulders-set band check passes because the band is not an excursion limit.
- **MINOR, floating.** At lockout the heels are 0.7 cm under the floor and the toes 0.7 cm up.
- **MINOR, clip-body-equipment.** At lockout the bar is 0.9 cm inside the thighs.

## cable-bar-straight-arm-lat-pulldown

**Verdict: major.** The lifter stands too close to the tower: at the top the bar nearly touches the pulley.

- **MAJOR, wrong-setup** (f0, f120-137). The cable is 7 cm long and the bar sits 3.4 cm from the pulley rubber. The reference photos show a long cable with the lifter stepped back. No check looks at cable length or attachment clearance, and GLB cable checks skip segments under 0.22 m (`glb-collision.ts:777`).
- **MINOR, weird-motion.** Shoulder twist reverses 6 → 15 → 12.6°. The lifter balances 1.0 cm from the edge of the base of support at f13 (an off-balance warning only).

## cable-rope-straight-arm-lat-pulldown

**Verdict: major.** The same too-close setup as the bar version, plus a one-frame twitch.

- **MAJOR, wrong-setup** (f0, f128-136). The knot is 1.4 cm from the pulley rubber, with 5 cm of cable.
- **MINOR, weird-motion** (f28 and f85). There is a single-frame twitch: twist 10.2 → 9.0 → 11.3°, pronation 11.4 → 9.7 → 11.5°, grip x 23.2 → 22.5 → 23.2 cm. QA reports it only as jerky warnings, at 4218 and 3204°/s².

## cable-straight-bar-biceps-curl

**Verdict: minor.** Small trunk clips (warned, not failed), the bar and hands sink into the thighs, and the wrists roll.

- **MINOR, clip-body-body** (f10-93). The upper arm is 0.8 cm into the chest and the forearm 1.1 cm into the abdomen and pelvis. QA warns, but errors only above 2 cm (`validate.ts:193`).
- **MINOR, clip-body-equipment.** At the bottom the bar is 1.5 cm and the hands 1.4 cm into the thighs.
- **MINOR, weird-motion.** Pronation goes -73.6 → -60.9 (f18) → -81° and shoulder twist -16 → -27 → -7° within the lift.

## standing-cable-leg-curl

**Verdict: major.** The bracing fingers are inside the column, and the upper body sways while only the leg should move.

- **MAJOR, clip-fingers** (whole rep). The right fingers are 2.4 cm (703 vertices) and the left 1.8 cm (485 vertices) inside the tower upright. "Hands hold the station" passes because it measures only the palm anchor.
- **MAJOR, weird-motion.** The head tilts 6.5 → 15.8°, the neck base shifts 4.5 cm, and the pelvis rocks 3.5 cm forward/back. "Hips stay level" measures only height difference.
- **MINOR, posture.** The left wrist is bent back -46.5 → -72.6°. The elbows are asymmetric (69° left vs 94° right) for a symmetric brace. Asymmetry is skipped because the spec is unilateral (`validate.ts:529`).
- **MINOR, clip-body-body.** At 112° of knee flexion the calf is 2.7 cm into the hamstring, and the thighs press 3.4 cm into each other. There is no shank vs own-thigh pair, and thigh vs thigh gets a 3 cm tolerance (`body.ts:644`).
- **MINOR, clip-body-equipment.** The foot is 0.6 cm into the cuff pad and the pad edge 1.7 cm into the foot. A 3.5 cm `mat_pad` allowance applies (`glb-collision.ts:575`).

No equipment-vs-equipment clips, prop-vs-floor problems, or bars through the column were found in any of the 11 exercises. The app opening camera frames the working joints and the load in all 11; the one exception is the overhead extension's hidden face, noted above.

---

## Validator gaps (ranked by defects explained)

1. **No generic posture or girdle rules: 13 defects.** These are the shrugs (internal rotation and front raise), the scapula swings (front raise, overhead, rope and bar pushdowns), the neck tuck, tilt or extension (overhead and straight-bar pushdown), the bent free wrists (external rotation and leg curl), and the arm-into-neck clips and hidden face those cause. Today a shrug or neck bound exists only if the author wrote one, and authors widen the bands (`ROPE_SHOULDERS` [-27, 16], neck 0-30°).
   - **Proposal:** add a default `posture` pass in `validateMotion` covering every joint the spec did not opt out. Errors when:
     - clavicle.elev exceeds `clavicleRhythm(arm elev) + 10°` (`body.ts:503`);
     - clavicle.prot travels more than 15° over the rep;
     - |neck.flex| > 20° or |neck.bend| > 8°;
     - |wrist.flex| > 40°;
     - a held joint ends up within 3° of its limit.

   Specs list explicit exemptions (`posture: { allow: ["neck.flex"] }`), so a widened band becomes a visible, reviewed decision.
2. **No motion-quality rules beyond jump, acceleration and bilateral asymmetry: 11 defects.** These are wobbles and in-phase reversals (external-rotation elbow, rope-pushdown twist, bar-pushdown twist and pronation, curl wrist roll, pulldown twist), one-frame twitches (rope pulldown), and sway of parts that should be still (single-arm pushdown head, internal-rotation neck, leg curl head and pelvis, front-raise trunk side-bend). Asymmetry runs only for bilateral sequences and only on sided keys (`validate.ts:529-533`).
   - **Proposal**, three checks:
     - **In-phase reversal:** within each phase, a non-driven DOF reverses with prominence > 3°, or > 1.5° if the spec holds it.
     - **Stillness:** head, neck base and pelvis travel < 2 cm, and undriven trunk and neck DOFs change < 5°, unless the spec says the trunk moves.
     - **Single-frame spike:** a frame departs more than 1° from its neighbours' line.

   Unsided `*.bend` and `*.twist` must stay within ±1.5° in symmetric lifts.
3. **Fingers and thumb are not modelled: 6 defects.** These are the blocker (external-rotation fingers in the back), the free-hand fingers in thighs (single-arm pushdown, internal rotation, front raise), the fingers in the column (leg curl), and the rope through the palm. The hand capsule is the palm only (`body.ts:268`), and GLB checks use axis points with a 0.8 cm hand allowance.
   - **Proposal:** add finger-group and thumb capsules driven by the finger bones the viewer already poses. Pair them with the trunk and legs at zero tolerance, and with GLB parts using a signed test. Require every idle hand to have a declared surface contact (no free-floating hand placed by lockAngles).
4. **Capsules are thinner than the mesh, and GLB and cable distances are unsigned from capsule axes: 5 defects.** These are the bar or handle in the thighs (front raise, bar pushdown, curl), the cable through the thigh, and the cuff in the foot. See `glb-collision.ts:748` (skip at 3 mm), `:752` (warn at 1.5 cm), `:850` (error at 3 cm), `validate.ts:339` (cable needs 1.5 cm), and stride 3 (`:653`).
   - **Proposal:** add a mesh-level pass to batch-qa that skins vertices per frame and inside-tests them against the GLB BVH (signed), runs the cable against the mesh, and tests prop vertices in the body. My scratch `measure.ts` does this for a full rep in about 15 s; it is the method that found most of the defects above. Calibrate a per-region-pair baseline on the rest pose, so the 3.4-5 cm armpit/lat baseline is not flagged.
5. **Self-collision pairs are missing and thresholds are loose: 5 defects** (2 shared with gap 1). There is no upper-arm vs neck/head pair, no forearm vs own upper-arm pair, and no shank vs own-thigh pair. thigh vs thigh gets 3 cm of tolerance (`body.ts:644`), and errors fire only 2 cm beyond tolerance (`validate.ts:193`).
   - **Proposal:** add these pairs:
     - `upperarm_*` vs neck and head;
     - forearm vs own upper arm;
     - shank vs own thigh;

   Give each a squash tolerance measured on the mesh, and drop the error margin to 1 cm for hand and forearm pairs.
6. **Warnings never fail the gate: 4 defects** (rope-pushdown wrist jerk, rope-pulldown twitch, curl trunk clips, bar-pulldown off-balance).
   - **Proposal:** fail when working joints are jerky or there is self-collision on any frame, or require a per-warning `acknowledge` entry in the spec with a reason. Promote off-balance under 2 cm to an error.
7. **No setup or geometry checks: 2 defects** (both straight-arm pulldowns are jammed against the pulley). The cable checks verify only the attachment point and eye direction, and GLB cable checks skip segments under 0.22 m (`glb-collision.ts:777`).
   - **Proposal:** add a setup check that runs every frame:
     - the cable is at least 25 cm long;
     - the attachment is at least 10 cm clear of the pulley housing;
     - the cable stays inside the pulley's guide cone;
     - the stack moves monotonically with the hands.
8. **Foot-contact tolerances are ±1.2 cm: 2 defects** (internal-rotation tilt and hover, bar-pushdown heel/toe rock). See `validate.ts:54` and `:264`.
   - **Proposal:** use ±3 mm for planted feet, and a heel-ball-toe spread under 5 mm.
9. **No skinning-quality check: 1 defect** (external-rotation candy-wrap).
   - **Proposal:** per frame, flag triangle clusters whose area falls below 30% of rest or whose normal flips. Add coupled shoulder plane × twist limits.

Friction seen along the way: `batch-qa.ts` shells out to `rsvg-convert` for the mosaic (`:116`). It is missing on this machine, so every slug prints CRASH after its validation lines and the run exits 1 even when everything passes. The mosaic step should be optional, or should fail with a clear message before validation starts.
