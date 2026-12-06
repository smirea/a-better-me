# Kettlebell

56 exercises that need one or two kettlebells (`prop-kettlebell`, built), the floor, and in three cases one existing machine (a flat `adjustable-bench` for the two skull crushers, a `plyo-box` on its 0.76 m face for the tib raise). They fall into 21 families: standing curls (2), supine floor upper body (3), bench skull crushers (2), standing overhead triceps extensions (2), standing presses and push press (3), standing raises, upright rows and shrug (5), hinged rows and rear-delt fly (2), two-foot hinges (5), single-leg hinges (2), Jefferson curls (2), ballistic hinges: swing and cleans (3), squats (2), split squats and sagittal lunges (9), lateral lunge and Cossack squat (2), skater squat (1), glute bridges (2), side bend (1), reverse Nordic curl (1), tib raise (1), carries (4) and the multi-stage halo and Turkish get-up (2). Nothing in the group file is listed as missing, but the kettlebell prop as built can only hang from its top handle with the bell straight under it (`carryProp` forces it, `src/grasp.ts:186`), and that one fact makes **30 of the 56** wrong to look at unless the prop gains two things: grasp handles on its **horns** (18 exercises hold it by the horns) and a **resting-on-the-forearm orientation** for the rack, the press lockout, the floor press, the overhead extensions and the cleans (11 exercises). The rest of what is hard is motion the engine has no model for: ballistic reps whose load is mostly the bell's acceleration (swing, two cleans, push press: a static weight at the hands turns a swing's float into a front raise), locomotion (4 carries, 2 walking lunges), and reps whose contacts change between keys (stepping lunges, Turkish get-up).

Angles below follow `src/body.ts` and `AUTHORING.md`: `hip.flex` + flexion; `knee.flex` + bend; `ankle.dorsi` + dorsiflexion, − plantar flexion; `lumbar.flex` / `thoracic.flex` + forward bend; `lumbar.bend` / `thoracic.bend` side bend (sign to verify on the rig); `shoulder.elev` 0 hanging; `shoulder.plane` 0 straight out to the side, 90 forward, −90 back; `shoulder.twist` + internal; `forearm.pron` + overhand (palm back with the arm hanging), 0 neutral (palm in), − underhand; `clavicle.elev` + shrug. Supine, "forward" (`plane` 90) points at the ceiling. Rig lengths used for geometry here: upper arm 0.331 m, forearm 0.26 m, grip centre 0.092 m beyond the wrist (shoulder to grip ≈ 0.68 m); standing `root.y` 0.947; shoulder breadth 0.405 m (`BIACROMIAL`, `_form.ts`); thigh and shank ≈ 0.43 m each (estimated from the 1.78 m rig). "Torso angle" is the hip-joint-to-shoulder-joint line forward of vertical (`torsoAngle`, `_smith.ts`), as in `docs/form/hinges.md`. Numbers marked **estimated** are geometry worked from these lengths, not from a source; **unsourced** means a typical value I could not source.

The built kettlebell (`src/machines/anchors.json`, `prop-kettlebell`): handle along local X through the origin, radius 0.016 m (Ø 32 mm), width 0.126 m; bell a sphere of radius 0.090 m centred 0.140 m below the handle axis; overall height 0.235 m (bounds y −0.219 to +0.016); one handle anchor, `grip` (axis X, palm normal −Y, style `hook`); modelled at 16 kg; one mesh for every load.

Web tools: search only (no page fetches). Every number attributed to a source was in a search result's abstract or summary; where only a study's existence and design were visible, the entry says so.

## Sources

- **[McGill 2012]** McGill SM, Marshall LW. Kettlebell swing, snatch, and bottoms-up carry: back and hip muscle activation, motion, and low back loads. *J Strength Cond Res* 26(1):16–27. https://www.backfitpro.com/medical-scientific-articles/2012/[63]McGill,S.(2012)Kettlebell-swing-snatch-and-bottoms-up-carry[J.Strength-Condit.Res.].pdf — 7 subjects; swing spine compression and shear low; swing-to-snatch raises activity across the board; bottoms-up carry far above the racked carry and unloaded walking.
- **[Van Gelder 2015]** Van Gelder LH, Hoogenboom BJ, Alonzo B, et al. EMG analysis and sagittal plane kinematics of the two-handed and single-handed kettlebell swing. *Int J Sports Phys Ther* 10(6):811–26. https://pmc.ncbi.nlm.nih.gov/articles/PMC4637916 — two-handed swing peak gluteus maximus 76.1 ± 36.6% and gluteus medius 70.1 ± 23.6% MVIC; biceps femoris peaks before the glutes in the single-handed swing; hip-flexor length correlates with gluteus maximus activity.
- **[One-arm swing erectors]** https://pmc.ncbi.nlm.nih.gov/articles/PMC6428676 — one-armed swing: erector spinae 14–25% higher on the side opposite the bell. (Only the abstract finding was visible.)
- **[Lake & Lauder 2012, summary]** Lake JP, Lauder MA. Kettlebell swing training improves maximal and explosive strength. *J Strength Cond Res* 26(8):2228–33; bell path reported in a summary of their work: https://breakingmuscle.com/?p=7106 — total bell displacement ≈ 71% of the lifter's height (≈ 128 cm), an arc. (Summary only; paper not seen.)
- **[Swing styles 2017]** Kinematic and kinetic variables differ between kettlebell swing styles. *Int J Sports Phys Ther* 2017. https://pubmed.ncbi.nlm.nih.gov/28593086/ — no difference in peak joint angles between shoulder-height and overhead swings.
- **[Swing learning 2023]** Self-directed kinematic adjustments when learning the kettlebell swing in young adults. https://pubmed.ncbi.nlm.nih.gov/36597768/ — practice lowers peak hip and knee flexion: the trained swing is a hip hinge with little knee bend.
- **[Dicus 2018]** Dicus JR, Holmstrup ME, Shuler KT, et al. Stability of resistance training implement alters EMG activity during the overhead press. *Int J Exerc Sci* 11(1):708–16. https://digitalcommons.wku.edu/ijes/vol11/iss1/6 — standing overhead press, anterior deltoid 63.3 ± 13.3% MVIC with a dumbbell against 57.9 ± 15.0% with a kettlebell, because the kettlebell's centre of mass sits behind the hand.
- **[Saeterbakken 2012]** Saeterbakken AH, Fimland MS. Muscle activity of the core during bilateral, unilateral, seated and standing resistance exercise. *Eur J Appl Physiol* 112(5):1671–8. https://pubmed.ncbi.nlm.nih.gov/21877146/ — standing and one-arm presses raise trunk muscle activity; the basis for the one-arm presses' contralateral trunk work.
- **[McGill 2009]** McGill SM, McDermott A, Fenwick CMJ. Comparison of different strongman events: trunk muscle activation and lumbar spine motion, load, and stiffness. *J Strength Cond Res* 23(4):1148–61. https://pubmed.ncbi.nlm.nih.gov/19528856/ — suitcase carry: quadratus lumborum and lateral abdominal wall stiffen the pelvis against the swing leg; one-hand loads load the spine more than the same load split in two hands. Summarised by NSCA Coach 7.3: https://www.nsca.com/education/articles/nsca-coach/increase-hip-and-trunk-stability-with-loaded-carries/
- **[Loaded carry 2024]** The quantification of muscle activation during the loaded carry movement pattern. https://pubmed.ncbi.nlm.nih.gov/38665162/ — farmer's-walk EMG by gait phase (abdominals and rectus femoris peak in stance, lats and erectors in swing).
- **[Fenwick 2009]** Fenwick CMJ, Brown SHM, McGill SM. Comparison of different rowing exercises: trunk muscle activation and lumbar spine motion, load, and stiffness. *J Strength Cond Res* 23(2):350–8. https://pubmed.ncbi.nlm.nih.gov/19197209/ — bent-over row: high symmetric back activity and the largest lumbar load of the rows.
- **[Schoenfeld 2013]** Schoenfeld B, et al. Effect of hand position on EMG activity of the posterior shoulder musculature during a horizontal abduction exercise. *J Strength Cond Res* 27(10):2644–9. https://pubmed.ncbi.nlm.nih.gov/23302754/ — reverse fly: neutral grip raises posterior deltoid and infraspinatus over pronated.
- **[Coratella 2020]** Coratella G, et al. An electromyographic analysis of lateral raise variations and frontal raise in competitive bodybuilders. *IJERPH* 17(17):6015. https://pmc.ncbi.nlm.nih.gov/articles/PMC7503819 — neutral-rotation lateral raise leads medial deltoid; front raise is anterior deltoid and pectoralis major.
- **[McAllister 2013]** McAllister MJ, et al. Effect of grip width on electromyographic activity during the upright row. *J Strength Cond Res* 27(1):181–7. https://pubmed.ncbi.nlm.nih.gov/22362088/ — wider grips raise deltoid and trapezius and lower biceps.
- **[Ekstrom 2003]** Ekstrom RA, Donatelli RA, Soderberg GL. Surface EMG analysis of exercises for the trapezius and serratus anterior. *J Orthop Sports Phys Ther* 33(5):247–58. https://pubmed.ncbi.nlm.nih.gov/12774999/ — shrug gives the highest upper-trapezius EMG of ten exercises.
- **[Kleiber 2015]** Kleiber T, Kunz L, Disselhorst-Klug C. Muscular coordination of biceps brachii and brachioradialis in elbow flexion with respect to hand position. *Front Physiol* 6:215. https://pmc.ncbi.nlm.nih.gov/articles/PMC4526813 — biceps alike supinated and neutral; brachioradialis takes more as the forearm turns toward neutral.
- **[Maeo 2023]** Maeo S, et al. Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position. *Eur J Sport Sci* 23(7):1240–50. https://pubmed.ncbi.nlm.nih.gov/35819335/ — overhead extension favours the long head.
- **[Solstad 2020]** Solstad TEJ, et al. A comparison of muscle activation between barbell bench press and dumbbell flyes in resistance-trained males. *J Sports Sci Med* 19(4):645–51. https://pubmed.ncbi.nlm.nih.gov/33239937/ — fly: pectoralis and anterior deltoid lead, triceps nearly quiet.
- **[Marchetti 2011]** Marchetti PH, Uchida MC. Effects of the pullover exercise on the pectoralis major and latissimus dorsi muscles as evaluated by EMG. *J Appl Biomech* 27(4):380–4. https://www.scribd.com/document/337237624/pullover-pdf (link as cited in `g05a-dumbbell-upper.md`) — pullover: pectoralis major above latissimus; latissimus rises only as the weight returns over the face. (Abstract only.)
- **[Yavuz 2015]** Yavuz HU, Erdağ D, Amca AM, Aritan S. Kinematic and EMG activities during front and back squat variations in maximum loads. *J Sports Sci* 33(10):1058–66. https://pubmed.ncbi.nlm.nih.gov/25630691/ — back squat leans the trunk more than the front squat; knee kinematics alike.
- **[Gullett 2009]** Gullett JC, et al. A biomechanical comparison of back and front squats in healthy trained individuals. *J Strength Cond Res* 23(1):284–92. https://pubmed.ncbi.nlm.nih.gov/19002072/ — front squat recruits as well as the back squat with lower compressive force.
- **[Goblet vs landmine 2021]** Differences in muscle activity and kinetics between the goblet squat and landmine squat in men and women. https://pubmed.ncbi.nlm.nih.gov/34341315/ — goblet squat EMG of vasti, semitendinosus, biceps femoris (values not seen).
- **[Farrokhi 2008]** Farrokhi S, Pollard CD, Souza RB, et al. Trunk position influences the kinematics, kinetics, and muscle activity of the lead lower extremity during the forward lunge exercise. *J Orthop Sports Phys Ther* 38(7):403–9. https://pubmed.ncbi.nlm.nih.gov/18591759/ — forward trunk lean raises peak hip flexion, hip-extensor impulse, gluteus maximus and biceps femoris EMG.
- **[Riemann 2013]** Riemann BL, Lapinski S, Smith L, Davies G. Biomechanical comparison of forward and lateral lunges at varying step lengths. *J Sports Med Phys Fitness*. https://pubmed.ncbi.nlm.nih.gov/23584319/ — self-selected and 60%-of-height step lengths; sagittal kinematics and kinetics of both lunges.
- **[Bridge vs thrust 2022]** Barbell glute bridge vs barbell hip thrust EMG. https://pubmed.ncbi.nlm.nih.gov/35586943/ — the bridge gives more upper and lower gluteus maximus activity, the thrust more vastus lateralis.
- **[Worrell 2001]** as summarised in PeerJ by Contreras et al.: gluteus maximus EMG peaks at end-range hip extension, falls as the hip flexes. https://peerj.com/articles/3111v0.1/reviews/1/attachment (summary seen in search, not the paper).
- **[SL-RDL loading 2023]** Effects of loading positions on the activation of trunk and hip muscles during flywheel and dumbbell single-leg Romanian deadlift exercises. *Front Physiol* 14:1264604. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10716453/ — ipsilateral against contralateral loading in the single-leg RDL, gluteus maximus, medius, biceps femoris, trunk (results not seen in the abstract excerpt).
- **[Jefferson EMG 2025]** Surface EMG characterization of the Jefferson curl at a submaximal load matched to the Romanian deadlift: a cross-sectional study in resistance-trained adults. *Int J Sports Phys Ther*. https://ijspt.scholasticahq.com/article/172559-surface-emg-characterization-of-the-jefferson-curl-at-a-submaximal-load-matched-to-the-romanian-deadlift-a-cross-sectional-study-in-resistance-traine — the only study of the exercise; numbers not seen.
- **[Reverse Nordic]** Stronger by Science, Reverse Nordic curls. https://www.strongerbyscience.com/reverse-nordic-curls/ ; E3 Rehab, https://e3rehab.com/reversenordic/ — knee is the pivot; the trunk's moment about the knee grows as it leans back, so the exercise is hardest at the deepest point; extended hip stretches rectus femoris. No quadriceps EMG study found.
- **[Lee 2018]** Lee S, et al. Conventional and Romanian deadlift EMG, kinetics and kinematics. *J Exerc Sci Fit* 2018. https://pmc.ncbi.nlm.nih.gov/articles/PMC6323186/ — RDL hip 80 ± 16°, knee 34 ± 13°; used as in `docs/form/hinges.md`.
- **[Kettlebell rack]** StrongFirst, The 3 cleans: https://www.strongfirst.com/?p=65518 (vertical forearm in the rack); Masterclass kettlebell clean guide: https://www.masterclass.com/articles/kettlebell-clean-exercise-guide (wrist neutral, forearm vertical, elbow under the bell); Kettlebell-sport rack: https://kettlebellaerobics.substack.com/p/a-comprehensive-guide-to-mastering (bell in the V of shoulder, elbow and wrist; hand pushed through the handle to its upper corner); Human Kinetics, Classic kettlebell lifts: https://us.humankinetics.com/blogs/excerpt/classic-kettlebell-lifts (bell in the triangle of elbow, forearm and chest).
- **[Halo]** ACE Exercise Library, Halo: https://www.acefitness.org/resources/everyone/exercise-library/394/halo/ ; StrengthLog, Kettlebell halo: https://www.strengthlog.com/kettlebell-halo ; Muscle & Strength: https://www.muscleandstrength.com/exercises/kettlebell-halo — the exercise has no catalog instructions; these give the setup: bell held upside down by the horns at the chest, elbows tucked, circle the bell close around the head, slow, light.
- **[Turkish get-up]** ACE Exercise Library, Turkish get-up: https://www.acefitness.org/resources/everyone/exercise-library/388/turkish-get-up/ ; ACE technique series: https://www.acefitness.org/education-and-resources/professional/prosource/november-2015/5686/ace-technique-series-turkish-get-up ; NSCA Kinetic Select: https://www.nsca.com/education/articles/kinetic-select/turkish-get-up — no catalog instructions; arm overhead throughout with a straight wrist, foot on the bell side presses into the floor, bridge, sweep the other leg under, stand, reverse.
- **[Tib raise]** The Prehab Guys, Seated ankle dorsiflexion – kettlebell: https://library.theprehabguys.com/vimeo-video/seated-ankle-dorsiflexion-kettlebell/ ; StrengthLog, Kettlebell tibialis raise: https://www.strengthlog.com/kettlebell-tibialis-raise/ — no catalog instructions; seated high enough for the foot to hang, handle hooked over the midfoot behind the toes, leg still, only the ankle moves.
- **[Floor fly]** Motra, Kettlebell single-arm floor fly: https://motra.com/exercises/kettlebellSingleArmFloorFly ; MuscleWiki, Kettlebell floor fly: https://musclewiki.com/hi-in/exercise/kettlebell-floor-fly — no catalog instructions; supine, knees bent, elbows unlocked, lower back on the floor, arms out until the elbows lightly touch the floor.
- **[Floor pullover]** Motra, Kettlebell pullover: https://motra.com/exercises/kettlebellPullover ; Muscle & Strength, Kettlebell pullover: https://www.muscleandstrength.com/node/49232 ; DMoose summary: https://www.dmoose.com/blogs/abs/kettlebell-pullover — no catalog instructions; supine, knees bent, feet flat, bell by the horns over the chest, lower in an arc overhead to an inch or two off the floor, back flat, return over the chest.
- **[Cossack]** Monash University, Cossack squat: https://www.monash.edu/__data/assets/pdf_file/0020/2534141/Cossack-Squat.pdf ; Healthline: https://www.healthline.com/health/fitness-exercise/cossack-squat — straight leg rolls onto the heel with toes up (or stays flat), working heel down, thigh at least parallel.
- **[ROM norms]** Physiopedia, Range of motion normative values (AAOS): https://www.physio-pedia.com/Range_of_Motion_Normative_Values — ankle dorsiflexion 20°, plantar flexion 50°; thoracolumbar lateral flexion 35°; shoulder flexion 180°.
- **[Schoenfeld 2015]** Schoenfeld BJ, Ogborn DI, Krieger JW. Effect of repetition duration during resistance training on muscle hypertrophy. *Sports Med* 45(4):577–85. https://pubmed.ncbi.nlm.nih.gov/25601394/ — 0.5–8 s reps alike; tempos below are presentation.
- **[Kettlebell dimensions]** Decathlon UK, Body Revolution cast-iron 16 kg: 235 mm high, 205 mm wide, handle width 130 mm, https://www.decathlon.co.uk/p/mp/body-revolution-cast-iron-kettlebells-16-kg/84edc1f6-541e-4356-8495-fe1a439b1b20/c1 ; Decathlon 16 kg: handle Ø 36 mm, 222 mm wide, 252 mm high, https://www.decathlon.ie/cross-training-kettlebell/152875-187669-kettlebell-16-kg.html ; Decathlon Pro 16 kg: handle Ø 32 mm, https://www.decathlon.co.za/p/361216-126845-cross-training-and-weight-training-16-kg-kettlebell-pro.html ; Rogue Competition: handle Ø 33 mm, 282 mm high at every weight, https://www.roguefitness.com/rogue-competition-kettlebells ; Titan 16 kg competition: handle Ø 35 mm, 290 mm high, 210 mm bell, https://titan.fitness/products/16-kg-competition-kettlebell
- Repo: `docs/form/hinges.md` (RDL depth window, stacked lockout, tempo), `docs/form/squats.md` (split-squat front-foot share 65–75%, step 70–85% of leg length, Bulgarian kneecap gap), `docs/research/g05a-dumbbell-upper.md` (the dumbbell versions of the curls, raises, rows, floor presses, overhead extensions, side bend, push press), `src/exercises/dumbbell-romanian-deadlift.ts`, `smith-machine-split-squat.ts`, `dumbbell-bulgarian-split-squat.ts`, `barbell-back-squat.ts`, `_squat.ts`, `_standing-curl.ts`, `_dumbbells.ts`, `_dumbbell-press.ts`, `_rows.ts`, `_arms.ts`, `_tempo.ts`, `ez-bar-skull-crusher.ts`, `cable-rope-overhead-triceps-extension.ts`, `standing-dumbbell-lateral-raise.ts`, `smith-machine-shrug.ts`, `kneeling-cable-crunch.ts`.

