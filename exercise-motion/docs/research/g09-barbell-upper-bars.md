# Free barbell upper body and squats/thrusters; EZ bar, trap bar, axle bar

55 standing free-bar exercises on four bars that all exist as GLBs (`prop-barbell`, `prop-ez-bar`, `prop-trap-bar`, `prop-axle-bar`, loaded with `loadedBar`). They fall into 14 families. Ten are plain two-key reps (or, for the static holds, an isometric hold) a shared builder can produce from a standing or hinged "hang" pose: static holds, wrist curls, strict curls, front raises, upright rows, shrugs (including the cheat shrug), bent-over rows (including the cheat row), trap-bar and axle pulls, strict overhead presses, and overhead triceps extensions. Four need waypoints or new equipment: cheat curls (the hips and the arms move in sequence), multi-stage presses (push press, Bradford press, axle clean and press), overhead squat and thruster, and the open-trap-bar split squat, reverse lunge and carry. The hard parts:

- the trap bar GLB has only one handle height and is a closed hex, so the high-handle pulls need a second handle pair and the lunges need an open bar;
- the EZ bar GLB's outer grip is a straight segment, not the angled camber the catalog's "semi-underhand" grip uses;
- `platesFor` always picks the largest plates, so the catalog's "plates no heavier than 10 kg" for the lunges can't be expressed;
- the bar must pass the face and head (presses, behind-the-neck work, overhead extensions) without the chin tuck the engine has never been asked to animate;
- the cheat reps, the push press, the thruster and the clean and press are multi-stage, so they need `waypoints`;
- four exercises have no catalog instructions (`axle-continental-clean-and-press`, `barbell-thruster`, `barbell-overhead-squat`, `axle-strict-press`), and the carry and the reverse lunge are locomotion.

Conventions below are the engine's (`exercise-motion/AUTHORING.md`): `+Z` is forward, `shoulder.plane` 0 = out to the side and 90 = forward, `forearm.pron` `+` overhand and `−` underhand. Shoulder width is `BIACROMIAL` = 0.405 m (`src/exercises/_form.ts`). Grip widths are between the middles of the hands. Joint angles marked "hint" are starting hints for the least-effort solve, not measurements; the measured or catalog numbers are in the form-point tables. "Unsourced" marks a number I estimated from geometry or coaching consensus without a citable measurement.

Catalog photo note: the third photo of `high-handle-trap-bar-deadlift` (`1a35c6f170d880e09409ca60499f2367_c`) shows an incline dumbbell press. It is misfiled; ignore it.

## Sources

- **[Swinton 2011]** Swinton PA, Stewart A, Agouris I, Keogh JW, Lloyd R. A biomechanical analysis of straight and hexagonal barbell deadlifts using submaximal loads. *J Strength Cond Res* 25(7):2000–9. https://pubmed.ncbi.nlm.nih.gov/21659894/. A heavier 1RM with the hex bar; lower peak moments at the lumbar spine, hip and ankle and a higher one at the knee, so the trap-bar pull is more knee-dominant than the straight-bar pull.
- **[Camara 2016]** Camara KD, Coburn JW, Dunnick DD, et al. An examination of muscle activation and power characteristics while performing the deadlift exercise with straight and hexagonal barbells. *J Strength Cond Res* 30(5):1183–8. https://pubmed.ncbi.nlm.nih.gov/26840440/. Vastus lateralis EMG is higher with the hex bar; biceps femoris (concentric) and erector spinae (eccentric) are higher with the straight bar; 1RM is no different.
- **[Lake 2017]** Lake J, Duncan F, Jackson M, Naworynsky D. Effect of a hexagonal barbell on the mechanical demand of deadlift performance. *Sports* 5(4):82. https://www.mdpi.com/2075-4663/5/4/82. More force and power with the hex bar.
- **[Lee 2018]** Lee S, et al. Conventional and Romanian deadlift EMG, kinetics and kinematics. *J Exerc Sci Fit*. https://pmc.ncbi.nlm.nih.gov/articles/PMC6323186/. Conventional deadlift start knee flexion 85°; RDL hip 80 ± 16°, knee 34 ± 13°. Already the basis of `docs/form/hinges.md`.
- **[Fenwick 2009]** Fenwick CMJ, Brown SHM, McGill SM. Comparison of different rowing exercises: trunk muscle activation and lumbar spine motion, load, and stiffness. *J Strength Cond Res* 23(2):350–8. https://pubmed.ncbi.nlm.nih.gov/19197209/. The standing bent-over row loads the lumbar spine most and recruits the back muscles broadly and symmetrically.
- **[Padovan 2025]** Padovan et al. High-density surface EMG excitation of prime movers in the narrow vs. wide grip seated row. *J Hum Kinet*. https://johk.pl/?p=9499. A narrow, tucked row favours the lats; a wide, flared row favours the traps and the rear and side delts. Supports the high row's muscle list.
- **[Gill, SBS]** Gill C. Does your rowing grip actually affect back development? Stronger By Science. https://www.strongerbyscience.com/rowing/. 0–30° of flare is mostly shoulder extension, 60–90° mostly horizontal extension, and about 45° is a balance.
- **[McAllister 2013]** McAllister MJ, Schilling BK, Hammond KG, Weiss LW, Farney TM. Effect of grip width on electromyographic activity during the upright row. *J Strength Cond Res* 27(1):181–7. https://pubmed.ncbi.nlm.nih.gov/22362088/. Wider grips raise deltoid and trapezius activity and lower biceps activity.
- **[Saeterbakken 2013]** Saeterbakken AH, Fimland MS. Effects of body position and loading modality on muscle activity and strength in shoulder presses. *J Strength Cond Res* 27(7):1824–31. https://pubmed.ncbi.nlm.nih.gov/23096062/. Standing barbell presses: anterior deltoid about 15% below the dumbbell press, triceps above it.
- **[Coratella 2022]** Coratella G, Tornatore G, Longo S, Esposito F, Cè E. Front vs back and barbell vs machine overhead press: an electromyographic analysis and implications for resistance training. *Front Physiol* 13:825880. https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2022.825880/pdf. Behind the neck raises medial and posterior deltoid; in front raises pectoralis major.
- **[Padovan OHP 2025]** High-density surface EMG excitation in front vs back overhead press prime movers. *J Hum Kinet*. https://johk.pl/?p=9599. The regional spread of the lateral deltoid's activity differs between front and back presses.
- **[Lake 2014]** Lake JP, Mundy PD, Comfort P, et al. Power and impulse applied during push press exercise. *J Strength Cond Res* 28(9):2552–9. https://pubmed.ncbi.nlm.nih.gov/24584046/. Push press peak power at about 75% 1RM, mean power at about 65%.
- **[Soriano 2024]** Soriano MA, et al. Kinetics and kinematics of the push press, push jerk, and split jerk. *J Strength Cond Res* 38(8):1359–65. https://eprints.chi.ac.uk/id/eprint/7743/. Dip-and-drive kinetics of the push press across 60–90% 1RM.
- **[Aspe & Swinton 2014]** Aspe RR, Swinton PA. Electromyographic and kinetic comparison of the back squat and overhead squat. *J Strength Cond Res* 28(10):2827–36. https://pubmed.ncbi.nlm.nih.gov/24662228/. The overhead squat raises anterior trunk EMG only 2–7% on the way down; the back squat has more posterior trunk and leg EMG and peak force.
- **[Coratella 2020]** Coratella G, et al. An electromyographic analysis of lateral raise variations and frontal raise in competitive bodybuilders. *Int J Environ Res Public Health* 17(17):6015. https://pmc.ncbi.nlm.nih.gov/articles/PMC7503819/. The frontal raise gives the highest anterior deltoid and pectoralis major EMG of the raises tested.
- **[Pizzari 2014]** Modifying a shrug exercise can facilitate the upward rotator muscles of the scapula. *Clin Biomech* 29(2):201–5. https://pubmed.ncbi.nlm.nih.gov/24342452/. A shrug with the arms 30° abducted works the upper and lower trapezius harder than one at 0°. Relevant to the trap-bar and snatch-grip shrugs, whose arms hang out from the sides.
- **[Ekstrom 2003]** Ekstrom RA, Donatelli RA, Soderberg GL. Surface electromyographic analysis of exercises for the trapezius and serratus anterior muscles. *J Orthop Sports Phys Ther* 33(5):247–58. https://pubmed.ncbi.nlm.nih.gov/12774999/. The shrug gives the highest upper trapezius EMG of the exercises tested.
- **[Marcolin 2018]** Marcolin G, et al. Differences in EMG activity of biceps brachii and brachioradialis while performing three variants of curl. *PeerJ* 6:e5165. https://peerj.com/articles/5165. Dumbbell, straight-bar and EZ-bar curls work both muscles across the full range.
- **[Kleiber 2015]** Kleiber T, Kunz L, Disselhorst-Klug C. Muscular coordination of biceps brachii and brachioradialis in elbow flexion with respect to hand position. *Front Physiol* 6:215. https://pmc.ncbi.nlm.nih.gov/articles/PMC4526813/. The brachioradialis takes more of the work as the forearm turns over (the reverse curls).
- **[Maeo 2023]** Maeo S, et al. Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position. *Eur J Sport Sci* 23(7):1240–50. https://pubmed.ncbi.nlm.nih.gov/35819335/. The long head is loaded at length overhead.
- **[Soucie 2011]** Soucie JM, et al. Range of motion measurements: reference values and a database for comparison studies. *Haemophilia* 17(3):500–7. https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html. Healthy adults: elbow flexion about 145°, wrist flexion about 75–80°.
- **[Schoenfeld 2015]** Schoenfeld BJ, Ogborn DI, Krieger JW. Effect of repetition duration during resistance training on muscle hypertrophy. *Sports Med* 45(4):577–85. https://pubmed.ncbi.nlm.nih.gov/25601394/. Reps lasting 0.5 to 8 s grow muscle alike, so the tempos here are chosen for control, not growth.
- **[Rogue TB-2]** Rogue TB-2 Trap Bar product guide. https://support.roguefitness.com/hc/en-us/articles/47193411735444-Product-Guide-Rogue-TB-2-Trap-Bar. Handles 34 mm, 25 in (0.635 m) on centre; flip the bar for high or low handles; the low handles match a barbell deadlift's start height.
- **[Rogue TB-1]** Rogue TB-1 Trap Bar 2.0. https://www.roguefitness.com/rogue-tb-1-trap-bar-2-0. 89 × 28.5 in (2.26 × 0.72 m), 60 lb (27 kg), handles 34 mm at 25 in.
- **[Rogue TB-3]** Rogue TB-3 Open Trap Bar. https://www.roguefitness.com/rogue-tb-3-open-trap-bar. Open or closed frame, 48–69 lb (22–31 kg), high handles offset 4 in (0.10 m).
- **[REP open trap bar]** REP Fitness, Can you handle all the open trap bar handles? https://repfitness.com/blogs/guides/can-you-handle-all-the-open-trap-bar-handles. Low handles 8.3 in (0.211 m) and high handles 11.3 in (0.287 m) off the floor with full-size plates; handle sets 23, 25 and 27.3 in apart.
- **[Rogue Axle]** The Rogue Axle. https://www.roguefitness.com/the-rogue-axle and the product guide https://support.roguefitness.com/hc/en-us/articles/47261905655188-Product-Guide-The-Rogue-Axle. 1.9 in (48 mm) shaft, 84 in (2.13 m) long, 25 lb (11.3 kg), 52 in (1.32 m) between collars, unknurled, sleeves don't spin.
- **[Rogue Curl Bar]** Rogue Curl Bar. https://roguefitness.com/rogue-curl-bar. 54.5 in (1.38 m) long, 30 lb (13.6 kg), 28.5 mm shaft, 31.5 in (0.80 m) between sleeves.
- **[Pendlay row coaching]** Catalyst Athletics exercise library, Pendlay row. https://catalystathletics.com/exercise/867/Pendlay-Row/, and BarBend, https://barbend.com/pendlay-row/. Torso near parallel to the floor, bar from a dead stop on the floor every rep, explosive pull to the lower chest or upper abdomen.
- **[Yates row coaching]** BarBend, Dorian Yates' barbell row. https://barbend.com/barbell-row-best-back-exercise-dorian-yates/. Yates rowed with his torso about 70° to the floor (about 20–30° forward of vertical); most guides say 40–45° forward.
- **[Thruster]** CrossFit, The Thruster. https://www.crossfit.com/essentials/the-thruster. A front squat flowing into a push press with no pause; the bar stays over the midfoot; the elbows stay high in the squat; the press is driven by the hips standing up.
- **[Continental clean]** EliteFTS, The continental clean: maximizing your axle clean and press. https://www.elitefts.com/education/the-continental-clean-maximizing-your-axle-clean-and-press. The axle goes floor → belly (on the belt) → shoulders in two or three movements; the hips bump it up; it should not rest on the belly.
- **[Overhead squat]** No catalog instructions. The NSCA's *Essentials of Strength Training and Conditioning* (4th ed., 2016, Ch. 15, "Overhead squat") and the CrossFit overhead squat essentials (https://www.crossfit.com/essentials/the-overhead-squat) agree: snatch-width grip, elbows locked, bar over the midfoot and slightly behind the ears, hip crease below the knee, heels down.

## Equipment

The group file lists nothing as `missing`: every bar exists. Three of them don't match what the catalog describes, though, and two support items have no model.

### What exists, against the real bars

