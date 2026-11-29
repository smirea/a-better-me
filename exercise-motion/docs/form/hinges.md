# Form: hip hinges, leg curl, calf raise and shrug

What each rep in this family is held to, with sources. The catalog's instructions define the variant; where they leave a number open, research fills it in. Angles follow `src/body.ts` (hip flexion is pelvis to femur, so the lumbar spine held neutral is part of the hinge). "Torso angle" is the hip-joint-to-shoulder-joint line forward of vertical (`torsoAngle` in `src/exercises/_smith.ts`), the way hinge studies report it.

## Sources

- **Lee 2018**: Lee S, et al. Conventional and Romanian deadlift EMG, kinetics and kinematics. J Exerc Sci Fit (2018). https://pmc.ncbi.nlm.nih.gov/articles/PMC6323186/. RDL taught with about 15° of knee bend, lowered until the plates touched the floor, at a self-selected tempo. Table 3: hip flexion 80 ± 16°, knee flexion 34 ± 13° (against 85° in the conventional deadlift). Biceps femoris EMG matched the conventional deadlift, and rectus femoris was less than half of it.
- **Vigotsky 2015**: Vigotsky AD, Harper EN, Ryan DR, Contreras B. *Effects of load on good morning kinematics and EMG activity.* PeerJ 3:e708. https://peerj.com/articles/708. From 50 to 90% 1RM, knee flexion rose with load while hip, lumbar and ankle angles stayed about the same. Hamstring and erector EMG rose with load.
- **NSCA Coach 11.4**: *Exercise progressions for resuming strength training following posterior chain muscle injury.* https://dxpprod.nsca.com/globalassets/education/articles/coaches/11.4/nsca-coach-_-issue-11.4.3-exercise-progressions-for-resuming-strength-training-following-posterior-chain-muscle-injury.pdf. The good morning progresses the torso down toward parallel to the floor.
- **Rep Fitness, Smith machine good morning**: https://repfitness.com/blogs/training/smith-machine-good-morning. On a fixed vertical bar path, coaches put the feet 2–3 in (5–8 cm) in front of the bar so the hips can sit back.
- **Life Fitness / Hammer Strength Smith machines**: https://shop.lifefitness.com/collections/benches-racks/products/hammer-strength-smith-machine and https://www.lifefitness.com/en-us/catalog/strength-training/benches/smith-machine. Common commercial Smith machines run their bar on a 7° rail.
- **Schoenfeld 2015**: Schoenfeld BJ, Ogborn DI, Krieger JW. *Effect of repetition duration during resistance training on muscle hypertrophy.* Sports Med 45(4):577–585. https://pubmed.ncbi.nlm.nih.gov/25601394/. Rep durations from 0.5 to 8 s produce similar hypertrophy. Very slow reps (over 10 s) may be worse.
- **Kassiano 2023**: Kassiano W, et al. *Greater gastrocnemius muscle hypertrophy after partial range of motion training performed at long muscle lengths.* J Strength Cond Res (2023). https://pubmed.ncbi.nlm.nih.gov/37015016/
- **Calf raise app norms 2025**: *Normative values for calf muscle strength-endurance in the general population assessed with the Calf Raise Application* (University of Leicester). https://figshare.le.ac.uk/articles/journal_contribution/Normative_values_for_calf_muscle_strength-endurance_in_the_general_population_assessed_with_the_Calf_Raise_Application_A_large_international_cross-sectional_study/30209584. The median peak rise of the body in a heel raise is 9.3 cm on the dominant leg.
- **Maeo 2021**: Maeo S, et al. *Greater hamstrings muscle hypertrophy but similar damage protection after training at long versus short muscle lengths.* Med Sci Sports Exerc 53(4). https://pubmed.ncbi.nlm.nih.gov/33009197/

## Romanian deadlift: barbell, dumbbell, Smith machine

| Point | Form | Source | Check |
| --- | --- | --- | --- |
| Stance | Near hip width, feet straight | catalog | stance constants |
| Bar path | Bar over the midfoot, against the legs the whole rep | catalog; Lee 2018 setup | `bar-over-midfoot` (barbell: every frame within 5 cm), `close-to-legs` |
| Knees | Unlocked and mildly bent, 9–20° in the rep (8–32° allowed); shins about vertical | catalog; Lee 2018 (15° taught, 34° measured) | `soft-knees`, `shins-vertical` |
| Hips | Most of the motion: hips move ≥ 45° and more than twice the knees | catalog | `hip-hinge` |
| Depth | To the hamstrings' passive end range: the bar 12–16 cm below the knee (upper shin), hips flexed about 92–95°, torso 72–74° | Lee 2018 (hip 80° with a tilting pelvis, to the floor); catalog ("full range ... at least below the knees") | `to-end-range` (hip ≥ 85°, torso ≥ 65°), `below-knees` |
| Spine and neck | Neutral and held still | catalog | `checkFlatBack`, `checkNeutralNeck` |
| Lockout | Shoulders, hips and midfoot stacked, no lean back | catalog | `stacked-top` |
| Tempo | 2 s down, 1.5 s up, a 0.4 s pause standing tall (`hypertrophyTempo`) | catalog ("not extremely slow, clearly in control"); Schoenfeld 2015 | `controlled-lowering` |

