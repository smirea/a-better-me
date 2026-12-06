# Forearm, shrug and neck machines

Builders: `scripts/machines/defs/forearm-shrug-neck.py`. Factories: `src/machines/forearm-machines.ts`,
`shrug-machines.ts`, `neck-machine.ts`, `split-squat-stand.ts`; props in `forearm-shrug-neck-props.ts`. Research:
`docs/research/g20-upper-machines-new.md` (forearm, shrug, neck, split squat stand) and `g22-props-new.md` (wrist
roller, split squat stand). Every number marked *fitted* is fitted to the 1.78 m lifter (seated at 0.42 m: shoulder
0.994, grip 0.311, neck joint seat + 0.645; standing: grip 0.753, hip 0.947), not read off a spec sheet.

The engine gaps named under "Can't serve yet" are the ones agent work on limb-driven pads, regrips and finger
motion has to close before those exercises can be authored.

## forearm-machine-multi — Multi-forearm

Atlantis-style pin-loaded forearm station: a seat, a forearm pad, a head turning on the wrists' axis, and four
attachments that hang on pegs at the back of the tower and mount on the head.

- **Dimensions:** seat 0.45 m, centred at z 0.04 (rail −0.06..+0.08). Forearm pad top 0.72 m, z 0.30..0.58, 0.40 m
  wide, cantilevered from the tower so the feet and shins are clear. Wrist axis (0, 0.75, 0.61), 3 cm above the pad
  top: the wrist joint of a forearm lying on the pad. Attachment handles sit 0.095 m beyond the axis (grip centre to
  wrist). Stack tower at z 1.16, 12 plates, 0.786 m travel. *Fitted:* the pad's front edge sits 0.54 m ahead of the
  seat's centre, so the lifter sits with the hips at 90–100°, the trunk about 20° forward and the elbows on the pad's
  back edge. g20's 0.45 m put the elbows behind the knees; a first fit at 0.66 m folded the hips past 110° and
  pressed the belly into the thighs.
- **Moving parts:** `head` (pivot `head`, −80..70°, + drops the bar), `wrist_bar`, `roller_mount` → `roller`
  (pivot `roller`, free), `rotation_mount` → `rotation_disc` (pivot `rotation_disc`, ±85° about Z),
  `gripper_mount` → `grip_lever` (pivot `grip_lever`, −22..0°), `seat`, `stack`.
- **Settings:** `attachment` picks what is mounted (`wristBar`, `roller`, `rotation`, `gripper`); the rest stay
  parked. `barDeg`, `rollerDeg`, `pronationDeg` + `rotationSide` + `rotationResists`, `gripDeg`, `seatOffset`. The
  stack lifts 0.08 m per radian of the head, disc or gripping lever, and by the roller radius per radian wound.
- **Anchors:** handles `wrist_bar_L/R` (palm up, `bar`), `roller_L/R` (Ø50 roller), `rotation_handle` (vertical,
  neutral), `grip_back_L/R` (fixed) and `grip_front_L/R` (`hook`, on the lever); surfaces `seat`, `forearm_pad`;
  params `wristAxis`, `reach`, `parkOffsets`, `rotationHandleX`, `gripperCloseDeg`, `rollerRadius`.
- **Exercises:** `machine-wrist-curl`.
- **Can't serve yet:** machine wrist extension (the same bar palms down: authorable now, not done here).
  Pronation/supination: the drive works (a scratch spec turned the disc from the hand's pronation and the hand stayed
  in the yoke), but the load is a torque about the forearm's axis, which no load type expresses. Roller wrist
  curl/extension: regripping the roller mid-rep needs regrip waypoints. Finger curl: fingers are rigid.
- **Notes:** the attachments are authored parked so the GLB shows a real machine at rest; a factory moves the chosen one
  by `−parkOffsets[node]`, which puts its node pivot on the wrist axis.

## forearm-machine-seated-gripper — Seated plate-loaded gripper