| Prop (`scripts/machines/props.py`) | GLB | Real bar | Gap |
|---|---|---|---|
| `prop-barbell` | 20 kg, 2.20 m, shaft r 14.5 mm, collars at ±0.655 m, one `grip` handle along the whole shaft | 20 kg Olympic bar | none. With 20 or 25 kg plates (r 0.225 m) the bar's axis sits 0.225 m off the floor, the standard deadlift height the catalog quotes ("about 9in (23cm)"). |
| `prop-ez-bar` | 10 kg, 1.25 m, collars ±0.42 m, shaft r 14.5 mm; handles `outer_L/R` at x = ±0.235 (axis **along X**, the straight top of the camber) and `inner_L/R` at x = ±0.155 (axis tilted 28.5° off X) | Rogue Curl Bar: 13.6 kg, 1.38 m, 0.80 m between sleeves, 28.5 mm shaft. Outer cambers angle the wrists about 20–30° on every common EZ bar (unsourced: no manufacturer publishes the angle). | **The outer grip has no angle.** The catalog's shoulder-width "semi-underhand" and "semi-overhand" grips hold the outer angled segment (`(±0.315, 0, 0.004)` → `(±0.27, 0, 0.038)`, 37° off X), but the only outer handle is the straight segment between the two bends. Recommend adding `outerAngled_L/R` at about x = ±0.29, z = 0.021, axis `(∓0.045, 0, 0.034)` normalised, radius 0.0152, length 0.05. Until then, shoulder-width EZ grips render as straight-bar grips. |
| `prop-trap-bar` | 25 kg, closed hex 0.84 × 0.64 m, handles `grip_L/R` at x = ±0.31 (0.62 m apart), axis along Z, at the sleeve axis (y = 0), r 15.5 mm, 0.14 m long | Rogue TB-1: 27 kg, 2.26 × 0.72 m, handles 34 mm, 0.635 m apart. Dual-handle bars (Rogue TB-2, TB-3, REP): low handles 0.211 m off the floor with full plates (flush with the frame), high handles 0.076–0.10 m higher; flip the bar to choose. | **No high handles** and **no open frame**; see below. With 20 kg plates the GLB's handles sit 0.225 m up, the low-handle height. |
| `prop-axle-bar` | 15 kg, 2.15 m, shaft r 25 mm, collars ±0.655 m, `grip` along the shaft | Rogue Axle: 11.3 kg, 2.13 m, 48 mm, 1.32 m between collars, sleeves don't spin | 3.7 kg heavier than the Rogue (other axles weigh 13–18 kg, so leave it). The 50 mm grip needs the open, thumb-short wrap; check that `holdGrasp` finger wrap closes round r 0.025 without the fingertips sinking into the shaft. |

### Trap bar: high handles (5 exercises)

`high-handle-trap-bar-deadlift`, `trap-bar-romanian-deadlift` (the catalog says start with the high handles), `trap-bar-farmers-carry` and `trap-bar-shrug` ("positioning its high handles up if your bar has high handles") need them; `trap-bar-block-pull` can use either.

- What: a second handle pair on the same bar. On a dual-handle bar the low handles are in the plane of the frame; the high handles stand on short posts on one face, so flipping the bar 180° about its long axis (X) turns them up.
- Dimensions: high handles 0.076 m [REP open trap bar] to 0.10 m [Rogue TB-3] above the low ones. Recommend +0.08 m: high-handle grip height 0.305 m off the floor with 20 kg plates. Same spacing (0.62 m), diameter (31–34 mm) and length (0.14 m) as the low handles, centred on the same Z.
- Model: add `gripHigh_L/R` at `(±0.31, 0.08, 0)` with two posts per handle (tubes from `(±0.31, 0, ±0.10)` up to the handle ends) to the existing GLB. "Low handles up" is the current pose with the posts pointing down below the frame, so the posts need to clear the floor only when the high handles face up. Simpler: keep one GLB with both pairs and the posts hidden below; the exercise picks the handle. The posts would then hang 0.08 m under the frame in low-handle exercises (0.145 m above the floor), which is visible but harmless. A cleaner option is a `prop-trap-bar-high` GLB, the same bar flipped, so each exercise shows the handles it uses.
- Nothing moves on it.

### Open trap bar (2 exercises, plus 6 that allow it)

