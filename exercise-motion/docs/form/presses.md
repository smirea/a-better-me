# Presses and chest: proper form

What each rep in this family is held to, with sources. "Check" names the `FormCheck` id that guards a point, so a rep can't drift from it; points without one are met by the rep but not guarded. Shared rules first, then each exercise.

## Shared by the family

| Point | Form | Source | Check |
|---|---|---|---|
| Tempo | Lift in 1 to 2 s; lower in 1.5 to 3 s, never faster than the lift (`checkControlledLowering`, `src/exercises/_tempo.ts`, shared with the shoulders-core family); a pause of a few tenths at each end. Hypertrophy work is done at 1 to 2 s each way, the lowering under control. Anywhere from 0.5 to 8 s a rep grows muscle alike, so this is a floor on control, not a target. | ACSM, 2009, [Progression models in resistance training for healthy adults](https://pubmed.ncbi.nlm.nih.gov/19204579/); Schoenfeld, Ogborn & Krieger, 2015, [Effect of repetition duration… a systematic review and meta-analysis](https://pubmed.ncbi.nlm.nih.gov/25601394/) | `controlled-lowering` |
| Bar grip width | Hands about 1.5 shoulder (biacromial) widths apart, measured between the middles of the hands. Wider than 1.5 raises the load on the acromioclavicular joint and the risk of shoulder injury; narrower shifts work to the triceps. | Green & Comfort, 2007, [The affect of grip width on bench press performance and risk of injury](https://salford-repository.worktribe.com/output/1804489/the-affect-of-grip-width-on-bench-press-performance-and-risk-of-injury); Noteboom et al., 2024, [Effects of bench press technique variations on musculoskeletal shoulder loads](https://pmc.ncbi.nlm.nih.gov/articles/PMC11224528/); Lehman, 2005, [Grip width and forearm pronation/supination… flat bench press](https://pubmed.ncbi.nlm.nih.gov/16095407/) | `grip-width` |
| Shoulder width | The rig has no acromion, so grip widths use 40.5 cm, the ANSUR II men's mean biacromial breadth (the rig is 1.78 m). | Gordon et al., 2014, ANSUR II anthropometric survey (US Army NSRDEC TR-15/007) | constant `BIACROMIAL` in `src/exercises/_form.ts` |
| Bench presses | Shoulder blades retracted and held; feet flat; buttocks, upper back and head on the bench; natural lumbar arch; forearms near vertical over the elbows; elbows 45 to 75° from the torso at the bottom. | Catalog; Noteboom et al., 2024 (retraction spreads the shoulder's load) | `blades-back`, `feet-planted`, `on-bench` / `five-points`, `forearms-vertical`, `elbow-flare` |

## Barbell bench press

| Point | Form | Source | Check |
|---|---|---|---|
| Grip | 1.4 to 1.6 shoulder widths (rep: 62 cm, 1.52) | above | `grip-width` |
| Touch | Lower chest, lightly | Catalog; Madsen & McLaughlin, 1984, [Kinematic factors influencing performance and injury risk in the bench press](https://pubmed.ncbi.nlm.nih.gov/6493018/) | `touch-lower-chest` |
| Bar path | Arcs from the lower chest at the bottom back to over the shoulders at lockout (rep: 19 cm). Expert lifters keep the bar closer to the shoulders than novices and press up and back off the chest. | Madsen & McLaughlin, 1984 | `bar-arcs`, `lockout` |
| Wrists | Bar in the heels of the hands, wrists reasonably straight (rep: 27° of extension at most) | Catalog | `straight-wrists` |
| Tempo | 1.8 s down, 1.5 s up | above | `controlled-lowering` |

**Changed:** the grip narrowed from 1.58 to 1.52 shoulder widths. At exactly 1.50 the reworked shoulder model's least-effort solve lifted the buttocks 1.2 cm off the seat mid-rep, so the rep sits just above it. The bottom keeps about 60° of elbow flare and vertical forearms.

**Left:** the pelvis sits 1.4 cm into the seat pad, a warning on master before this change.

## Smith machine bench press

| Point | Form | Source | Check |
|---|---|---|---|
| Grip | 1.4 to 1.6 shoulder widths (rep: 60 cm, 1.48) | above | `grip-width` |
| Bar path | Vertical on the rails: the bar touches the lower chest and locks out over it, not over the shoulders. Muscle use matches the free bar's for chest and front delts; the side delts work less. | Schick et al., 2010, [A comparison of muscle activation between a Smith machine and free weight bench press](https://pubmed.ncbi.nlm.nih.gov/20093960/) | `touch-lower-chest`, `lockout` |
| Tempo | 1.8 s down, 1.5 s up | above | `controlled-lowering` |

**Changed:** nothing in the pose; it already met every point. Grip and tempo checks added.

## 45° incline, low incline and neutral grip dumbbell presses

| Point | Form | Source | Check |
|---|---|---|---|
| Bench angle | 45°: the catalog's 30 to 60° "moderate incline". Low incline: 20°, inside the catalog's "up to 30°". The clavicular head peaks near 30°; past 45° the front delts take over and the chest's work drops. | Rodríguez-Ridao et al., 2020, [Effect of five bench inclinations on the electromyographic activity of the pectoralis major, anterior deltoid, and triceps brachii](https://pmc.ncbi.nlm.nih.gov/articles/PMC7579505/); Lauver et al., 2016, [Influence of bench angle on upper extremity muscular activation](https://pubmed.ncbi.nlm.nih.gov/25799093/) | spec setting |
| Bottom | Hands level with the chest, forearms vertical; flare 45 to 75° (neutral grip: near 30°, palms facing) | Catalog | `depth`, `flare`, `forearms-vertical`, `handles` |
| Top | Dumbbells over the shoulders, elbows 12.5 to 14° short of locked (inside that the elbow's stop takes the load and the triceps flicker) | Catalog; engine | `lockout` |
| Shoulders on the bench | The backs of the upper arms pass beside the 29 cm backrest, not into it | Geometry | `equipment-clip` (validator) |
| Tempo | 2.2 s down, 2 s up | above | `controlled-lowering` |

**Changed:** the upper arms sank 0.8 to 1.1 cm into the backrest's edges early in the descent and late in the press, as the retracted shoulders swung the elbows past it. A goal (`upperArmsOffPad`, `src/exercises/_bench.ts`) now holds them out, as the decisions file's rule for limbs that must not sink asks; all three reps lost the warning and kept every other measure.

**Left:** the low incline stays at 20°. Research favours about 30° for the upper chest, but both are inside the catalog's range and 15 to 30° are all called low incline. The low incline's pelvis sits 1.1 cm into the seat pad, a warning on master before this change.

## Seated dumbbell overhead press

| Point | Form | Source | Check |
|---|---|---|---|
| Backrest | Fully upright, 90° | Catalog; Saeterbakken & Fimland, 2013, [Effects of body position and loading modality on muscle activity and strength in shoulder presses](https://pubmed.ncbi.nlm.nih.gov/23096062/) (upright back support) | spec setting |
| Bottom | Elbows below the shoulders, flare 60 to 75°, forearms vertical | Catalog | `depth`, `flare`, `forearms-vertical` |
| Top | Dumbbells over the shoulders | Catalog | `lockout` |
| Tempo | 2.2 s down, 2 s up | above | `controlled-lowering` |

**Changed:** the backrest from 85°, the bench's old limit, to 90°, the catalog's "fully upright setting" (the adjustable bench now goes to 90°).

**Left:** on the reworked shoulder model side delts read 58% against front delts' 27%, where the seated press study has the front delts leading. The model's, not a pose fault: flaring less inside the catalog's 60 to 75° did not move it.

## Smith machine overhead press

| Point | Form | Source | Check |
|---|---|---|---|
| Backrest | 90°, the bench as close to the bar as the face allows | Catalog | spec setting, `seated-back` |
| Grip | Index fingers just outside the shoulders: 1.15 to 1.5 shoulder widths (rep: 54 cm, 1.34) | Catalog | `grip-width` |
| Bottom | Bar taps near the upper chest; elbows under the bar, between flared and tucked (rep: 55° forward of straight out, which vertical forearms under a bar at the upper chest make) | Catalog | `upper-chest`, `elbows-under-bar`, `elbow-angle` |
| Wrists | Bar in the heels of the hands over the forearms, wrists bent back no more than about 30° | Rippetoe, Starting Strength, 3rd ed., 2011, "The Press" (bar over the forearm bones, wrist not bent back); catalog's bench cue "reasonably straight wrists" | `wrists-stacked` |
| Tempo | 1.8 s down, 1.5 s up; "you should actively control the bar the entire way down" | Catalog; above | `controlled-lowering` |

**Changed:** the wrists bent back 73° at the bottom, the bar resting in the fingers; they are now held at 15°. The backrest is 90° instead of 85°, and the rails moved 6 cm forward to keep the bar the same distance from the more upright face and chest.

## Push-up

| Point | Form | Source | Check |
|---|---|---|---|
| Hands | Mildly outside shoulder width (rep: 62 cm between palms); narrower raises chest and triceps activity and elbow torque | Catalog; Cogley et al., 2005, [Comparison of muscle activation using various hand positions during the push-up exercise](https://pubmed.ncbi.nlm.nih.gov/?term=Cogley+2005+comparison+of+muscle+activation+hand+positions+push-up), J Strength Cond Res 19(3) | spec setting |
| Body | Rigid plank, legs straight, hips neither sagging nor piked | Catalog | `straight-line`, `legs-straight`, `flat-back` |
| Bottom | Chest lightly touches; elbows 45 to 75° from the torso | Catalog | `chest-touches`, `elbow-flare` |
| Top | Elbows straight; shoulder blades protract | Catalog | `elbows-straight`, `blades-together` |
| Load on the hands | About 69% of bodyweight at the top, 75% at the bottom | Suprak, Dawes & Stephenson, 2011, [The effect of position on the percentage of body mass supported during traditional and modified push-up variants](https://pubmed.ncbi.nlm.nih.gov/?term=Suprak+2011+percentage+of+body+mass+supported+push-up), J Strength Cond Res 25(2):497-503; Ebben et al., 2011, [Kinetic analysis of several variations of push-ups](https://ojs.ub.uni-konstanz.de/cpa/article/view/4457) (64%) | not checked: foot-and-hand load sharing is being reworked in the engine |
| Tempo | 1.8 s down, 1.5 s up | above | `controlled-lowering` |

**Changed:** nothing in the pose; tempo check added.

## Horizontal cable fly

| Point | Form | Source | Check |
|---|---|---|---|
| Setup | Pulleys near lower-chest height (1.25 m), D-handles, staggered hip-width stance, knees mildly bent, upright proud chest | Catalog | `staggered`, `chest-up`, `palms-forward` |
| Arms | Elbows mildly bent and fixed (rep: 26 to 34°); the shoulders do the moving | Catalog; BarBend and Origym coaching guides agree on "slight bend" | `elbows-mild`, `shoulders-move` |
| Stretch | Upper arms in a T, a little behind the torso (rep: 20°) | Catalog | `t-shape` |
| Finish | Hands close to touching in front, about shoulder height (rep: grips 17 cm apart, fists about 8 cm) | Catalog | `hands-meet`, `barrel-hug` |
| Tempo | Squeeze in 1.8 s, return under the cables' pull in 2.2 s | above | `controlled-lowering` (on the return) |

**Changed:** the tempo was the wrong way round: the squeeze took 2.2 s and the controlled return 1.8 s. Swapped.

**Left:** biceps read 30% holding the elbow bend against the cable, a `muscle-mismatch` warning also on master. The reworked shoulder model cleared the side delts' warning at the stretch. No study measures a cable fly in the same units, so there is no measured tier for it.

## Catalog conflicts

None that change a rep. Two points where research is more specific than the catalog, kept consistent with it:

- Low incline: the catalog allows up to 30°; research puts the upper chest's peak at 30°. The rep uses 20°.
- Bench grip: the catalog says "moderately outside shoulder width"; research makes that 1.5 biacromial widths, which the rep now uses.

## Opening cameras

The camera each rep opens on in the app (azimuth from straight in front, positive toward the lifter's left; elevation; zoom), checked with `render-3d --app` at the start, middle and peak.

- **Barbell bench press:** -22°, 45°, 1.15. From past the feet and above, so both arms, the bar and the chest show between the uprights. Side on, the plates and uprights hid the arms.
- **Smith machine bench press:** -22°, 45°, 1.2. Same reason: side on, the rails and carriage hid the touch on the chest.
- **45° incline dumbbell press:** -42°, 18°, 1.3. Three-quarter, raised enough to see past the near dumbbell to the chest.
- **Low incline dumbbell press:** -42°, 22°, 1.3. As the 45° press, a little higher for the lower chest.
- **Neutral grip dumbbell bench press:** -30°, 40°, 1.25. From past the feet and above, where the tucked elbows and the facing palms read.
- **Seated dumbbell overhead press:** -35°, 10°, 1.25. Nearly front on: both elbows' flare and the dumbbells over the shoulders.
- **Smith machine overhead press:** -30°, 12°, 1.2. Three-quarter front, so the arms and bar are clear of the rails. Side on, the rails stood in front of them.
- **Push-up:** -60°, 22°, 1.1. Three-quarter, a little above: the straight body line, the depth, and the elbows' flare, which the side view hid.
- **Horizontal cable fly:** -28°, 30°, 1.3. Raised over the front, so the arms' sweep in the horizontal plane reads from above.
