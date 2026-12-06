# Hip and glute machines

Nine models, built by `scripts/machines/defs/hip-glute-machines.py`. The factories are in `src/machines/multi-hip.ts`, `glute-kickback.ts`, `hip-thrust-machine.ts` and `standing-hip-thrust.ts`. Dimensions come from dossier `docs/research/g19-lower-machines-new.md` (section "New models"), the catalog's equipment renders it cites, and the vendor sheets in its Sources. Where a source gives no number, the geometry was fitted to the library's lifter (`src/body.ts`) in a scratch rep and the fit is recorded below. Every model works the lifter's **right** side: arms and hubs stand at −X.

In every model, a limb drives the pad. The thigh pushes the multi-hip roller and the sole pushes the kickback bar. The hips lift the thrust pads. The engine can only make a lever follow a hand (`handOnLever`, `leverLoad`, `hornLoad`), so none of the catalog's exercises on these machines can be authored yet. Each model was fitted instead with an uncommitted scratch spec: the lever was a free extra, attached through goals that kept a body point on the pad. See "What the engine still needs" at the end.

All levers are nodes whose identity rotation sits at their axle, so the factory turns them with `rotX`. All settings slide their node along a rail. Points that machine instances don't carry (the factory's `anchors.points`) are read with `machineSpec(id).anchors.points`.

## `multi-hip`: Multi-Hip Machine

**What it is.** A Cybex-style multi-hip. A tower with the stack stands on the lifter's right. A hub on the tower's face carries one arm with a padded roller, which the working thigh pushes. The platform is height-adjustable. A U handlebar wraps the platform.

**Sources.** Cybex VR2 1.14 × 1.17 × 1.52 m: flip-up platform, a thigh pad that adjusts along the femur, start positions every 15° through 240°. The hub sits at the working hip's height and the roller is Ø 0.10 m (dossier). Fit: hub y 1.085, which puts the hip joint 0.935 m over the 0.15 m platform with the knees soft.

**Settings.**
- `rollerOffset`, −0.15..0.05 m (rail `roller`). Arm length 0.25–0.45 m from the 0.40 m bind. The bent-knee extension needs about −0.12, which puts the roller high on the thigh so the calf clears it.
- `platformOffset`, −0.06..0.10 m (rail `platform`).
- `startDeg` and `resist`: the start pin, and which way the arm lifts the stack.

**Moving parts.** `arm` turns about world X at the hub (pivot `arm`, ±120°). Positive rotation swings the roller from under the hub toward −Z. `roller` is a child of `arm`. The stack lifts `0.1 · resist · (armDeg − startDeg)` (m per rad) past the start pin, up to `stackTravel` 0.766 m.