- **Dimensions:** seat 0.45 m, centred at z 0.21 (rail −0.03..+0.06). Inclined frame rails at x ±0.07 from (y 1.28, z 0.07) to
  (0.70, 0.98). Lever hinged at (0, 0.30, 1.13). Two handle pairs at |x| 0.17, z 0.615: upper y 0.85 turned 50°
  palm-down, lower y 0.74 turned 50° palm-up. Each front handle rides the lever 5 cm in front of its fixed back
  handle and closes onto it. One horn on the lifter's left, 0.37 m from the hinge. *Fitted:* the horn-to-handle
  ratio is about 0.53 (g20's 2:1 has no source; a 5 cm squeeze on a 0.70 m handle arm is 4° of lever). The seat's centre
  sits 0.40 m behind the handles: from 0.52 m a scratch pose slid the hips off the seat's front edge to reach them.
- **Moving parts:** `lever` (pivot `lever`, −4..0°), `seat`.
- **Anchors:** handles `upper_back_L/R`, `upper_front_L/R`, `lower_back_L/R`, `lower_front_L/R`; surface `seat`;
  points `horn_L`, `hornTip_L`; params `closeDeg`, `hornArm`, `handleArm`.
- **Exercises:** none yet.
- **Can't serve yet:** seated finger curls (two-arm and single-arm): the hand closes by its fingers, and the body's
  fingers don't move.
- **Fitted:** the lower pair sits at y 0.74, not 0.70: at 0.70 the fixed handles' end caps sank 2.8 cm into the
  thighs behind the knees in the scratch pose.

## forearm-machine-standing-gripper — Standing plate-loaded gripper

- **Dimensions:** fixed top bar at y 0.78 m (standing grip 0.753 + 3 cm), 0.60 m long, held from above. A lower bar on
  a carriage 5.8 cm below it (`gap`); the carriage carries a plate post at z 0.24 with its tray at y 0.26.
- **Moving parts:** `carriage` (rail `carriage`, 0..0.058 m).
- **Anchors:** handles `top_bar` (palm back), `low_bar` (`hook`, on the carriage); points `horn_post`,
  `hornTip_post`; params `topBarY`, `lowBarY`, `gap`, `trayY`.
- **Exercises:** none yet.
- **Can't serve yet:** standing finger curls (two-arm and single-arm): finger motion.

## prop-hand-gripper — Hand gripper

- **Dimensions:** torsion-spring gripper, handles 0.10 m long, Ø 28 mm, opening 25° (58 mm between the handle tips), spring rated 45 kg.
- **Moving parts:** `front_handle` (pivot `front_handle`, 0..25°, 25° open at bind).
- **Anchors:** handles `grip` (back handle in the palm) and `front` (under the fingers).
- **Exercises:** none yet.
- **Can't serve yet:** hand gripper crushing: fingers, and a spring load that grows as the handles close.

## shrug-machine-lever — Lever shrug/deadlift machine

Nautilus Leverage Deadlift Shrug-style: a 4 cm deck between two independent arms pivoted at the base (−Z). Each arm
carries a low and a high handle and a plate horn at its free end.

- **Dimensions:** deck y 0.04, 0.62 × 1.00 m. Handles at |x| 0.30 (60 cm apart, g20), Ø 35 mm, 0.15 m long: low at
  y 0.44 (z 0), high at y 0.59 (z −0.12) with the arm on its stop. Pivots at (±0.40, 0.50, −1.20), horns 1.65 m out.
  *Fitted, against g20:*
  - Pivot 1.20 m behind the handles and 0.50 m up, not 0.95 and 0.20. With g20's numbers the arm stands 38° above
    horizontal at a standing lifter's hands, so the plates pull the hands 35° forward. The fitted lifter then leans
    back 25° and still tips: QA showed off-balance by 4.2 cm and shoulder overload. At 0.35 up the hands still drifted
    forward enough to lift the heels; at 0.50 the arm lies within 5° of level at the handles and the plates pull nearly
    straight down. The machine's length (base to horn) comes to 1.8 m, close to the NPL3006's 1.88 m. The horn
    leverage is 1.37 (1.65 / 1.20) rather than g20's 1.45.
  - Handles run fore-aft, not vertical. The Nautilus handles swivel, and a hanging neutral hand closes along Z. A
    vertical handle twists the grip 56°, which fails the grip check.
- **Moving parts:** `arm_L`, `arm_R` (pivots `arm_L/R`, −35..0°, negative lifts). Rubber stops at z 0.18.
- **Settings:** `liftDeg`, or `liftDegL` / `liftDegR` for one arm each.
- **Anchors:** handles `low_L/R`, `high_L/R` (neutral); footplate `deck`; points `horn_L/R`, `hornTip_L/R`;
  params `deckY`, `restDeg`, `hornArm`, `handleArm`, `lowHandleY`, `highHandleY`.
- **Exercises:** `standing-machine-shrug`.
- **Notes:** the deadlift, RDL, squat, lunge, row and BSS variants in the catalog use the same machine.

## shrug-machine-seated / shrug-machine-seated-pin — Seated shrugs

Hammer Strength seated shrug (plate, independent arms, horns at the front) and its pin-loaded counterpart (one lever
carrying both handles, stack on the lifter's left).

- **Dimensions:** seat 0.44 m (rail −0.04..+0.08), upright back pad 0.62 × 0.26 m at z −0.14 (narrower than g20's
  0.30 so the shoulder blades drop past it). The front floor cross beam is at z 0.75, clear of flat feet. Handles at |x| 0.29,
  y 0.28, z 0, fore-aft, on arms pivoted at (·, 0.12, −0.62). *Fitted, against g20:* seat 0.44 rather than
  0.45–0.55, so the feet sit flat (the posture table's flat-foot seat is 0.42–0.44). Handles at y 0.28: 5 cm below
  the hanging grip at seat 0.44 (g20: seat − 0.16 to − 0.13), so the shoulders can drop below rest before the arms
  touch their stops. Fore-aft handles, for the same reason as the lever machine.
- **Moving parts:** plate: `arm_L`, `arm_R` (−18..0°); pin: `lever` (−18..0°) and `stack` (0.30 m per radian);
  `seat`.
- **Anchors:** handles `handle_L/R`; surfaces `seat`, `back`; plate points `horn_L/R`, `hornTip_L/R`.
- **Exercises:** `seated-machine-shrug`, `seated-pin-loaded-machine-shrug`.

## neck-machine-pin / neck-machine-plate — 4-way neck

A seat that turns in 90° steps under a lever whose axle runs through the seated lifter's neck joint, with a head pad
that slides along the lever.

- **Dimensions:** seat 0.45 m (rail −0.06..+0.12, yaw any), pad 0.38 × 0.36 m. Axle (0, 1.095, 0), the neck joint at
  seat + 0.645. Lever bound 60° above horizontal, ±48°. Head pad 0.18 × 0.12 m, face 0.20 m from the axle (rail
  ±0.04: forehead 0.211, occiput 0.181, side of head 0.19). Handles ride the seat at x ±0.24, y 0.53. *Fitted:* the
  bind and range cover each direction's pad elevation from stretch to finish: flexion 88.6→18.6°, extension
  103.6→27.6°, side 85→28°.
- **Moving parts:** `seat` (yaw and height), `lever` (pivot `lever`), `pad` (rail `pad`), pin: `stack` (0.12 m per
  radian below the start pin); plate: horn on a counter-arm.
- **Settings:** `seatYawDeg` (0 faces the pad: curl; 180: extension; ±90: side bend), `seatOffset`, `leverDeg`,
  `startDeg` (the start pin), `padOffset`.
- **Anchors:** handles `handle_L/R`; surfaces `seat`, `head_pad`; rails `seat`, `pad`; params `axle`,
  `bindElevationDeg`, `padRadius`.
- **Exercises:** `pin-loaded-machine-neck-curl` (seat yaw 0, start pin 26°, pad slid out 1.1 cm). The forehead drives
  the lever through a load on the `forehead` anchor with the lever's pivot, so a head-driven lever needs no engine work.
- **Not done here, authorable now:** neck extension (seat 180°, the occiput on the pad) and the side bends (±90°), on
  both machines.

## prop-head-harness — Head harness

- **Dimensions:** an elliptical headband (half-widths 0.104 × 0.122 m) at the brow, two crown straps, a D-ring at each
  side over the ears.
- **Anchors:** points `ring_L/R`. Authored in the `neck` joint's frame: `headHarnessState(body, frame)` puts it on
  the head, and `harnessRing(state, side)` gives where a chain or band clips on.
- **Exercises:** none. A scratch pose put it on the head: the band sits on the brow, the crown straps stand up to
  a few millimetres proud of the scalp.
- **Can't serve yet:** neck extension with plates hung from the chain (the chain and plate need a tethered load); neck
  curl with a band (a band load fixed at a body anchor).

## split-squat-stand — Split squat roller stand

- **Dimensions:** two uprights at x ±0.255, 0.74 m tall, on a floor frame. A padded roller Ø 0.10 × 0.40 m on a
  carriage, axis 0.30–0.64 m (g22, Titan), 0.45 at rest.
- **Moving parts:** `carriage` (rail `carriage`), `roller` (pivot `roller`, free).
- **Settings:** `rollerY` (axis height), `rollerDeg` (spin as the foot rolls).
- **Anchors:** surface `roller` (top of the roller); params `rollerY`, `rollerRadius`, `rollerRange`.
- **Exercises:** none. A scratch Bulgarian split squat with the roller at 0.35 m put the rear instep on the roller.
  Weight Vest BSS needs a vest prop; Shrug Machine BSS needs this stand and the lever shrug in one scene (the engine
  takes several machines, so it is authorable).

## prop-wrist-roller / prop-wrist-roller-pin — Wrist roller

Taken from g22. A bar with a spool in the middle, a strap and a loading pin.

- **Dimensions:** handles Ø 51 mm × 0.145 m at x ±0.12; spool radius 0.024 m with the strap wound; strap 1.49 m. The
  pin holds plates flat on its flange 0.25 m below its eye.
- **Anchors:** roller handles `handle_L/R`, point `strap`; pin points `eye`, `plateSeat`. Helpers:
  `wristRollerStrapPoint` (where the strap leaves the spool toward the pin), `pinPlates` (plates on the pin).
- **Exercises:** none yet.
- **Can't serve yet:** all six wrist roller exercises turn the roller by regripping it hand over hand, which needs
  regrip waypoints, and wind a strap whose length changes through the set.