`trap-bar-reverse-lunge` and `trap-bar-split-squat` list only "Open trap bar and weight plates" and need it: the lifter steps back through the open side. `src/machines/equipment-map.ts` maps both to the closed hex ("Open and closed trap bars share the hex bar"), which is fine for the six exercises that allow either, but not for these two. On the closed hex the rear rail runs across at z = −0.32 m behind the lifter's heels and 0.225 m off the floor (the plates' radius). A rear step of 0.7–0.9 m (unsourced: a split squat's step is about 45–50% of height) puts the rear shin straight through that rail, and a rear knee touching the floor lands outside the frame under it.

- What: a U-shaped frame open at the back. Rogue TB-3 (22–31 kg, open or closed frame, high handles offset 0.10 m) and the REP open trap bar (low handles 0.211 m, high 0.287 m, three handle widths 0.584, 0.635 and 0.693 m) are the references.
- Model `prop-open-trap-bar`: the same sleeves (collar ±0.46 m, sleeve length to ±0.925 m) and handles (`grip_L/R`, x = ±0.31, low; `gripHigh_L/R` optional) as `prop-trap-bar`. The frame is the hex without its rear edge: from the front rail at z = +0.32 the side members run back past the sleeves to the handles' rear ends at z = −0.20 and stop; no metal at z < −0.20 behind the handles. Measured open frames aren't published beyond these figures; the shape here is from photos (unsourced).
- The lifter faces +Z, "facing the close part of the trap bar"; the open side is behind him.
- Nothing moves.

### Plate choice for the lunge and split squat (engine gap)

The catalog says to load "exclusively with plates that do not weigh more than 25lb (or 10kg)" so the plates (r 0.16 m) clear the floor when the rear knee touches. `platesFor` is greedy and always takes 20 or 25 kg plates first, so a 60 kg open trap bar would carry 25 kg + 2.5 kg a side (r 0.225 m). Recommend an option on `loadedBar(..., { maxPlateKg: 10 })` that skips the larger plates. Geometry check (unsourced, from the rig's 1.78 m proportions): standing, the grips are about 0.76 m off the floor; at the bottom of a knee-touching split squat the pelvis drops about 0.40 m, so the grips sit near 0.36 m and the plate bottoms at 0.36 − 0.16 = 0.20 m with 10 kg plates, or 0.135 m with 20 kg plates. Both clear the floor for this rig; the constraint matters for shorter-armed lifters. Implement it anyway so the rep matches the catalog's setup.

### Standing on a plate (1 exercise)

`deficit-pendlay-row` stands on "a large diameter (e.g., 45lb (20kg)) cast iron weight plate with the flat surface facing up", or two side by side; the deficit should be "under 4in (10cm)". The plate GLBs are disc-only props with no surface anchor, and `aerobic-step` is fixed at 0.15 m (`docs/machine-catalog.md`), past the recommended 0.10 m. With the bar at 0.225 m and the feet 0.15 m up, the bar sits only 0.075 m above the soles: deeper than this rig's flat-back hinge reaches (the RDL already stops at the hamstrings' end range with the bar 12–16 cm below the knee, `docs/form/hinges.md`).

- Recommend: two `prop-plate-20` lying flat (disc axis vertical), side by side under the feet at x = ±0.13, with a `surface` on top at y = plate thickness (0.038 m for the 20 kg model; real cast-iron 20 kg plates are 0.03–0.05 m thick, unsourced). That is a 3.8 cm deficit, inside the catalog's recommendation. It needs a `top` surface on the plate GLBs (`m.surface(...)` as `prop-stability-ball` has) and a way to place a plate as a static floor prop.
- Fallback with what exists: `aerobic-step` (0.15 m) as the catalog's "aerobic step rated to withstand…" option. Expect the bottom pose to fail the flat-back check; I don't recommend it.

### Blocks (1 exercise)

`trap-bar-block-pull`: support "Deadlift blocks | Bumper plates | Aerobic steps", already mapped to `aerobic-step` (0.92 × 0.15 × 0.38 m). Put one step under each plate stack, long side along Z, centred at x = ±(collar + plate stack half-width) ≈ ±0.55 m, so the plates rest on the step tops. The low handles then sit at 0.15 + 0.225 = 0.375 m, below the knee (about 0.50 m on this rig) as the catalog asks ("at least below your knees"). With high handles they'd be at 0.455 m, still below the knee; use the low handles so the block pull differs from the high-handle deadlift.

### Existing equipment states

- `power-rack`: only as scenery. Every rep here starts after the walk-out, away from the hooks. Two exceptions show the rack in the catalog photos and setup: `barbell-static-hold` ("Position a power rack's safety pins slightly above the height of your knees"): put the lifter in the rack with `safetyY` a few cm under the bar's underside at lockout (about 0.70 m), which is also above the knees (about 0.50 m). Shrugs and presses: the photos show a rack behind or beside the lifter; optional. Use `rackHeightsFor` as the back squat does if it is shown, and keep it out of the camera's line to the bar.
- `aerobic-step`: block pull (above).
- No bench, cable or machine is used anywhere in this group.

## Families

The standing "hang" pose that most families start from. These are hints, with the numbers taken from `barbell-romanian-deadlift.ts`'s top pose and `cable-straight-bar-biceps-curl.ts`:

```
HANG (overhand) = { ...POSTURE_HINTS.standing, "root.pitch": 2, "hip.flex": 6, "hip.abd": 5, "knee.flex": 6,
  "clavicle.prot": 4, "clavicle.elev": 0, "shoulder.elev": 14, "shoulder.plane": 80, "shoulder.twist": 10,
  "elbow.flex": 5, "forearm.pron": 80, "wrist.flex": 0, "wrist.dev": 0, "lumbar.flex": -2, "thoracic.flex": -2, "neck.flex": 0 }
HANG (underhand) = HANG with "shoulder.twist": 0, "forearm.pron": -75
```

The heels sit at x = ±0.12 to ±0.13 (near hip width) unless noted. A bar held at the thighs is `support.kind: "standing"` with `bars: [["grip_L", "grip_R"]]` and, when it rests on the thighs, `leans` on `hip_L/R` (as the RDL). The load is `{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }`, the bar placed by `carryProp` from two `graspProp`s on `propHandles(<bar>).grip` (EZ: `outer_*`/`inner_*`; trap: `grip_*`, then `keepGraspSpan`), held with `holdGrasp(..., { at: ±halfGrip, style })`.

### Family: Standing wrist curls (2 exercises; nearest builder: none; `_standing-curl.ts` for the stance)

**Movement.** Standing upright, arms hanging straight, bar held at shoulder width (0.40 m). Only the wrists move. `standing-barbell-wrist-curl`: underhand, bar against the front of the thighs. `behind-the-back-barbell-wrist-curl`: overhand (palms backward), bar against the backs of the thighs, arms slightly behind the trunk.

- Start, underhand: HANG underhand, `wrist.flex` 0 ("palms directed forward away from you"), bar at mid-thigh, about 0.75 m up.
- End: `wrist.flex` 70–80 (the engine's limit is 80; healthy adults reach 75–80° [Soucie 2011]). The bar rises about 6–8 cm (the bar's distance from the wrist axis, about 0.08–0.09 m, times sin 70–80°, unsourced) and moves 6–8 cm forward of the thighs; "palms should be angled upward".
- Behind the back: `shoulder.elev` 10–15 with `shoulder.plane` −90 (arms a little behind the trunk, so the bar clears the buttocks), `forearm.pron` 80, `wrist.flex` 0 → 70–80. The flexing wrist lifts the bar up and back, "slightly farther behind your thighs".
- Everything else is still; the elbows stay straight (`elbow.flex` ≤ 8).

**Engine notes.** `support.kind: "standing"`, two-key rep. The bar is a hand-carried prop; the start leans on the thighs (`leans` to `hip_*` in front for the standing curl; behind the back the bar touches the backs of the thighs, and a lean on `hip_*` with the hands behind also works, since `within` is a distance). The load is a hang load at the grips. `forearms` are the only primary muscle, so check `muscle-mismatch` against a model that may give the wrist flexors little torque at 0° of flexion with a hanging bar. Tempo `LIFT_FIRST` (1.3 / 0.3 / 2.0 / 0.35 s). Real lifters often let the bar roll into the fingers at the bottom; the catalog doesn't ask for it and the grasp is fixed, so leave it out.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Stance | Upright, hip width; torso lean ≤ 8° all rep: "Maintain this upright position with straight elbows throughout your set." | Catalog |
| Grip | Shoulder width, 0.38–0.44 m; underhand (pron ≤ −60) or overhand (pron ≥ 60) | Catalog ("shoulder-width underhand grip", "shoulder-width overhand grip") |
| Wrists only | Elbow flexion ≤ 8°, shoulder elevation range ≤ 5°: "All motion should come from your wrists while you keep the rest of your body stationary." | Catalog |
| Range | Wrist flexion ≥ 65° at the top: "Your palms should be angled upward once you have fully curled your wrists." | Catalog; Soucie 2011 |
| Start | Wrist within ±10° of neutral at the bottom ("palms directed forward away from you" / "palms directed straight backward") | Catalog |
| Bar position | Front: bar within 3 cm of the front of the thighs at the start. Behind: bar behind the thighs (z behind the thigh capsules) all rep: "the bar should be directly behind your thighs" | Catalog |
| Lowering | Controlled, ≥ 1.5 s and slower than the lift | Catalog ("lowering the bar in a controlled manner") |

**Muscles.** Catalog primary: forearms (palmaris longus, flexor carpi radialis and ulnaris, flexor digitorum superficialis and profundus, flexor pollicis longus); secondary none. No EMG study of the barbell wrist curl found.

**Clipping and realism risks.** The bar against the thighs at the start (front) and the buttocks and the backs of the thighs (behind): keep 0.5–2 cm. Behind the back, the hands pass close to the glutes as the wrists curl; the arms' slight extension keeps them clear. The fingers must stay wrapped while the wrist is at 80°.

**Variants.**

| slug | Differs from base | Load (80 kg lifter, ~10 reps) | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| standing-barbell-wrist-curl | Base: underhand, bar in front of the thighs | 30 kg total | LIFT_FIRST | no | none |
| behind-the-back-barbell-wrist-curl | Overhand (pron 80), arms 10–15° extended, bar behind the thighs | 40 kg total (unsourced; behind-the-back is commonly loaded heavier) | LIFT_FIRST | no | none |

### Family: Static holds (2 exercises; nearest spec: `barbell-romanian-deadlift.ts` top pose)

**Movement.** A deadlift lockout held still: shoulders, hips and midfoot stacked, elbows straight, shoulder-width overhand grip (0.40–0.45 m), bar against the thighs without leaning back. Use the RDL's start pose (`root.pitch` 3, `hip.flex` 9, `knee.flex` 12, `shoulder.elev` 16, `shoulder.plane` 75, `forearm.pron` 80). The catalog's setup (rack pull from pins, or deadlift from the floor) is not part of the hold.

**Engine notes.** `isometric: true`: start and end are the same pose. Keep a small breathing or bracing change between the keys (`clavicle.elev` −4 → −2, or nothing) if the engine needs motion for its validators. `support.kind: "standing"`, `bars`, but **no** `leans` on the thighs: the catalog says "avoid leaning back to rest the bar on your thighs", so the bar must hang 0.5–2 cm in front of the thighs with the arms vertical. Load as RDL. Grip is the primary muscle; the model may not represent finger flexors as working against a hang load. Check `muscle-mismatch` (traps and forearms will both read). Barbell: put the power rack around the lifter, safeties at about 0.70 m (just under the bar's underside at lockout and above the knees). Axle: no rack (setup is from the floor).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Stacked | Hip ≤ 5 cm off the shoulder-to-midfoot line, shoulders not behind the hips (reuse `stackedTop` from `_smith.ts`): "Continue keeping your shoulders stacked above your hips as you avoid leaning back to rest the bar on your thighs." | Catalog |
| Bar off the thighs | Bar 0.5–3 cm in front of the thighs (not resting) | Catalog (same cue) |
| Elbows straight | ≤ 8° | Catalog ("With your elbows fully straightened") |
| Grip | Shoulder width, overhand: 0.38–0.46 m | Catalog |
| Arms square to bar | Arms within 10° of perpendicular to the bar (reuse `arms-square` from the RDL) | Catalog ("form approximately 90-degree angles with the bar") |
| Bar height (barbell) | Bar above the safety pins: pins under the bar's underside | Catalog ("without the bar contacting the pins") |
| Neck | Neutral (`checkNeutralNeck`) | Catalog |

**Muscles.** Catalog primary: forearms (intrinsic and extrinsic finger flexors); secondary none. No EMG study of a barbell hold. Axle: thick-bar grips need more finger-flexor effort for the same load (unsourced coaching consensus; no peer-reviewed number found).

**Clipping and realism risks.** Bar vs thighs: it must not sink in, and must not rest on them either. Fingers round the 50 mm axle: the fingertips won't meet the thumb; the wrap must look open, not clip into the shaft. Plates vs rack safeties (barbell): the safeties sit inside the plates' span, so the plates clear them; the shaft passes over the safety arms by a few cm.

**Variants.**

| slug | Differs from base | Load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| barbell-static-hold | Base, inside a power rack, safeties about 0.70 m | 140 kg total (unsourced; about 1.75× bodyweight, a 30 s hold for a trained lifter) | isometric, 10 s loop | no | none |
| axle-static-hold | `prop-axle-bar`, no rack | 100 kg total (unsourced) | isometric | no | Catalog allows a fat-grip barbell instead; use the axle GLB. |

### Family: Strict standing bar curls (8 exercises; nearest builder: `_standing-curl.ts`, spec `cable-straight-bar-biceps-curl.ts`)

**Movement.** Upright, hip-width stance, arms hanging, bar at the front of the thighs. The elbows flex from straight to fully flexed while the upper arms stay at the sides; the bar arcs up and back toward the shoulders. Nothing else moves. Drag curl is the exception: the upper arms travel back so the bar rises straight up along the torso.

- Start (hint): HANG underhand (`forearm.pron` −75; EZ semi-underhand −40 to −50; reverse curls +80, EZ reverse +40 to +50), `elbow.flex` 5–8, `shoulder.elev` 8–14 in `shoulder.plane` 80–90.
- End: `elbow.flex` 130–140 (≥ 130 counts as "fully flexed", `docs/form/arms.md` from [Soucie 2011]); `shoulder.elev` ≤ 15 forward of hanging ("upper arms fixed at your sides"). Bar at the front of the shoulders, about 1.25–1.30 m up and 0.10–0.15 m in front of the sternum (unsourced geometry).
- Drag curl end: `shoulder.elev` 30–40 in `shoulder.plane` −90 (upper arm behind the torso), `elbow.flex` 110–125, bar at the lower chest. The bar's path stays within ±3 cm of vertical in Z and within 1–3 cm of the torso's front surface.

**Engine notes.** `support.kind: "standing"`, `bars`, a lean on the thighs at the start only (`leans` `hip_*`, `within` about 0.16 m, as the RDL). Two-key rep, `LIFT_FIRST` tempo. The grip style for `holdGrasp`: `"underhand"` (barbell, axle), `"overhand"` (reverse), and for EZ the angled handles (see Equipment): close grip → `inner_*`; the shoulder-width and wide grips → a new `outerAngled_*`. A semi-underhand grip on the GLB's current straight `outer_*` handle forces either full supination or a deviated wrist. Hold the shoulder girdle set (`holdShouldersSet`, `SHOULDERS_SET`), and check wrists neutral within 20° (`checkWristsNeutral`). The drag curl needs a goal holding the bar's Z within ±3 cm of its start Z every frame (the path is the instruction), plus a goal keeping it off the torso surface by ≥ 0.5 cm.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Upper arms fixed | Upper arm ≤ 15° forward of hanging and swings ≤ 15° (as `standingCurl`): "Curl the bar upward by bending at your elbows while keeping your upper arms fixed at your sides (rather than allowing your upper arms to swing forward)." | Catalog; `docs/form/arms.md` |
| Full flexion | Elbow ≥ 130° at the top: "After your elbows have fully flexed…" | Catalog; Soucie 2011 |
| Full extension | Elbow ≤ 10° at the bottom: "…until your elbows have returned to an extended position." | Catalog |
| Grip width | Barbell and axle "approximately a shoulder width grip": 0.38–0.48 m. EZ close: inner camber, 0.28–0.34 m. EZ: outer camber, 0.50–0.60 m. EZ wide: outer end of the outer camber, ≥ 0.58 m. | Catalog; GLB handle positions |
| Grip | Underhand: pron ≤ −60. EZ semi-underhand: pron −30 to −60. Reverse: pron ≥ 60. EZ semi-overhand: pron +30 to +60. | Catalog |
| Upright | Torso lean ≤ 8°; EZ reverse also "shoulders should remain vertically aligned with your hips and knees" (shoulder ≤ 4 cm off the hip-knee line) | Catalog |
| Wrists | Within 20° of neutral; EZ reverse "Keep your wrists straight rather than letting the resistance from the weight bend them" | Catalog; `docs/form/arms.md` |
| Drag path | Bar moves "vertically upward in a straight line": ≤ 3 cm horizontal drift; upper arms end behind the torso (elbow tip behind the back plane) | Catalog |
| EZ reverse finish | "biceps contacting your forearms": elbow ≥ 135° | Catalog |
| Lowering | ≥ 1.5 s and slower than the lift (`checkControlledLowering`) | Catalog ("lowering … in a controlled manner"; axle: "avoid letting weight abruptly swing your forearms down") |

**Muscles.** Catalog primary: biceps group (biceps long and short heads, brachialis, brachioradialis). Secondary: forearms for axle and both reverse curls; none otherwise. Measured: straight-bar and EZ-bar curls work biceps and brachioradialis across the whole range, the EZ bar about alike [Marcolin 2018]; turning the forearm over shifts work to the brachioradialis [Kleiber 2015], so in the reverse curls brachioradialis should rival or beat biceps. The drag curl's shoulder extension recruits the posterior deltoid and lats lightly (unsourced; the catalog lists shoulder extension as a secondary joint action).

**Clipping and realism risks.** Bar vs thighs at the bottom (lean 0.5–2 cm). Forearms vs biceps at full flexion: the forearm capsule meets the upper arm's at about 140°; stop at 135–140. Bar vs chest at the top: 5–10 cm clear for the strict curl; the drag curl skims the abdomen and chest at 1–3 cm and must not sink. EZ cambers vs thighs: the camber bends toward +Z (away from the body) when held right, so rotate the bar the right way round (the `inner` and outer angled handles slope toward the lifter on the near side). Plates vs thighs at the bottom are clear (they sit outside the hips). Axle: 50 mm shaft, check the fingers' wrap.

**Variants.**

| slug | Differs from base | Load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| barbell-biceps-curl | Base: barbell, underhand, 0.42 m | 35 kg total | LIFT_FIRST | no | none |
| axle-biceps-curl | `prop-axle-bar`, underhand, 0.42 m | 30 kg total (axle GLB is 15 kg) | LIFT_FIRST | no | none |
| barbell-reverse-curl | Overhand (pron +80), 0.42 m | 25 kg total | LIFT_FIRST | no | none |
| barbell-drag-curl | Underhand 0.42 m; upper arms travel back to 30–40° behind; bar vertical against the torso; end elbow 110–125 | 30 kg total | LIFT_FIRST | no | Elbow can't reach 130° with the bar against the chest; the catalog's "fully flexed" means as far as the drag allows. Check the drag curl's top at ≥ 110°. |
| ez-bar-biceps-curl | `prop-ez-bar`, outer angled camber (0.55–0.58 m), pron −45 | 32.5 kg total (EZ GLB 10 kg) | LIFT_FIRST | no | Needs `outerAngled_*` handle. Catalog says "approximately shoulder width"; the outer camber on real bars is 1.3–1.45× biacromial. |
| close-grip-ez-bar-biceps-curl | Inner camber (`inner_*`, 0.31 m), pron −45 | 30 kg total | LIFT_FIRST | no | none |
| wide-grip-ez-bar-biceps-curl | Outer camber, hands at its outer end (0.60–0.64 m), pron −40 | 30 kg total | LIFT_FIRST | no | A real EZ bar has only two angled grips, so "EZ" and "wide EZ" both use the outer camber; separate them by 4–6 cm. |
| ez-bar-reverse-curl | Outer camber 0.50–0.58 m, semi-overhand (pron +45), wrists straight, finish elbow ≥ 135 | 25 kg total | LIFT_FIRST | no | Needs `outerAngled_*`, held from above. |

### Family: Cheat curls (2 exercises; nearest builder: `_standing-curl.ts` plus waypoints)

**Movement.** A hip-drive curl. From standing tall with the bar at the thighs, the lifter hinges slightly, then drives the hips forward and curls the bar in one movement, the elbows swinging a little forward; then he lowers the bar strictly, upright, and only then hinges again.

- W0, tall: HANG underhand, `elbow.flex` 5, bar at the thighs (as the strict curl's start).
- W1, hinge: `root.pitch` 18–25, `hip.flex` 25–32, `knee.flex` 15–22, `lumbar.flex` −2 (neutral), elbows straight, bar just above the knees, about 0.55–0.60 m up. "Sit your buttocks back while allowing your knees to bend mildly and your torso to incline slightly forward."
- W2, top: upright (`root.pitch` 0–3, `hip.flex` 0–6, `knee.flex` 0–6), `elbow.flex` 130–140, `shoulder.elev` 20–35 in `shoulder.plane` 90 ("allowing your elbows to swing a bit forward").
- Back to W0 by straightening the elbows while staying upright, the upper arms returning to the sides.

**Engine notes.** `waypoints` (3, `loopMode: "cycle"`): W0 → W1 0.7 s, W1 → W2 0.6 s (explosive; check the engine's `too-fast` limit, which tripped a 1.2 s row pull at about 265°/s at the elbow, `docs/form/pulls.md`: an elbow sweep of 130° in 0.6 s on a min-jerk path peaks near 400°/s, so use 0.8–0.9 s if it trips), hold 0.2 s, W2 → W0 2.2 s (the slow strict lowering is the point of the exercise). A two-key rep can't do it: a blend from the hinge to the top would lower the bar while straightening the hips. `support.kind: "standing"`, `bars`, lean on the thighs at W0. Underhand grasp at 0.42 m (barbell) or the EZ outer angled camber.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Hinge | At W1: hip flexion 20–35°, knee 10–25°, torso 15–25° forward, elbows ≤ 10° | Catalog ("knees to bend mildly and your torso to incline slightly forward") |
| Neutral back | Lumbar flexion within ±8° all rep (`checkFlatBack`) | Catalog ("Keep your lower back near a neutral position") |
| Hips drive | At W2: torso vertical (≤ 5°) and knees straight (≤ 8°) | Catalog ("bring your torso into a vertical position with your knees straightened") |
| Elbows swing a bit | Upper arm 15–35° forward at the top (a bit; more is out of control) | Catalog |
| Full flexion | Elbow ≥ 130° at W2 | Catalog ("After your elbows have fully bent") |
| Strict lowering | W2 → W0: torso lean ≤ 5° and hip angle change ≤ 5° while the elbows extend; lowering ≥ 1.8 s | Catalog ("Keep your torso upright and hips stationary as your biceps … control the descent") |
| No excessive arch | Lumbar extension ≤ 10° at W2 | Catalog ("instead of arching back excessively") |

**Muscles.** Catalog primary: biceps group; secondary none. No EMG study of the cheat curl found. Expect glutes and hamstrings to read during W1 → W2 (not listed); the engine's `muscle-mismatch` may flag them. That's real (the hips drive), so say so in the spec rather than reshaping the rep.

**Clipping and realism risks.** Bar vs thighs and knees at W1 (the bar hangs just above the knees: 1–3 cm in front of the thighs, no contact). Elbows swing forward at W2, so the forearms clear the chest. Bar vs chin at W2: keep ≥ 5 cm.

**Variants.**

| slug | Differs from base | Load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| barbell-cheat-curl | Base: barbell, underhand 0.42 m | 45 kg total (unsourced; about 25–30% over the strict curl) | waypoints: 0.7 / 0.6 (up) / 0.2 / 2.2 s | no | none |
| ez-bar-cheat-curl | EZ outer angled camber, pron −45 | 40 kg total | same | no | No photos; the catalog's EZ cheat instructions repeat the barbell's. Needs `outerAngled_*`. |

### Family: Standing front raises (2 exercises; nearest spec: `cable-front-raise.ts`, `standing-dumbbell-lateral-raise.ts`)

**Movement.** Upright, near-shoulder-width stance, bar in front of the thighs at shoulder width, overhand. The straight arms sweep forward and up until they are parallel to the floor, the bar at shoulder height, then lower back.

- Start (hint): HANG overhand (`forearm.pron` 80; EZ semi-overhand +45), `elbow.flex` 5–10, bar at the thighs.
- End: `shoulder.elev` 85–95 in `shoulder.plane` 85–95 (pure flexion), `elbow.flex` 5–15, bar at shoulder height (about 1.43 m, unsourced from the rig's acromion height), about 0.60–0.65 m in front of the shoulders. `clavicle.elev` and `clavicle.prot` free ("Allow your shoulder blades to move naturally").
- Torso and legs still; trunk lean within ±5° (a slight backward lean is the classic fault).

**Engine notes.** `support.kind: "standing"`, `bars`, lean on the thighs at the start. Two-key, `LIFT_FIRST`. At the top the bar's moment arm is the whole arm; with a 20 kg bar the front delts and the lower back's counterbalance both work. `effort: true` will want to lean the trunk back to balance the bar out in front: write the catalog's "keep your legs and torso stationary" as a torso-lean range of ±5° and the balance stays over the midfoot.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Elbows straight | ≤ 15° all rep: "While keeping your elbows straight" | Catalog |
| Height | Arms 80–100° from hanging at the top; bar within ±6 cm of shoulder height: "At the top, your arms should be outstretched straight in front of you, parallel to the ground." | Catalog |
| Torso still | Lean change ≤ 5°, knees still: "All the movement should occur from shoulder motion while you keep your legs and torso stationary" | Catalog |
| Grip | Shoulder width 0.38–0.48 m; overhand pron ≥ 60 (EZ: +30 to +60) | Catalog |
| Posture | Thoracic flexion ≤ 10° ("avoid standing with your shoulders rolled forward into a slouched upper back position") | Catalog |
| Bottom | Bar back in front of the thighs, arms vertical (≤ 15° from hanging) | Catalog |
| Lowering | ≥ 1.5 s, slower than the lift ("avoid letting gravity abruptly swing the weight downward") | Catalog |

**Muscles.** Catalog primary: front delts; secondary: side delts. In ten competitive bodybuilders the frontal raise gave the highest anterior deltoid and pectoralis major EMG of the raises tested [Coratella G, et al. An electromyographic analysis of lateral raise variations and frontal raise in competitive bodybuilders. *Int J Environ Res Public Health* 17(17):6015, 2020. https://pmc.ncbi.nlm.nih.gov/articles/PMC7503819/], so the pec's clavicular head will read and is real. A pronated grip gave the highest anterior deltoid EMG among three dumbbell grips (dumbbell study found in the same search; not verified in full text).

**Clipping and realism risks.** Bar vs thighs at the start. Hands and bar vs face: at the top the bar is 0.6 m out, clear. Plates vs the thighs: at 20 kg (empty bar, no plates) none; the EZ bar's plates swing in front of the hips, clear.

**Variants.**

| slug | Differs from base | Load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| barbell-front-raise | Base: barbell, overhand 0.42 m | 20 kg total (empty bar) | LIFT_FIRST | no | none |
| ez-bar-front-raise | EZ outer angled camber 0.50–0.58 m, semi-overhand (pron +45) | 17.5 kg total | LIFT_FIRST | no | Catalog also allows semi-underhand; use semi-overhand ("often used"). Needs `outerAngled_*`. |

### Family: Standing upright rows (2 exercises; nearest builder: none)

**Movement.** Standing with a slight forward lean held all set, bar in front of the thighs, overhand, mildly outside shoulder width. The elbows drive up and out to the sides while the bar rises vertically close to the torso until the upper arms are about parallel to the floor, the bar near the lower chest; then the bar lowers to the thighs.

- Start (hint): HANG overhand with `root.pitch` 6–10, `hip.flex` 8–14 ("slightly lean forward by hinging at your hips"), `shoulder.twist` 20–30, `elbow.flex` 5.
- End (hint): `shoulder.elev` 80–90 in `shoulder.plane` 10–30 (abduction, elbows slightly forward of the frontal plane), `shoulder.twist` +40 to +70 (internal rotation; the forearms hang from the elbows toward the bar), `elbow.flex` 100–125, `clavicle.elev` 10–25 (the traps shrug as the arm rises), `wrist.flex` 10–30 (the hands drop below the forearms' line on a fixed bar; unsourced). Bar at the lower sternum (about 1.20–1.30 m, unsourced), 3–8 cm in front of the chest.

**Engine notes.** `support.kind: "standing"`, `bars`, lean on the thighs at the start. `steady` the torso lean (the catalog's "maintain the slight forward lean throughout"). A goal holding the bar 2–8 cm off the torso surface every frame ("The bar should remain close to your torso … as it moves vertically"). Two-key, `LIFT_FIRST`. The shoulder internal rotation at 80–90° of abduction is the classic impingement position; do not push past `shoulder.elev` 90. The EZ grip: the catalog asks for the camber that "angle[s] downward as they move out to the sides", leaving the hands "mildly tilted toward the thumb-side" (radial deviation 5–15°): the outer angled camber held from above, with `wrist.dev` +5 to +15 (check the sign: the engine's `wrist.dev` runs −30..20).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Grip | Barbell "mildly outside shoulder-width": 0.45–0.55 m (1.1–1.35×); EZ "slightly outside shoulder-width": outer angled camber, 0.50–0.58 m | Catalog |
| Forward lean held | Torso 5–15° forward, varying ≤ 5°: "Maintain the slight forward lean throughout your set." | Catalog |
| Height | Upper arm 75–95° from hanging at the top: "people often can lift their upper arms until they are close to parallel to the ground" (EZ: "elbows are near shoulder height") | Catalog |
| Elbows lead | Elbows above the wrists (the forearms hang from the elbows) at the top; elbows out to the sides (shoulder plane ≤ 40°) | Catalog ("driving your elbows upward and out to your sides") |
| Bar close | Bar 1–8 cm off the torso surface all rep; horizontal drift ≤ 6 cm | Catalog |
| Bottom | Elbows ≤ 10°, bar in front of the thighs | Catalog |
| Lowering | ≥ 1.5 s, slower than the lift | Catalog (EZ: "actively control the descent") |

**Muscles.** Catalog primary: side delts, upper traps (lateral deltoid, supraspinatus); secondary: front delts. Wider grips raise deltoid and trapezius EMG and lower biceps EMG [McAllister 2013]. Biceps will read in the model; the catalog doesn't list them, and they really do flex the elbow here. Keep the grip at the wide end of the allowed range to keep them below the delts.

**Clipping and realism risks.** Bar vs belly and chest: the bar rides 2–8 cm off them; the risk is sinking into the abdomen at mid-height. Hands vs chest at the top: the knuckles point down and toward the chest; keep the fist capsules ≥ 1 cm off. Elbows vs head: not close. Plates vs thighs: none on an empty bar; with plates the discs pass in front of the hips, clear.

**Variants.**

| slug | Differs from base | Load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| barbell-upright-row | Base: barbell, overhand 0.50 m, slight lean | 35 kg total | LIFT_FIRST | no | none |
| ez-bar-upright-row | EZ outer angled camber, overhand, radial deviation 5–15°, upright (the EZ setup asks for no lean) | 30 kg total | LIFT_FIRST | no | The EZ instructions don't ask for the forward lean; stand upright (lean ≤ 5°). No photos. Needs `outerAngled_*`. |

### Family: Shrugs (6 exercises; nearest spec: `smith-machine-shrug.ts`)

**Movement.** Standing tall, elbows straight; only the shoulder girdle moves: the shoulders rise toward the ears and lower a little below their resting height.

- Start (hint, as the Smith shrug): HANG overhand with `clavicle.elev` −8 ("a little lower than where they are normally situated").
- End: `clavicle.elev` +28 to +32 (the engine's limit is 35), elbows straight, neck neutral. The bar rises about 6–9 cm (unsourced; the Smith shrug's carriage travel is the place to measure the rig's number).
- Snatch grip: shoulders abducted so the bar sits at the hip crease (see the variants table). Behind the back: bar behind the thighs, arms 5–10° extended. Trap bar: neutral grip at the handles 0.62 m apart, arms about 10° abducted. Overhead: bar locked out overhead, `shoulder.elev` 165–175, `clavicle.elev` +10 → +32.
- Cheat shrug: start hinged with the bar just above the knees (`root.pitch` 15–25, `hip.flex` 20–30, `knee.flex` 15–25, `clavicle.elev` −8); end upright, shrugged (`clavicle.elev` +30, hips and knees ≤ 6°).

**Engine notes.** `support.kind: "standing"`, two-key, `bars` for the straight bars; the trap bar has two handles (`keepGraspSpan`). Load: a hang load at the grips. The overhead shrug's load is a hang load pressing down through straight arms (`grip: "press"` if the engine distinguishes). Tempo: shrug up 1.0 s, 0.5 s squeeze, down 1.5 s, 0.3 s stretch (unsourced; same shape as `LIFT_FIRST`); the cheat shrug lifts explosively (0.5–0.7 s) from the hinge. The behind-the-back shrug's bar meets the buttocks as it rises: the catalog accepts "a limited range of motion" there, so measure the rig's clearance and let the shrug stop where the bar meets the glutes (≥ +15° of elevation, unsourced). Trap bar: `prop-trap-bar` high handles (see Equipment), if added.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Elbows straight | ≤ 10° all rep: "while keeping your elbows extended" | Catalog |
| Range | `clavicle.elev` rises ≥ 25°: "through your available range of motion"; overhead: "fully up toward your ears" | Catalog |
| Stretch | Bottom `clavicle.elev` ≤ −4°: "your shoulders should ideally be positioned a little lower than where they are normally situated while standing at rest" | Catalog |
| Neck neutral | `checkNeutralNeck` | Catalog |
| Still body | Hips, knees, torso lean change ≤ 5° (all but the cheat shrug) | Catalog ("keep the rest of your body stationary", overhead) |
| Grip widths | Barbell: shoulder width, 0.38–0.48 m; snatch: bar at the hip crease (see below); behind the back: 0.38–0.48 m; trap bar: handles 0.62 m; overhead: "moderately outside shoulder width", 0.60–0.75 m | Catalog |
| Snatch grip | Bar within ±3 cm of the hip crease height at lockout: "A true snatch grip results in the bar being level with the crease of your hip" | Catalog |
| Overhead lockout | Bar over the shoulders and the midfoot (≤ 4 cm), lumbar extension ≤ 10°: "avoid leaning back through excessive lower back arching" | Catalog |
| Cheat shrug | Hinge to the bar 2–8 cm above the knees; extend hips and knees fully while shrugging; lumbar neutral | Catalog ("Mildly hinge … until it is positioned slightly above your knees") |
| Lowering | Controlled, ≥ 1.2 s (overhead: "avoid letting your shoulders drop abruptly") | Catalog |

**Muscles.** Catalog primary: upper traps (upper trapezius, levator scapulae); secondary: forearms and upper back (overhead: front delts, upper back, serratus). The shrug gives the highest upper-trapezius EMG of the trapezius exercises tested [Ekstrom 2003]. With the arms abducted 30° the upper and lower trapezius work harder than at 0° [Pizzari 2014], so the snatch-grip (arms 30–35° out) and trap-bar (about 10°) shrugs should read the traps at least as high as the standard one. Overhead shrugs drop levator scapulae and rhomboid activity (same search: "LS and RM activity is decreased with the ShrugOverhead", PubMed 26625348, not verified in full text).

**Clipping and realism risks.** Bar vs thighs (front) and buttocks (behind): the shrug drags the bar up the thighs; keep 0.5–2 cm, don't let it sink. Snatch grip: the fists' outer edges vs the collars. The collars sit at ±0.655 m; a 1.05 m grip leaves 0.13 m from the hand's centre to the collar, clear. At the catalog's 45° approximation the hands come within 2–4 cm of the collars (see the variants table). Overhead: the arms vs the ears at full shrug: the upper arms come within 2–4 cm of the head's sides; the head stays neutral (no forward poke). Trap bar: the frame's front and back rails at z = ±0.32 vs the shins and calves: stand with the ankles under the handles' centres (z ≈ 0).

**Variants.**

| slug | Differs from base | Load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| barbell-shrug | Base: barbell, overhand 0.42 m, bar in front of the thighs | 100 kg total | 1.0 / 0.5 / 1.5 / 0.3 s | no | none |
| snatch-grip-shrug | Overhand ~1.00–1.10 m (bar at the hip crease; arms about 30–35° from the torso in the frontal plane: `shoulder.elev` 30–35, `shoulder.plane` 0–15) | 80 kg total | same | no | **Conflict:** the catalog's 45°-from-torso approximation puts the hands about 1.24 m apart on this rig (half-width 0.20 + 0.60 × sin 45°), within 3 cm of the collars, and the bar above the hip crease. Follow the catalog's primary definition (bar at the hip crease). The catalog's alternative name "Snatch Grip RDL" is wrong for a shrug; ignore it. |
| barbell-behind-the-back-shrug | Overhand 0.42 m, bar behind the thighs, `shoulder.plane` −90, `shoulder.elev` 5–10 | 80 kg total | same | no | Range may stop early where the bar meets the buttocks, as the catalog allows. |
| trap-bar-shrug | `prop-trap-bar` (high handles if modelled), neutral grip (pron 0), handles 0.62 m apart | 120 kg total (trap bar 25 kg) | same | no | Needs `gripHigh_*` (Equipment); else uses the low handles, which only matters for the setup, not the rep. |
| barbell-cheat-shrug | Start hinged, bar just above the knees; hips and knees extend explosively while shrugging; down while hinging | 120 kg total | up 0.6 s / top 0.3 s / down 1.4 s / bottom 0.3 s | no | Two-key works (hinge+depressed ↔ upright+shrugged). The catalog's alternative name is "power shrug". |
| barbell-overhead-shrug | Bar locked out overhead, overhand 0.65–0.75 m, `shoulder.elev` 165–175; `clavicle.elev` +10 → +32 | 50 kg total | same | no | No photos. `clavicle.elev` at the start is already raised by the overhead position; the range is the girdle's top 20–25°. Check `shoulder.elev` near 180 doesn't sit on its limit. |

### Family: Bent-over free-bar rows (9 exercises; nearest: `barbell-romanian-deadlift.ts` for the hinge, `_rows.ts` for the pull checks and tempo)

**Movement.** Hip-width stance, the bar over the midfoot. The lifter holds a flat-backed hinge (shins near vertical, knees mildly bent) and rows the bar from straight arms to the abdomen, elbows driving back and up, shoulder blades retracting; the torso angle stays fixed. Variants change the torso angle, grip, elbow flare, where the bar touches, and whether it rests on the floor.

- Start, standard row (hint, from the RDL's bottom pose): `root.z` −0.2, `root.pitch` 70–76, `hip.flex` 90–98, `knee.flex` 14–20, `lumbar.flex` −2, `thoracic.flex` 0, `neck.flex` 4–8, `shoulder.elev` 70–75 relative to the trunk, i.e. arms vertical to the floor (`shoulder.plane` 85–90), `clavicle.prot` +10 to +20 (blades apart), `elbow.flex` 5, `forearm.pron` 80 (underhand −75). Bar 12–16 cm below the knees (about 0.34–0.38 m up), plates 0.11–0.15 m off the floor. On this rig the flat-back hinge stops at a torso about 72–74° forward (`docs/form/hinges.md`), so "as close to horizontal as your hamstring flexibility permits" lands there.
- End: elbows at or behind the torso's back plane (`elbowBehind` ≥ 0), `elbow.flex` 85–105, `clavicle.prot` −15 to −25 (retracted), bar touching or within 3 cm of the upper abdomen (just below the sternum). Flare (`flareDeg`): overhand about 45° ("near a 45-degree angle with your torso"), underhand and Yates 10–30° ("tucked"), high row 75–90° ("T-shape").
- The hips, knees and spine don't move (all but the cheat row).

**Engine notes.** `support.kind: "standing"`, `bars`, `effort: true`. Feet planted (`plantBothFeet`). `steady: [torsoAngle]` holds the hinge at one value through the rep without fixing which. The load is a hang load at the grips. A hinge with a hanging bar is what the RDL already solves; reuse its bar-over-midfoot goal (bar within 5 cm of the midfoot in Z through the pull, which a row breaks slightly: the bar travels up and a little back toward the abdomen, so allow 0–10 cm behind the start). `PULL_TEMPO` (1.5 pull / 0.5 squeeze / 2.2 return / 0.4 stretch) and `PULL_PHASES` from `_rows.ts`, with `bladesTogether`, `bladesApart`, `armsStraight`, `elbowsReachTorso`, `controlledReturn`, `flareDeg`. Each is a two-key rep, except:

- **Pendlay and deficit Pendlay:** the bar comes to "a dead stop on the ground" between reps. The engine has no way to drop a hand load to zero while the bar rests on the floor; keep the full load with the bar resting (the lifter "pre-tensions", and the bar sits 0–5 mm above the floor). Plates on the floor: required contact, plate bottom at y = 0 at the start key. The pull is explosive: about 0.6–0.8 s; check `too-fast` (`docs/form/pulls.md` saw it at 1.2 s for a cable row, about 265°/s at the elbow). The lowering is "typically … very quick": 0.8 s, then a 0.6 s dead stop.
- **Cheat row:** two-key with the torso changing. Start: the standard hinge. End: torso 35–50° forward (`root.pitch` 35–50, `hip.flex` 45–60), bar at the lower abdomen, elbows behind the torso. Fast pull (0.7 s), "quick" but controlled lowering (1.2 s).
- **Deficit Pendlay:** the lifter stands on a platform (see Equipment, "Standing on a plate"). The bar starts 0.225 m above the floor, but 0.19 m above the soles on a 20 kg plate.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Hinge depth | Torso ≥ 60° forward of vertical (rows), 35–55° (Yates), 35–50° at the top of the cheat row; plates ≥ 1 cm off the floor except Pendlay: "incline your torso as close to horizontal as your hamstring flexibility permits with a flat back" / "the plates should not touch the ground" | Catalog; hinges.md (rig's limit 72–74°) |
| Torso fixed | Torso angle varies ≤ 5° (all but cheat): "keep your torso in a fixed hinged position as you maintain the same angle of bend in your hips and knees" | Catalog |
| Shins and knees | Knee 9–25°, shin lean ≤ 5 cm (Pendlay: knee ≤ 45°, mild forward shift allowed) | Catalog ("do not keep your knees fully straight", "shins should remain vertical (or close to vertical)") |
| Flat back, neck | `checkFlatBack`, `checkNeutralNeck` | Catalog |
| Touch | Bar ≤ 3 cm from the torso surface at the top: upper abdomen (rows, Pendlay), lower abdomen (Yates, cheat row), chest (high row: "finish with the bar close to reaching it") | Catalog |
| Elbows behind | Elbow at or behind the torso's back plane at the top (`elbowsReachTorso`): "your elbows being behind your torso (or at least aligned with your torso)" | Catalog |
| Flare | Overhand rows: 35–55°; underhand and Yates: ≤ 30°; high row: 70–95° | Catalog; Gill, SBS |
| Retraction | Blades together at the top, apart at the bottom (`bladesTogether`, `bladesApart`) | Catalog; Gill, SBS |
| Arms straight | Elbows ≤ 10° at the bottom (`armsStraight`) | Catalog |
| Grip | Overhand rows: "slightly outside shoulder-width", 0.45–0.55 m; underhand and Yates: "near shoulder-width", 0.40–0.48 m; high row: elbow-to-elbow width with the arms out (`2 × (0.20 + 0.30)`), 0.90–1.05 m | Catalog |
| Dead stop (Pendlay) | Plates on the floor, ≥ 0.5 s still: "Allow the weight to come to a dead stop on the ground for a moment" | Catalog |
| Cheat row | Torso still "somewhat inclined at the top"; lumbar neutral while the hips extend | Catalog |
| Tempo | Return ≥ 1.5 s and slower than the pull (`controlledReturn`), except Pendlay and cheat | Catalog ("lowering the bar in a controlled manner"); pulls.md |

**Muscles.** Catalog primary: lats, rear delts, upper back (latissimus dorsi, teres major, rhomboids, all three trapezius parts, posterior deltoid). High row: rear delts and upper back only (no lats). Secondary: forearms, biceps, lower back, upper traps; high row also side delts. Measured: the standing bent-over row recruits the back broadly and loads the lumbar spine most of the rows tested [Fenwick 2009]; tucked rows favour the lats, flared rows the traps and rear and side delts [Padovan 2025; Gill, SBS]. In the model expect erector spinae, glutes and hamstrings to read high holding the hinge; the catalog lists lower back as secondary, so that is right. Glutes and hamstrings aren't listed: if `muscle-mismatch` fires, leave it and say why (they hold the hinge).

**Clipping and realism risks.** Bar vs thighs and knees during the pull: the bar travels up the front of the thighs at 1–5 cm; it must not sink into the knees at the start or the thighs at mid-pull. Bar vs abdomen at the top: touch, don't sink (0–3 cm). Plates vs floor at the bottom: ≥ 1 cm off (rows) or exactly on (Pendlay). Plates vs shins: the plates are outside the feet (sleeves start at ±0.675 m), clear. Elbows vs the torso's sides in the tucked rows: the upper arm brushes the ribs; keep ≥ 1 cm. Hands vs knees at the start of the Pendlay: the hands are just outside the knees at shoulder-width-plus grip; with the knees at 35–45° the kneecaps come forward toward the bar: keep the bar ≥ 2 cm in front of the shins.

**Variants.**

| slug | Differs from base | Load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| bent-over-barbell-row | Base: barbell, overhand 0.50 m, torso 65–75°, flare 45°, bar to the upper abdomen | 70 kg total | PULL_TEMPO | no | none |
| bent-over-underhand-grip-barbell-row | Underhand (pron −75) 0.44 m, flare ≤ 30°, bar to the abdomen | 70 kg total | PULL_TEMPO | no | none |
| bent-over-axle-row | `prop-axle-bar`, overhand 0.50 m | 55 kg total | PULL_TEMPO | no | none |
| bent-over-barbell-high-row | Overhand 0.95–1.0 m, flare 75–90°, bar to the chest (mid-sternum), `elbow.flex` 80–95 at the top | 45 kg total | PULL_TEMPO | no | No photos. Primary muscles exclude the lats: a lat-heavy reading is a pose fault (elbows too low). |
| overhand-grip-yates-row | Overhand 0.44 m, torso 35–55° forward with the hanging bar near the knees, flare ≤ 30° ("tucked reasonably close"), bar to the lower abdomen | 80 kg total | PULL_TEMPO | no | Sources disagree on the angle: Yates himself about 20–30° from vertical [Yates row coaching]; the catalog's "until you have lowered the bar near your knees" gives about 40–50° on this rig. Follow the catalog. |
| underhand-grip-yates-row | As the overhand Yates row, underhand (pron −75), "tucked close" (flare ≤ 25°) | 80 kg total | PULL_TEMPO | no | as above |
| pendlay-row | Overhand 0.50 m, bar from the floor (0.225 m) every rep, torso 80–90° (near parallel), knee 30–45°, hip 105–115, explosive pull, quick lowering, dead stop | 70 kg total | pull 0.7 s / squeeze 0.2 / lower 0.8 / floor 0.6 s | no | The rig's flat-back hinge stopped at a torso 72–74° forward with the bar 12–16 cm below the knee; reaching a floor bar needs more knee bend (the catalog allows "your knees to shift mildly forward"). Verify the bottom passes `checkFlatBack`; if not, raise the plates on two `aerobic-step`s (the catalog's own fallback: "you can elevate the plates on top of aerobic steps"). |
| deficit-pendlay-row | As Pendlay, standing on a flat 20 kg plate (0.038 m) or two side by side | 60 kg total | as Pendlay | no | Needs a standing plate (Equipment). With `aerobic-step` (0.15 m) the bar sits only 7.5 cm above the soles, likely past the rig's flat-back range. |
| barbell-cheat-row | Overhand 0.48 m, start as the base; end torso 35–50°, bar at the lower abdomen; hips snap forward during the pull | 90 kg total | pull 0.7 / top 0.2 / lower 1.2 / bottom 0.4 s | no | Two-key with a changing torso. `steady` torso must not be used. |

### Family: Trap-bar and axle pulls (5 exercises; nearest spec: `barbell-romanian-deadlift.ts`, `smith-machine-romanian-deadlift.ts`)

**Movement.** A pull from a dead stop (floor or blocks) to a stacked lockout, or for the trap-bar RDL a hinge down from standing. The trap bar puts the handles beside the body (x = ±0.31 m, neutral grip), so the torso can stay more upright and the knees bend more than in a straight-bar pull [Swinton 2011]; the axle deadlift is a conventional deadlift with the bar over the midfoot against the shins.

| Key pose (hint) | Axle deadlift, bar 0.225 m | Trap, low handles 0.225 m | Trap, high handles 0.305 m | Trap block pull, low handles 0.375 m | Lockout (all) |
|---|---|---|---|---|---|
| `root.pitch` (torso forward) | 45–55 | 35–45 | 30–40 | 25–35 | 0–3 |
| `hip.flex` | 85–100 | 80–95 | 70–85 | 55–70 | 0–8 |
| `knee.flex` | 60–85 [Lee 2018: 85] | 85–100 | 70–85 | 45–60 | 0–8 |
| `ankle.dorsi` | 12–20 | 18–28 | 14–22 | 8–15 | 0–4 |
| Arms | vertical, `shoulder.plane` 85, `elev` ~ trunk angle | vertical in side view, 8–12° abducted (hands 0.62 m apart) | same | same | hanging; trap: 8–12° abducted |
| Grip | overhand, `forearm.pron` 80, 0.42–0.46 m | neutral, pron 0 | neutral | neutral | — |

Hip and knee numbers for the trap bar and block pull are unsourced geometry for the 1.78 m rig, set so that the grips meet the handle heights with a flat back; Swinton 2011 and Camara 2016 give moments and EMG, not angles. Treat them as hints and let the least-effort solve settle them.

- Trap-bar RDL: start = lockout (high handles); end = the RDL's end range on this rig (`hip.flex` 92–98, torso 70–76°, `knee.flex` 9–20, shins vertical), hands at about 0.35–0.38 m beside the legs, plates 4–8 cm off the floor with high handles. The bar travels straight down (handles within ±4 cm of the midfoot in Z).

**Engine notes.** `support.kind: "standing"`; `bars: [["grip_L", "grip_R"]]` (for the trap bar too: one rigid bar in two hands). The load is a hang load (`with: "grip_R"`). Axle lockout: `leans` on the thighs as the RDL. Trap-bar lockout: no lean; the hands hang beside the thighs, and a 0.62 m handle spacing keeps them 2–5 cm off the thighs' outer surface (unsourced; check). The trap bar has two handles: `keepGraspSpan(body, gL, gR, prop)`. Two-key rep for all five: floor (or block) start ↔ lockout. The rep starts at the bottom: `progress` = bar height, `tempo` up 1.3 s / top 0.4 s / down 1.8 s / bottom 0.6 s (the catalog's "dead stop … for a moment"). The dead stop can't zero the hand load (see the rows); keep the bar 0–5 mm above its rest and the load on the hands ("pre-tension"). Plates on the floor (or blocks) at the start key are a required contact (plate bottom at y = 0 or 0.15). Trap-bar RDL: `hypertrophyTempo("toStart")` as the barbell RDL, starts standing. Block pull: two `aerobic-step`s under the plate stacks.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Stance | Hip to shoulder width: heels ±0.12 to ±0.20 m; inside the hex, ankles under the handles' centres (z within ±4 cm of the handle centre) | Catalog ("stand within the middle of the trap bar") |
| Centred grip | Each hand within ±2 cm of its handle's centre: "firmly grasp the center of the handles" (the bar tips otherwise) | Catalog |
| Bar over midfoot (axle) | Bar within 3 cm of the midfoot in Z at the start, ≤ 3 cm from the shins: "the middle of your feet under the bar … about one inch (2.5cm) away from the shins" | Catalog |
| Flat back | `checkFlatBack` (lumbar within ±8°), `checkNeutralNeck` | Catalog ("Keep your lower back flat and chest up") |
| Hips don't shoot | From the start to the bar passing the knees, torso angle changes ≤ 10° ("your torso should remain in a similar position when initiating the pull rather than inclining further toward horizontal") | Catalog |
| Bar close (axle) | Bar ≤ 3 cm from the legs all the way up | Catalog ("the bar close to your legs") |
| Lockout stacked | Hip ≤ 5 cm off the shoulder-to-midfoot line, shoulders not behind the hips (`stackedTop`) | Catalog |
| Elbows straight | ≤ 10° all rep | Catalog ("With your elbows fully straightened") |
| Dead stop | Bar at rest ≥ 0.5 s at the bottom (pulls) | Catalog |
| Trap RDL | Knees 9–20° and shins vertical (`softKnees`, `shinsVertical`), hips move ≥ 45° and more than twice the knees (`hipHinge`), hands at least below the knees at the bottom, plates off the floor | Catalog; hinges.md |
| Block height | Handles below the knees at the start | Catalog ("position the handles … at least below your knees") |
| Feet planted | Soles flat all rep | Catalog |

**Muscles.** Catalog primary: trap-bar deadlifts and block pull: glutes, adductors (gluteus maximus, adductor magnus); trap RDL: hamstrings, glutes, adductors; axle deadlift: forearms (grip). Secondary: hamstrings, forearms, lower back, quads, upper back (trap pulls); forearms, lower back, upper back (trap RDL); hamstrings, glutes, adductors (axle). Measured: the hex bar loads the knee more and the hip and lumbar spine less than a straight bar [Swinton 2011]; vastus lateralis EMG is higher and biceps femoris and erectors lower [Camara 2016]. Expect the quads to read close to the glutes in the low-handle trap pull. The catalog lists quads as secondary, so that agrees. For the axle deadlift the catalog's only primary is forearms (grip); the legs and back will dominate the model's numbers. That's a `muscle-mismatch` the model can't avoid (the model may not carry finger flexors against a hang load), so explain it in the spec.

**Clipping and realism risks.** Trap bar: the shins and knees inside the hex. The front and back rails at z = ±0.32 m sit at 0.225 m height (low handles), mid-shin; with the knees at 85–100° the shins tilt forward about 20–25° and the knees travel 0.15–0.20 m forward of the ankles, staying inside the front rail if the ankles are centred (z ≈ 0). The hands' fists vs the frame's side members (x = ±0.42): clear. The thighs vs the hands at lockout: 2–5 cm. Axle: bar vs shins at the start and knees on the way up: touch, not sink (0–3 cm). Plates vs aerobic steps: the plates must rest on the steps' top faces at the start, not hang over the edge (the step is 0.38 m deep, the plate 0.45 m in diameter, so the plate overhangs ±3.5 cm front and back; acceptable). Trap RDL: plates vs floor at the bottom.

**Variants.**

| slug | Differs from base | Load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| low-handle-trap-bar-deadlift | Base: `prop-trap-bar`, low handles (0.225 m), floor start, neutral grip | 130 kg total (trap bar 25 kg) | 1.3 / 0.4 / 1.8 / 0.6 s | no | none |
| high-handle-trap-bar-deadlift | High handles (0.305 m) | 140 kg total | same | no | Needs `gripHigh_*` (Equipment). Catalog photo `_c` is misfiled. |
| trap-bar-block-pull | Low handles, plates on two `aerobic-step`s, handles at 0.375 m | 150 kg total | same | no | Catalog allows high or low handles; low keeps it distinct. |
| trap-bar-romanian-deadlift | High handles; starts standing, hinges to the hamstrings' end range, plates never touch | 100 kg total | `hypertrophyTempo("toStart")` (2 s down, 1.5 s up, 0.4 s pause) | no | No photos. If high handles aren't modelled, low handles give plates 13–15 cm off the floor at the bottom: fine. |
| axle-deadlift | `prop-axle-bar`, conventional stance, overhand 0.42–0.46 m, bar over the midfoot | 120 kg total | 1.3 / 0.4 / 1.8 / 0.6 s | no | No photos. The conventional barbell deadlift isn't in this group; if another group builds one, share its builder. |

### Family: Standing strict overhead presses (7 exercises; nearest spec: `smith-machine-overhead-press.ts`)

**Movement.** Standing, feet about shoulder width, glutes and quads tight, legs straight all rep. The front press: the bar lowers from lockout to the collarbone and presses back up, the head moving back out of the bar's way and then "through" at the top. The behind-the-neck press: the bar lowers from lockout behind the head to the base of the neck and presses back up, the head still.

- Front press bottom (hint, from the Smith OHP's bottom adapted to standing): `...POSTURE_HINTS.standing`, `lumbar.flex` −6 to −10 ("naturally allowing your lower back to arch mildly"), `thoracic.flex` −4, `neck.flex` −10 to −20 (chin tucked or tilted back), `clavicle.elev` 2–6, `shoulder.elev` 80–90, `shoulder.plane` 40–55 (the catalog's "45 degrees" of flare; its 0° flare is elbows straight forward, plane 90), `shoulder.twist` −55 to −65, `elbow.flex` 110–125, `forearm.pron` 80, `wrist.flex` −10 to −25 (bar in the heels of the palms). The bar touches the collarbone or upper chest; elbows just in front of the bar; forearms vertical seen from the front.
- Front press top: `shoulder.elev` 160–175, `shoulder.plane` 40–60, `shoulder.twist` −30 to −45, `elbow.flex` 3–10, `clavicle.elev` 15–25 (the girdle shrugs and rotates up under a locked-out bar), `neck.flex` 0 to +5 ("your ears are close to being under the bar"). The bar over the shoulder joints, hips and midfoot (≤ 4 cm in Z).
- Behind-the-neck bottom: `shoulder.elev` 85–100 in `shoulder.plane` −5 to +10 (frontal), `shoulder.twist` −80 to −95 (strong external rotation, close to the engine's −100 limit), `elbow.flex` 95–115, forearms vertical seen from the side ("keep your elbows stacked under the bar"), `neck.flex` 5–15 (a mild chin tuck is allowed), bar resting lightly on the upper traps "just under the base of your neck" (the `traps` anchor). Top as the front press, with `shoulder.plane` 10–30.

**Engine notes.** `support.kind: "standing"`, `bars`, feet planted, `effort: true`. The bar is a hand-carried prop held with `style: "overhand"` (`press` grip). Load: the weight at the grips pushing down (as `smith-machine-overhead-press.ts` but with no carriage). Two-key rep with a moving head: the hard part is the face. On the front press the bar passes the chin, nose and forehead at 2–4 cm with the neck extended; a blend between a chin-tucked bottom and a head-through top passes the face with the head halfway, so add a goal keeping the bar's axis ≥ (bar radius + 2 cm) from the head's collider every frame, and if the solve still clips, a waypoint at the bar's forehead height with the neck still at −15. The behind-the-neck press passes the back of the head: the same clearance goal against the occiput, the head flexing slightly forward. Tempo: front 1.5 s up / 0.4 s top / 1.8 s down / 0.3 s bottom (`docs/form/presses.md`); behind-the-neck "in a slow and controlled manner": 2.5 s down. The pause press holds 2.0 s at the collarbone. The behind-the-neck reps start at lockout (`progress` = bar height falling first).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Grip width | OHP: "index fingers directly outside the outer aspects of your shoulders", 0.47–0.61 m (1.15–1.5×; the Smith rep uses 0.54 m). Close: "near shoulder width apart", 0.38–0.46 m. Wide: one hand-width wider than the OHP, 0.64–0.74 m. BTN: "midway points between your elbows and the outer aspect of your shoulders" with the arms out, 0.66–0.76 m. Wide BTN: one hand-width wider than BTN, 0.80–0.90 m. Axle: as the OHP. | Catalog; Smith OHP rep |
| Rack (front) | Bar at the collarbone or upper chest (≤ 3 cm off the skin) at the bottom; elbows just in front of the bar; forearms within 15° of vertical seen from the front; flare 30–60° (close grip: tucked, 15–40°; wide: flared, 50–75°) | Catalog |
| Wrists | Wrist extension ≤ 30° ("avoid holding the bar with your wrists cocked back"); bar over the forearm bones | Catalog; Rippetoe 2011 via presses.md |
| Legs | Knees ≤ 5° all rep: "While keeping your legs straight … Avoid using your legs to help with driving the bar up. This is not a push press." | Catalog |
| Lean | Lumbar extension ≤ 12° and constant within 4°: "Do not lean back any further or excessively arch your lower back." | Catalog |
| Bar path | Front: bar within 5 cm forward of its lockout Z at every height above the head ("as close to a straight bar path as you can perform"). BTN: bar stays over or behind the shoulder joints; Bradford is separate. | Catalog |
| Head | Front: chin back at the bottom (`neck.flex` ≤ −8), back to within 0–8° at lockout; never touches the bar (≥ 2 cm clear). BTN: head still, a mild tuck allowed. | Catalog |
| Lockout | Elbows ≤ 10°; bar within 4 cm of the line through the shoulders, hips and midfoot ("a straight line down from the bar that passes through your shoulders, hips, knees, and the middle of your feet") | Catalog |
| BTN depth | Bar lightly touches the upper traps (0–2 cm from the `traps` surface), elbows stacked under the bar (forearm within 15° of vertical in side view) | Catalog ("lightly contacts your upper back muscles just under the base of your neck") |
| Pause | Bar still (≤ 1 cm of motion) for 1.8–2.5 s at the collarbone: "pause in that position … for … approximately two seconds" | Catalog |
| Lowering | Front ≥ 1.5 s; BTN ≥ 2.0 s ("slow and controlled") | Catalog |

**Muscles.** Catalog primary: front delts (OHP, close, wide, pause, axle); side and front delts (both behind-the-neck presses). Secondary: side delts, triceps, upper traps, upper back, serratus (BTN: triceps, upper traps, upper back, serratus). Measured: standing barbell presses give less anterior deltoid and more triceps than standing dumbbell presses [Saeterbakken 2013]; behind the neck raises medial and posterior deltoid EMG, in front the pectoralis major [Coratella 2022]. `docs/form/presses.md` notes the Smith OHP reads side delts 58% against front delts 27% on this shoulder model, a model artefact. Expect the same here for the front presses and note it.

**Clipping and realism risks.** Bar vs face (front press: chin, nose, forehead) and vs the back of the head (BTN): the dominant risk. Hands vs shoulders at the bottom: the fists sit just outside and in front of the deltoids; close grip: fists vs the chest (≥ 1 cm). Upper arms vs ears at lockout: 2–5 cm. Shoulder external rotation at the BTN bottom near the engine's −100 limit: QA warns when a joint sits at a limit; widen the grip inside the catalog's range rather than forcing it. Plates (if any) vs the rack, if shown: keep the rack out of the bar's path.

**Variants.**

| slug | Differs from base | Load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| barbell-overhead-press | Base: front press, grip 0.54 m | 50 kg total | 1.5 / 0.4 / 1.8 / 0.3 s | no | none |
| close-grip-barbell-overhead-press | Grip 0.40–0.44 m, elbows tucked (flare 15–40°); the bar may stop 2–4 cm short of the collarbone | 45 kg total | same | no | The catalog allows not touching ("no need to force yourself into that position"); check depth as within 5 cm of the collarbone. |
| wide-grip-barbell-overhead-press | Grip 0.66–0.70 m, elbows flared (50–75°) | 45 kg total | same | no | No photos. |
| pause-barbell-overhead-press | Base with a 2.0 s pause at the collarbone | 42.5 kg total | 1.5 / 0.4 / 1.8 / 2.0 s | no | none |
| axle-strict-press | `prop-axle-bar`, grip 0.50–0.56 m, front press | 45 kg total (axle 15 kg) | 1.5 / 0.4 / 1.8 / 0.3 s | no | No catalog instructions or photos: follow the catalog's OHP and a strict press from the shoulders (no leg drive). Strongman axle presses usually start from a clean; that's the clean-and-press below. |
| standing-barbell-behind-the-neck-overhead-press | Grip 0.70 m; starts at lockout, lowers behind the head to the upper traps | 40 kg total | 1.5 up / 0.4 top / 2.5 down / 0.3 s | no | none |
| wide-grip-barbell-behind-the-neck-overhead-press | Grip 0.84 m, more flare | 35 kg total | same | no | At 0.84 m (2.1×) the bottom needs less external rotation; it should relieve the limit warning. |

### Family: Multi-stage overhead presses (3 exercises; nearest spec: `smith-machine-overhead-press.ts` plus `waypoints`)

The overhead end of each rep is the strict press's lockout (above). What differs is the path, which no two-key blend can make: the leg dip and drive of the push press, the bar's trip over the head in the Bradford press, and the floor-to-shoulder clean of the axle clean and press. All three use `waypoints` with `loopMode: "cycle"`, except the Bradford press, which can use `"pingpong"`.

**Push press, waypoints** (grip 0.48–0.55 m, "mildly outside shoulder width"; heels about hip width, toes slightly out):

| W | Pose (hint) | Bar | Time to reach, hold |
|---|---|---|---|
| W0 rack | Standing, `knee.flex` 3; front rack as the catalog asks: `shoulder.elev` 85–95 in `shoulder.plane` 85–90 ("upper arms parallel to the ground"), `elbow.flex` 140–150, `forearm.pron` 80, `wrist.flex` −60 to −70 (fingers wrapped, bar on the shoulders, not the hands), `neck.flex` −10 (chin back) | On the front delts and clavicles (`frontRack_L/R`, within 2 cm of the skin) | hold 0.5 s |
| W1 dip | `knee.flex` 20–30, `hip.flex` 10–18, `ankle.dorsi` 12–18, torso vertical (lean ≤ 5°), heels down, elbows still up | Drops 8–12 cm (unsourced; "a quarter squat") | 0.5 s |
| W2 drive | Knees and hips straight (≤ 5°), heels may rise 0–3 cm ("you can allow your heels to lift up slightly"); arms start to press: `shoulder.elev` 90, `shoulder.plane` 45, `shoulder.twist` −60, `elbow.flex` 100 | Just leaving the shoulders, at chin height | 0.3 s |
| W3 lockout | Strict press top; heels flat; `neck.flex` 0 to +5 | Over the shoulders, hips and midfoot | 0.5 s, hold 0.4 s |
| W4 catch | Bar back on the shoulders, `knee.flex` 10–15 ("Shallowly bend your knees … to help control the weight") | On the shoulders | 1.3 s |
| → W0 | Stand | | 0.4 s |

The time to W2 is ballistic; check `too-fast`. If it trips, stretch W1 → W2 to 0.4 s and W2 → W3 to 0.6 s. The rack pose's elbows "up until your upper arms are parallel" is a front-squat rack; real push presses drop the elbows to about 45° below parallel before the drive (unsourced coaching consensus, e.g. Catalyst Athletics' jerk rack). Follow the catalog.

**Bradford press, waypoints** (grip 0.70 m as the behind-the-neck press; head still all rep, `neck.flex` 0):

| W | Pose | Bar | Time |
|---|---|---|---|
| W0 front | Front press bottom, chin not tucked ("you will not be meaningfully moving your head") | Upper chest | hold 0.3 s |
| W1 over the front | `shoulder.elev` 140–150, `elbow.flex` 50–70 (not locked: "you will not be pressing the bar until your elbows are straightened") | 3–5 cm above the head's top, 5–10 cm in front of the forehead (it arcs slightly forward to clear the face) | 0.8 s |
| W2 over the back | Elbows driven back under the bar, same height | 3–5 cm above the head, 5–8 cm behind the occiput | 0.6 s |
| W3 back | Behind-the-neck bottom | On the upper traps | 1.0 s ("actively control the bar"), hold 0.3 s |

Then the same path back (W3 → W2 → W1 → W0; `pingpong`). One rep is front → back → front ("Alternate between steps 6-11 (which results in the completion of one rep)").

**Axle continental clean and press:** see "Not feasible as a two-pose rep" for the waypoints.

**Engine notes.** `support.kind: "standing"`, `bars`, feet planted (push press: the heels may leave the floor at W2 only; the forefeet stay down). Bar a hand-carried prop. In the push press and the clean, the bar rests on the shoulders at the rack: `support.leans` on `frontRack_L/R` (`within` about the shaft radius plus the skin), so the hands don't hold it out. The leg drive is a real upward impulse that the static least-effort model can't represent; the dip and drive will read as a slow quarter squat and press. Say so in the spec; don't fake it.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Push press rack | Bar within 2 cm of the front delts; upper arms 80–100° from hanging | Catalog |
| Dip | Knee 15–35°, torso lean ≤ 5°, soles flat: "The dip should resemble a quarter squat but without any of the forward trunk lean … Keep the soles of your feet fully in contact with the ground during this dip phase." | Catalog |
| Knees track | Knee over the 2nd toe in front view (≤ 4 cm inward): "Your knees should track straight forward toward your toes rather than caving inward." | Catalog |
| Drive then press | The legs straighten (W2) before the elbows pass 90°; the press finishes with the heels flat | Catalog ("Directly after you have finished extending your legs, explosively press") |
| Lockout | As the strict press | Catalog |
| Bradford head | `neck.flex` within ±5° all rep; bar ≥ 2 cm from the head | Catalog |
| Bradford height | Bar never above the head's top + 12 cm in W1–W2: "you will not be pressing the bar until your elbows are straightened" | Catalog |
| Bradford elbows | Forearms within 15° of vertical in side view at every waypoint: "Your elbows should remain stacked under the bar" | Catalog |
| Bradford depth | Upper chest in front, upper traps behind (0–2 cm from the skin) | Catalog |

**Muscles.** Push press, catalog primary: front delts (anterior deltoid and the triceps' lateral and medial heads); secondary: side delts, triceps, upper traps, upper back, serratus. The catalog lists knee extension as a secondary action, so the quads will read. Bradford: primary side and front delts; secondary triceps, upper traps, serratus. Measured: push press power peaks near 75% 1RM [Lake 2014]; force and impulse rise with load [Soriano 2024]. No EMG study of the Bradford press found; behind-the-neck vs front pressing [Coratella 2022] predicts more medial deltoid in the behind phase.

**Clipping and realism risks.** Push press: the bar vs the chin and throat in the rack ("it should not be pressing into your neck to the extent that it feels like it is choking you"): keep ≥ 1 cm from the neck's front; the fingers vs the shoulders in the rack (the hands wrap the bar with the wrists extended 60–70°, the fingertips touching the delts; check they don't sink). The bar vs the face at W2. Bradford: the bar over the head at W1 and W2 must clear the hair line: ≥ 3 cm above the head top; the wrists stay stacked.

**Variants.**

| slug | Differs from base | Load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| barbell-push-press | Waypoints above | 65 kg total (about 1.3× the strict press) | as the table | no | The rack's elbow height (catalog) vs the push press's usual lower elbows: follow the catalog. |
| bradford-press | Waypoints above, `pingpong` | 30 kg total ("use an empty barbell if you are new"; 30 kg for a trained lifter, unsourced) | as the table | no | none |
| axle-continental-clean-and-press | `prop-axle-bar`; see "Not feasible as a two-pose rep" | 60 kg total (axle 15 kg) | see there | no | No catalog instructions or photos; sourced from strongman coaching [Continental clean]. |

### Family: Standing overhead triceps extensions (2 exercises; nearest spec: `cable-rope-overhead-triceps-extension.ts`)

**Movement.** Standing, the bar locked out overhead, hands about shoulder width or mildly closer. The elbows bend to lower the bar behind the head to the base of the neck, the upper arms near vertical (option 1) or arcing slightly forward (option 2); then the elbows straighten.

- Start (hint): `...POSTURE_HINTS.standing`, `shoulder.elev` 160–170, `shoulder.plane` 70–90 (elbows forward of the ears, tucked), `shoulder.twist` 0 to −20, `elbow.flex` 3–8, `clavicle.elev` 15–25, `forearm.pron` 80 (EZ semi-overhand +45), `wrist.flex` −10 to −20, `neck.flex` 0.
- End: `elbow.flex` 120–140 ("until you have fully bent your elbows or can lightly tap the base of your neck"), `shoulder.elev` 150–165 (option 2: 140–155 with the elbows arcing "forward and down"), `neck.flex` +5 to +15 ("mildly tuck your chin toward your chest to create additional space"). Bar 0–3 cm from the upper traps or the base of the neck, or stopped by the elbow's flexion limit.

**Engine notes.** `support.kind: "standing"`, `bars`, two-key, starts at lockout (`LOWER_FIRST`: 2.0 down / 0.3 / 1.3 up / 0.35 s). Load: the weight at the grips. Hold the shoulder girdle set within the overhead range (`clavicle.elev` 10–30, no forward roll). Recommend option 2 (mild elbow arc and chin tuck): with the upper arms locked vertical (option 1) the bar's path passes within 1–2 cm of the occiput and the long head's passive range (`docs/form/arms.md`) may stop the elbow before the neck. Add a clearance goal: bar axis ≥ (bar radius + 1.5 cm) from the head's colliders every frame.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Start overhead | Elbows ≤ 10°, bar over the shoulders (≤ 4 cm in Z): "The bar should be vertically stacked above your shoulders, hips, and knees." | Catalog |
| Depth | Elbow ≥ 115° or bar ≤ 3 cm from the base of the neck | Catalog |
| Elbows tucked | Elbow spread (distance between the elbows) ≤ 1.3× the grip width: "predominantly keep your elbows tucked in" | Catalog |
| Upper arms | Upper-arm angle changes ≤ 20° (option 2 allows a "mild" arc) | Catalog |
| Wrists | Extension ≤ 30°, bar in the heels of the hands: "reasonably straight wrists" | Catalog |
| Grip | Barbell overhand 0.32–0.42 m ("about shoulder-width apart or mildly closer"); EZ: inner camber (0.31 m) semi-overhand | Catalog |
| Trunk | Lumbar extension ≤ 10° ("Rather than being excessively arched, your lower back and neck should be near a neutral position") | Catalog |
| Lowering | ≥ 1.5 s, slower than the lift ("actively controlling the weight the entire way") | Catalog |

**Muscles.** Catalog primary: triceps (all three heads); secondary none. The overhead position loads the long head at length and grows it 1.5× more than pushdowns [Maeo 2023]; from 90° of elevation up the medial head leads EMG [Kholinne 2018, in `docs/form/arms.md`].

**Clipping and realism risks.** Bar vs the back of the head and neck (the main risk); the forearms vs the head's sides near full flexion (the fists come within 3–5 cm of the ears); the upper arms vs the ears at the top. The EZ bar's cambers bend toward +Z when held right; held behind the head they bow toward the head: put the bow away from the head (the bar's +Z facing back, i.e. away from the lifter).

**Variants.**

| slug | Differs from base | Load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| barbell-overhead-triceps-extension | Base: barbell, overhand 0.38 m | 30 kg total | LOWER_FIRST | no | none |
| standing-ez-bar-overhead-triceps-extension | `prop-ez-bar`, inner camber (0.31 m) semi-overhand (pron +45) | 27.5 kg total | LOWER_FIRST | no | The catalog's "shoulder-width or mildly closer" fits the inner camber (0.31 m = 0.77×) only loosely; the outer camber (0.55–0.58 m) is too wide. Use the inner. |

### Family: Overhead squat and thruster (2 exercises; nearest spec: `barbell-back-squat.ts`, `_squat.ts`)

Neither has catalog instructions; the sources are [Overhead squat] (NSCA Essentials, CrossFit) and [Thruster] (CrossFit).

**Overhead squat movement.** Bar locked out overhead in a snatch-width grip, feet shoulder width, toes out 15–30°. The lifter squats with the bar held over the midfoot and comes back up; the arms don't move relative to the world.

- Top (hint): standing, `hip.abd` 12–16, `hip.rot` 8–15, `shoulder.elev` 170–180, `shoulder.plane` 0–20 (wide grip, the arms in the frontal plane), `shoulder.twist` −20 to −40 (external), `clavicle.elev` 25–35 (shrugged into the bar), `elbow.flex` 0–5, `forearm.pron` 80, `wrist.flex` −20 to −35. Grip 1.00–1.10 m (bar at the hip crease when hanging, as the snatch-grip shrug).
- Bottom: as the back squat's bottom but more upright: torso 20–30° forward (unsourced; the back squat's is about 42° on this rig), `hip.flex` 105–120, `knee.flex` 120–135, `ankle.dorsi` 28–35 (the engine's limit is 35), `hip.abd` 20–28. Bar over the midfoot within 4 cm in Z, slightly behind the ears.
- **Engine limit to check first:** with the torso leaning T° forward, keeping the arms' sagittal component vertical needs shoulder elevation relative to the trunk of about 180° + T (less the wide grip's frontal-plane share and the girdle's upward rotation, `clavicle.elev` ≤ 35). The engine caps `shoulder.elev` at 180, so the bottom may not reach below parallel with the bar over the midfoot. If the solve can't, accept a bottom at "thighs parallel" (hip crease level with the knee) and report it as a rig limit rather than letting the bar drift forward.

**Thruster movement.** Bar in a front rack (shoulder-width press grip, 0.45–0.52 m, "a press grip, not a minimal front-rack grip"), a full front squat, and from the bottom one continuous drive into a push press to lockout; then the bar comes back to the shoulders and the next squat begins without a pause.

| W | Pose (hint) | Bar | Time |
|---|---|---|---|
| W0 lockout | Strict press top, legs straight | Over the midfoot | hold 0.2 s |
| W1 rack, descending | Bar back on the shoulders (front rack, `shoulder.elev` 80–95 in plane 85–90, `elbow.flex` 140–150, `wrist.flex` −60 to −70), `knee.flex` 30–45 already ("go straight into the next squat") | On the shoulders | 0.9 s |
| W2 bottom | Front squat bottom: torso 15–30° forward, `hip.flex` 105–120, `knee.flex` 120–135, `ankle.dorsi` 28–35, elbows high (upper arms within 20° of horizontal) | On the shoulders, over the midfoot | 0.7 s, no hold |
| W3 drive | Knees 20–30°, hips near straight, the bar starting to leave the shoulders | Chin height | 0.6 s |
| → W0 | Press to lockout, knees straight | | 0.5 s |

**Engine notes.** `support.kind: "standing"`, feet planted, toes out (as the back squat). The overhead squat is a two-key rep (top ↔ bottom) with a `within` goal holding the bar over the midfoot every frame. The thruster needs `waypoints` (4, `"cycle"`). The rack is a `lean` on `frontRack_L/R`, as the push press. Both have the leg drive problem of the push press (a static model can't show the impulse). The overhead squat tempo: 2.0 s down, 0.3 s bottom, 1.5 s up, 0.4 s top (unsourced). Overhead squat load: a weight at the grips over straight arms; check `overload` on the shoulders at the bottom.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Bar over midfoot | Bar ≤ 4 cm in Z from the midfoot every frame (OHS); at W0 and W2 (thruster) | Overhead squat; Thruster |
| Arms locked (OHS) | Elbows ≤ 8° all rep | Overhead squat |
| Depth | Hip crease at or below the top of the knee (`thighAboveParallel` ≤ 0) at the bottom, heels down | Overhead squat; Thruster ("full front squat") |
| Heels | Soles flat all rep (thruster: heels may rise only at W3) | Overhead squat; Thruster |
| Knees track | Knee over the 2nd toe in front view | Overhead squat |
| Back | `checkFlatBack` (lumbar within ±8° of standing) | Overhead squat; Thruster |
| Elbows high (thruster) | Upper arms within 20° of horizontal at W2 | Thruster ("elbows kept high") |
| One movement (thruster) | No pause at W2 or W1 (holds of 0) | Thruster ("eliminates pauses between the front squat and the push press") |
| Head through | At lockout, the bar over the shoulders and the ears near or under the bar | Thruster ("head through") |

**Muscles.** Overhead squat, catalog primary: glutes, quads, adductors; secondary front delts, upper traps, upper back, serratus. Measured: the overhead squat raises anterior trunk EMG only 2–7% over the back squat on the way down; the back squat works the legs and posterior trunk harder [Aspe & Swinton 2014]. Thruster: catalog primary none ("n/a"); secondary triceps, glutes, quads, front delts, upper traps, upper back, serratus. With no primary, QA's `muscle-mismatch` "listed prime mover left idle" can't fire; check the model's leaders are among the secondaries (quads, glutes, front delts, triceps).

**Clipping and realism risks.** OHS: the plates vs the rack (if shown): keep the lifter clear of the uprights, which the photos show close by (bar 2.20 m long). The arms vs the ears (wide grip keeps them 8–12 cm clear). Thighs vs the torso at the bottom (hip 120° with the knees out: the thighs pass beside the belly). Thruster: the bar vs the chin and face as it leaves the shoulders (the head must go back); the elbows vs the knees at the bottom of the front squat (the elbows are high and in front, the knees spread out; keep ≥ 3 cm).

**Variants.**

| slug | Differs from base | Load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| barbell-overhead-squat | Base: snatch grip 1.00–1.10 m, two-key | 50 kg total | 2.0 / 0.3 / 1.5 / 0.4 s | no | No instructions. Shoulder elevation limit (above) may cap depth. |
| barbell-thruster | Front rack, grip 0.45–0.52 m, 4 waypoints | 45 kg total (about 10 continuous reps) | as the table | no | No instructions or photos. |

### Family: Open trap bar split stance and carry (3 exercises; nearest specs: `smith-machine-split-squat.ts`, `dumbbell-bulgarian-split-squat.ts`)

**Split squat movement.** Holding the open trap bar's low handles at the sides (neutral grip, arms hanging, handles 0.62 m apart), the lifter stands in a long split stance, the rear foot on its forefoot. He lowers straight down until the rear kneecap taps the floor, then drives back up through the front foot. One leg forward for the whole set; the variant shows the left forward.

- Stance (from the Smith split squat): heels ±0.10 m side to side, front heel z = +0.27, rear ball z = −0.52 (0.79 m front heel to rear ball), the hex centred between the feet (z ≈ −0.10 to −0.15; the handles' centres over the hips).
- Top (hint): front `knee.flex` 5–12 ("a slight bend in your front knee"), rear `knee.flex` 10–20, rear `ankle.dorsi` −30 to −40 (heel up), torso 0–10° forward, arms hanging (`shoulder.elev` 8–12, about 10° abducted), `forearm.pron` 0.
- Bottom: front `knee.flex` 85–100, front `hip.flex` 80–95, rear `knee.flex` 85–100, rear `hip.flex` −5 to −15 (extended), rear kneecap 0–2 cm off the floor, front shin 5–20° forward, torso 5–15° forward ("let your torso lean slightly forward"), pelvis level (`lumbar.bend` within ±4°).

**Reverse lunge movement.** Same bottom, but each rep starts from a hip-width stance and steps back, alternating legs. See "Not feasible as a two-pose rep".

**Farmer's carry.** See "Not feasible as a two-pose rep".

**Engine notes.** `support.kind: "standing"` with `contacts` (front foot flat, rear forefoot) so the balance stays inside that base, and the front foot's share 0.65–0.75 (`docs/form/squats.md`: about 70%, against the engine's even split). Bar: `prop-open-trap-bar` (Equipment) with `keepGraspSpan`; with the closed `prop-trap-bar` the rear leg passes through the rear rail. Plates no heavier than 10 kg (needs `maxPlateKg`, Equipment). Split squat: two-key, `hypertrophyTempo`-like (2.0 s down, 0.3 s bottom, 1.5 s up, 0.4 s top). The bar hangs from the hands and swings with the trunk; no lean on the body.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Depth | Rear kneecap 0–2 cm off the floor at the bottom: "tap the ground gently with the kneecap of your rear leg" | Catalog |
| Front foot flat | Front heel, inner and outer forefoot all ≤ 5 mm off the floor all rep | Catalog ("Continue keeping the entirety … of your front foot in contact") |
| Rear foot | Rear forefoot on the floor, heel up | Catalog |
| Straight line back | Rear foot's x within 4 cm of the front foot's x offset (hip width kept): "Strive to step backward in a straight line" | Catalog |
| Hips level | Pelvis roll ≤ 4°: "Keep the top of your hip bones level" | Catalog |
| Knees track | Each knee over its 2nd toe in front view (≤ 4 cm inward) | Catalog |
| Torso | Lean 0–20° forward, flat back | Catalog ("let your torso lean slightly forward to a degree that feels natural") |
| Centred grip | Hands within ±2 cm of the handles' centres | Catalog ("Avoid grasping the handles too close to the front or back") |
| Plates clear | Plate bottoms ≥ 2 cm off the floor at the bottom | Catalog ("without the weight plates reaching the ground") |
| Top | Front knee 0–15°, feet stay split | Catalog |

**Muscles.** Catalog primary: glutes, quads, adductors (gluteus maximus, vasti, adductor magnus); secondary forearms. Split squats load the front leg about 70% [DeForest 2014; Helme 2020, in `docs/form/squats.md`].

**Clipping and realism risks.** The rear leg vs the bar's frame (closed hex: certain; open bar: the side members end at z = −0.20, so the rear thigh passes between them, 0.62 m apart, clear). The hands and plates vs the thighs: the handles sit 0.31 m out from the midline, and the thighs about 0.10–0.12 m; clear. Plates vs the floor at the bottom. The rear knee vs the floor (touch, don't sink).

**Variants.**

| slug | Differs from base | Load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| trap-bar-split-squat | Base: open trap bar, low handles, left foot forward all set | 60 kg total (open bar ~25 kg + 10 kg plates) | 2.0 / 0.3 / 1.5 / 0.4 s | left leg works (front); right leg is the rear support. The set is repeated on the other side; show one side. | Needs `prop-open-trap-bar` and `maxPlateKg`. No photos. |
| trap-bar-reverse-lunge | Alternating step back from a hip-width stance; same bottom | 60 kg total | waypoints (see below) | alternating: each side steps back in turn | Needs `prop-open-trap-bar`, `maxPlateKg`. Locomotion-like. |
| trap-bar-farmers-carry | Closed trap bar (high handles if modelled), walking | 120 kg total | gait cycle (see below) | no | Locomotion. |

## Not feasible as a two-pose rep

Already covered in their families, with waypoints, and buildable today: `barbell-cheat-curl`, `ez-bar-cheat-curl` (3 waypoints), `barbell-push-press` (5), `bradford-press` (4, pingpong), `barbell-thruster` (4). The three below are locomotion or a complex.

### trap-bar-reverse-lunge: alternating step-back lunge

A reverse lunge leaves and returns to a hip-width stance, so the stepping foot must lift and travel; a two-key blend would slide it along the floor. Recommend 10 waypoints, `"cycle"`, the right leg stepping back first, then the left:

| W | Pose | Time |
|---|---|---|
| W0 | Standing, heels ±0.10 m, hex centred on the midfoot, knees 3–5° | hold 0.4 s |
| W1 | Right foot lifted 6–10 cm and halfway back (toe at z ≈ −0.25), right knee 35–45°, left knee 8–12°, pelvis level | 0.5 s |
| W2 | Right forefoot down in the split stance: the left foot stays where it stood and the right ball lands 0.79 m behind the left heel (the Smith split squat's stance), both knees 15–25° | 0.4 s |
| W3 | Bottom: rear kneecap 0–2 cm off the floor (the split squat's bottom) | 0.9 s, hold 0.2 s |
| W4 | Back to W2 (driving through the front foot) | 0.8 s |
| W5 | Right foot lifted and halfway forward (as W1) | 0.4 s |
| W6–W10 | W0 → the same with the left leg stepping back | same |

Every waypoint keeps the front foot flat, the pelvis level within 4° and the knees over the toes. The hex bar moves with the body (it is carried), so at W2–W4 the bar is centred over the split stance, not where it was at W0. Needs `prop-open-trap-bar` (the closed hex's rear rail sits exactly where the stepping leg goes) and `maxPlateKg: 10`.

### trap-bar-farmers-carry: walking while holding the trap bar

The catalog's rep is walking forward. A looping rep can't translate the figure without a jump at the seam. Recommended depiction: **walking in place** for one gait cycle (two steps), the stride shortened to a march, 4 waypoints, `"cycle"`, about 1.1 s per cycle (a loaded cadence of about 110 steps/min, unsourced):

| W | Pose |
|---|---|
| W0 | Double support, left heel 0.10 m ahead of the right toe line (short stagger), knees 5–10° |
| W1 | Left stance, right swing: right hip 25–35°, knee 45–60°, foot 8–12 cm off the floor |
| W2 | Double support mirrored |
| W3 | Right stance, left swing (mirror of W1) |

Hold the bar level (handle heights within 1 cm of each other), the shoulders level (`clavicle.elev` L vs R within 3°), the pelvis level (≤ 4° roll: "Keep the tops of your hip bones approximately level"), the arms straight and still ("you will not swing your arms"), torso upright. The stance hip abducts slightly to hold the pelvis level (the catalog lists hip abduction as secondary). The bar swings with the body because it's carried. If a march in place is judged misleading, the alternative is to leave the carry out and show only the trap-bar deadlift pick-up (already `high-handle-trap-bar-deadlift`).

### axle-continental-clean-and-press: floor → belly → shoulders → overhead

No catalog instructions or photos. Sources: [Continental clean], [Rogue Axle]. Strongmen usually take a mixed grip and flip the underhand over at the chest; the engine's grasps can't change mid-rep, so use a **double-overhand grip** throughout (0.45–0.50 m, a legitimate continental grip on lighter axles, unsourced). Recommend 10 waypoints, `"cycle"`:

| W | Pose | Bar | Time |
|---|---|---|---|
| W0 | Conventional deadlift start (the axle deadlift's start) | On the floor, 0.225 m | hold 0.5 s |
| W1 | Bar past the knees, torso 30–40° forward, knees 15–25° | Mid-thigh | 0.8 s |
| W2 | Belly: knees 25–35°, hips 40–60°, torso 30–40° forward, elbows bent 90–110° with the forearms under the bar and the upper arms back along the torso | Resting on the lower abdomen at belt height (`belly` anchor; a `lean` there) | 0.5 s, hold 0.3 s ("Stop hanging out with the axle") |
| W3 | Hips bump forward and up; the bar rolls up the torso into the front rack; knees 10–20° (catch) | Front rack (`frontRack_L/R`) | 0.5 s |
| W4 | Stand, rack | Front rack | 0.4 s, hold 0.3 s |
| W5 | Push-press dip: knees 20–30°, torso vertical | Rack | 0.4 s |
| W6 | Lockout (strict press top) | Overhead | 0.7 s, hold 0.5 s |
| W7 | Back to the rack (W4) | Rack | 1.2 s |
| W8 | Back to the belly (W2) | Belly | 0.8 s |
| W9 | Back to the floor (W0) | Floor | 1.2 s |

Strongmen drop an axle from overhead; a looping rep must lower it, so W7–W9 show the controlled reverse. Check: the bar never sinks into the torso while rolling from belly to chest (it rolls over the belt; keep ≥ 0 cm with the `belly` and `chestFront` surfaces), the back stays flat at W0–W2, the lockout is stacked. The catalog lists no primary muscles; secondary are side delts, triceps, front delts, upper traps, upper back, serratus, and knee, hip and trunk extension. The rig may not reach W3's rack with an overhand grip if the wrists hit their −70° extension limit; if so, end W3 with the bar in the hands at the collarbones (the "clean grip" rack of the strict press) instead.

## Summary for the implementer: not buildable today

| Gap | Exercises | Recommendation |
|---|---|---|
| Trap bar has no high handles | high-handle-trap-bar-deadlift, trap-bar-romanian-deadlift, trap-bar-shrug, trap-bar-farmers-carry | Add `gripHigh_L/R` +0.08 m (or a flipped `prop-trap-bar-high`). Until then the low handles stand in, changing only the start height. |
| No open trap bar | trap-bar-split-squat, trap-bar-reverse-lunge | Model `prop-open-trap-bar` (frame open behind z = −0.20). Closed hex clips the rear leg. |
| `platesFor` can't limit plate size | trap-bar-split-squat, trap-bar-reverse-lunge | `loadedBar(..., { maxPlateKg })`. |
| EZ outer grip is straight | ez-bar-biceps-curl, wide-grip-ez-bar-biceps-curl, ez-bar-reverse-curl, ez-bar-cheat-curl, ez-bar-front-raise, ez-bar-upright-row | Add `outerAngled_L/R` handles on the outer camber. |
| A plate as a standing platform | deficit-pendlay-row | `top` surface on the plate GLBs and a floor-placed plate; `aerobic-step` (0.15 m) is too high for a flat back. |
| Hand load can't drop to zero when the bar rests | pendlay-row, deficit-pendlay-row, all trap-bar and axle floor pulls | Keep the full load with the bar resting ("pre-tension"); note it in the spec. |
| Leg drive is an impulse, not a static pose | barbell-push-press, barbell-thruster, axle-continental-clean-and-press, cheat reps | Depict with waypoints; the muscle numbers at the drive are static approximations. |
| Shoulder elevation capped at 180° | barbell-overhead-squat | Depth may stop at parallel with the bar over the midfoot; report rather than let the bar drift. |
| Grasps can't change mid-rep | axle-continental-clean-and-press | Double-overhand grip throughout. |
| Locomotion | trap-bar-farmers-carry, trap-bar-reverse-lunge | Walk in place (4 waypoints); alternating lunge (10 waypoints). |

Nothing needs to be left out. The weakest depiction is `trap-bar-farmers-carry` (walking in place); leave it out if that is judged misleading.

## Coverage check

| # | slug | Family |
|---|---|---|
| 1 | axle-static-hold | Static holds |
| 2 | barbell-static-hold | Static holds |
| 3 | behind-the-back-barbell-wrist-curl | Standing wrist curls |
| 4 | standing-barbell-wrist-curl | Standing wrist curls |
| 5 | axle-biceps-curl | Strict standing bar curls |
| 6 | barbell-biceps-curl | Strict standing bar curls |
| 7 | barbell-cheat-curl | Cheat curls |
| 8 | barbell-drag-curl | Strict standing bar curls |
| 9 | barbell-reverse-curl | Strict standing bar curls |
| 10 | close-grip-ez-bar-biceps-curl | Strict standing bar curls |
| 11 | ez-bar-biceps-curl | Strict standing bar curls |
| 12 | ez-bar-cheat-curl | Cheat curls |
| 13 | ez-bar-reverse-curl | Strict standing bar curls |
| 14 | wide-grip-ez-bar-biceps-curl | Strict standing bar curls |
| 15 | barbell-front-raise | Standing front raises |
| 16 | ez-bar-front-raise | Standing front raises |
| 17 | axle-deadlift | Trap-bar and axle pulls |
| 18 | high-handle-trap-bar-deadlift | Trap-bar and axle pulls |
| 19 | low-handle-trap-bar-deadlift | Trap-bar and axle pulls |
| 20 | trap-bar-block-pull | Trap-bar and axle pulls |
| 21 | trap-bar-romanian-deadlift | Trap-bar and axle pulls |
| 22 | barbell-cheat-row | Bent-over free-bar rows |
| 23 | bent-over-axle-row | Bent-over free-bar rows |
| 24 | bent-over-barbell-row | Bent-over free-bar rows |
| 25 | bent-over-underhand-grip-barbell-row | Bent-over free-bar rows |
| 26 | deficit-pendlay-row | Bent-over free-bar rows |
| 27 | overhand-grip-yates-row | Bent-over free-bar rows |
| 28 | pendlay-row | Bent-over free-bar rows |
| 29 | underhand-grip-yates-row | Bent-over free-bar rows |
| 30 | barbell-upright-row | Standing upright rows |
| 31 | ez-bar-upright-row | Standing upright rows |
| 32 | trap-bar-farmers-carry | Open trap bar split stance and carry |
| 33 | trap-bar-reverse-lunge | Open trap bar split stance and carry |
| 34 | trap-bar-split-squat | Open trap bar split stance and carry |
| 35 | axle-continental-clean-and-press | Multi-stage overhead presses |
| 36 | barbell-thruster | Overhead squat and thruster |
| 37 | bent-over-barbell-high-row | Bent-over free-bar rows |
| 38 | barbell-overhead-squat | Overhead squat and thruster |
| 39 | barbell-overhead-triceps-extension | Standing overhead triceps extensions |
| 40 | standing-ez-bar-overhead-triceps-extension | Standing overhead triceps extensions |
| 41 | barbell-behind-the-back-shrug | Shrugs |
| 42 | barbell-cheat-shrug | Shrugs |
| 43 | barbell-overhead-shrug | Shrugs |
| 44 | barbell-shrug | Shrugs |
| 45 | snatch-grip-shrug | Shrugs |
| 46 | trap-bar-shrug | Shrugs |
| 47 | axle-strict-press | Standing strict overhead presses |
| 48 | barbell-overhead-press | Standing strict overhead presses |
| 49 | barbell-push-press | Multi-stage overhead presses |
| 50 | bradford-press | Multi-stage overhead presses |
| 51 | close-grip-barbell-overhead-press | Standing strict overhead presses |
| 52 | pause-barbell-overhead-press | Standing strict overhead presses |
| 53 | standing-barbell-behind-the-neck-overhead-press | Standing strict overhead presses |
| 54 | wide-grip-barbell-behind-the-neck-overhead-press | Standing strict overhead presses |
| 55 | wide-grip-barbell-overhead-press | Standing strict overhead presses |

Family counts: static holds 2, wrist curls 2, strict curls 8, cheat curls 2, front raises 2, upright rows 2, shrugs 6, rows 9, trap-bar and axle pulls 5, strict presses 7, multi-stage presses 3, overhead triceps extensions 2, overhead squat and thruster 2, open trap bar split stance and carry 3. Total 55.