## Equipment

Nothing in the group file is listed as missing, and every catalog label maps to `prop-kettlebell` (`equipment-map.ts`: `/kettlebell/i`). The prop is the right object but holds the bell one way only. Four additions to the prop, `carryProp` and the load model cover everything but locomotion and the get-up; no new machine is needed.

### Kettlebell (`prop-kettlebell`, built): what it is and how it compares with real bells

| Dimension | Model | Real 16 kg cast iron | Real competition (any weight) |
| --- | --- | --- | --- |
| Height | 0.235 m | 0.235 m (Body Revolution) to 0.252 m (Decathlon) | 0.282–0.290 m |
| Bell diameter | 0.180 m | 0.205–0.222 m | 0.210 m |
| Handle diameter | 0.032 m | 0.032–0.036 m | 0.033–0.035 m |
| Handle width (between horns) | 0.126 m | 0.130 m | not given |
| Bell centre below handle axis | 0.140 m | ≈ 0.13 m (estimated: height − bell radius − handle radius) | ≈ 0.17 m (estimated) |

Sources: [Kettlebell dimensions]. The model matches a 16 kg cast-iron bell within 2 cm except the bell, 12% narrow. The catalog's loads here run 8–40 kg (variants tables). Cast-iron bells grow with weight (competition bells do not; they are hollow to one size). If the mesh should read the load, `PropDef.scale` already scales a GLB and its colliders (`propParts`, `src/equipment.ts`); a uniform `(kg / 16)^(1/3)` (8 kg ×0.79, 24 kg ×1.14, 32 kg ×1.26, 40 kg ×1.36; **estimated**, density-constant scaling) is close for the bell but also fattens the handle to 40–44 mm, which real bells do not do (32–38 mm at all weights). Not a blocker; scale only the bell if the swings and goblet squats read too small.

### Addition 1: horn handles (18 exercises)

The "horns" are the two side posts that join the handle to the bell. In the model they are at x = ±0.063 m, running from the handle (y = 0) down to where they meet the bell (y ≈ −0.05). Add two handle anchors to `prop-kettlebell` in `scripts/machines/build_machines.py`: `horn_L` centred at (+0.060, −0.022, 0) and `horn_R` at (−0.060, −0.022, 0), axis tilted from +Y about 20° toward the centre at the top (the horns curve in to meet the handle; **estimated** from photos), radius 0.016, length 0.05, palm normal ±X (palms face each other, toward the bell's centre plane), style `neutral`. A real palm (~0.085 m wide) covers the horn and the handle's corner, so QA's grasp offset should be measured on the horn's axis with the usual 2 cm allowance. Used by: hammer curl, front raise, both glute bridges (hold the bell on the pelvis), single overhead triceps extension, single skull crusher, floor pullover, halo, and every goblet hold (goblet squat, goblet carry, the seven goblet lunges and squats, reverse Nordic curl).

### Addition 2: how the bell sits for each grip

`carryProp` turns every kettlebell so the bell hangs straight under the handle (`src/grasp.ts:186`). That is right for a bell hanging by its top handle (curls with the handle, raises, rows, RDLs, swings, carries, shrug, side bend: the catalog even says "let the handles rotate in your hands to keep the base of each kettlebell facing the ground"). It is wrong for three other holds:

- **Horns (rigid):** two hands on the horns fix the bell to the hands. The catalog says the base angles toward the lifter at the bottom of the hammer curl and front raise ("it is not feasible to have the top handle pointing straight upward ... you will have to angle the kettlebell's base toward you"), points away from the face in the single skull crusher, behind the head in the single overhead extension and up in the halo. Orientation = the hands' frame (the same `basis(worldX, worldUp)` `carryProp` builds for two grasps, with `worldUp` from the palms rather than +Y).
- **Rack and press (resting on the forearm):** "the kettlebells rest against the back of your forearms ... with mostly straight wrists"; the handle runs diagonally across the palm from the base of the index finger to the heel of the hand, and the hand is pushed through to the handle's upper corner [Kettlebell rack]. Bell centre: on the back of the forearm, ≈ 0.07 m from the wrist toward the elbow and ≈ 0.12 m off the forearm's axis (forearm radius ~0.035 + bell radius 0.09) (**estimated**). Used by the front rack (dual front squat, the rack start of both standing presses and the push press, waiter walk), the overhead lockout (presses, dual overhead triceps extension, waiter walk, get-up), the floor press and the dual skull crusher. Proposed: `carryProp(body, frame, prop, grasps, { rest: "forearm" })`, which puts the handle axis at 45° across the palm and the bell's local −Y along the line from the grip to that point on the forearm, and a `keepApart` pair so the solver holds the bell sphere on the forearm surface rather than in it.
- **On the body (no hand):** the glute bridges set the bell's base on the pubic bones with the handle up (place from `pelvisFront` in `propState`, as a squat bar is placed from the traps; the hands hold the horns through `ctx.live`), and the tib raise hangs it by its handle over the forefoot (place from `instep_*`/`forefootTop_*`; no grasp).

### Addition 3: two hands on one top handle (6 exercises)

The single-kettlebell RDL, kettlebell deadlift, swing, single upright row and both Jefferson curls hold one handle in two hands side by side. The handle is 0.126 m wide and two palms are ~0.17 m, so the hands fill it edge to edge ("hands close together"). Grasp both hands on the `grip` handle with `holdGrasp(..., { at: ±0.032 })` (quarter-points of the handle) and `keepGraspSpan`; pass both grips in `support.bars`. The hammer-curl-style two hands on the horns needs nothing extra once Addition 1 exists.

### Addition 4: loads that move with the bell (engine, 4 exercises plus the stepping lunges)

The swing, both cleans and the push press are ballistic: at the top of a swing the bell floats, and the arms carry almost none of its weight, while at the bottom they carry several times it [Lake & Lauder 2012, summary]. `loads` today are weights or fixed-direction pushes, so a static 24 kg at the hands with the arms horizontal reads as a heavy front raise and fails `muscle-mismatch`. Recommended: a load whose force is `m·(g − a)` with `a` the prop's acceleration taken from its own path (the second difference of the carried prop's position across frames, low-passed like body accelerations at ~1 Hz). The bell's path is already known from `carryProp`, so this needs no new unknowns. Until it exists, leave these four out or ship them with the muscle readout hidden (see "Not feasible").

### Existing machines and their state

| Machine | Exercises | State |
| --- | --- | --- |
| `adjustable-bench` | dual and single skull crusher | `backAngleDeg: 0` (flat), lifter supine with his head on the end of the pad, feet on the floor, knees ~90°. Same placement as `ez-bar-skull-crusher.ts`. The catalog's group file lists no machine for these two; the catalog's own instructions require "a flat exercise bench". |
| `plyo-box` | kettlebell tib raise | `height: 0.76`. Seated on the near edge with the knees just past it, shin vertical: the sole hangs ≈ 0.30 m off the floor, the handle over the instep at ≈ 0.37 m and the bell's bottom ≈ 0.13 m off the floor (**estimated**). On the 0.51 or 0.61 faces, or the 0.45 m flat bench, a 0.235 m bell hanging from the foot hits the floor before plantar flexion is done. |
| floor (`y = 0`) | every other exercise | Exercise mats in the bridge, reverse Nordic and floor-press setups are optional ("for comfort"); leave them out. The fixed-hip Jefferson curl's aerobic steps are optional and only for lifters who touch the floor; leave them out. The single-leg offset RDL's support post for the free hand is optional; leave it out. |

## Families

Default loads are for the engine's 80 kg trained lifter doing a controlled set of about 10, rounded to the 4 kg steps kettlebells come in (8, 12, 16, 20, 24, 28, 32, 40 kg); they are **unsourced** judgment calibrated against the dumbbell loads already in the repo (`standing-dumbbell-biceps-curl` 12 kg a side) and in `g05a`. Tempos use the shared `hypertrophyTempo` / `LIFT_FIRST` / `LOWER_FIRST` unless a row says otherwise.

### Family: Standing curls (2 exercises; nearest builder: `_standing-curl.ts`)

**Movement.** Standing, arms hanging, elbows straight; curl to full elbow flexion with the upper arms still; lower under control. Start: `standing` hints, `shoulder.elev` 8–20, `elbow.flex` 5–12, wrist neutral. End: `elbow.flex` 125–140, `shoulder.elev` within 10° of the start. *Hammer curl (one bell, two hands on the horns):* hands 0.12–0.14 m apart (horn spacing), palms facing (`forearm.pron` 0), upper arms "slightly in front of your torso" (`shoulder.plane` 90, `shoulder.elev` 15–25), the bell in front of the upper thighs at the start with its base tilted back toward the thighs, and in front of the upper chest at the top (hands ~0.05 m below the clavicles; **estimated**). *Dual curl:* two bells by their handles, underhand (`forearm.pron` −75 to −85) held all set, upper arms at the sides (`shoulder.elev` 5–12), stance about shoulder width.
**Engine notes.** `support: { kind: "standing" }`, soles flat. Hammer: one prop, `graspProp` on `horn_L`/`horn_R` (Addition 1), held rigid (Addition 2), `keepGraspSpan`, `support.bars: [["grip_L","grip_R"]]`, load `{ anchor: "grip_L", with: "grip_R", share: 1 }` or two half shares. Dual: two props on `grip`, `carryProp` hang, loads `share: 1` per hand, `grip: "hang"`. Two-key rep, `LIFT_FIRST` tempo, `steady` on the upper arms' turn as the standing curls do.
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Upper arms still | "keeping your upper arms fixed just in front of your torso" (hammer) / "fixed at your sides" (dual): `shoulder.elev` changes ≤ 12° over the rep; elbow moves ≤ 5 cm forward | catalog |
| Full range | "until your elbows have returned to an extended position": `elbow.flex` ≤ 15 at the start; "fully flexed": ≥ 120 at the peak | catalog; [Kleiber 2015] for the range curls are measured over |
| Grip held | Hammer: palms facing each other on the horns all set; dual: "Maintain this underhand grip": `forearm.pron` ≤ −70 every frame | catalog |
| Stance | Hammer "near hip-width" (heels 0.18–0.28 m); dual "approximately a shoulder width" (0.32–0.45 m) | catalog |
| Controlled lowering | Lowering no faster than lifting | catalog; `checkControlledLowering` (`_arms.ts`) |

