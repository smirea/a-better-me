# Audit: b-dual-cable-pulldown-row

Read-only audit of 10 exercises. All renders, scripts and measurement dumps are under `/tmp/motion-inspect/audit-b-dual-cable-pulldown-row/`:

- `<slug>-views.png`: Side, Angle, Front and Back, each an 8-frame strip of the full rep.
- `<slug>-zoom.png`: hands, torso, torso-side, head, hips-side and feet.
- `<slug>-app.png`: the app camera.
- Extra renders: `cfp-strip.png`, `rdf-detail.png`, `rdf-closeups.png`, `overhand-grip-cable-lat-pulldown-detail.png`, `neutral-grip-cable-row-detail.png`.
- `scripts/` holds the measurement scripts. Their dumps are in `m/<slug>.txt`, and the batch-qa output is in `qa.txt`.

**Totals: 16 defects, none of them flagged by QA today.**

- By severity: 1 blocker, 8 major, 7 minor.
- By kind: 12 weird-motion, 4 posture.

No body-equipment, cable or finger clips were found in this group.

## QA today

Every slug in the group passes: `err=0`, `glb=0`, and all form checks pass. The warnings it does print:

- **horizontal-cable-fly:** biceps muscle-mismatch.
- **overhand-grip-cable-rear-delt-fly:** four asymmetry warnings (clavicle elevation 3°, shoulder elevation and flexion 8°, twist 4°) at frames 0-17 and 94-125. They are legitimate: the arms cross in an X at the end of the rep.
- **kneeling-cable-crunch:** muscle-mismatch for lats, biceps and hip flexors.
- **overhand-grip-cable-lat-pulldown:** hand clips the bar by 1.0 cm (frames 0-137), plus a triceps mismatch.
- **underhand and wide pulldowns:** hand clips the bar by 0.9-1.0 cm.
  - None of these bar clips is visible in the hand zooms.

Tooling: `scripts/batch-qa.ts` prints `CRASH <slug>: ShellError` (batch-qa.ts:116) for every slug and exits 1, because `rsvg-convert` is not installed on this machine. Validation runs before the 2D mosaic step, so the results above are complete. The crash still makes every run look failed.

---

## cable-face-pull

**Verdict: 2 defects (1 major, 1 minor).**

1. **Major · weird-motion · frames 9-108, worst 36-72: the lifter leans into the cable on every pull.**
   - The trunk goes from 3.4° back to 12° forward (sacrum→traps). Hip flexion goes from 3° to 25°, the root slides 6 cm, and the head travels 14 cm toward the pulley, then all of it reverses. The cue says "proud chest / chest up".
   - Evidence: `cfp-strip.png` Side row, f0 against f47/f63; `posture.ts`; `m/cable-face-pull.txt`.
   - QA passes it as "torso 8° from upright": the check measures only the thoracic segment's tilt, in either direction (cable-face-pull.ts:177-179, goal at :274). The spec has no `steady`.
2. **Minor · weird-motion · within each phase: the shoulders shrug up and back down mid-pull.**
   - clavicle.elev goes -6.6° → +23.7° → -7.3°, a 31.8° reversal inside one phase. Scapulohumeral rhythm accounts for about 16° at the arm's elevation.

Checked and fine: cable clearance (the rope passes the face by 3 cm or more), the hands on the rope, the feet stay planted.

## low-pulley-cable-face-pull

**Verdict: 2 defects (1 major, 1 minor).**

1. **Major · weird-motion · frames 9-108: the same lean toward the cable as the high-pulley version.**
   - Hip flexion goes from 2.7° to 24.5°, the root moves 6.2 cm and the head travels 14.3 cm.
   - The goal structure is the same (low-pulley-cable-face-pull.ts:278).
2. **Minor · weird-motion: the shoulders shrug mid-pull.**
   - clavicle.elev goes -7° → +32° → -7°, a 38.5° reversal within one phase.

Checked and fine: the cables clear the forearms and thighs (rope from the 0.95 m pulley), grip, feet.

## low-pulley-dual-cable-biceps-curl

**Verdict: 2 defects (1 blocker, 1 major).**

1. **Blocker · weird-motion · frames 0-24 and 80-118: the head rolls about 21° toward the left shoulder at the bottom of every rep.**
   - At the top it straightens to 3-5° (neck.bend 21.7° → 5.5°). It is plain in the app's opening frame (`-app.png` f0) and in the torso zoom at f0.
   - Cause: the spec locks only neck.flex and neck.twist (:236-237), and the symmetry check never looks at midline DOFs.