**Changed:** the rep went from the bar 5 cm below the knee (hip 82°, torso 63°) to the end of the hamstrings' passive range (hip 92–95°, torso 72–74°). Going deeper (bar 14+ cm below the knee) put the barbell rep's hamstrings past the model's passive range (`overstretch`), so the window stops there. Added `to-end-range` to all three and `bar-over-midfoot` (whole rep) to the barbell rep. The tempo moved from the engine default (1.8 s down, 1.5 s up) to the shared `hypertrophyTempo`. The barbell rep's elbows are held at 3–8° like the Smith rep's: with shoes gripping at 0.8, the solve had hung them on the joint's stop for 44% of the rep.

**Can't do:** the floor-touch depth in Lee 2018 needs more hamstring length than the model has, or lumbar flexion, which the catalog forbids.

**Warning:** the barbell rep now gets a `muscle-mismatch` warning, "upper traps work hardest while resting at the top" (25% at the top against a 12% rep average). The top pose is unchanged. The deeper rep lowered the average, which tips the ratio. Holding a 60 kg bar in the hands does load the upper traps, so the form stays.

## Smith machine good morning

| Point | Form | Source | Check |
| --- | --- | --- | --- |
| Bar | High on the upper back, hands somewhat wider than the shoulders | catalog | `bar-on-back`, `grip-width` |
| Feet | Midfoot under the bar, shoulder to hip width | catalog | `feet-under-bar` |
| Knees | Mildly bent and getting more bent as the hips go back, 4–28°, never locked | catalog; Vigotsky 2015 | `soft-knees` |
| Depth | Free bar: the torso goes to near parallel with the floor, as far as the hamstrings allow | NSCA Coach 11.4; catalog | `toward-horizontal` (torso ≥ 43°) |
| Shoulder blades | Set and still under the bar, not shrugged as the torso tips | bar seating, catalog | goal only |
| Spine and neck | Neutral | catalog | `checkFlatBack`, `checkNeutralNeck` |
| Tempo | 2 s down, 1.5 s up, a 0.4 s pause standing tall (`hypertrophyTempo`) | catalog ("in a controlled manner"); Schoenfeld 2015 | `controlled-lowering` |

**Changed:** the torso now reaches 45° (hip 87°, knee 28°), up from 32°. The shoulder blades are held down (clavicle elevation −10 to 6°): without that, the deeper solve shrugged them up to reach the bar and twisted the grips. The check now measures the trunk segment from hips to shoulders, which reads about 12° more than hips to traps.

**Can't do:** 45° is the most the catalog's setup allows. The bar rides vertical rails over the midfoot. With vertical shins and mildly bent knees, the hips can only sit about 20 cm behind the ankle, so a trunk about 50 cm long can only tip until the bar on the back reaches the midfoot. Going further rounded the spine (9° against the 8° limit). Coaches who want a near-parallel Smith good morning put the feet 5–8 cm in front of the bar (Rep Fitness). **Catalog conflict:** that contradicts "Position the middle of your feet under the bar". The rep follows the catalog.

**Angled rails:** many commercial Smith machines use 7° rails, which the catalog addresses ("face the side in which the bar will track slightly forward as it descends"). Over this rep's ~13 cm of bar drop, 7° adds only about 2 cm of forward travel, or about 3° of torso. That is too little to pay for a new rail mode in `smith-machine.ts` (a reshaped GLB, a 2-D carriage drive, and rail support along the slant), so the machine keeps vertical rails.

## Standing cable leg curl

| Point | Form | Source | Check |
| --- | --- | --- | --- |
| Hip | Neutral, thigh vertical and still (within 10°) | catalog | `thigh-vertical`, `hips-level` |
| Ankle | Dorsiflexed and held there | catalog | `toes-up` |
| Range | From a fully straight knee (≤ 10°) to at least 90° (the rep reaches 100°) | catalog | `straight-start`, `past-90` |
| Tempo | Curl in 1.5 s, 0.4 s squeeze, lower under control in 2 s (`hypertrophyTempo`) | catalog ("controlled", "not abruptly"); Schoenfeld 2015 | `controlled-lowering` |