**Muscles.** Catalog: biceps (long and short heads), brachialis, brachioradialis; no secondary. Measured: biceps alike in neutral and supinated grips, brachioradialis rises toward neutral [Kleiber 2015], so the hammer curl should show more brachioradialis than the dual curl.
**Clipping and realism risks.** Hammer: the bell (0.18 m) passes 2–4 cm in front of the belly and chest; at the top it can reach the chin if the elbows drift forward. Keep the bell's near surface ≥ 2 cm off `chestFront`/`belly` with `keepApart` or a `dumbbellsOffTrunk`-style goal. Dual: hanging by the handle, the bell sits where the forearm is at the top of the curl (its centre 0.14 m below the grip, the forearm running down from the grip): real bells rest against the front of the forearm. Use `rest: "forearm"` on the palm side for the top half, or let the handle rotate the bell forward (a hang about the handle axis is what the catalog photos show: the bell lies against the forearm's front). At the bottom the bells hang beside the thighs: keep ≥ 2 cm off `thighOuter`.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| kettlebell-hammer-curl | One bell, two hands on the horns, palms in, hip-width stance, upper arms slightly forward | 16 kg total | LIFT_FIRST | — | Catalog alternative name "Goblet Curl"; the photos show the horn grip. Needs Additions 1–2. |
| standing-dual-kettlebell-biceps-curl | Two bells by the handles, underhand, shoulder-width stance, upper arms at the sides | 12 kg perSide | LIFT_FIRST | — | Bell against the forearm at the top (see risks). |

### Family: Supine floor presses, fly and pullover (3 exercises; nearest: `_dumbbell-press.ts`, `g05a` floor presses and floor arm isolation)