**Anchors.**
- Handles: `front_L/R` (flexion and extension), `abduction_L/R`, `adduction_L/R`.
- Surfaces: `roller_front`, `roller_rear` (the roller's two faces), `platform`.
- Footplate: `platform`.
- Rails: `roller`, `platform`. Pivot: `arm`.
- Points: `hub`, `roller_center`.
- Params: `stationExtension`, `stationAbduction` and `stationAdduction`. Each gives the pelvis, the facing and the working hip, and that hip is on the hub axis in every station.

**Exercises.**
- `multi-hip-machine-bent-knee-hip-extension` and `multi-hip-machine-straight-knee-hip-extension`: side-on, facing +Z, thigh on `roller_rear`.
- `multi-hip-machine-hip-flexion`: same station, thigh on `roller_front`.
- `multi-hip-machine-hip-abduction`: facing +X, pelvis at (−0.088, z −0.088), outer thigh on the roller.
- `multi-hip-machine-hip-adduction`: facing −X, pelvis at (−0.088, z +0.088), inner thigh on the roller.
- `multi-hip-machine-internal-rotation` and `multi-hip-machine-external-rotation`: the dossier says to leave these out (no authoritative description exists).

**Fit (bent-knee extension, scratch).**
- Arm −67° → +34°, hip flexion 84° → −4.5°.
- The working hip stays 3.1–6.5 cm off the hub axis.
- Thigh-to-roller gap 2.1–2.9 cm.
- No mesh clip.
- The abduction, adduction and flexion stations are laid out from the same hip-on-axis rule but have not been fitted.

**Author notes.**
- Pin the pelvis's x (−0.088 at extension) and keep the working knee and ankle at x −0.11..−0.07. If the leg drifts inward, the calf meets the arm.
- Facing the tower and facing away swap which handles are in reach. Use the station's own pair.

## `kickback-standing`: Standing Glute Kickback (Pin-Loaded)

**What it is.** The lifter stands on the left foot, chest on a pad tilted 45°, hands on neutral handles beside it. The right sole pushes a padded foot bar on a pendulum arm, which hangs from an axle beside and above the right hip. The stack sits in a tower in front.

**Sources.** Equipment render `19e5c6f170d880fba77bca5ee5eccb63`. Dossier: chest pad 0.30 × 0.40 m at 45°, top edge y ≈ 1.25 m, ±0.15 m along its slope; foot bar Ø 0.05 m. Fit: axle at (−0.33, 1.33, −0.10), 0.40 m above the working hip (−0.088, 0.93, 0). Arm reach 0.89 m. The axle's height and offset were searched so the sole stays on the bar from the stretched start to the extended finish while pushing nearly square to it.

**Settings.**
- `footOffset`, −0.10..0.10 m (rail `foot`, along the arm).
- `padOffset`, −0.15..0.15 m (rail `chest_pad`, along its 45° slope).

**Moving parts.** `arm` turns about world X (pivot `arm`, −30..80°). Positive rotation swings the bar back (−Z) and up. `foot` is a child of `arm`. The stack lifts 0.12 m per rad of positive swing, up to 0.786 m.

**Anchors.**
- Handles: `handle_L/R`.
- Surfaces: `foot_bar`, `chest_pad`.
- Rails: `foot`, `chest_pad`. Pivot: `arm`.
- Point: `foot_bar_axis`.
- Params: `workingHip`, `axle`, `armReach`, `chestPadTilt`.

**Exercise.** `standing-pin-loaded-machine-glute-kickback`.

**Fit.**
- Arm 12° → 56°, hip 76.5° → −11°, knee 116° → 55°.
- The sole sinks 6 mm into the bar throughout, with no mesh clip.
- The fit's one remaining error is off-balance: the engine's standing support counts only the stance foot, not the chest pad the lifter leans on.

## `kickback-standing-plate`: Standing Glute Kickback (Plate-Loaded)

**What it is.** An open frame. The lifter leans about 62° onto a low trunk pad (25° off level, handles at its front end). The right sole pushes a tall plate on the arm, and a horn carries the plates.

**Sources.** Equipment render `2905c6f170d88081bcbff94b66fef25e`. Dossier: tall foot plate 0.25 × 0.35 m, pad at y ≈ 1.05 m. Fit: working hip (−0.088, 0.90, 0); axle (−0.33, 1.30, −0.24); reach 0.79 m.

**Settings.** `footOffset`, −0.10..0.10 m. There is no pad rail.

**Moving parts.** `arm`, −30..80°, positive back and up. `foot` is a child of `arm`.

**Anchors.**
- Handles: `handle_L/R`.
- Surfaces: `foot_plate`, `foot_contact`, `trunk_pad`.
- Footplate: `foot_plate`.
- Rail: `foot`. Pivot: `arm`.
- Points: `horn_R`, `hornTip_R`.
- Params: `workingHip`, `axle`, `armReach`, `trunkPadTilt`.

**Exercise.** `standing-plate-loaded-machine-glute-kickback`.

**Fit.**
- Arm 0.7° → 48°, hip 85° → −10°, knee 110° → 38°.
- The sole stays on the plate, with no mesh clip.
- Off-balance error, for the same reason as the pin model.

## `kickback-kneeling` and `kickback-kneeling-plate`: Kneeling Glute Kickback (Pin / Plate)

**What it is.** The left knee rests on a knee pad (y 0.48 m) that slides sideways. The chest lies on a torso pad rising 15° toward the head. The forearms lie on pads either side, with a vertical handle at each front end. The right sole pushes a foot bar (pin) or a tall plate (plate, with a horn). The arm hangs from an axle above the right hip. The pin model's stack tower stands at z 1.30, clear of the head and hands.

**Sources.** Renders `2905c6f170d880bc9e8ce4b473f9f4cd` (pin) and `2905c6f170d88088bca4cbac466a8903` (plate). Dossier: knee pad 0.25 × 0.30 m; torso pad top y ≈ 0.95 m. Fit:
- Working hip at (−0.088, 0.971, 0), with the thigh vertical over the knee.
- Pin: axle (−0.33, 1.651, 0.16), reach 1.07 m.
- Plate: axle (−0.33, 1.731, 0), reach 1.10 m.
- The torso pad is 0.26 × 0.30 m, shorter than the dossier's 0.45 m. A longer pad's rear end digs into the belly as the trunk dips.

**Settings.**
- `footOffset`, −0.10..0.10 m.
- `padOffset` moves the knee pad along X, −0.20..0.06 m (rail `knee_pad`).

**Moving parts.** `arm`, −30..95°, positive back and up. `foot` is a child of `arm`. The pin model's stack lifts 0.12 m per rad, up to 1.037 m.

**Anchors.**
- Pin surfaces: `foot_bar`, `knee_pad`, `torso_pad`, `forearm_pad_L/R`.
- Plate surfaces: `foot_plate`, `foot_contact`, `knee_pad`, `torso_pad`, `forearm_pad_L/R`. The plate model also has the footplate `foot_plate`.
- Handles: `handle_L/R`.
- Rails: `foot`, `knee_pad`. Pivot: `arm`.
- Points: pin `foot_bar_axis`; plate `horn_R`, `hornTip_R`.
- Params: `workingHip`, `axle`, `armReach`, `kneePadTopY`, `torsoPadTilt`.

**Exercises.** `kneeling-pin-loaded-machine-glute-kickback` and `kneeling-plate-loaded-machine-glute-kickback`.

**Fit.**
- Pin: arm 24° → 65°, hip 100° → −3°, knee 123° → 42°.
- Plate: arm 17° → 55°, hip 100° → −4°, knee 114° → 36°.
- No errors in either.
- Pad sink warnings of 0.5–1.1 cm over the allowance remain on the chest and forearm pads.

**Kickback author notes.**
- The arm's axle is above the hip, not at it. The bar's arc therefore differs from the foot's arc about the hip. The foot rail and the sole's sliding on the bar absorb the difference over the fitted range.
- The fitted starts sit 12–24° behind hanging, so the stack is already loaded at the stretch (pin models: the cam counts from hanging). The catalog's "start furthest forward" means the arm's adjustable start; the pivot allows a start up to 30° forward of hanging, but none has been fitted.

## `hip-thrust-machine` and `hip-thrust-machine-plate`: Hip Thrust Machine (Pin / Plate)

**What it is.** A seated hip thrust. The upper back turns on the rounded front edge of a bench-like back pad, which slides fore and aft. The buttocks start just over a height-adjustable seat. The soles sit on a footplate inclined 15°. A hip pad lies across the hip creases on two arms:
- Pin model: the pad is flat, and a cable from the lever's cam runs under the base to a stack behind the back pad.
- Plate model: the pad is a roller, with horns beside the hips (x ±0.70) and safety stops.

Grips: `seat_L/R` beside the seat, and `pad_L/R` on posts on the pad's arms.

**Sources.** Renders `2935c6f170d88021a233ffed036154f3` (pin) and `2935c6f170d880988f4adef8637e6add` (plate). Dossier: seat 0.35 × 0.30 m, adjustable 0.25–0.45 m; back pad edge 0.35–0.45 m behind the hips, ±0.15 m fore-aft; footplate inclined ~15°; hip pad rise 0.25–0.30 m. Fit: seat top y 0.36 m; back edge at (0, 0.52, −0.44); trunk 28° up at the bottom, pelvis at (0, 0.43, 0).

**Decision: the levers turn under the back pad's edge.** The dossier puts the plate model's axle low at the foot end and the pin model's at the stack. Instead, both models put their axles 14 cm under the edge the shoulder blades turn on, at (0, 0.38, −0.44), x ±0.30. The hips rise on an arc about the shoulder blades, so an arm about nearly the same centre keeps the pad on the hip creases through the whole rep. With the first build's axle at the foot end, the scratch thrusts barely moved.

**Settings.**
- `seatOffset`, −0.08..0.09 m.
- `backPadOffset`, −0.15..0.15 m (along +Z).

**Moving parts.**
- `lever` turns about world X (pivot −40..12°). **Negative node rotation lifts the pad.** The factory takes `thrustDeg` positive up (sign −1), clamped to −12..40.
- The pad can drop 12° below bind (about 0.11 m) for the seat's lowest setting.
- Pin: the stack lifts 0.5 m per rad, up to 0.566 m.

**Anchors.**
- Handles: `seat_L/R`, `pad_L/R`.
- Surfaces: `back_pad`, `back_edge`, `footplate`, `seat`, `hip_pad`.
- Footplate: `footplate`.
- Rails: `back_pad`, `seat`. Pivot: `lever`.
- Points: `back_edge_axis`. The plate model adds `hip_pad_axis`, `horn_L/R`, `hornTip_L/R`.
- Params: `seatTopY`, `footSlope`, `backPadSlope`, `backEdgeRadius`, `lifterBottom`, `lifterTop`. The plate model adds `hipPadRadius`.

**Exercises.**
- Pin: `pin-loaded-machine-hip-thrust` and `single-leg-pin-loaded-machine-hip-thrust`.
- Plate: `plate-loaded-machine-hip-thrust-starting-from-the-bottom` and `single-leg-plate-loaded-machine-hip-thrust-starting-from-the-bottom`.

**Fit.**
- Pin: lever node −26° → −5°, hip 63° → −13°, knee 106° → 82°.
- Plate: lever node −26° → −4°, hip 63° → −16°, knee 110° → 81°.
- No mesh clip.
- The fit's remaining errors are "jerky" pops from the scratch keyframes, not from the model.
- **The bottom hip reaches only 63°**, against the dossier's 85–100°. With the pelvis just over the seat at its lowest setting and the trunk 28° up, the seat and footplate geometry allow no deeper hip. A deeper start needs the seat lower than its rail allows, or the pelvis below the seat's top.

**Author notes.** The thighs, not only the pelvis, press on the hip pad. Constrain several front-of-thigh points to the pad (within its extent across X), or the thighs sink into it.

## `glute-drive`: Glute Drive (Plate-Loaded Hip Thrust)

**What it is.** A Nautilus-style Glute Drive. A long back pad, nearly level, runs under the whole back, and there is no seat. The footplate is raised and inclined 20°. A roller lies across the hip creases on arms from axles under the pad's front edge. Long horns sit at hip level, there are handles on the arms (`pad_L/R`), and the arms rest on safety stops at bind.

**Sources.** Nautilus Glute Drive sheet: 1.575 × 1.525 × 0.89 m, 114 kg, starts from the top on its safety arms. Frames `2935c6f170d880e9a219eca5177ee822`. Fit: back edge at (0, 0.56, −0.44); axle at (0, 0.42, −0.44); footplate heel at (0, 0.16, 0.40).

**Decision: the back pad slopes 3°, not the dossier's 20°.** On a 20° pad, the head and chest met the pad when the trunk came level at the top. The lever is under the edge for the same reason as the seated machines.

**Settings.** `backPadOffset`, −0.15..0.15 m. `seatOffset` is ignored.

**Moving parts.** `lever`, pivot −38..2°. Negative node rotation lifts the roller; `thrustDeg` is clamped to −2..38 and is positive up (param `thrustSign` −1).

**Anchors.**
- Handles: `pad_L/R`.
- Surfaces: `back_pad`, `back_edge`, `footplate`, `hip_pad`.
- Footplate: `footplate`.
- Rail: `back_pad`. Pivot: `lever`.
- Points: `back_edge_axis`, `hip_pad_axis`, `horn_L/R`, `hornTip_L/R`, `safety_L/R`.
- Params: `footSlope`, `backPadSlope`, `backEdgeRadius`, `hipPadRadius`, `lifterBottom`, `lifterTop`, `thrustSign`.

**Exercises.** `plate-loaded-machine-hip-thrust-starting-from-the-top` and `single-leg-plate-loaded-machine-hip-thrust-starting-from-the-top`. Per the dossier, "starting from the top" is about the safety arms; the rep is the same loop.

**Fit.**
- Lever node between −32° and −19° over the rep. Hip 79° → 0.6°, knee 113° → 94°.
- No mesh clip.
- Jerky pops come from the scratch keyframes.
- The head and chest stay off the pad only with "within" goals that keep the traps and the occiput below the pad's top.

## `standing-hip-thrust`: Standing Hip Thrust Machine

**What it is.** A standing hip thrust in the Booty Builder style. A roller pad crosses the front of the hips on two arms from low front axles. Tall vertical grips stand ahead of the pad, and the lifter stands on a floor platform. The pad slides along the arms for height.

**Sources.** Dossier: pelvis pad 0.35 × 0.15 m at y ≈ 0.92 m; axle low in front (y ≈ 0.25 m); handles at y 1.20–1.50 m, x ±0.25 (Booty Builder and Titan pages, no published dimensions). Fit: axle (0, 0.29, 0.58); pad bind at (0, 0.885, 0.005). One long grip runs from y 0.80 to 1.47 at z 0.62, so the hands sit low on it at the hinged start and high at lockout. The catalog's own render shows two rollers; this model follows the dossier's single pad.

**Settings.** `padOffset`, −0.10..0.10 m (rail `pad`).

**Moving parts.** `lever`, −3..35°. Positive rotation carries the pad forward and up as the hips drive through. `pad` is a child of `lever`.

**Anchors.**
- Handles: `handle_L/R`.
- Surfaces: `platform`, `pad`.
- Footplate: `platform`.
- Rail: `pad`. Pivot: `lever`.
- Point: `pad_axis`.
- Params: `platformTopY`, `lifterStart` (pelvis (0, 0.952, −0.149), root pitch 55°), `lifterEnd`.

**Exercise.** `standing-machine-hip-thrust`.

**Fit.**
- Lever −3° → 7.8°, hip 65° → −2°, knee 22° → 5°.
- No errors.
- The pad travels about 0.10 m, against the dossier's 0.15–0.25 m. That is what the fitted hinge (hip 65°) sweeps; a deeper hinge was not tried.

## Notes for every model here

- **No board behind a pad.** The mesh validator groups a pad's skin by node and material. A steel board flush behind the upholstery makes the pad's sink be judged against the frame's smaller allowance, so a trunk resting normally on a pad was reported as clipping the frame. These pads are a cushion over the frame tubes, with no board.
- The kickback arms, the multi-hip arm and the hub carry no collision parts. Measure a driven node through its child (`foot`, `roller`) or a part on it.
- `src/machines/equipment-map.ts` still sends every kickback and hip thrust label to `multi-hip`. Re-route them when the first exercise on these models lands.

## What the engine still needs

1. **A pad-on-lever contact and load** (dossier gap 1): a body point (sole, thigh, hip crease) that turns a lever and takes its load, like `handOnLever` and `leverLoad` do for a hand. Without it, an exercise can't drive these levers or load the right muscles. In the Glute Drive scratch fit, the glutes peak at 2% while the abs reach 56%.
2. **Distal thigh anchors** for the multi-hip roller (gap 2).
3. **A standing support that counts pads**, so the standing kickbacks' chest or trunk pad holds up the lifter.
4. **The validator issue with pad backing boards** described above. Until it is fixed, new pads should keep leaving the board out.