2. **Major · posture · all frames: the lifter stands corkscrewed.**
   - The pelvis is turned 26-34°, and the thorax twists back 29.8° (85% of its range) to square the chest.
   - On top of that, the pelvis yaw sways 8° per rep, the hip rotations change 8° and lumbar.twist reverses 5.5° within each phase.
   - The spec bounds only lumbar.twist (:235). The staggered stance removes the legs from the symmetry check (validate.ts:534), and the pinned check needs a joint within 1.5° of its limit.

Checked and fine: elbows stay pinned at the sides, cables clear the thighs, both grips stay on their handles.

## horizontal-cable-fly

**Verdict: clean.** What was checked:

- The 4-view full-rep strip.
- Zooms of the hands, torso, torso-side, head and feet, plus the app camera.
- Cable-to-body clearance, measured above 3 cm at every frame. The cable lines drawn across the chest in the Front view sit in front of the body, not through it.
- Neutral clavicle elevation (about 5°), symmetric arcs, the feet stay planted.

## overhand-grip-cable-rear-delt-fly

**Verdict: 1 defect (major).**

1. **Major · posture · all frames: the shoulders stay shrugged almost to their limit.**
   - clavicle.elev is 28.6-31.7° (limit 35°) with the arms at about 91°, where rhythm gives about 13°.
   - At the start the head looks sunk between the shoulders (`rdf-closeups.png` start, app f0).
   - The spec's hint of 10° (:216) only seeds the solve, and nothing constrains elevation.

Checked and fine:

- The cables crossing the chest clear it by 28 cm or more; they only look like clips in the 2D render.
- The X-crossed arms at the start are intended, so the asymmetry warnings are justified.
- Hands, feet.

## kneeling-cable-crunch

**Verdict: 1 defect (major).**

1. **Major · weird-motion · frames 9-45 and 72-108: the buttocks sit back toward the heels as the spine curls.**
   - The sacrum moves 7.5 cm backward and the root 5.3 cm. The catalog says "avoid sitting your buttocks back".
   - The "hips stay still" check measures only the hip-flexion span (6° against an 8° limit, :126-128).
   - The pelvis band at :235 allows -8..+4 cm, and the `steady` at :240-242 is a soft term.

Facing the station is deliberate and matches the catalog photos (:22-23), so it is not a defect.

Checked and fine: the rope stays at the head, knees and shins stay planted, no clip between the forearms and the head.

## overhand-grip-cable-lat-pulldown

**Verdict: 2 defects (both minor).**

1. **Minor · weird-motion: the wrists swing within each pull.**
   - wrist.flex goes -33° → -8° → -43° (25.6° reversal), and deviation reverses by 22.6°.
2. **Minor · weird-motion: the hands slide 1.6 cm along the bar each rep** (24.5 to 26.1 cm from centre).

The 1.0 cm hand-bar clip QA warns about is not visible in the hand zooms.

Checked and fine: thighs under the pads, seat contact, no head-bar collision at the top, symmetric pull.

## underhand-grip-cable-lat-pulldown

**Verdict: 2 defects (both major).**

1. **Major · weird-motion · frames 6-36 and 78-114: the wrists flap on every pull.**
   - wrist.flex goes from -12° at the top to -58° mid-pull and then to +7° at the bottom, a 47° reversal inside each phase.
2. **Major · weird-motion / wrong-setup · all frames: the hands slide and sit too close together.**
   - They slide 4.3 cm along the bar each rep (13.8 to 18.2 cm from centre).
   - The spec asks for 22 cm (:40), "just outside the shoulder joints", but the hands sit inside the shoulder joints (shoulderTop is at ±17 cm).
   - Cause: the `at` goal in holdGrasp is soft (grasp.ts:294), and no check compares the hand with it.

Raw chest-upperarm capsule overlap is 3.8 cm against a 3.5 cm tolerance. It passes silently and is not visible, so it is not reported.

Checked and fine: thigh pads, seat, bar path, symmetry.

## wide-grip-cable-lat-pulldown

**Verdict: 2 defects (both minor).**

1. **Minor · weird-motion: the wrists swing within each pull.**
   - wrist.flex goes -33° → -13° → -44° (20.3° reversal), and deviation reverses by 19.6°.
2. **Minor · weird-motion: the hands slide 2.6 cm along the bar each rep.**

Checked and fine: grip width matches the spec (about 31 cm), thigh pads, seat, no clip at the top.

## neutral-grip-cable-row

**Verdict: 2 defects (1 major, 1 minor).**

1. **Major · posture · all frames: the lifter rows with the shoulders shrugged.**
   - clavicle.elev is 28-32° while the arms never pass 49° elevation, where rhythm gives 0-4°.
   - The head looks sunk between the traps (app camera, head zoom). Compare the fly at 5°.
   - The hints set 4° and 0° (:229, :241), but only clavicle.prot is constrained (:294, :299).