**Movement.** Lying supine on the floor (`POSTURE_HINTS.supineFloor`: `root.y` 0.115, `root.pitch` −88), head, upper back and buttocks on the floor.
- *Floor press:* legs straight on the floor, heels down (catalog). Shoulder blades pulled back ("proud chest": `clavicle.prot` −10 to −20). Start (top): arms vertical, `shoulder.elev` 85–90, `shoulder.plane` 90, `elbow.flex` 12–15 (the presses' anti-flicker finish, decisions doc), palms facing (`forearm.pron` ≈ 0), wrists straight. Bottom: "elbows and upper arms softly contact the ground", forearms vertical: upper arms 30–60° out from the trunk (`shoulder.elev` 35–55, `shoulder.plane` −15 to 0: the floor is 8–10 cm behind the shoulder joint, so the upper arm slopes back to reach it; **estimated**), `elbow.flex` 85–100. Wrists stay over the elbows the whole rep.
- *Floor fly:* knees bent ~90°, feet flat. Start: arms vertical over the chest, palms facing, `elbow.flex` 10–20 held. Bottom: arms out to the sides until the elbows lightly touch the floor: `shoulder.elev` 75–90, `shoulder.plane` −10 to +5, `elbow.flex` 15–25 [Floor fly].
- *Floor pullover:* knees bent, feet flat; bell held by the horns over the chest, arms nearly straight (`elbow.flex` 10–25 held), `shoulder.elev` 85–90, `shoulder.plane` 90. Lower in an arc overhead until the bell is 2–5 cm off the floor behind the head: `shoulder.elev` 160–175, `shoulder.plane` 90; lower back stays on the floor (`lumbar.flex` change ≤ 5°) [Floor pullover].
**Engine notes.** `support: { kind: "lying", passive: ["hip","knee","ankle","lumbar","thoracic","neck"] }` with the floor as the pad, or `planted` with rest contacts on `upperBack`, `sacrum`, `occiput` and the heels / soles; `required` contacts on `upperBack`, `sacrum`, `occiput` at `surfaceY: 0`, plus `heel_L/R` (press) or `solesOnFloor()` (fly, pullover). Press and fly: two bells, Addition 2 `rest: "forearm"` (press: bell on the back of the forearm; fly: on the outer forearm), loads `share: 1` per grip. Pullover: one bell, horns, rigid, load on both grips with `support.bars`. Two-key reps; press `hypertrophyTempo("toStart")` style with lowering first from the top, fly and pullover `LOWER_FIRST`.
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Press: forearms vertical | "keep your straight wrists stacked over your elbows ... forearms remaining in a vertical position": forearm within 12° of vertical every frame | catalog |
| Press: lockout | "wrists and elbows ... vertically aligned above your shoulders": grip within 6 cm horizontally of the shoulder joint at the top; `elbow.flex` ≤ 15 | catalog |
| Press: depth | "until your elbows and upper arms softly contact the ground": `elbowTip`/`upperArmBack` 0–2 cm off the floor at the bottom | catalog |
| Press: body on floor | "keeping your heels, buttocks, upper back, and head in contact with the ground": all four anchors ≤ 2 cm off the floor every frame | catalog |
| Press: shoulder blades | "proud chest ... tightly pulling your shoulder blades back": `clavicle.prot` ≤ −8 every frame | catalog |
| Fly: elbows | Unlocked: `elbow.flex` 10–30 every frame, change ≤ 10° | [Floor fly] |
| Fly: depth | Elbows lightly touch the floor: `elbowTip` 0–2 cm off the floor at the bottom | [Floor fly] |
| Pullover: depth | Bell 2–5 cm above the floor behind the head, not touching | [Floor pullover] |
| Pullover/fly: back | Lower back flat on the floor: `sacrum` and `upperBack` ≤ 2 cm off it, `lumbar.flex` change ≤ 5° | [Floor fly], [Floor pullover] |

**Muscles.** Floor press: catalog chest primary, triceps and front delts secondary; the dumbbell floor press's EMG pattern is the bench press's with the range cut where the upper arm meets the floor (`g05a`). Fly: chest primary, front delts secondary; measured pectoralis and anterior deltoid lead, triceps nearly quiet [Solstad 2020]. Pullover: catalog lats primary, chest and rear delts secondary; **conflict**: measured pectoralis major exceeds latissimus in the pullover, latissimus rising only as the weight returns over the face [Marchetti 2011]. Expect the model to read chest-led; a `muscle-mismatch` warning on lats is the study's answer, not a pose fault.
**Clipping and realism risks.** Bells on the floor at the bottom of the press and fly: the bell on the outer forearm is at forearm height (~0.10–0.15 m off the floor at the press's bottom; **estimated**), so its 0.09 m radius can reach the floor. Hold the bell's lowest point ≥ 1 cm above `y = 0`. Hanging by the handle (today's `carryProp`) the bell would sit 0.14 m under each grip and sink 0.1 m into the floor at the bottom of the fly; it must use the forearm rest. Pullover: the bell passes over the face on the way down (hands 0.68 m from the shoulders, bell base ≥ 0.25 m off the forehead at mid-arc; **estimated**), and at the bottom it is beyond the top of the head; keep `headTop` clear.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| kettlebell-floor-press | Two bells, handles deep in the palms, palms in; legs straight, heels down; press from upper arms on the floor to arms vertical | 24 kg perSide | Lower first, 1.5 s down, 0.3 s soft touch (no bounce: "You will not be bouncing your arms off the ground"), 1.2 s up | — | Catalog leaves elbow flare to preference ("flare out moderately ... or tucked"): use 30–45° from the trunk. Needs `rest: "forearm"`. |
| floor-kettlebell-fly | Two bells, palms in, elbows 10–20°, knees bent | 12 kg perSide | LOWER_FIRST | — | **No catalog instructions or photos**; setup from [Floor fly]. |
| floor-kettlebell-pullover | One bell by the horns, arms nearly straight, knees bent, arc from over the chest to overhead | 16 kg total | LOWER_FIRST | — | **No catalog instructions or photos**; setup from [Floor pullover]. Bell orientation in the hands is not given by any source: hold it handle-up with the base toward the chest at the start (as a goblet hold), so at the bottom the base points along the floor away from the head. Catalog muscles conflict with [Marchetti 2011]. |

### Family: Bench skull crushers (2 exercises; nearest: `ez-bar-skull-crusher.ts`, `_bench.ts`)

**Movement.** Supine on a flat `adjustable-bench`, head on the end of the pad, feet flat on the floor, knees bent. Start: arms vertical ("like the top of a bench press"), `shoulder.elev` 85–92, `shoulder.plane` 90, `elbow.flex` 5–12. Lower by bending the elbows only, upper arms vertical ("elbows should not drift back"). *Dual:* handles across the palms, bells resting on the backs of the forearms, palms in, forward or between; lower "just before they reach the bench or until you have fully bent your elbows", `elbow.flex` 100–125 at the bottom, bells beside the head. *Single:* horns, base of the bell pointing toward the feet at the top; wrists straight, so the base angles up and the handle down as the forearms tip back; stop when the handle is just above the forehead, `elbow.flex` ≈ 90 (80–100).
**Engine notes.** `support: { kind: "lying", passive: [...trunk...] }`, `lieOnBench` and `benchContacts` from `_bench.ts`, bench at `backAngleDeg: 0`. Dual: two bells with `rest: "forearm"`; single: one bell on `horn_L/R`, rigid, `support.bars`. Two-key, `LOWER_FIRST`. Upper arms held by `steady` on `shoulder.elev`.
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Upper arms vertical | "Continue keeping your upper arms in a vertical position as you avoid pushing your elbows forward": upper arm within 12° of vertical every frame | catalog |
| Elbows only | "Movement should chiefly occur from your forearms hinging at your elbows": `shoulder.elev` changes ≤ 10° | catalog |
| Depth | Dual: `elbow.flex` ≥ 95 at the bottom, bells ≥ 1 cm above the pad; single: handle 2–6 cm above `forehead`, `elbow.flex` 80–100 | catalog ("bent by greater than 90 degrees"; "approximately 90 degrees") |
| Lockout | `elbow.flex` ≤ 15, wrists over shoulders (grip within 6 cm horizontally of the shoulder joint) | catalog |
| Wrists straight | Single: "keep your wrists straight": `wrist.flex` within ±20 | catalog |

**Muscles.** Catalog: triceps (all three heads). With the upper arm vertical the long head works shorter than overhead; overhead extension favours it [Maeo 2023].
**Clipping and realism risks.** Dual: bells pass either side of the head; at a 0.12–0.14 m hand spacing the bells (0.18 m) collide with each other and the temples unless the forearms angle out (elbows "flare out ... slightly") or the bells sit on the outer forearms. Keep bell-to-head ≥ 2 cm and bell-to-bell ≥ 1 cm. Single: the handle comes within centimetres of the forehead by design; hold ≥ 2 cm. The bench pad's end and the bells at the bottom of the dual rep: bells ≥ 1 cm above the pad ("just before they reach the bench").
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| dual-kettlebell-skull-crusher | Two bells by the handles, bells on the forearms, palms in to forward; bottom ≥ 95° | 12 kg perSide | LOWER_FIRST | — | Group file lists no bench; the catalog's text and photos use a flat bench. |
| single-kettlebell-skull-crusher | One bell on the horns, base toward the feet at the top; handle to just above the forehead, ~90° | 16 kg total | LOWER_FIRST | — | The photo shows a second bell on the floor beside the bench (setup only). |

### Family: Standing overhead triceps extensions (2 exercises; nearest: `cable-rope-overhead-triceps-extension.ts`, `g05a` standing overhead extensions)

**Movement.** Standing about shoulder width, arms overhead, "elbows fully straightened, and your biceps by your ears". Start (top): `shoulder.elev` 160–175, `shoulder.plane` 70–95, `elbow.flex` 5–12, elbows pointing forward. Lower behind the head by bending the elbows only: bottom `elbow.flex` 120–145 (dual: bells "lightly tap the back of your shoulders"; single: bell taps the upper back), `shoulder.elev` within 10° of the start, elbows "tucked in ... chiefly pointing forward" (elbow flare ≤ 20° from the sagittal plane). Lumbar and neck neutral ("Rather than excessively arching your lower back").
**Engine notes.** `support: { kind: "standing" }`, soles flat. Dual: two bells, handles across the palms, palms forward at the top, `rest: "forearm"` (at the bottom the forearm points down and back, so the bell rests on its back face, away from the head). Single: one bell by the horns, rigid, base behind the lifter at the top, `support.bars`. Two-key, `LOWER_FIRST`; `steady` on the upper arms.
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Upper arms still | "strive to avoid lowering your elbows through shoulder motion": `shoulder.elev` change ≤ 10° | catalog |
| Elbows forward | "Predominantly keep your elbows tucked in": elbows within 25 cm of each other (dual) / 20 cm (single) | catalog (number estimated from shoulder breadth 0.405) |
| Depth | `elbow.flex` ≥ 115 at the bottom; bell 0–4 cm off `traps`/`upperBack` | catalog ("beyond 90 degrees", "lightly tap") |
| Lockout | `elbow.flex` ≤ 15; wrists over shoulders (grip within 8 cm horizontally of the shoulder joint) | catalog |
| No arch | `lumbar.flex` ≥ −8 every frame | catalog |

**Muscles.** Catalog: triceps. Overhead favours the long head [Maeo 2023]; with ≥ 90° of elevation the medial head leads in activity (Kholinne 2018, cited in `g05a`).
**Clipping and realism risks.** Bells and the head/neck at the bottom (the main risk): hold `occiput`/`headTop`/`traps` ≥ 2 cm from every bell. Forearms against the head as they pass the ears: keep `forearmMid` ≥ 2 cm off `headSide`. Dual bells colliding behind the head (hands ~0.25 m apart). Single: the bell's handle passes over the crown at mid-rep.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| dual-kettlebell-overhead-triceps-extension | Two bells by the handles, palms forward at the top, bells on the backs of the forearms; tap the back of the shoulders | 12 kg perSide | LOWER_FIRST | — | Setup (curl or clean, press) not shown; rep starts overhead. |
| single-kettlebell-overhead-triceps-extension | One bell by the horns, base behind at the top, hands level with the bell; tap the upper back | 20 kg total | LOWER_FIRST | — | Needs Additions 1–2. |

### Family: Standing presses from the rack (3 exercises; nearest: `_dumbbell-press.ts` overhead mode, `smith-machine-overhead-press.ts`, `g05a` standing overhead and push presses)

**Movement.** Standing, feet about hip to shoulder width, glutes squeezed, knees straight. Start in the **front rack**: wrist in front of the shoulder, elbow "slightly in front of your ribcage", palm in, forearm "slightly angled" in (wrist 3–8 cm closer to the midline than the elbow), the bell on the back of the forearm: `shoulder.elev` 15–35, `shoulder.plane` 60–90, `elbow.flex` 125–145, `forearm.pron` −10 to +10, `wrist.flex` within ±15 [catalog; Kettlebell rack]. Press: the elbow flares out as it rises ("aim to have the outward elbow flare fluidly occur while pressing up"), the forearm stays vertical, the palm turns forward. End: "arm directed straight up ... biceps by your ear": `shoulder.elev` 165–178, `shoulder.plane` 20–50, `elbow.flex` 5–14, wrist over the shoulder. Lower along the same path back to the rack, forearms tipping in again at the end.
*Push press* adds a dip and drive: a quarter-squat dip with the torso upright (`knee.flex` 15–25, `hip.flex` 8–18, `ankle.dorsi` 15–22, soles flat), an explosive extension (heels may rise: `ankle.dorsi` −15 to 0), then the press; the lowering ends with a shallow catch dip of the same depth, then standing [catalog; Lake 2014 in `g05a`].
**Engine notes.** `support: { kind: "standing" }`, soles flat (`required` heels and balls) except the push press's drive. Bells with `rest: "forearm"` (Addition 2) in every frame; load at `grip_*`, `share: 1`. Dual: two bells, `mirrored`. Single: one bell; the free hand rests on the belly as in the photo ("you can keep your free hand wherever you prefer"; place `palmFlat` on `belly` with `braceHandOnSurface`, or let it hang), `support.stance` not staggered; the trunk must not lean away (contralateral obliques work [Saeterbakken 2012]). Overhead presses are two-key reps, rack to lockout, `hypertrophyTempo("toEnd")`. The push press needs waypoints (see "Not feasible").
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Rack | "wrists in front of your shoulders, palms facing in ... elbows bent slightly in front of your ribcage": at the start, `elbowTip` 0–8 cm ahead of `chestFront`'s plane, wrist 3–8 cm inside the elbow, `forearm.pron` −10..+10 | catalog |
| Forearm vertical | "remain essentially in a vertical position with your elbows stacked under your wrists throughout the press": forearm within 15° of vertical from 10% to 100% of the press | catalog |
| Lockout | "elbows fully straightened, and your biceps by your ears": `elbow.flex` ≤ 14, `shoulder.elev` ≥ 160, upper arm within 8 cm of `headSide` | catalog |
| No lean back | "Avoid leaning your torso back via lower back arching": trunk lean back ≤ 6°, `lumbar.flex` ≥ −8 | catalog |
| Knees straight | "Continue keeping your knees ... straight": `knee.flex` ≤ 8 (overhead presses) | catalog |
| Wrist straight | "Continue keeping your knees and wrists straight": `wrist.flex` within ±20 | catalog |
| Single arm: trunk upright | No side lean away from the bell: `lumbar.bend`+`thoracic.bend` within ±6° | catalog ("shoulders approximately level" in the waiter walk); [Saeterbakken 2012] |
| Push press dip | "mildly bend your knees in a quarter squat-like manner ... maintaining an upright torso": `knee.flex` 12–28 at the dip, trunk lean ≤ 8°, soles flat | catalog |
| Push press finish | Heels flat at the end of the press, elbow and knees straight | catalog |

**Muscles.** Catalog: front delts primary; side delts, triceps, upper traps, serratus secondary (push press also lists the triceps' lateral and medial heads as primary). Measured: a kettlebell press reads about 9% lower anterior deltoid than a dumbbell press at the same load because the bell's mass sits behind the hand [Dicus 2018]; one-arm and standing presses raise trunk activity, contralateral obliques most [Saeterbakken 2012].
**Clipping and realism risks.** The bell and the upper arm, chest and face: in the rack it sits in the triangle of forearm, upper arm and chest [Kettlebell rack], so it touches all three; allow its sphere to rest on them (≤ 1 cm overlap with soft tissue, the same allowance as a pad) and keep it off `mouth`/`headSide` (≥ 3 cm) as it passes the face. At lockout the bell rests on the back of the forearm behind the head line: keep ≥ 2 cm off `occiput`. Dual: the two bells' spheres in the rack are 0.18 m across each and the wrists ~0.25–0.30 m apart (**estimated**), so they clear each other only if the forearms tip in no more than the catalog's "slightly". The elbows against the ribs/hips in the rack (kettlebell-sport racks rest the elbow on the hip; the catalog does not): keep `elbowTip` 2–6 cm off the trunk.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| standing-kettlebell-overhead-press | Two bells, rack to lockout | 20 kg perSide | hypertrophyTempo, lift first | — | Needs `rest: "forearm"`. |
| standing-single-arm-kettlebell-overhead-press | One bell; the other hand on the belly (photo) | 24 kg total | hypertrophyTempo, lift first | Working arm presses, the other hand rests on the belly; build the right side, mirror for left | Catalog primary joint action is shoulder flexion, the dual's is abduction; the path is the same. |
| single-arm-kettlebell-push-press | One bell; dip, drive, press, lower to a catch dip, stand | 24 kg total | Waypoints: dip 0.45 s, drive 0.2 s, press 0.25 s, hold 0.3 s, lower 0.8 s, catch 0.3 s, stand 0.4 s (**unsourced**, from the catalog's "explosive" and "controlled") | Same as above | Ballistic; see "Not feasible". |

### Family: Standing raises, upright rows and shrug (5 exercises; nearest: `standing-dumbbell-lateral-raise.ts`, `smith-machine-shrug.ts`, `g05a` standing raises and shrugs)

**Movement.** Standing, arms hanging, the trunk held still.
- *Front raise:* one bell by the horns in front of the thighs, base tilted back; arms straight (`elbow.flex` 0–10), `shoulder.elev` 15–25, `shoulder.plane` 90 → arms "parallel to the ground", `shoulder.elev` 85–95, `shoulder.plane` 85–95.
- *Lateral raise:* two bells at the sides, palms in, a slight elbow bend (10–20, held) and a slight forward lean (torso 5–15°, held). Raise until the arms are about parallel to the ground: `shoulder.elev` 80–92, `shoulder.plane` 10–30; at the top the palms face the floor and the bells hang under the handles.
- *Upright rows:* hands in front of the thighs, palms back (`forearm.pron` +75 to +85); dual: hands at the outer front of the thighs (grip spacing ~0.30–0.40 m); single: both hands together on one handle. Slight forward lean (≈ 10°, held; single may stay upright). Drive the elbows up and out to "upper arms close to parallel": top `shoulder.elev` 75–90, `shoulder.plane` 10–35, `elbow.flex` 75–110, hands just below the chest, bells close to the torso.
- *Shrug:* two bells at the sides, palms in, elbows straight; `clavicle.elev` from −8..−2 (the start sits "a little lower than ... at rest") to 25–35; neck neutral.
**Engine notes.** `support: { kind: "standing" }`, soles flat. Handle hangs (lateral raise, upright rows, shrug): today's `carryProp` is right; the catalog's "let the handles rotate in your hands to keep the base of each kettlebell facing the ground" is exactly the hang. Front raise: horns, rigid. Single upright row: Addition 3 (two hands on one handle, `at: ±0.032`, `support.bars`). Loads `share: 1` per bell; front raise and single upright row one load on two grips. Two-key reps, `hypertrophyTempo("toEnd")`; shrug with a 0.4 s top hold as `smith-machine-shrug.ts`.
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Front raise height | "lift the kettlebell to approximately shoulder height ... arms outstretched straight in front of you, parallel to the ground": `shoulder.elev` 80–100 at the top, `elbow.flex` ≤ 12 | catalog |
| Front raise: still body | "keep your legs and torso stationary": trunk lean change ≤ 5°, `knee.flex` change ≤ 5° | catalog |
| Lateral raise height | "until they are approximately parallel to the ground": `shoulder.elev` 75–95 | catalog |
| Lateral raise: elbow and lean held | "maintain a slight elbow bend and slight forward lean throughout": `elbow.flex` 8–25 every frame; torso 3–18°, change ≤ 5° | catalog |
| Upright row height | "close to parallel to the ground ... a range that feels comfortable": `shoulder.elev` 65–95 at the top | catalog |
| Upright row path | "remain close to your torso ... as they move vertically": hand 0–12 cm in front of `chestFront`/`belly` every frame | catalog |
| Upright row lean | "Maintain the slight forward lean throughout" (dual) / "about 10 degrees ... same torso position throughout" (single): torso 5–15°, change ≤ 4° | catalog |
| Shrug range | "Shrug your shoulders upward through your available range": `clavicle.elev` rises ≥ 25°; bottom ≤ 0 | catalog; [Ekstrom 2003] |
| Shrug: arms and neck | Elbows straight (≤ 10), `checkNeutralNeck` | catalog |
| Controlled lowering | "avoid letting the weights abruptly yank your arms downward": lowering no faster than lifting | catalog; `checkControlledLowering` |

**Muscles.** Front raise: front delts primary, side delts secondary; measured anterior deltoid and pectoralis major lead [Coratella 2020]. Lateral raise: side delts (lateral deltoid, supraspinatus) primary; front delts, upper traps secondary; neutral humeral rotation leads medial deltoid [Coratella 2020]. Upright rows: side delts and upper traps primary, front delts secondary; wide grips raise deltoid and trapezius, narrow grips the biceps [McAllister 2013] (so the single, close-grip row reads more biceps and less side delt than the dual). Shrug: upper traps and levator scapulae; the shrug leads upper trapezius of ten exercises [Ekstrom 2003].
**Clipping and realism risks.** Upright rows: each hanging bell's centre is 0.14 m below the hand and 0.09 m in radius, so with the hands "close to the torso" the bells hit the belly and thighs. Keep bell to `belly`/`thighFront` ≥ 2 cm and let the hands ride 6–10 cm forward of the body; in the single row the one bell hangs between the thighs at the start. Lateral raise and shrug: bells beside the thighs at the bottom, ≥ 2 cm off `thighOuter`. Front raise: the bell's base, tilted back, against the thighs at the start ("in front of your thighs", contact allowed, ≤ 1 cm).
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| kettlebell-front-raise | One bell on the horns, straight arms to horizontal, near hip-width stance | 12 kg total | hypertrophyTempo | — | No photos; catalog instructions only. Horns rigid (Additions 1–2). |
| kettlebell-lateral-raise | Two bells, palms in, slight elbow bend and forward lean | 8 kg perSide | hypertrophyTempo | — | No photos. |
| dual-kettlebell-upright-row | Two bells, palms back, hands at the outer front thighs, shoulder-width stance, slight forward lean | 12 kg perSide | hypertrophyTempo | — | — |
| single-kettlebell-upright-row | One bell, both hands together on the handle, ~10° lean (or upright), shoulder-width stance | 20 kg total | hypertrophyTempo | — | Two hands on one handle (Addition 3). |
| kettlebell-shrug | Two bells at the sides, palms in, shoulder-width stance | 32 kg perSide | Lift 1 s, hold 0.4 s, lower 1.5 s | — | — |

### Family: Hinged row and rear-delt fly (2 exercises; nearest: `_rows.ts`, `single-arm-dumbbell-row-elbow-in.ts`, `g05a` bent-over rows and rear-delt flies)

**Movement.** Hinge to the RDL's position and hold it: hips back, knees soft (`knee.flex` 10–25), back flat, torso "as close to horizontal as your hamstring flexibility permits" (60–75°, **estimated** from the RDL window in `docs/form/hinges.md`), arms hanging under the shoulders.
- *Bent-over row:* palms angled in and back ("semi-overhand", `forearm.pron` +30 to +55). Drive the elbows back, up and out at about 45°, shoulder blades together; finish with the elbows "slightly above your sides", forearms near vertical. End: `elbow.flex` 80–105, upper arm 0–5 cm above the torso's line, flare 35–55° (`flareDeg`, `_rows.ts`).
- *Rear-delt fly:* palms in, elbows bent slightly (10–20, held); sweep the arms out to the sides "until your elbows are near shoulder height", without pulling them back toward the hips; palms face down at the top, the bells hanging under the handles.
**Engine notes.** `support: { kind: "standing" }`, soles flat; the hinge is held with `steady` on the torso angle and knee. Bells hang (today's `carryProp`). Loads `share: 1` each. Two-key reps, `PULL_TEMPO` (`_rows.ts`).
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Hinge held | "rigidly maintain a flat lower back with the same degree of bend in your hips and knees": torso change ≤ 5°, `knee.flex` change ≤ 5°, `checkFlatBack` | catalog |
| Row: flare | "Aim to flare your elbows about 45 degrees": 35–55° at the top | catalog |
| Row: end | "elbows being slightly above your sides at the top": elbow 0–6 cm above the torso's line; `bladesTogether` | catalog |
| Row: forearms | "fairly close to being perpendicular to the ground": within 20° of vertical | catalog |
| Fly: height | "until your elbows are near shoulder height": elbow within 8 cm of the shoulder's height above the floor | catalog |
| Fly: elbows | "slight degree of elbow bend": `elbow.flex` 5–25 every frame | catalog |
| Fly: not rowing | "avoid pulling them back toward your hips": upper arm within 20° of perpendicular to the torso at the top | catalog |
| Bells don't collide | "The weights should not bang against each other in the bottom position": bell-to-bell ≥ 1 cm | catalog |

**Muscles.** Row: lats, rear delts, upper back primary; forearms, biceps, lower back, upper traps secondary; high symmetric back-extensor activity and the largest lumbar load of the rows [Fenwick 2009]. Fly: rear delts primary; side delts, upper traps, upper back secondary; neutral grip raises posterior deltoid over pronated [Schoenfeld 2013].
**Clipping and realism risks.** The hanging bells at the bottom: with the arms under the shoulders the two bells (0.18 m each) and a shoulder-width hand spacing of ~0.30–0.35 m clear each other by ~0.1 m (**estimated**); in the fly the catalog's own cue says they must not touch. Bells past the knees and shins at the bottom of the row ("If you have the mobility to hinge until the weights touch the ground ... just above the ground"): keep ≥ 2 cm off the floor and the shins.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| bent-over-kettlebell-row | Semi-overhand, 45° flare, row to the sides | 24 kg perSide | PULL_TEMPO | — | — |
| kettlebell-rear-delt-fly | Palms in, slight elbow bend, sweep out to shoulder height | 8 kg perSide | PULL_TEMPO | — | No photos. |

### Family: Two-foot hinges (5 exercises; nearest: `dumbbell-romanian-deadlift.ts`, `docs/form/hinges.md`)

**Movement.** *RDL pattern (four exercises):* standing tall, arms straight, bells just in front of the legs; sit the hips back with the knees mildly bent and the shins vertical, back flat, to the hamstrings' end range; stand by driving the hips forward, finishing stacked. Start: `standing` hints, `hip.flex` 0–5, `knee.flex` 3–10, `elbow.flex` 3–8, clavicles set. End: `hip.flex` 85–95, `knee.flex` 9–20 (8–32 allowed), `ankle.dorsi` 3–10, torso 65–75°, `lumbar.flex` and `thoracic.flex` within 8° of standing, hands 5–15 cm below the knees (`docs/form/hinges.md`, [Lee 2018]). Grip: dual and B-stance: semi-overhand at the outer front thighs (`forearm.pron` +35 to +60); single bell: both hands overhand on one handle, the bell centred in front of the legs.
*B-stance:* the rear foot's toes "just slightly behind your lead foot's heel", feet hip-width apart, rear heel and midfoot up (rear foot on its toe-break, `toes.ext` 30–50, rear `knee.flex` 15–30), ≥ 90% of the weight on the lead foot, lead shin vertical. Offset: one bell in the hand on the rear-foot side (opposite the working leg), shoulders level.
*Kettlebell deadlift:* one bell on the floor, its handle "between the middle of your feet", stance near shoulder width, toes straight or slightly out (10–25°). Start (bell on the floor, handle top 0.235 m up, grip ≈ 0.22 m): arms vertical, shoulders packed (`clavicle.elev` −8..0), `hip.flex` 95–110, `knee.flex` 60–80, `ankle.dorsi` 15–25, torso 45–55° (**estimated**: shoulder joint must sit ≈ 0.90 m up, the 0.68 m arm above a 0.22 m grip). End: standing, `hip.flex` 0–5, `knee.flex` 0–8, a straight line legs-hips-back. The bell comes "to a dead stop on the ground" each rep.
**Engine notes.** `support: { kind: "standing" }`. RDLs: `effort: true` with the hinge cues as ranges, exactly as `dumbbell-romanian-deadlift.ts`; `support.leans` the grips on the thighs at the top (`{ anchor: "grip_L", on: "hip_L", within }`) for the two-bell and single-bell versions. Bells hang (`carryProp` hang). Single bell: Addition 3. B-stance: `support.stance: "staggered"`, `support.contacts: [footContact(lead), { kind: "rest", anchors: ["forefoot_<rear>", "toe_<rear>"] }]`, `plantFootOnToeBreak` for the rear foot, and the lead foot's share as the cue's range: `within(frontShare, 0.9, 1.0, w)`. Offset: one load on one side, `mirrored` off, `steady` on trunk side bend and twist at 0 ± 5. Deadlift: two-key from bell-on-floor to standing; the start key holds the bell 0.5–1 cm off the floor (the engine can't unload a weight that rests on the floor; a 0.8 s pause at the bottom shows the dead stop). All use `hypertrophyTempo` (2 s down, 1.5 s up, 0.4 s at the top) except the deadlift (1.2 s up, 0.3 s top, 1.5 s down, 0.8 s floor pause; **unsourced**).
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Soft knees | "allowing your knees to bend mildly ... your shins should remain vertical": `knee.flex` 8–32 in the rep, shin within 10° of vertical (`softKnees`, `shinsVertical`) | catalog; hinges.md |
| Hip hinge | "Most of the motion should come from your hips": hip moves ≥ 45° and > 2× the knee (`hipHinge`) | catalog; hinges.md |
| Depth | "at least below their knees": hands ≥ 5 cm below `kneeFront`; hip ≥ 85, torso ≥ 65 (`to-end-range`) | catalog; hinges.md |
| Bells close | "Keep the kettlebells just in front of your legs": bell's near surface 0–6 cm from the thighs/shins every frame | catalog |
| Flat back, neutral neck | `checkFlatBack`, `checkNeutralNeck` | catalog |
| Lockout stacked | "a straight line from your shoulders through your hips to the middle of your feet": `stackedTop` | catalog |
| B-stance share | "at least 90% of your weight through your front leg": lead foot's vertical share ≥ 0.9 every frame | catalog |
| B-stance rear foot | "balls and toes of your rear foot on the ground ... midfoot and heel off": rear `heel` 2–8 cm up, `forefoot` on the floor | catalog |
| B-stance width | "keeping your feet hip-width apart": foot centrelines 0.15–0.25 m apart | catalog |
| Offset: level | "Keep your shoulders level ... avoid letting your torso rotate or bend": shoulder heights within 3 cm, `lumbar.twist`+`thoracic.twist` within ±6°, side bend within ±5° | catalog |
| Deadlift start | "hinge at your hips while bending your knees until your hands are level with the handle"; "shoulders packed down": `clavicle.elev` ≤ 0 at the start | catalog |
| Deadlift: hips lead knees on the way up | "your torso should remain in a similar position when initiating the pull": torso change ≤ 8° over the first 30% of the lift | catalog |
| Deadlift lockout | "a straight line from your legs through your hips to your back", no lean back: `stackedTop` | catalog |

**Muscles.** RDLs: catalog hamstrings, glutes, adductors primary; forearms, lower back, upper back secondary. RDL hamstring EMG matches the conventional deadlift's with less than half its rectus femoris [Lee 2018]. Deadlift: glutes and adductors primary; hamstrings, quads, forearms, back secondary (more knee bend than the RDL, so the quads work). B-stance offset and contralateral loading raise gluteus medius and trunk demand on the stance side (design of [SL-RDL loading 2023]; results not seen).
**Clipping and realism risks.** Bells and the knees/shins as they pass: dual bells hang beside the legs (hands at the outer thighs) and clear the knees by ~2–5 cm (**estimated**); the single bell hangs between the thighs and must pass in front of the knees (hip-width stance leaves ~0.10–0.15 m between the knees, less than the 0.18 m bell; hands 3–6 cm ahead of the shins). The deadlift's bell between the feet: it sits on the floor between the insteps (shoulder-width heels ≈ 0.40 m, bell 0.18 m): fine, but the forearms pass inside the knees at the start (`knee` vs `forearmMid` ≥ 1 cm). B-stance: the rear foot's toes beside the lead heel; keep the feet ≥ 0.12 m apart sideways or the shoes clip.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| dual-kettlebell-romanian-deadlift | Two bells, semi-overhand at the outer thighs, hip-width stance | 28 kg perSide | hypertrophyTempo | — | Catalog: "tap the weights very lightly on the ground" if flexible; the rig's hamstrings stop with the bells ~0.15 m up (hinges.md "Can't do"). |
| single-kettlebell-romanian-deadlift | One bell, both hands overhand on the handle, centred | 32 kg total | hypertrophyTempo | — | Addition 3. |
| kettlebell-deadlift | One bell from the floor between the feet to standing, dead stop each rep, shoulder-width stance | 40 kg total | 1.2 s up, 0.3 s top, 1.5 s down, 0.8 s pause | — | Dead stop shown as a hover pause (engine can't unload a resting weight). |
| b-stance-kettlebell-romanian-deadlift | Two bells; rear foot on its ball beside the lead heel, ≥ 90% on the lead leg | 24 kg perSide | hypertrophyTempo | Lead leg works; rear foot on its toe-break as a kickstand; build right lead, mirror | — |
| b-stance-offset-kettlebell-romanian-deadlift | One bell in the rear-foot-side hand; shoulders level, no twist | 24 kg total | hypertrophyTempo | Lead leg works, bell in the opposite hand, free hand relaxed at the side | Catalog laterality "asymmetrical". |

### Family: Single-leg hinges (2 exercises; nearest: `dumbbell-romanian-deadlift.ts` plus `support.feet`)

**Movement.** Standing on one leg, hinge at that hip with the knee mildly bent (`knee.flex` 10–25) and the shin near vertical; the free leg swings back in line with the torso "in a see-saw-like manner" (free `hip.flex` −5 to +15 relative to the pelvis, free `knee.flex` 0–25); pelvis level. Start: upright on the working leg, free foot just off the floor beside it (free `hip.flex` 0–10, `knee.flex` 10–30). End: stance `hip.flex` 75–95, torso 65–85° ("some people can descend until their torsos are close to parallel"), bells hanging under the shoulders, hands below the knee. *Two bells:* semi-overhand at the outer thighs. *Offset:* one bell in the hand opposite the stance leg.
**Engine notes.** `support: { kind: "standing", feet: ["R"] }` (build the right stance leg, mirror), `plantFootFlat` for the stance foot, the free foot has no contact. Bells hang. Offset: `steady` on pelvis roll and shoulder level, trunk twist and side bend within ±6°. Two-key, `hypertrophyTempo`.
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Soft knee, vertical shin | "your shin should remain in a fairly vertical position ... should not keep your knee fully straightened": stance `knee.flex` 8–30, shin within 12° of vertical | catalog |
| Hips level | "keep the tops of your hip bones level ... rather than letting the hip bone on the side of your free leg drop": pelvis roll within ±6°; pelvis yaw (opening) within ±10° | catalog |
| Depth | End of range: stance hip ≥ 75°, torso ≥ 60° | catalog; hinges.md window |
| Flat back | `checkFlatBack`, `checkNeutralNeck` | catalog |
| Sole planted | "working leg's sole fully in contact with the ground": `checkFeetPlanted` on the stance foot | catalog |
| Offset: shoulders level | "keep ... your shoulders level": shoulder heights within 4 cm | catalog |

**Muscles.** Catalog: hamstrings, glutes, adductors primary (offset: hamstrings and glutes); forearms, lower back, upper back (offset adds abductors, adductors) secondary. Single-leg RDLs raise hamstring and gluteus medius activation over the bilateral lift (introduction of [SL-RDL loading 2023]; loading-side results not seen).
**Clipping and realism risks.** The free foot scraping the floor at the start (hold `toe_*` ≥ 2 cm up); the free leg's thigh against the stance leg's as it swings back (keep `thighInner` pair ≥ 1 cm); bells against the stance knee and shin at depth (dual: the inside bell); the offset bell against the stance knee as it hangs across the midline (it hangs outside the free leg's hip, ≥ 0.2 m from the stance knee; **estimated**).
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| single-leg-kettlebell-romanian-deadlift | Two bells, semi-overhand | 16 kg perSide | hypertrophyTempo | Stance leg works, free leg extends back; build right, mirror | Catalog option to touch the free foot down between reps: don't. |
| single-leg-offset-kettlebell-romanian-deadlift | One bell in the hand opposite the stance leg; shoulders and hips level | 24 kg total | hypertrophyTempo | Stance leg works; bell hand on the free-leg side; free hand relaxed | Catalog option to hold a rack post with the free hand: leave out. |

### Family: Jefferson curls (2 exercises; nearest builder: none; the fixed-hip start is `dumbbell-romanian-deadlift.ts`'s end pose)

**Movement.** One bell, both hands overhand on the handle (Addition 3), arms hanging vertically "perpendicular to the ground" all rep, elbows straight, stance about shoulder width.
- *Jefferson curl:* chin tucks first (`neck.flex` 25–45), then the spine rounds from the top down "each segment of your spine successively", knees straight (`knee.flex` 0–8), the hips flexing as the trunk folds. End: `thoracic.flex` 25–35, `lumbar.flex` 35–50, `hip.flex` 50–85, bell near the toes or the floor; uncoil from the bottom up, untuck the chin last. (Ranges are **estimated** from the rig's limits, `thoracic.flex` ≤ 35 and `lumbar.flex` ≤ 50: the exercise goes to the end of spinal flexion by definition.)
- *Fixed-hip Jefferson curl:* start at the bottom of an RDL with a flat back (`hip.flex` 80–95, `knee.flex` 9–20, torso 65–75°), arms vertical (not angled back as in an RDL). Round the whole back with the hips and knees still: `lumbar.flex` 0 → 30–45, `thoracic.flex` 0 → 20–35, ribs toward the hips; return to a flat or mildly arched back.
**Engine notes.** `support: { kind: "standing" }`, soles flat, `support.bars` for the two hands. Two-key reps. Do **not** use `checkFlatBack`; the rep is spinal flexion. Expect `joints near limit` QA notes at the bottom: the cue is to go to the comfortable end of range, so ending 3–5° short of each spinal limit is the honest pose. Slow tempo: 3 s down, 0.5 s at the bottom, 3 s up (**unsourced**; catalog "slow and controlled").
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Knees straight (JC) | "while keeping your knees and elbows straight": `knee.flex` ≤ 10, `elbow.flex` ≤ 10 every frame | catalog |
| Chin tuck | "Tuck your chin to your chest" first: `neck.flex` ≥ 20 before the lumbar spine passes 10° | catalog |
| Whole spine rounds | "round your lower, middle, and upper back simultaneously": `thoracic.flex` ≥ 20 and `lumbar.flex` ≥ 30 at the bottom | catalog |
| Arms vertical | "arms ... perpendicular to the ground": upper arm within 12° of vertical every frame | catalog |
| Fixed hips | "without moving your lower body ... avoid dropping your hips by bending your knees": `hip.flex` change ≤ 6°, `knee.flex` change ≤ 5° | catalog |
| Fixed-hip start | Flat back at the RDL depth: `lumbar.flex` within ±8 at the start, hip ≥ 75 | catalog |

**Muscles.** Catalog: lower back (erector spinae, multifidus, rotatores) primary; the free Jefferson curl adds hamstrings, glutes, adductors secondary. One EMG study exists [Jefferson EMG 2025] (values not seen). The model will put the erectors at long length through flexion; a hamstring reading in the free version is expected (hip moves), not in the fixed-hip one.
**Clipping and realism risks.** The bell against the shins and feet at the bottom (it hangs 0.23 m below the hands to its base: with hands at mid-shin it reaches the floor; stop with the bell's base 1–3 cm up, or let it touch only where the catalog allows "until the kettlebell contacts the floor"). The forearms against the knees and thighs as the trunk folds over them (`forearmMid` vs `kneeFront` ≥ 1 cm). The head against the knees in the free version at deep flexion.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| kettlebell-jefferson-curl | From standing, straight knees, chin tuck, segmental roll down and up; hips move | 12 kg total | 3 s down, 0.5 s, 3 s up | — | — |
| kettlebell-fixed-hip-jefferson-curl | From the RDL bottom with hips and knees fixed; only the spine moves | 16 kg total | 3 s down, 0.5 s, 3 s up | — | No photos. Optional raised platform omitted. |

### Family: Ballistic hinges: swing and cleans (3 exercises; nearest: `dumbbell-romanian-deadlift.ts` for the hinge; none for the flight)

**Movement.** *Swing:* stance near shoulder width, bell one foot-length ahead of the toes to start ("hike" it back). Backswing (bottom): forearms on the inner thighs, bell behind the plane of the knees, `hip.flex` 80–100, `knee.flex` 15–30, shins near vertical, torso 55–70°, back flat, arms straight. Float (top): standing straight line shoulders-hips-knees-feet, arms straight and "reasonably close to being parallel to the ground" (`shoulder.elev` 70–90, `shoulder.plane` 90), bell at chest height, glutes squeezed, no lean back. Bell path ≈ 128 cm per half-cycle for a 1.78 m lifter [Lake & Lauder 2012, summary]. Trained swingers keep the knee bend small [Swing learning 2023].
*Cleans:* the swing's backswing, then as the hips snap the elbow bends and pulls back and the hand "shoots through" the handle, so the bell rolls over onto the back of the forearm in the rack (rack pose as in the presses family); reverse by letting the bell fall forward and swinging back into the hinge. Grip at the handle's corner, the handle diagonal across the palm, bells set in a V. Dual: two bells; single: one.
**Engine notes.** Not a two-pose rep. See "Not feasible as a two-pose rep" for the waypoints and the load the engine lacks.
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Hinge, not squat | "You should be sitting back rather than squatting down ... keep your shins close to vertical": `knee.flex` ≤ 32 at the backswing, shin within 12° of vertical, hip ≥ 2.5× knee | catalog; [Swing learning 2023] |
| Backswing depth | "Once your forearms contact your inner thighs": `forearmMid` within 2 cm of `thighInner` at the bottom | catalog |
| Float height | "arms ... reasonably close to being parallel to the ground": `shoulder.elev` 65–95 at the top (swing) | catalog |
| Top lockout | "a straight line ... from your shoulders to your feet that moves through your hips and knees": `stackedTop`, `knee.flex` ≤ 8 | catalog |
| Feet flat | "keeping the soles of your feet fully in contact with the ground": `checkFeetPlanted` every frame | catalog |
| Clean rack | "palms facing in ... elbows slightly in front of your ribcage", bell on the back of the forearm, wrist straight | catalog |
| Flat back, neutral neck | `checkFlatBack`, `checkNeutralNeck` | catalog |

**Muscles.** Catalog: swing hamstrings, glutes, adductors primary; cleans glutes primary, hamstrings secondary; forearms, lower back, upper back secondary in all three. Measured: two-handed swing peak gluteus maximus 76% and gluteus medius 70% MVIC [Van Gelder 2015]; biceps femoris fires before the glutes in the one-handed swing [Van Gelder 2015]; one-arm swings raise the contralateral erectors 14–25% [One-arm swing erectors]; spine compression and shear are low in the swing [McGill 2012].
**Clipping and realism risks.** The bell between the thighs at the backswing (it passes 2–8 cm below the groin and between the knees: shoulder-width heels leave ~0.20–0.25 m between the knees, enough for 0.18 m; **estimated**). Forearms meeting the inner thighs (contact intended, ≤ 1 cm). Cleans: the bell rolling over the wrist, its sphere sweeping the forearm; a hand "flipping the kettlebell over and having it crash into your forearms" is the fault to avoid. Dual: two bells between the legs at once need a wider stance (heels ≥ 0.45 m).
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| kettlebell-swing | One bell, two hands overhand on the handle, swing to chest height | 24 kg total | ≈ 1.2–1.5 s per swing (**unsourced**), continuous | — | Ballistic; Additions 3–4. |
| dual-kettlebell-clean | Two bells, swing into the rack, drop back | 20 kg perSide | ≈ 2 s per rep (**unsourced**) | — | Ballistic; Additions 2 and 4; the bell's grip changes from hang to rack mid-rep. |
| single-arm-kettlebell-clean | One bell, one hand, swing into the rack | 20 kg total | ≈ 2 s per rep (**unsourced**) | Working arm cleans, free arm relaxed at the side; build right, mirror | Same as above. |

### Family: Squats (2 exercises; nearest: `barbell-back-squat.ts`, `_squat.ts`, `docs/form/squats.md`)

**Movement.** Stance near shoulder width (heels 0.40–0.48 m), toes out 15–30° (goblet "somewhat out"; front squat "at least slightly out"). Break at knees and hips together; descend to thighs near parallel with the chest up, soles flat, knees over the second or third toe; stand. Bottom: `hip.flex` 105–120, `knee.flex` 110–125, `ankle.dorsi` 25–33, trunk 20–35° off vertical (**estimated**: front-loaded squats lean less than the back squat [Yavuz 2015], whose rep in the repo is 35°). *Goblet:* one bell by the horns against the sternum, bell down, elbows tucked, upper arms "slightly in front of your sides": `shoulder.elev` 20–35, `shoulder.plane` 80–100, `elbow.flex` 120–145, `forearm.pron` −5..+5. *Dual front squat:* two bells in the rack (presses family), elbows up.
**Engine notes.** `support: { kind: "standing" }`, soles flat; `effort: true` with depth and knee-line ranges as `barbell-back-squat.ts`. Goblet: horns, rigid; the bell rests on the chest, so add a rest contact of the bell on `chestFront` or simply keep it 0–1 cm off (the engine's `support.leans` only rests a hand on a limb hanging from a joint; a weight resting on the sternum is not modelled, and holding it in the hands is close: the arms then carry it, as they mostly do). Dual: `rest: "forearm"`. Two-key, `hypertrophyTempo("toEnd")`.
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Depth | "at least until their thighs are fairly close to being parallel": hip joint ≤ 6 cm above the knee at the bottom | catalog; squats.md |
| Feet flat | "Keep the entire sole of each foot ... firmly planted": `checkFeetPlanted` | catalog |
| Knees | "aligned with the second toe ... or the third toe": `kneeOffFootLine` ≤ 4 cm | catalog |
| Chest up, mostly upright | "maintain a mostly upright torso": trunk ≤ 40° off vertical at the bottom (`trunkLeanAtBottom`) | catalog; [Yavuz 2015] |
| Flat back | `checkFlatBack` | catalog |
| Goblet: weight close | "the weight held close to your chest": bell 0–3 cm off `chestFront`/`sternum` every frame | catalog |
| Front squat: elbows up | "avoid dropping your elbows": `shoulder.elev` change ≤ 10° | catalog |

**Muscles.** Catalog: glutes, quads, adductors primary; lower back, upper back secondary. Front-loaded squats recruit like the back squat with lower spinal compression [Gullett 2009]; goblet squat EMG reported against the landmine squat [Goblet vs landmine 2021] (values not seen).
**Clipping and realism risks.** Goblet: the elbows meet the inner thighs or knees at the bottom (lifters let them pass inside the knees); keep `elbowTip` vs `kneeFront`/`thighInner` ≥ 1 cm. The bell's base against the belly and thighs as the hips fold (the 0.18 m sphere hangs to the upper abdomen; keep ≥ 1 cm off `thighFront` at the bottom). Front squat: bells against the chin and the upper arms; elbows in front of the ribs touching the thighs at the bottom.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| goblet-squat | One bell by the horns at the chest | 32 kg total | hypertrophyTempo | — | Catalog: "Kettlebell \| Dumbbell"; use the kettlebell. |
| dual-kettlebell-front-squat | Two bells in the rack | 24 kg perSide | hypertrophyTempo | — | No photos. Needs `rest: "forearm"`. |

### Family: Split squats and sagittal lunges (9 exercises; nearest: `smith-machine-split-squat.ts`, `dumbbell-bulgarian-split-squat.ts`, `docs/form/squats.md`)

**Movement.** One bottom posture for all nine; they differ in how the feet get there and where the load sits.
- *Bottom (all):* split stance, feet hip-width apart sideways (foot centrelines 0.15–0.25 m), front foot flat, rear foot on its ball (toe-break), front thigh "close to parallel", rear kneecap "tap[s] the ground gently". Front `hip.flex` 80–100, front `knee.flex` 90–105, front `ankle.dorsi` 15–28; rear `hip.flex` −5 to −20, rear `knee.flex` 85–105, rear `toes.ext` 45–65; torso ≤ 12° off vertical; step (front heel to rear ball) 0.65–0.80 m, 70–85% of leg length (squats.md, Schellenberg 2015); front foot carries 65–75% (squats.md).
- *Split squat (static):* both feet stay planted; top is upright in the split stance with the front knee "slight[ly] bent" (5–15) and the rear knee 5–20. Two-key rep.
- *Forward lunge:* from feet together hip-width, step "fairly long ... straight forward", land heel first, descend, push back to the start; next rep other leg ("Repeat steps 1-3 while lunging forward with your opposite side").
- *Reverse lunge:* front foot stays planted; the other steps back onto its forefoot, descend, step forward to the start; alternate legs.
- *Walking lunge:* forward lunge, then rise and step the rear foot through into the next lunge; travels forward.
- Load: *goblet* (horns at the chest, as in the squats family); *kettlebell* (two bells at the sides, neutral grip, arms straight "directed down"); *offset* (one bell in the hand on the rear-leg side: "With your leg on the same side as the kettlebell, step ... backward").
**Engine notes.** `support: { kind: "standing", stance: "staggered", contacts: [footContact(front), { kind: "rest", anchors: ["forefoot_<rear>","toe_<rear>"] }] }`, `plantFootFlat` front, `plantFootOnToeBreak` rear, `mirrored(body, w, { legs: false })`, front share as a range `within(frontShare, 0.65, 0.75)`, rear knee-tap as `within(kneeFront.y, 0.003, 0.02)` (the Bulgarian spec's goal). Split squats: two-key, `hypertrophyTempo("toEnd")`. Forward and reverse lunges: the stepping foot leaves the floor between the keys, which two keys can't show (a blended foot target slides along the floor). They need waypoints with per-waypoint contacts (see "Not feasible"); until then, render each as its split squat with a step-in/step-out recommendation recorded. Walking lunges travel: see "Not feasible". Offset: `steady` on trunk side bend 0 ± 5.
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Depth / knee tap | "until you are able to tap the ground gently with the kneecap of your rear leg": `kneeFront_<rear>` 0.3–2 cm above the floor at the bottom | catalog; Bulgarian spec |
| Front thigh | "close to parallel to the ground": front hip ≤ 8 cm above the front knee | catalog |
| Front foot flat | "the entirety (heel, inside of forefoot, and outside of forefoot) of your front foot in contact": `checkFeetPlanted` on the front foot | catalog |
| Rear foot | "the forefoot of your rear leg will stay in contact ... the rest ... off the ground": rear heel ≥ 3 cm up, forefoot on the floor | catalog |
| Torso upright | "Keep your torso in an upright position": trunk ≤ 12° off vertical every frame | catalog |
| Hips level | "the top of your hip bones level": pelvis roll within ±5° | catalog |
| Knees over feet | "knees aligned with your feet": `kneeOffFootLine` ≤ 4 cm both legs | catalog |
| Base width | "step ... in a straight line rather than ... toward the midline": foot centrelines 0.12–0.28 m apart sideways | catalog |
| Arms (KB versions) | "elbows straight and arms directed straight down": `elbow.flex` ≤ 12, upper arm within 10° of vertical | catalog |
| Goblet: weight close | bell 0–3 cm off the chest | catalog |
| Offset: upright | no side bend toward the bell: trunk side bend within ±5° | catalog ("torso in an upright position") |

**Muscles.** Catalog: glutes, quads, adductors primary (vastus lateralis/medialis/intermedius, gluteus maximus upper and lower, adductor magnus); kettlebell versions add forearms, offset adds abductors. Measured: a step shorter than 70% of leg length shifts load onto the rear leg (squats.md, Schellenberg 2015); forward trunk lean moves work to the hip extensors [Farrokhi 2008], so the upright torso the catalog asks for keeps it quad-led. The rear leg does real knee-extensor work (squats.md, Schellenberg 2015).
**Clipping and realism risks.** Two bells at the sides against the front thigh and the rear calf at the bottom (the bells hang beside the hips at ~0.4 m up when the rear knee is down; **estimated**): keep ≥ 2 cm off `thighOuter` of both legs and off the floor (the bell's base is ≈ 0.23 m below the grip; with the hips ~0.55 m up at the bottom the hands are ≈ 0.45–0.50 m up and the bases ≈ 0.22–0.27 m: clear by 20 cm). Goblet: the bell against the front thigh at the bottom with any trunk lean. The rear kneecap: contact is the cue (0.3–2 cm), never under the floor. Feet in line (narrow base) look wrong and clip shoes.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| goblet-split-squat | Goblet; static split stance | 24 kg total | hypertrophyTempo | Front leg works, rear on its ball; build right front, mirror | Alt. name "Goblet Static Lunge". |
| kettlebell-split-squat | Two bells at the sides; static | 20 kg perSide | hypertrophyTempo | Same | — |
| offset-kettlebell-split-squat | One bell on the rear-leg side; static | 24 kg total | hypertrophyTempo | Front leg works; bell hand on the rear-leg side, free arm hangs | — |
| goblet-forward-lunge | Goblet; step forward from feet together and push back; alternate legs | 24 kg total | Waypoints: step 0.6 s, descend 0.8 s, 0.2 s, rise and step back 1.0 s, 0.3 s | Alternates sides in the set: waypoints for both legs, or one leg mirrored | Stepping; see "Not feasible". |
| goblet-reverse-lunge | Goblet; step back from feet together and return; alternate | 24 kg total | as forward | Alternates | Stepping. |
| kettlebell-forward-lunge | Two bells at the sides; forward lunge | 20 kg perSide | as forward | Alternates | Stepping. |
| kettlebell-reverse-lunge | Two bells at the sides; reverse lunge | 20 kg perSide | as forward | Alternates | Stepping. |
| goblet-walking-lunge | Goblet; walking lunge | 24 kg total | ≈ 2.5 s per step (**unsourced**) | Alternates, travels | Locomotion; see "Not feasible". |
| kettlebell-walking-lunge | Two bells at the sides; walking lunge | 20 kg perSide | ≈ 2.5 s per step | Alternates, travels | Locomotion. |

### Family: Lateral lunge and Cossack squat (2 exercises; nearest builder: none; contacts as `barbell-back-squat.ts` with a wide asymmetric stance)

**Movement.** Goblet hold throughout. Frontal-plane squat onto one leg with the other straight.
- *Goblet lateral lunge:* start feet hip-width, toes forward. Step long to the side (foot centres 0.65–0.90 m apart, "further apart than one and a half times your shoulder width" = > 0.61 m), toes forward, both soles flat; sit back onto the stepping leg to thigh near parallel: stepping `hip.flex` 80–100, `knee.flex` 85–105, `ankle.dorsi` 15–25, `hip.abd` 15–30; trailing leg `knee.flex` 0–8, `hip.abd` 30–40; trunk leaning forward 20–40° with a flat back. Push back to feet together. Alternate sides.
- *Goblet Cossack squat:* starts already wide (> 1.5× shoulder width, 0.65–0.90 m), toes "somewhat outward" (15–30°), both knees straight. Shift onto one foot and squat to the side through the full range: working `hip.flex` 105–125, `knee.flex` 120–140, `ankle.dorsi` 25–33; the other knee straight (0–5), its foot either flat or on its heel with the toes up; rise to the centre, then the other side. Trunk "lean[s] somewhat forward" (15–35°).
**Engine notes.** `support: { kind: "standing" }`, both feet `plantFootFlat` (Cossack: keep the straight leg's sole flat for the first version; the heel-pivot option needs a heel-only contact that rotates about the heel, possible with `plantFoot` but untested). `mirrored` off; weight share between the feet free (least effort puts most on the working leg). Cossack is a 4-waypoint cycle with feet planted throughout (centre → left bottom → centre → right bottom): feasible today. Lateral lunge steps (the foot leaves the floor): waypoints with per-waypoint contacts, as the lunges.
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Stance width | "further apart than one and a half times your shoulder width": foot centres ≥ 0.61 m at the bottom | catalog |
| Soles flat | Lateral lunge: "Keep the entirety of the soles of both feet in contact"; Cossack: working sole flat every frame | catalog; [Cossack] |
| Knee over foot | "drive your stepping side's knee out ... aligned over your foot": `kneeOffFootLine` ≤ 4 cm | catalog |
| Straight trailing knee | Cossack "keeping your other knee straight": ≤ 8°; lateral lunge trailing knee ≤ 10 | catalog |
| Depth | Lateral lunge: working hip ≤ 10 cm above the knee; Cossack: working thigh at least parallel (hip at or below knee height) | catalog; [Cossack] |
| Flat back | `checkFlatBack` | catalog |
| Weight close | bell 0–3 cm off the chest | catalog |

**Muscles.** Catalog: glutes, quads, adductors primary. Lateral lunge kinetics against the forward lunge at self-selected and 60%-of-height steps: [Riemann 2013] (values not seen). The straight leg's adductors are stretched (catalog "stretching sensation in your thigh muscles").
**Clipping and realism risks.** The bell against the working thigh as the trunk leans over it; the elbows against the working knee; the trailing foot's toes (pointing up in the Cossack heel variant) — keep the sole flat for v1. At Cossack depth the buttock approaches the working heel (`pelvisBottom` ≥ 5 cm off the floor).
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| goblet-lateral-lunge | Step out from hip-width, toes forward, sit back, return; alternate | 20 kg total | Waypoints: step 0.6 s, descend 0.8 s, 0.2 s, push back 1.0 s, 0.3 s | Alternates sides | Stepping; see "Not feasible". |
| goblet-cossack-squat | Wide stance fixed, toes out, squat to one side then the other | 16 kg total | Each side: 1.5 s down, 0.3 s, 1.5 s up | Alternates sides in place | Straight foot flat (catalog allows either). |

### Family: Skater squat (1 exercise; nearest: `dumbbell-bulgarian-split-squat.ts` for the knee tap)

**Movement.** Goblet hold. Stand on one leg; the free knee bent > 90° with its thigh pointing down (free `hip.flex` −5 to +10, `knee.flex` 95–120), foot behind. Squat on the stance leg until the free knee taps the floor: stance `hip.flex` 90–110, `knee.flex` 100–120, `ankle.dorsi` 25–33, torso 30–45° forward ("somewhat inclined"), back flat, pelvis level, stance knee over the second-third toe. Stand.
**Engine notes.** `support: { kind: "standing", feet: ["R"] }`, `plantFootFlat` stance; free knee tap `within(kneeFront_L.y, 0.003, 0.02)` at the bottom key only. Two-key, `hypertrophyTempo("toEnd")`.
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Free leg | "bending that side's knee by greater than 90 degrees while keeping its thigh directed down": free `knee.flex` ≥ 90, free thigh within 15° of vertical every frame | catalog |
| Knee tap | "gently tap the ground with your free leg's knee": 0.3–2 cm at the bottom | catalog |
| Stance foot | `checkFeetPlanted` on the stance foot | catalog |
| Knee line | "in line with your second and third toes": ≤ 4 cm | catalog |
| Hips level | pelvis roll within ±6° | catalog |
| Flat back | `checkFlatBack` | catalog |

**Muscles.** Catalog: glutes, quads, adductors primary; abductors secondary (pelvis held level on one leg).
**Clipping and realism risks.** The free foot's toes touching the floor before the knee (the catalog's own reason for > 90°): toes ≥ 2 cm up at the bottom. The bell against the stance thigh at 30–45° of lean.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| goblet-skater-squat | Goblet, one leg, free knee to the floor | 12 kg total | hypertrophyTempo | Stance leg works, free leg bent behind; build right, mirror | Optional pad under the knee omitted. |

### Family: Glute bridges (2 exercises; nearest builder: none; contacts like `push-up.ts`'s `planted` support)

**Movement.** Supine on the floor, head down, knees bent (≥ 90° at the bottom), feet flat about shoulder width, toes forward or slightly out. One bell stands on its base on the pubic bones, handle up, both hands on the horns (palms in). Bottom: buttocks "lightly contact the ground": `hip.flex` 40–60, `knee.flex` 90–110 (**estimated**). Top: "a straight line from your knee through your hip to your shoulder": `hip.flex` −5 to +5, `knee.flex` 70–85, ribs down (`lumbar.flex` ≥ −5). Arms reach from the shoulders to the pelvis: `shoulder.elev` 25–45, `shoulder.plane` 90, `elbow.flex` 20–60 (**estimated**). *Single leg:* the free knee straight, the free thigh kept in line with the working thigh (free `hip.flex` within 10° of the working hip's knee-line angle), pelvis level.
**Engine notes.** `support: { kind: "planted", contacts: [footContact("L"), footContact("R"), { kind: "rest", anchors: ["upperBack", "traps", "occiput"] }] }` (single leg drops one foot). The bell is body-carried: place it from `pelvisFront` (base on the pubic bones, axis along the pelvis's normal) in `propState`; the hands hold the horns through `ctx.live`. Load: the bell's weight at `pelvisFront` (`{ anchor: "pelvisFront", share: 1 }`), not at the hands. Two-key, lift first, 0.5 s top squeeze ("hold the full glute squeeze at the top for a moment").
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Lockout line | "a straight line from your knee through your hip to your shoulder": knee-hip-shoulder angle 170–190° at the top | catalog |
| No arch | "avoid excessively arching your lower back ... ribs ... pointing down": `lumbar.flex` ≥ −5, change ≤ 8° | catalog |
| Bottom | "lightly contact the ground with your buttocks": `pelvisBottom`/`sacrum` 0–2 cm off the floor | catalog |
| Knees | "bend your knees to at least 90 degrees" at setup: `knee.flex` ≥ 90 at the bottom | catalog |
| Heels down | "driving your heels into the ground": `checkFeetPlanted` | catalog |
| Bell on the pelvis | "keeping the kettlebell resting on your pelvis": bell base ≤ 1 cm off `pelvisFront` every frame | catalog |
| SL: hips level | pelvis roll within ±6° | catalog (implied by "draw a straight line ... on the side of your body with the foot contacting the ground") |

**Muscles.** Catalog: gluteus maximus upper and lower, no secondary. Measured: the bridge gives more gluteus maximus and less vastus lateralis than the hip thrust [Bridge vs thrust 2022]; gluteus maximus EMG peaks at end-range hip extension [Worrell 2001], so the top squeeze is where the model should peak.
**Clipping and realism risks.** The bell against the belly and thighs (its 0.18 m sphere stands on the pubic bones: as the hips rise the thighs and the bell converge; keep ≥ 1 cm off `thighFront`); forearms against the ribs; the elbows on the floor (allowed). Single leg: the free heel scraping the floor at the bottom (≥ 2 cm).
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| kettlebell-glute-bridge | Both feet planted | 32 kg total | 1.2 s up, 0.5 s squeeze, 1.5 s down | — | No photos. Bell carried by the pelvis (Addition 2, "on the body"). |
| single-leg-kettlebell-glute-bridge | One foot planted, the other leg straight and lifted | 20 kg total | as above | Planted leg works; free leg straight, thigh in line with the working thigh; build right, mirror | No photos. |

### Family: Side bend (1 exercise; nearest: `g05a` side bend; builder none)

**Movement.** Standing about shoulder width, one bell at the side by its handle, palm in, elbow, hips and knees straight. Bend the trunk toward the bell, lowering it "toward the side of your knee" (grip from beside the upper thigh to lower-thigh or knee level: a drop of 0.15–0.25 m), no forward or back bend; return to upright, shoulders level. Trunk side bend 25–35° in total (thoracolumbar lateral flexion norm 35° [ROM norms]), shared between `lumbar.bend` and `thoracic.bend`.
**Engine notes.** `support: { kind: "standing" }`, soles flat; the bell hangs (today's `carryProp`). Load `share: 1` on one grip. Free hand: the catalog says nothing; the photo shows it hanging. Two-key, `hypertrophyTempo("toEnd")`.
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Pure side bend | "you should not be bending your lower back forward or arching it backward": `lumbar.flex` and `thoracic.flex` within ±6° every frame | catalog |
| Range | "toward the side of your knee ... lower thigh ... knee level": grip ≤ 8 cm above `kneeFront` height at the bottom, or trunk bend ≥ 22° | catalog |
| Hips level | "The tops of your hip bones should remain level": pelvis roll within ±4° | catalog |
| Straight limbs | elbow, hips, knees straight: `elbow.flex` ≤ 10, `knee.flex` ≤ 8, `hip.flex` within ±6 | catalog |
| Return upright | "until you have returned to the starting position with your torso upright": side bend ≤ 4° at the top (not past vertical) | catalog |

**Muscles.** Catalog: obliques, quadratus lumborum, intertransversarii primary; lower back secondary. The work is on the side away from the bell.
**Clipping and realism risks.** The bell against the outer thigh and knee as it descends (keep ≥ 1 cm; it hangs along the leg); the free arm against the trunk on the far side.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| kettlebell-side-bend | One bell at the side | 32 kg total | hypertrophyTempo | Bell side bends down; the opposite obliques work; free arm hangs; build right, mirror | Catalog laterality "unilateral". |

### Family: Reverse Nordic curl (1 exercise; nearest: `kneeling-cable-crunch.ts` for the kneeling contacts)

**Movement.** Kneeling, knees hip-width, the tops of the feet on the floor ("ankles ... at the top of a calf raise"), goblet hold at the chest, glutes squeezed. Start: upright, `knee.flex` 85–95, `hip.flex` −5..+5, `ankle.dorsi` −40 to −45 (plantar flexed, at the rig's −45 limit; a half foam roller is the catalog's option to ease it). Lean back by bending only at the knees, the thigh-hip-torso line straight: end `knee.flex` 125–140, thigh and trunk tipped back 35–50° from vertical (**estimated**; "the greatest possible range ... upper back lightly contacts the ground ... most people cannot reach"). Return.
**Engine notes.** `support: { kind: "planted", contacts: [{ kind: "rest", anchors: ["kneeFront_L", "kneeFront_R", "shinFront_L", "shinFront_R", "instep_L", "toesTop_L", "instep_R", "toesTop_R"] }] }` (the kneeling cable crunch's contacts). Goblet hold (horns). Two-key, `LOWER_FIRST`. The ankle sits at its limit by design: expect the QA joint-limit note; consider the catalog's foam-roller option (ankle −30) if the warning is a defect.
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Straight line | "draw a straight line from your thigh through your hip to your torso": `hip.flex` within ±8° every frame | catalog |
| Knees only | "The motion should exclusively come from your knees": `lumbar.flex` change ≤ 6°, `lumbar.flex` ≥ −8 (no arch) | catalog |
| Depth | Lean back ≥ 30° (knee ≥ 120) | catalog ("intensity ... will increase as you lean back") |
| Weight close | bell 0–3 cm off the chest | catalog |
| Knees hip-width | knees 0.15–0.25 m apart | catalog |

**Muscles.** Catalog: quads (all four heads). The knee-extensor moment grows as the trunk leans back, so the hardest point is the bottom [Reverse Nordic]; the extended hip stretches rectus femoris. No EMG study found.
**Clipping and realism risks.** Heels against the buttocks at depth (`heel` vs `pelvisBottom` ≥ 3 cm at knee 140); the bell against the chin; the toes under the floor (plantar flexion at the limit).
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| weighted-reverse-nordic-curl | Kneeling, goblet hold, lean back from the knees | 8 kg total | LOWER_FIRST | — | Catalog "Kettlebell \| Dumbbell \| Weight plate \| Medicine Ball"; use the kettlebell. Mat omitted. |

### Family: Tib raise (1 exercise; nearest builder: none)

**Movement.** Seated on the edge of a `plyo-box` at 0.76 m, thighs on the box, knees just past its edge, shins vertical, feet hanging. One bell's handle hooked over the working foot across the midfoot "behind the toes". Leg still; only the ankle moves: from plantar flexed (`ankle.dorsi` −30 to −45) to dorsiflexed (`ankle.dorsi` +15 to +20; norm 20° [ROM norms]), squeeze, lower. Hands on the box beside the hips.
**Engine notes.** `support: { kind: "seated", passive: ["hip", "lumbar", "thoracic", "neck"] }`, `sitOnSeat` on the box's top face; hands `braceHandOnSurface` on the box (`grips: "flat-floor"`). The bell is foot-carried: place it from `instep_<side>`/`forefootTop_<side>` in `propState` (handle across the instep, bell hanging), no grasp; load `{ anchor: "instep_R", share: 1 }`. Free foot hangs. Two-key, lift first, 1 s up, 0.5 s hold, 1.5 s down (**unsourced**).
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Only the ankle | "Keep the leg still so that only the ankle joint moves": `knee.flex` change ≤ 4°, `hip.flex` change ≤ 4° | [Tib raise] |
| Range | Plantar flexed ≤ −25 at the bottom, dorsiflexed ≥ +12 at the top | [Tib raise]; [ROM norms] |
| Bell clear of the floor | bell base ≥ 3 cm above `y = 0` every frame | geometry |

**Muscles.** Catalog: tibialis anterior, extensor digitorum longus, extensor hallucis longus, peroneus tertius.
**Clipping and realism risks.** The bell's handle sliding off the toes at full plantar flexion (the sources' own warning) — the prop is placed from the foot, so it can't fall, but it must look hooked: handle within 2 cm of `instep`. The bell against the other shin (keep the free leg 0.15 m away sideways). The bell under the box's front face.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| kettlebell-tib-raise | One bell hooked on one foot, seated on a 0.76 m box | 8 kg total | 1 s up, 0.5 s, 1.5 s down | Loaded foot works, other foot hangs; build right, mirror | **No catalog instructions or photos**; catalog laterality "unilateral", alternative names say "Seated Single Leg". Needs a body-carried prop on the foot (Addition 2). |

### Family: Carries (4 exercises; nearest builder: none)

**Movement.** Walking forward at a steady, slightly shortened stride with an upright trunk, shoulders and hips level, the arms holding the load still. *Goblet carry:* goblet hold. *Farmer's carry:* two bells at the sides, palms in. *Suitcase carry:* one bell at one side, trunk not leaning away (the far side's obliques and quadratus lumborum hold it [McGill 2009]). *Waiter walk:* one bell overhead, elbow straight, bell on the back of the forearm, after a clean and push press.
**Engine notes.** Locomotion: see "Not feasible".
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Upright, level | "maintaining an upright posture with your shoulders approximately level": shoulder heights within 4 cm, trunk side bend within ±5° | catalog |
| Hips level | "Keep the tops of your hip bones approximately level": pelvis roll within ±5° per step | catalog |
| Suitcase: no lean away | "Avoid leaning your torso away from the kettlebell": side bend within ±5° | catalog |
| Waiter: arm locked overhead | "kettlebell overhead with your elbow straightened": `elbow.flex` ≤ 10, `shoulder.elev` ≥ 160 | catalog |
| Goblet: chest up | "keeping your chest up": `thoracic.flex` ≤ 10 | catalog |

**Muscles.** Goblet: upper back (erectors) primary, forearms secondary. Farmer's: grip primary; upper traps, upper back secondary. Suitcase: obliques, quadratus lumborum primary. Waiter: front delts, upper traps, upper back, serratus primary; triceps secondary. Measured: suitcase carry recruits the lateral trunk wall and quadratus lumborum and loads the spine more than a split load [McGill 2009]; a bottoms-up carry far exceeds a racked one [McGill 2012]; farmer's-walk activity varies by gait phase [Loaded carry 2024].
**Clipping and realism risks.** Bells against the swinging thighs at every step (≥ 2 cm off `thighOuter`); the goblet bell against the knees as they rise.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| goblet-carry | Goblet hold | 32 kg total | ≈ 1.1 s per stride (**unsourced**) | — | Catalog "Kettlebell \| Dumbbell". Locomotion. |
| kettlebell-farmers-carry | Two bells at the sides | 32 kg perSide | as above | — | Locomotion. |
| kettlebell-suitcase-carry | One bell at one side | 32 kg total | as above | Bell side carries; the far side's trunk works; free arm may swing or hang (catalog) | Locomotion. |
| kettlebell-waiter-walk | One bell overhead, arm locked | 16 kg total | as above | Bell arm overhead; free arm free | Locomotion; needs `rest: "forearm"` overhead. |

### Family: Halo and Turkish get-up (2 exercises; nearest builder: none)

**Movement.** *Halo:* standing about shoulder width, glutes and abs braced, bell held upside down by the horns (base up) at the chest, elbows bent and tucked. Circle the bell around the head, close to it, slowly: front of the chest/chin → beside one ear → behind the head at the neck (forearms behind the head, elbows pointing forward-up) → beside the other ear → front; then the other direction [Halo]. The trunk and hips stay still; the movement is at the shoulders and elbows (`shoulder.elev` 60–140, `elbow.flex` 100–150, **estimated**). *Turkish get-up:* lying, one arm vertical holding the bell overhead, to standing and back down through fixed stages, arm locked vertical and eyes on the bell throughout [Turkish get-up]. Waypoints below.
**Engine notes.** Multi-stage: see "Not feasible".
**Form points.**

| Point | Form (measurable) | Source |
| --- | --- | --- |
| Halo: close to the head | Bell's near surface 3–10 cm from the head at every waypoint | [Halo] |
| Halo: trunk still | "keep the hips square", trunk twist and side bend within ±6° | [Halo] |
| Get-up: arm vertical | Working arm within 10° of vertical (world) at every waypoint, `elbow.flex` ≤ 10 | [Turkish get-up] |
| Get-up: wrist straight | `wrist.flex` within ±15 | [Turkish get-up] |

**Muscles.** Halo: catalog lists no primary; side and front delts, upper traps, upper back, serratus secondary. Get-up: no primary; side and front delts, obliques, upper back, serratus secondary. Measured: none found.
**Clipping and realism risks.** Halo: the bell and hands against the head and ears at every point of the circle (the defining risk); the forearms against the face at the front. Get-up: the bell over the face while lying; the supporting arm and the trunk; the swept leg under the body.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open |
| --- | --- | --- | --- | --- | --- |
| kettlebell-halo | Bell bottoms-up by the horns, circled around the head | 12 kg total | ≈ 3 s per circle each way (**unsourced**, "slow") | Alternates direction | **No catalog instructions or photos**; setup from [Halo]. Catalog laterality "asymmetrical". |
| kettlebell-turkish-get-up | One bell overhead, floor to standing and back | 16 kg total | ≈ 20–30 s per rep (**unsourced**) | Bell arm overhead; the other arm and leg do the work of rising | **No catalog instructions or photos**; setup from [Turkish get-up]. |

## Not feasible as a two-pose rep

The engine already has `waypoints` (`src/exercise.ts`: `WaypointSpec` with per-waypoint `hints`, `goals`, travel `seconds` and `pause`; `"cycle"` or `"pingpong"`). What it lacks for this group: (a) **per-waypoint contacts and support** (`required` and `support` are per spec, so a foot that lifts between waypoints fails the contact check and the balance model), and (b) **inertial loads** (Addition 4). Each entry says which it needs.

| Exercise(s) | Why | Recommended depiction |
| --- | --- | --- |
| kettlebell-swing | Ballistic: the bell's load on the hands is mostly its acceleration; a static weight at the float reads as a front raise (`muscle-mismatch`). Needs (b). | 2-waypoint cycle, feet planted: **W0 backswing** (hip 80–100, knee 15–30, torso 55–70°, forearms on the inner thighs, bell behind the knees' plane), **W1 float** (standing stacked, `shoulder.elev` 70–90, arms straight, bell at chest height). W0→W1 0.55 s, W1→W0 0.65 s, no pauses (**unsourced**; continuous pendulum). Bell path through W0.5 near the hips. With (b) this is a normal spec; without it, ship the motion with the muscle readout hidden or leave it out. |
| dual-kettlebell-clean, single-arm-kettlebell-clean | Ballistic (b), and the bell's hold changes mid-rep from hanging to the forearm rack (needs a blend between Addition 2's `hang` and `rest: "forearm"` keyed by progress). | 3-waypoint cycle: **W0 backswing** (as the swing), **W1 hip snap** (standing, `shoulder.elev` 25–40, elbow starting to bend 30–60, bell at navel height close to the body), **W2 rack** (presses family rack, pause 0.4 s), then W2→W0 the drop (bell falls forward, arms straighten, hips hinge). Seconds: 0.5, 0.3, 0.4 pause, 0.7. |
| single-arm-kettlebell-push-press | The drive is ballistic (b) and the heels may leave the floor (a). The slow parts (dip, press lockout, lowering) are posable. | 6 waypoints, feet planted except W2: **W0 rack standing**; **W1 dip** (knee 15–25, hip 8–18, torso upright, soles flat); **W2 drive** (knees and hips straight, heels up 0–4 cm, elbow leaving the rack at 100–120); **W3 lockout** (arm vertical, heels down, pause 0.3 s); **W4 catch dip** (bell back in the rack, knee 15–25); **W5 = W0**. Without (b), show it as the strict single-arm press with a dip before and after, which is honest for every frame but the drive. |
| goblet-forward-lunge, kettlebell-forward-lunge, goblet-reverse-lunge, kettlebell-reverse-lunge, goblet-lateral-lunge | The stepping foot leaves the floor and lands elsewhere (a). | Pingpong over 4 waypoints per leg: **W0** standing hip-width; **W1** single-leg stance, stepping foot 4–8 cm up and halfway along the step (forward: 0.35 m ahead; reverse: 0.35 m behind; lateral: 0.35 m out); **W2** touch-down (forward: heel strike, knees 10–20, rear heel rising; reverse: forefoot down; lateral: sole flat, toes forward); **W3** bottom (family's bottom posture). Then the other leg. Contacts: stepping foot required only at W2–W3. Until (a) exists, ship the split squat's motion for the four sagittal lunges (it is the same bottom and the same muscles) and the lateral lunge's bottom as a two-key rep from a wide stance (the Cossack's mechanics), recording the conflict. |
| goblet-walking-lunge, kettlebell-walking-lunge | Locomotion (a): the lifter travels a stride per rep. | Recommended: an in-place alternating forward lunge (as above) whose root advances one step per lunge and is re-centred on loop, or the camera follows. Alternative: show one stride, W0 bottom with the right foot forward → W1 rising on the right leg with the left foot swinging through (single-leg stance) → W2 bottom with the left foot forward, offset by one step, as a non-looping clip. Leave out until (a) exists. |
| goblet-carry, kettlebell-farmers-carry, kettlebell-suitcase-carry, kettlebell-waiter-walk | Locomotion (a). The catalog's muscles are the hold's (grip, trunk, shoulders), not the legs'. | Either a **static hold** (one pose held for the clip: the carry's posture standing, the honest muscle picture for the loaded side) or a **walk in place**: 2-waypoint cycle of mid-stance on the left and right (stance knee 10–15, swing foot 5–8 cm up beside the stance ankle, pelvis level), 0.55 s each, arms still. Recommend the static hold now, the walk once (a) exists. Waiter walk also needs Addition 2's overhead forearm rest. |
| kettlebell-halo | A circular path around the head, not two postures; feet stay planted, so it is **feasible today with waypoints** once the horn grasp and rigid hold exist (Additions 1–2). | 4-waypoint cycle, bell bottoms-up by the horns: **W0** front (hands at the chin, 10–15 cm in front of the face, elbows down, `elbow.flex` 120–140); **W1** right (hands beside the right ear, bell above the right shoulder, right elbow forward-up); **W2** behind (hands behind the neck at the occiput's height, bell behind the head, elbows pointing forward, `shoulder.elev` 110–140, `elbow.flex` 130–150); **W3** left (mirror of W1). 0.75 s between waypoints; then reverse direction (pingpong over a full circle). |
| kettlebell-turkish-get-up | Many stages, each with different contacts (back, elbow, hand, foot, knee, buttock) (a); slow, not ballistic. | Pingpong over 7 waypoints (right arm loaded): **W0** supine, right knee bent and foot flat, left leg straight out 30–45° from the midline, left arm on the floor 45° from the trunk, right arm vertical with the bell on its forearm; **W1** roll to the left elbow (trunk 30–45° up); **W2** post on the left hand (left arm straight, trunk 60–75° up); **W3** high bridge (hips up, right foot, left hand and left heel bear weight); **W4** sweep the left leg under to the left knee behind the left hand (three-point: left hand, left knee, right foot); **W5** half-kneeling, trunk upright, left hand off the floor; **W6** standing (lunge up). 2–3 s between waypoints, 1 s pause at each. Leave out until (a) exists: every waypoint changes what carries the body. |

Two more need small engine help but stay two-key: **kettlebell-deadlift** (a weight that rests on the floor at the bottom; shown as a 0.5–1 cm hover pause) and **goblet-cossack-squat** (feasible now as a 4-waypoint centre-left-centre-right cycle with both feet planted).

**Recommend leaving out for now:** kettlebell-turkish-get-up (needs per-waypoint support, 7 stages), the two walking lunges and the four carries (locomotion), and the swing and both cleans until inertial loads exist (their muscle picture would be wrong in a way QA flags). Shipping them as motion-only is the alternative if the app can hide the muscle map for a rep.

## Coverage check

| Slug | Family |
| --- | --- |
| kettlebell-hammer-curl | Standing curls |
| standing-dual-kettlebell-biceps-curl | Standing curls |
| floor-kettlebell-fly | Supine floor presses, fly and pullover |
| kettlebell-front-raise | Standing raises, upright rows and shrug |
| kettlebell-glute-bridge | Glute bridges |
| single-leg-kettlebell-glute-bridge | Glute bridges |
| b-stance-kettlebell-romanian-deadlift | Two-foot hinges |
| b-stance-offset-kettlebell-romanian-deadlift | Two-foot hinges |
| dual-kettlebell-clean | Ballistic hinges |
| dual-kettlebell-romanian-deadlift | Two-foot hinges |
| kettlebell-deadlift | Two-foot hinges |
| kettlebell-swing | Ballistic hinges |
| single-arm-kettlebell-clean | Ballistic hinges |
| single-kettlebell-romanian-deadlift | Two-foot hinges |
| single-leg-kettlebell-romanian-deadlift | Single-leg hinges |
| single-leg-offset-kettlebell-romanian-deadlift | Single-leg hinges |
| bent-over-kettlebell-row | Hinged row and rear-delt fly |
| kettlebell-floor-press | Supine floor presses, fly and pullover |
| floor-kettlebell-pullover | Supine floor presses, fly and pullover |
| dual-kettlebell-upright-row | Standing raises, upright rows and shrug |
| kettlebell-lateral-raise | Standing raises, upright rows and shrug |
| single-kettlebell-upright-row | Standing raises, upright rows and shrug |
| goblet-carry | Carries |
| kettlebell-farmers-carry | Carries |
| kettlebell-suitcase-carry | Carries |
| kettlebell-waiter-walk | Carries |
| kettlebell-fixed-hip-jefferson-curl | Jefferson curls |
| kettlebell-jefferson-curl | Jefferson curls |
| goblet-cossack-squat | Lateral lunge and Cossack squat |
| goblet-forward-lunge | Split squats and sagittal lunges |
| goblet-lateral-lunge | Lateral lunge and Cossack squat |
| goblet-reverse-lunge | Split squats and sagittal lunges |
| goblet-skater-squat | Skater squat |
| goblet-split-squat | Split squats and sagittal lunges |
| goblet-walking-lunge | Split squats and sagittal lunges |
| kettlebell-forward-lunge | Split squats and sagittal lunges |
| kettlebell-reverse-lunge | Split squats and sagittal lunges |
| kettlebell-split-squat | Split squats and sagittal lunges |
| kettlebell-walking-lunge | Split squats and sagittal lunges |
| offset-kettlebell-split-squat | Split squats and sagittal lunges |
| kettlebell-side-bend | Side bend |
| kettlebell-halo | Halo and Turkish get-up |
| kettlebell-turkish-get-up | Halo and Turkish get-up |
| weighted-reverse-nordic-curl | Reverse Nordic curl |
| kettlebell-rear-delt-fly | Hinged row and rear-delt fly |
| dual-kettlebell-front-squat | Squats |
| goblet-squat | Squats |
| kettlebell-tib-raise | Tib raise |
| dual-kettlebell-overhead-triceps-extension | Standing overhead triceps extensions |
| dual-kettlebell-skull-crusher | Bench skull crushers |
| single-kettlebell-overhead-triceps-extension | Standing overhead triceps extensions |
| single-kettlebell-skull-crusher | Bench skull crushers |
| kettlebell-shrug | Standing raises, upright rows and shrug |
| single-arm-kettlebell-push-press | Standing presses from the rack |
| standing-kettlebell-overhead-press | Standing presses from the rack |
| standing-single-arm-kettlebell-overhead-press | Standing presses from the rack |

56 slugs; family counts: standing curls 2, supine floor 3, bench skull crushers 2, standing overhead extensions 2, standing presses 3, standing raises/rows/shrug 5, hinged row and fly 2, two-foot hinges 5, single-leg hinges 2, Jefferson curls 2, ballistic hinges 3, squats 2, split squats and sagittal lunges 9, lateral lunge and Cossack 2, skater squat 1, glute bridges 2, side bend 1, reverse Nordic 1, tib raise 1, carries 4, halo and get-up 2.
