# Row machines and the assisted dip/chin station

Eleven canonical models built in `scripts/machines/defs/row-assist-machines.py`, with their factories in `src/machines/assisted-dip-chin.ts`, `lever-row.ts`, `pin-row.ts` and `standing-t-bar-row.ts`. The specification is `docs/research/g21-pull-machines-new.md` ("the dossier"); its source tags (`[LF Low Row]`, `[Titan ADC]`, …) are used below. Coordinates are machine space in metres: floor at `y = 0`, the lifter's working position faces `+Z`, the lifter's left at `+X`. *derived* marks a number worked out from the 1.78 m lifter in `src/body.ts`; *unsourced* marks an estimate.

Every lever model exports `lever_L/R` (or `lever`) as both a node and a pivot anchor, and the factory reads its limits from the pivot, so `pivotRange(spec, pivot, sign)` in `core.ts` is the authority on the range. Each lever factory takes `pullDeg` (both arms) and optional `pullDegL` / `pullDegR`.

The exercises on these models share two builders:

- `src/exercises/_g21-standing-rows.ts` `standingRow`: an unsupported standing row in a held hinge on a floor lever (standing T-bar, bent-over lever row), plates on the horn(s). The trunk's rise is held at 41–44° above level and steady through the rep; lower, the lever (which finishes the pull 35–45° up) rises past the trunk's line and its bar or plates come into the face. On the yoke lever a goal keeps the face clear of the bar's line and the plate discs, read in the lever's own frame.
- `src/exercises/_g21-seated-rows.ts` `seatedRow`: a seated, chest-supported row on two levers (low, D.Y., high, pin high, and the chest-supported pin row), the lever angle an extra, plates through `hornLoad` + `hornPlates` or a stack through `leverLoad`, one-arm rows (`laterality: "unilateral"`) with the free hand on `centre_L`, its lever on the stop and the chest held square on the pad. The family wrappers `_g21-low-row.ts`, `_g21-dy-row.ts`, `_g21-high-row.ts` and `_g21-pin-row.ts` add each family's checks. The D.Y. row reads the pad's height against the sternal notch (between the collarbones' inner ends), the dossier's "3–8 cm below the sternal notch"; the `sternum` anchor sits about 15 cm lower, at mid-chest.

## Fit proofs

Each proof was run through `batch-qa.ts` and `render-3d.ts --strip 8 --closeups`. None has a mesh-clip, mesh-self or mesh-floor error; the warnings left are pad and grip contact inside the validator's warning band, and muscle-mismatch readings, which were not chased.

| Model | Proof exercise | QA | Warnings |
|---|---|---|---|
| `pin-row-machine` | `neutral-grip-pin-loaded-machine-row` | after the engine's one-solve paths (E2a): 16 errors, 8/10; elbows finish 2.9 cm short of the torso and 8.6 cm out, hands 1.4 cm off the grips | the overhand and wide grips are down to wrist reversals and deviation |
| `lever-row-dy` | `machine-d-y-row` | after E2a: 2 errors (collarbone elevation drift), 10/10 | none above the band |
| `lever-row-high` | `plate-loaded-machine-high-row` | after E2a: 12 errors, 10/11; the elbows finish 1.9 cm short of "slightly behind", the upper arm swings out of its sweep 39° | |
| `pin-row-high` | `pin-loaded-machine-high-row` | after E2a: 12 errors, 9/11; elbows 3.0 cm short, blades drop 5°. Past a 36° pull the levers meet the frame (equipment-overlap 1.2 cm) | |
| `pin-row-diverging` | `diverging-pin-loaded-machine-row-without-chest-support` | 0 errors, 7/7 | upper arm against the chest; side delts read high |
| `lever-row-low` | `low-to-high-machine-low-row` | after E2a: 16 errors, 6/10; the elbows finish 4.3 cm short of the torso and the handles rise 4.6 cm. With the chest on the pad the hands reach beside the torso only near the arm's 40° stop, where the plates come up to the head | the underhand grip is down to collarbone drift and wrist flexion |
| `standing-t-bar-row` | `bent-over-neutral-grip-t-bar-row` | after E2a: 6 errors (collarbone elevation reversal, wrist flexion and deviation), 11/11 (trunk 41–44° above level, face clear of the bar and plates) | |
| `lever-row-bent-over` | `bent-over-plate-loaded-machine-row` | 0 errors, 11/11 | hands and forearms 2 cm into the handle brackets; upper arm against the chest |
| `pin-row-incline` | `neutral-grip-pin-loaded-machine-incline-row` | 0 errors, 8/8 | arms within 0.6 cm of the pad's sides; triceps read high |
| `assisted-dip-chin(-plate)` | none committed (see below) | a scratch dip and pull-up, posed at both ends with the pad following the knees: 0 errors | arms against the chest at the top of the dip; girdle 2.5 cm into a bumper at the pull-up's bottom |

## `assisted-dip-chin`, `assisted-dip-chin-plate`

**What.** The counterweighted dip/chin station: the lifter kneels on a level pad at the end of a lever arm, and the counterweight pushes the pad, and so the lifter, upward. The logged weight is assistance. `assisted-dip-chin` has the weight stack (the photographed selectorized model); `assisted-dip-chin-plate` has one 50 mm plate horn on a forward arm of the lever instead. Every lifter-facing anchor is identical in the two.

**Dimensions and sources.** Frame 2.33 m tall (top beam), 1.10 m between the uprights, base 1.57 m deep ([Titan ADC] 229 × 126 × 152 cm; [LF Insignia ADC] 221 × 147 × 162 cm). Knee pad 0.425 × 0.254 × 0.064 m [Titan ADC]. Overhead handles 2.25 m up [Titan ADC] height, photos; outer bar grips chin ±0.235, overhand ±0.29, wide ±0.41 (bar from ±0.19 to ±0.48; [Titan ADC] outer pair 75 cm centre to centre), inner neutral pair ±0.165, 0.30 m long, pitched 25° nose-down toward the lifter ([Titan ADC] 33 cm apart; photos `1ec5…`). Dip handles 0.33 m long, 30 mm, 1.20 m up ([Titan ADC]; the `dip-pullup-station`'s 1.22 m). Steps 0.30 and 0.55 m (photos; *unsourced*). Pad travel *derived* in the dossier: 0.53–1.15 m; the lever goes 3° further down than that, because a posed pull-up's bottom (straight arms on `chin_L/R`, knees on the pad) needs the pad top at 0.515 m.

**Settings.**

| Setting | Factory option | Range |
|---|---|---|
| Dip handle width | `dipOffset` (metres outward of ±0.275) | −0.045..+0.055, so handles at ±0.23 (triceps dip) to ±0.33 (chest dip) |
| Pad height | `padDeg`, or `padTop` (a per-frame function giving the pad-top height the knees need) | lever −30..+27°: pad top 0.507..1.175 m; bind (0°) 0.857 m |
| Loading | `loading: "stack" | "horn"` | — |

**Moving parts.** `knee_lever` turns about world X at `(0, 0.75, 0.61)` (pivot anchor `knee_lever`, −30..+27°; positive raises the pad), arm 0.70 m. `knee_link` is the parallelogram's lower bar (turns with the lever) and `knee_pad` (child of the lever) counter-rotates so the pad stays level. A rubber bumper under the arm at z = 0.34 is the bottom stop. `stack` slides up 1:1 with how far the pad sits below its top stop (`assistPadTop` / `assistPadDeg` convert between pad height and lever angle; `stackTravel` caps it). `dip_L/R` slide along X on their cross tubes (rail anchors `dip_L/R`).

**Anchors.** Handles `chin_L/R`, `overhand_L/R`, `wide_L/R` (along X, `hang`), `neutral_L/R` (pitched 25°), `dip_L/R` (along Z, `neutral`, on the `dip_L/R` nodes). Surface `knee_pad` (node `knee_pad`, normal +Y, top 0.857 at bind, centre z −0.09). Points `knee_L/R` on the pad, ±0.10 m, 8 cm in front of the pad centre: where the knees sit. Footplates and surfaces `step_low_L/R` (0.30 m), `step_high_L/R` (0.55 m). Pivot `knee_lever`. Rails `dip_L/R`. Plate variant: points `horn_L` / `hornTip_L` (for `hornPlates`), param `hornArm` 0.434 m.

**Contacts.** `knee_pad` takes shins and thighs; `grip_*` and `dip_bar_*` take hands; `step_*` feet.

**Exercises.** Dips (pin / plate): `machine-assisted-dip`, `plate-loaded-machine-assisted-dip`, `pause-machine-assisted-dip`, `pause-plate-loaded-machine-assisted-dip`, `machine-assisted-chest-dip` (dip offset +0.03..+0.055), `plate-loaded-machine-assisted-chest-dip`, `machine-assisted-triceps-dip` (offset −0.045..−0.025), `plate-loaded-machine-assisted-triceps-dip`. Pull-ups: `machine-assisted-chin-up` and the plate one (`chin_L/R`), `neutral-grip-machine-assisted-pull-up` and the plate one (`neutral_L/R`), `overhand-grip-machine-assisted-pull-up` and the plate one (`overhand_L/R`).

**Author notes.** A scratch dip (`dip_L/R`) and pull-up (`chin_L/R`), posed at both ends with the knees on the pad and the pad following them, fit with 0 errors: the dip's knees stay on the pad from 0.98 m at the top to 0.77 m at the bottom, the pull-up's from 0.57 m (pad top 0.515 m) to 1.22 m. None of these can be committed yet: the engine has no load that pushes the body up through a pad, and the pad has to follow the knees. Drive the pad with `assistedDipChinMachine({ padTop })` from the knees' height (as the pulldown's stack follows its bar); the body moves under fixed handles (`ground: "grip_L"`). The upward assist force (`share` of the logged weight on the knee contact, normal +Y) is the missing piece; see the report of task M5a. The feet hang behind the pad and touch nothing during the set.

## `lever-row-low`

**What.** Plate-loaded iso-lateral low row (low-to-high): seated, chest on an upright pad, each arm hangs from a high front axle and its handles swing back **and up**.

**Dimensions and sources.** Footprint about 1.3 × 1.2 × 1.7 m ([LF Low Row] 127 × 122 × 168 cm). **Pivots `(±0.36, 1.58, 0.50)`**, higher than the dossier's *unsourced* 1.45 m and 8 cm ahead of the handles at full reach. A handle on an arm hung behind or plumb under its axle swings back nearly level: the first build hung the arms from 1.45 m, 0.10 m behind the handles, and they rose 4.5 cm over the pull; plumb, 6 cm. Hung 8 cm ahead, the 0.70 m arm lifts them about 10 cm over the 0.35 m the hands travel, the catalog's "upward angle" (dossier 15–25°). Hung 5 cm ahead with a 50° range, they rose 23 cm and the hands finished in front of the chest pad's top. Neutral handles `(±0.18, 0.88, 0.42)`, 0.17 m, axis 15° off plumb with the top toward the lifter; the arm turns them about 35° forward over the pull, and 15° splits that between the two ends (25° at full reach left the hands 23° across the grip). Horizontal handles `(±0.20, 0.70, 0.46)`, 0.12 m (dossier *unsourced* grip sets). The front stops sit on the arms' line at y 0.93, so nothing crosses the shins. Seat 0.48 m at z −0.30, chest pad low edge `(0, 0.80, −0.10)`, leaning 8° back (as `row-machine`).

**Settings.** `seatOffset` −0.05..+0.05 (rail `seat`). No chest pad adjustment (most low rows have none, catalog).

**Moving parts.** `lever_L/R`, positive rotation about +X draws the handles back and up, −2..+40°; bind rests the arms on their front stops. `seat` slides in Y.

**Anchors.** Handles `neutral_L/R`, `underhand_L/R` and `horizontal_L/R` (the same bar: palm up / palm down), `centre_L/R` (the fixed centre handle for one-arm work, at y 1.08, z 0.12). Surfaces `seat`, `chest`. Rail `seat`. Pivots `lever_L/R`. Points `horn_L/R`, `hornTip_L/R`: the horns sit on a bracket 0.45 m below and 0.15 m behind each axle, so the plates rise as the arm swings back (the moment grows through the pull, as on the real machine).

**Exercises.** `low-to-high-machine-low-row` (`neutral`), `underhand-grip-low-to-high-machine-low-row` (`underhand`, seat +2–3 cm), `single-arm-low-to-high-machine-low-row` and `single-arm-underhand-grip-low-to-high-machine-low-row` (the free hand on `centre_L`, its lever at its stop: `pullDegL: 0`).

## `lever-row-dy`

**What.** Plate-loaded D.Y. row: each arm hangs forward from an axle above the shoulders, so the handles arc "around the shoulder joint" back and down to the hips, palms angled up.

**Dimensions and sources.** [LF DY Row] 142 × 155 × 203 cm. Pivots `(±0.40, 1.80, −0.32)`: above and a little ahead of the shoulder joints of the seated lifter (shoulders about 1.06 m up at z −0.28, *derived*). Handles `(±0.20, 1.04, 0.43)`, rolled 40° from palms-up toward neutral, 0.13 m ([LF DY Row] "underhand grip"). Chest pad low edge `(0, 0.73, −0.10)`, 0.30 m long, so its top sits at mid-chest (catalog: upper chest "slightly above the top of the chest pad").

**Settings.** `seatOffset` −0.05..+0.05.

**Moving parts.** `lever_L/R`, positive about +X pulls, −6..+40°. Horns on rear arms 0.25 m below and 0.40 m behind each axle.

**Anchors.** Handles `handle_L/R`, `centre_L/R` (y 1.00, z 0.14). Surfaces `seat`, `chest`. Rail `seat`. Pivots `lever_L/R`. Points `horn_L/R`, `hornTip_L/R`.

**Exercises.** `machine-d-y-row`, `single-arm-machine-d-y-row` (free hand on `centre_L`).

## `lever-row-high`, `pin-row-high`

**What.** The seated high row, plate-loaded (`lever-row-high`, a horn per arm) and selectorized (`pin-row-high`, a stack per arm, as the [LF High Row] MTS model). The lifter sits with the thighs under a roller pad and the chest on an upright pad; the arms reach back over the lifter and the handles come down and back from overhead.

**Dimensions and sources.** [LF High Row] 163 × 145 × 201 cm. Handles `(±0.25, 1.63, 0.12)` at full reach, gripped 45° between neutral and overhand (dossier). **Pivots `(±0.42, 1.17, 0.89)`, in front at chest height, not the dossier's "about 0.45 m up, 0.75 m ahead of the hips".** A handle moves along the tangent of its arm, and from a pivot near the floor in front the overhead handles would travel back over the head rather than down to the shoulders; a pivot level with the chest and 1.2 m ahead gives the down-and-back path the catalog describes ("drive your elbows down and back"). Chest pad low edge `(0, 0.80, −0.10)`, 0.26 m wide (the dossier caps it at 0.30 so the elbows pass). Thigh rollers at y 0.69, z 0.02, ±0.12.

**Settings.** `seatOffset` −0.05..+0.05; `thighPadOffset` −0.06..+0.08 (rail `thigh_pad`).

**Moving parts.** `lever_L/R`, **negative** about +X pulls (the factories take a positive `pullDeg`), pivot limits −42..+6° (pull 0..42°, −6 past full reach). `thigh_pad` slides in Y. `pin-row-high`: `stack_L` / `stack_R` each rise `PIN_ROW_LIFT["pin-row-high"]` = 0.9 m per radian of their own arm.

**Anchors.** Handles `handle_L/R`, `centre_L/R` (y 1.16, z 0.12). Surfaces `seat`, `chest`, `thigh_pad_L/R` (normal −Y, on the `thigh_pad` node). Rails `seat`, `thigh_pad`. Pivots `lever_L/R`. Plate: points `horn_L/R`, `hornTip_L/R` on forward arms. Pin: points `cam_L/R`.

**Exercises.** `lever-row-high`: `plate-loaded-machine-high-row`, `single-arm-plate-loaded-machine-high-row`. `pin-row-high`: `pin-loaded-machine-high-row` (load through `leverLoad` with share `0.9 / handle radius`, `falls: 1`).

## `lever-row-bent-over`

**What.** A standing, unsupported iso-lateral lever row on a platform (the catalog's "Bent-Over Plate-Loaded Machine Row"). No manufacturer page was found (dossier); this is a depiction.

**Dimensions and sources.** Platform deck 0.10 m up, 0.46 × 0.56 m (dossier "about 0.10 m"). **Levers pivot well behind the heels, `(±0.38, 0.12, −1.25)`, outside the feet, not "low in front of the feet" as the dossier suggests:** a handle on a lever from a low front pivot travels toward the pivot's tangent, which is down and back, not "back and up" to the lower ribs. Pivoting behind the lifter, as the standing T-bar row does, gives the rising path, and the pivot's distance sets the balance (see the T-bar row). Levers 1.65 m long, 10° above level at rest; handle cross arms bring the grips in to `neutral_L/R` `(±0.18, 0.24, 0.19)` (along the lever, 1.45 m out) and `overhand_L/R` ±0.24 (along X, 0.10 m further out). Horns at the lever tips, outboard, 0.20 m past the handles: the plates sit low and ahead of the lifter's shins at the top.

**Moving parts.** `lever_L/R`, negative about +X lifts, −35..0° (rests on stops at z −0.45 under the levers).

**Anchors.** Footplate and surface `platform` (top 0.103). Handles `neutral_L/R`, `overhand_L/R`. Pivots `lever_L/R`. Points `horn_L/R`, `hornTip_L/R`.

**Exercises.** `bent-over-plate-loaded-machine-row` (`neutral`, 25 kg per side), `bent-over-overhand-grip-plate-loaded-machine-row` (`overhand`).

## `standing-t-bar-row`

**What.** The unsupported standing T-bar row: a floor lever pivoting at the back, running forward between the feet on raised footplates to a handle yoke just ahead of the toes and a plate sleeve at the front.

**Dimensions and sources.** Base about 2.1 m long ([Titan T-bar] 216 cm, [Rogue T-bar] 193 cm). Pivot `(0, 0.08, −1.25)` at the rear ([Body-Solid STBR500] "rotation point at the back"), about 1.0 m behind the heels rather than the dossier's *unsourced* 0.35 m, with the yoke 1.45 m out along the lever. A handle on a lever moves along the tangent to its radius, so with the pivot behind the lifter the load drives the hands forward as well as down, and they have to start about over the toes or the lifter tips forward. And at the top the lever must be no steeper than the trunk, or the bar beyond the handles rises into the head. With the pivot 0.80 m back and the yoke 1.25 m out, the lifter was 21 cm off balance and the head met the plates; this pair has the lever finishing about 34° up. Footplates `foot_L/R`, 0.22 × 0.40 m, tops at 0.152 m ([Titan T-bar] 40 × 22 cm; height 0.15 per the dossier). Yoke 1.45 m from the pivot; sleeve from 2.00 to 2.34 m along the lever, 49 mm ([Titan T-bar] 32 cm). The sleeve starts 0.55 m past the handles: nearer, a 45 cm plate came up into the head and chest at the top of the row. Base 2.63 m long, from z −1.43 to 1.20, longer than the [Titan T-bar]'s 2.16 m because of the pivot. Handles 25 mm-class grips: `neutral_L/R` ±0.075 along the lever and `semi_L/R` ±0.19 angled 35° out and back, on a second bar 0.12 m nearer the lifter; `overhand_L/R` ±0.24 (palm down), `underhand_L/R` ±0.20 (palm up), `wide_L/R` ±0.35 on the main cross bar.

**Moving parts.** `lever`, negative about +X lifts, pivot −35..0° (`liftDeg` 0..35). At rest (10° above level, on a stop at z −0.45) `neutral_L/R` sit at `(±0.075, 0.20, 0.07)`; 35° of lift brings the yoke to about 1.0 m, above the dossier's 0.55–0.95 m working path, so the rep never meets the top stop.

**Anchors.** Footplates and surfaces `foot_L/R`. Handles above. Pivot `lever`. Points `horn_T`, `hornTip_T` (the sleeve, for `hornPlates`). Params `handleArm` 1.45, `restDeg` 10, `footplateY` 0.15.

**Exercises.** `bent-over-neutral-grip-t-bar-row` (`neutral`), `bent-over-overhand-grip-t-bar-row` (`overhand`), `bent-over-semi-neutral-grip-t-bar-row` (`semi`, no grip style: the palm normal sets it), `bent-over-underhand-grip-t-bar-row` (`underhand`), `bent-over-wide-grip-t-bar-row` (`wide`). Both hands are on one yoke: `support.bars: [["grip_L", "grip_R"]]`, each hand half the plates through `hornLoad`.

## `pin-row-machine`

**What.** The chest-supported selectorized row (the photos `1a15…30c3`): `row-machine`'s seat, chest pad and lever geometry with a weight stack in front instead of horns.

**Dimensions and sources.** As `row-machine` (pivots `(±0.40, 0.45, 0.36)`, neutral grips `(±0.22, 1.10, 0.38)`, seat 0.48 m, chest pad low edge `(0, 0.80, −0.10)` leaning 8°); stack tower 1.55 m tall at z 0.95 ([LF Insignia Row] 148 cm overall). The horizontal bar runs from ±0.14 to ±0.46 at y 1.29 (the dossier's long grips for the wide variant): `underhand_L/R` ±0.215 (palm up), `overhand_L/R` ±0.255, `wide_L/R` ±0.38. Angled footplate `feet` on the base at z 0.30, 25°.

**Settings.** `seatOffset` −0.08..+0.10; `chestPadOffset` −0.12..+0.04 (rail `chest_pad` along Z; negative moves it toward the lifter).

**Moving parts.** `lever_L/R`, negative about +X pulls (`pullDeg` positive), −10..+50° of pull. `seat` (Y), `chest_pad` (Z). `stack` rises `PIN_ROW_LIFT["pin-row-machine"]` = 0.65 m per radian of the levers' mean pull (both hands share it: `leverLoad` share `0.65 / handle radius / 2`).

**Anchors.** Handles `neutral_L/R`, `overhand_L/R`, `underhand_L/R`, `wide_L/R`. Surfaces `seat`, `chest` (on the `chest_pad` node). Footplate `feet`. Rails `seat`, `chest_pad`. Pivots `lever_L/R`. Points `cam_L/R`.

**Exercises.** `neutral-grip-pin-loaded-machine-row` (proof), `overhand-grip-pin-loaded-machine-row`, `chest-supported-underhand-grip-pin-loaded-machine-row`, `wide-grip-pin-loaded-machine-row`, `pin-loaded-row-machine-kelso-shrug`. Drive the levers with an extra (`extras: 1`, `pullDeg: extras[0]`), as the proof does: driving them from the hands with `handOnLever` let the solve twist the wrists off the neutral grips.

## `pin-row-incline`

**What.** A chest-supported incline row, standing on a raised footplate leaning on an inclined pad (the catalog's "Atlantis Incline Row"). **A depiction:** [Atlantis D132] publishes no pad angle or photo, and the dossier asks the owner to confirm the machine. The neutral-grip proof is authored on it; if the real machine differs, rebuild the model and re-run the proof.

**Dimensions and sources.** Pad 0.46 × 0.28 m, rising 40° above level to its top at `(0, 0.98, 0.42)` (the chest-supported `t-bar-row`'s family of angles, dossier). Footplate `feet` 0.46 × 0.32 m whose top edge is at `(0, 0.26, −0.78)`, facing up and forward ([Atlantis D132] "feet braced against upper footplates"). Pivots `(±0.33, 0.72, 1.20)` on the front uprights. Handles hang at rest: `neutral_L/R` ±0.18 along the lever, `overhand_L/R` ±0.27; stack tower at z 1.47.

**Moving parts.** `lever_L/R`, positive about +X lifts, 0..35° (the arms rest on stops at 0). The working rep starts about 10–15° off the stops, where straight arms reach the handles (*derived*). `stack` rises `PIN_ROW_LIFT["pin-row-incline"]` = 0.89 m per radian of the mean pull.

**Anchors.** Surfaces `chest`, `feet`; footplate `feet`. Handles `neutral_L/R`, `overhand_L/R`. Pivots `lever_L/R`.

**Exercises.** `neutral-grip-pin-loaded-machine-incline-row` (proof: chest pinned 0.36 m up the pad so the head clears its top; nearer the low end the head and chest sank 5–7 cm into it at the end of the pull), `overhand-grip-pin-loaded-machine-incline-row`.

## `pin-row-diverging`

**What.** The seated diverging row without chest support ([Precor RSL0310], [Matrix Ultra]): two arms hang from overhead axles tilted so the handles spread as they come back; the trunk is unsupported.

**Dimensions and sources.** Seat 0.42 m at z −0.55 (dossier "about 0.40 m"); footplates `foot_L/R` 0.17 × 0.30 m at z ≈ 0.34–0.40, angled 20° (the dossier's "about 0.55 m ahead"); handles `(±0.12, 0.75, 0.15)` at full reach (dossier "about 0.75 m up", hands ±0.10–0.14), turned 50° from neutral toward overhand (palms angled down-in, the catalog's start). Pivots at y 1.75, z 0.04, x ±0.145; each axle is tilted 12.7° about Y (axis `(0.976, 0, ±0.22)`), which is what spreads the handles about 0.10 m each way over the pull (*derived*). Stack tower z 0.95.

**Moving parts.** `lever_L/R`, positive about each axle pulls, −5..+32°. `stack` rises `PIN_ROW_LIFT["pin-row-diverging"]` = 1.0 m per radian of the mean pull.

**Anchors.** Surface `seat`; footplates and surfaces `foot_L/R`. Handles `handle_L/R`. Pivots `lever_L/R` (axes tilted). The catalog lets the palms turn with the handles, so hold them without a grip style.

**Exercises.** `diverging-pin-loaded-machine-row-without-chest-support`.

## Existing machines

The dossier asks no change of `row-machine`, `t-bar-row` or `seated-cable-row`, and none was made. `equipment-map.ts` still lists the `lever-row`, `pin-row-machine`, `standing-t-bar-row` and `assisted-dip-chin` clusters under its missing tier; mapping them to these ids is for whoever owns that file.