2. **Minor · posture: the wrists stay bent back and twist sideways on every pull.**
   - Extension is 37-42° throughout, and deviation swings from +16° to -26° (43°).

The pelvis only looks like it floats above the seat; measured, the pelvis capsule sits on the seat pad (pad top y 0.44, pelvis bottom 0.434-0.437).

Raw chest-upperarm overlap is 3.7 cm against 3.5 cm and is not visible.

Checked and fine: feet on the platform, handle path, cable clearance.

---

## Validator gaps (ranked by defects explained)

### A. No check for a DOF reversing within a phase or a body part that should stay still: explains 10 defects

Explains:

- the face-pull leans ×2 and shoulder shrugs ×2
- the curl head roll and pelvis sway
- the pulldown wrist flaps ×3
- the crunch hip drift

validateMotion checks only jump, speed and acceleration (validate.ts:492-527). Every one of these moves smoothly, at 1-4°/frame.

**Proposal: add a `motion-reversal` warning.**

- For each lower or raise phase and each DOF, measure the largest excursion against the phase's net direction. Flag it when it exceeds max(8°, 25% of that DOF's range in the phase), or 3 cm for root or pelvis translation.
- Separately, use the catalog's joint actions as a whitelist. A DOF group not listed (hips, trunk, neck, wrists) must stay within 8° and 3 cm across the rep.

`scripts/measure.ts` §3 in the scratch folder is a working prototype of the reversal half, and it found every case above.

### B. No neutral-posture check: explains 9 defects

Explains:

- the rear-delt and row shrugs
- the face-pull mid-pull shrugs
- the curl head roll and trunk twist
- the row wrists
- the end-of-pull wrist extension on the pulldowns (43-58°)

The only posture-related check, pinned (validate.ts:50, 172, 459-466), fires only within 1.5° of a limit. Least effort parks joints 3-5° short of their limits.

**Proposal: add a `posture` check with per-joint neutral bands, each relaxed when the catalog's joint actions list that motion.**

- clavicle.elev within clavicleRhythm(shoulder elevation) ±12° (body.ts:503)
- wrist.flex within ±25° and deviation within ±15° for pulling and curling grips
- neck.bend and twist within ±8°
- trunk twist and lateral bend within ±10° for bilateral lifts

Also widen the pinned rule to "held beyond 75% of the range for more than 40% of the rep".

### C. Grasp slide along the handle and distance from the requested `at` are unchecked: explains 3 defects

Explains the hand slides on the underhand, wide and overhand pulldowns, plus the underhand grip being too narrow.

The grip checks cover only off-axis distance, overhang past the handle's ends, roll and twist (validate.ts:352-409). holdGrasp's `at` term is soft (grasp.ts:294).

**Proposal:**

- Apply the existing 1.2 cm contact-slide limit (validate.ts:71) to each grasp's position along the handle axis.
- Warn when the mean along-axis position is more than 2 cm from the grasp's `at`.
- Consider making `at` stiff for rigid bars.

### D. Form checks measure a proxy, and `steady` is soft: explains 3 defects

Explains the face-pull leans ×2 and the crunch hip drift.

- The face-pull's "chest up" bounds an unsigned thoracic tilt, not hip hinge or a forward lean.
- The crunch's "hips still" bounds only the hip angle, not pelvis translation.
- `steady` (STEADY_WEIGHT 40, exercise.ts:367) loses to least effort.

**Proposal:**

- Give the form-check helpers signed, world-frame measures: pelvis translation, trunk pitch relative to the start pose, head travel.
- Add a lint that a check named after a cue ("hips still", "chest up") measures that quantity.
- Make `steady` a hard band, or check its result in validateMotion: a `steady` part drifting more than 3 cm or 8° is an error.

### E. Tooling: batch-qa needs rsvg-convert

Every run reports CRASH and exits 1 because `rsvg-convert` is missing (batch-qa.ts:116).

**Proposal:** do one of the following:

- check for it at startup and fail with an install hint (`brew install librsvg`)
- render the 2D mosaic through the existing three/canvas path instead

### Leads with no visible defect

- Raw chest-upperarm overlaps of 3.7-3.8 cm (row, underhand pulldown) exceed the 3.5 cm pair tolerance (body.ts:611-649) but stay inside the +0.4 cm warning slack, so they pass silently. Nothing shows in the renders.
- Hand-bar clips of 0.9-1.0 cm on all three pulldowns are QA warnings with nothing visible. The bar's GLB radius and the hand capsule's padding may be the cause, not the pose.