**Changed:** only the tempo. The default tempo times its first phase as a lowering, so this rep curled in 1.8 s and lowered in 1.5 s, faster down than up, against the catalog's controlled lowering. It now uses the shared `hypertrophyTempo`, and its phases are labelled Curl, Top, Lower, Bottom.

**Left alone:** the range. With the pulley low and in front, by this rig's geometry the cable's line passes through the knee at about 115° of flexion, so the cable loads the curl only up to about 105°. 100° is where the resistance fades. The standing hip (thigh vertical) is what the catalog asks for. Maeo 2021 found more hamstring growth with the hip flexed (seated) than with it straight, which is a reason to choose the seated curl, not a fault in this one.

**Warnings already on master:** glutes and abductors `muscle-mismatch`, from the standing hip holding the pelvis level on one leg.

## Standing dumbbell calf raise

| Point | Form | Source | Check |
| --- | --- | --- | --- |
| Bottom | Upright with the shins near vertical (ankle ≤ 8° dorsiflexed, hips straight), heels touching | catalog ("stand upright", "after your heels touch the ground") | `upright-bottom`, `heels-down` |
| Top | Through the ankles' range: about 39° of plantarflexion, so the body rises 8 cm (median 9.3 cm) | catalog; calf raise app norms 2025 | `full-raise`, `body-rise` (≥ 7 cm) |
| Knees and trunk | Straight and upright | catalog | `knees-straight`, `trunk-upright` |
| Tempo | Rise in 1.5 s, hold 0.4 s, lower under control in 2 s (`hypertrophyTempo`) | catalog; Schoenfeld 2015 | `controlled-lowering` |

**Changed:** at the bottom, the rep stood with its ankles 13° dorsiflexed and its hips 9° hyperextended: the whole body tipped forward over the balls of the feet. It now starts upright (ankle 6°, hip −2°). Tempo is fixed as for the leg curl: it rose in 1.8 s and lowered in 1.5 s.

**Catalog conflict:** the catalog's calf raise is done on the floor, so the bottom is a neutral ankle. A step that lets the heels drop below the toes stretches the gastrocnemius more, and Kassiano 2023 found more growth from training at those long lengths. The rep stays on the floor.

## Smith machine shrug

| Point | Form | Source | Check |
| --- | --- | --- | --- |
| Grip | Overhand, slightly outside shoulder width; elbows straight | catalog | `grip-width`, `elbows-straight` |
| Range | From a little below rest (−7°) to as high as the shoulders go (+28°): a 35° rise straight up, no rolling | catalog | `shrug-range`, `stretched-bottom` |
| Body | Still and upright, bar just in front of the thighs | catalog | `body-still`, `bar-before-legs` |
| Tempo | Shrug in 1.5 s, 0.4 s hold, lower under control in 2 s (`hypertrophyTempo`) | catalog ("avoid letting the weight abruptly yank you downward"); Schoenfeld 2015 | `controlled-lowering` |

**Changed:** only the tempo, for the same reason as the leg curl. The shrug-specific EMG work found (unilateral and 30°-abduction shrugs) studies variations the catalog doesn't ask for and reports no elevation angles to hold this rep to.

## Opening cameras

The app shows only the camera a rep opens on (`cameraHint`), checked with `render-3d.ts <slug> --app` at the start, middle and peak.

- **Barbell RDL**: front three-quarter, azimuth −55°, 10° up. From the side, the near plate covers the hands, the bar and the shins.
- **Dumbbell RDL**: side. Nothing is in the way, and the hinge, the dumbbells' path down the legs and the flat feet are clearest in profile.
- **Smith RDL**: front three-quarter, −40°, 10° up, zoom 1.15. From the side, the near rail runs down the bar and the hands. At −55° the front post cuts through the hips.
- **Smith good morning**: rear three-quarter, −140°, 14° up, zoom 1.15. From behind, the bar on the upper back, the hands, the hips sitting back and the hamstrings show between the rail and the rear post. From the side the rail covers the bar and back.
- **Standing cable leg curl**: side, from the working leg's side. The curl, the cuff and the cable line to the pulley, the step and the hands on the column are all in profile.
- **Standing dumbbell calf raise**: side. The ankle's range and the heel rise read only in profile.
- **Smith shrug**: front three-quarter, −30°, 8° up, zoom 1.15. The shoulders rising toward the ears read from the front. From the side the rail and the column cover the lifter.
