# Free dumbbells, lower body and whole body: lunges, hinges, bridges, carries, squats, get-up, thruster, wall sits

31 exercises that load the legs, hips or whole body with the canonical hex dumbbell (`prop-dumbbell`). They fall into 15 families: Romanian deadlifts on two feet or a kickstand (3), single-leg RDLs (2), the dumbbell deadlift from the floor (1), Jefferson curls (2), split squats and lunges (7, of which the three stepping lunges need waypoints and the walking lunge needs travel), the skater squat (1), squats with dumbbells at the sides or between the legs (2), wall squat and wall sit (2), floor glute bridges (3), the quadruped donkey kick (1), the hip hike on a step (1), the weighted side plank (1), loaded carries (3), the thruster (1) and the Turkish get-up (1). The group file lists nothing as missing, but one thing is: **a wall** (`wall-panel`, the same slab `g02-bodyweight-other.md` asks for) for the two wall exercises. What is hard: (1) **floor work**: the bridges, frog pump, donkey kick and side plank need the upper back, a knee, a forearm and the outer edge of the foot on the floor, and the engine has helpers only for soles and palms; (2) **one dumbbell in two hands, or held by a body part**: the bridges carry a dumbbell across the hip crease, the sumo squat holds one handle with interlocked fingers, the donkey kick squeezes the handle in the knee crease, the side plank rests it on the outer thigh; (3) **reaching the floor**: a hex dumbbell's handle sits 8.1 cm off the floor, low enough that the dumbbell deadlift's bottom cannot be reached inside the rig's 125° hip limit without 15–20° of spinal flexion (the catalog allows "mild rounding"); (4) **stepping and locomotion**: the forward, reverse and walking lunges step, the carries walk, the get-up is a seven-stage floor-to-standing sequence, and the thruster is two lifts joined. The engine supports `waypoints`, but every waypoint keeps one `ground` anchor pinned in space, so nothing can travel across the floor (the walking lunge and the carries), and `required` contacts and `support.contacts` are per spec, not per waypoint (the get-up).

Angles follow `src/body.ts` and `AUTHORING.md`: `hip.flex` 0 standing, `hip.abd` + out, `knee.flex` 0 straight, `ankle.dorsi` + toes up, `lumbar.flex` / `thoracic.flex` + rounding forward, `root.pitch` + leaning forward (+80..+90 prone, −88 supine, past −90 the hips sit above the shoulders, as in a bridge), `root.roll` + right ear down, `shoulder.elev` 0 hanging, `shoulder.plane` 90 forward, `forearm.pron` + overhand (palm back with the arm hanging), 0 neutral (palm facing the thigh), − underhand. `hip.rot`'s sign is not named in `AUTHORING.md`: check it in `body.ts` before writing a check (range −35..45). Rig geometry used below (from `src/body.ts`): hip joints ±0.088 m from the midline; hip joint to shoulder joint 0.49 m along the spine; shoulders ±0.19 m; thigh 0.436 m, shank 0.438 m, ankle to sole 0.0735 m, so knee to sole 0.512 m; upper arm 0.331 m, forearm 0.26 m, grip 0.092 m past the wrist, so a hanging grip is 0.683 m below the shoulder joint; standing `root.y` 0.947; thigh capsule radius 0.085 m at the hip; biacromial 0.405 m (`_form.ts`). The hex dumbbell (`src/machines/anchors.json`, `_dumbbells.ts`): handle 0.13 m long, radius 0.016 m; heads 0.096 m thick, hex apothem 0.081 m and corner radius 0.0935 m, centred 0.113 m from the grip, so the inner faces of the heads are 0.065 m from the handle's centre and the far face 0.162 m. Resting flat on the floor, the handle's axis is 0.081 m up. One mesh (22.5 kg); colliders follow the load. "Derived" below marks a number worked out from this geometry rather than measured in a study; check it with `batch-qa.ts --explain` before turning it into a check.

**Web research was available.** Every number carries a source, "derived", or "unsourced".

## Sources

- **[Catalog]** The app's exercise catalog, via `bun exercise-motion/scripts/exercise-brief.ts --concise <slug>`. Its instructions define each variant. 29 of 31 have instructions; `dumbbell-thruster` and `dumbbell-turkish-get-up` have none. Four have photos, all of which I looked at: `dumbbell-glute-bridge` (a, b: supine on a mat, knees about 90°, feet hip width, both hands on the dumbbell at the hips, bottom position only), `dumbbell-reverse-lunge` (a–c: standing with round-head dumbbells in a neutral grip, then the rear foot stepping back onto its forefoot; no bottom frame), `weighted-wall-sit` (b, c: thighs level, back against a white panel set between the uprights of a power rack, **a plate on the thighs**, hands on it), `weighted-wall-squat` (b, c: the same panel, thighs a little below level, **two dumbbells at the sides** hanging beside the seat).
- **[Lee 2018]** Lee S, Schultz J, Timgren J, et al. An electromyographic and kinetic comparison of conventional and Romanian deadlifts. *J Exerc Sci Fit* 16(3):87–93. https://pmc.ncbi.nlm.nih.gov/articles/PMC6323186/ — RDL hip flexion 80 ± 16°, knee 34 ± 13°; gluteus maximus similar to the conventional deadlift (46.9 vs 51.5% of peak), rectus femoris much lower. Already the basis of `docs/form/hinges.md`.
- **[Diamant 2021]** Diamant W, Geisler S, Havers T, Knicker A. Comparison of EMG activity between single-leg deadlift and conventional bilateral deadlift in trained amateur athletes – an empirical analysis. *Int J Exerc Sci* 14(1):187–201. https://pmc.ncbi.nlm.nih.gov/articles/PMC8136577/ — single-leg vs conventional deadlift at matched relative loads: gluteus maximus, gluteus medius, biceps femoris and erector spinae compared; the single-leg version works the gluteus medius of the stance side more.
- **[Mo 2023]** Mo J, et al. Effects of loading positions on the activation of trunk and hip muscles during flywheel and dumbbell single-leg Romanian deadlift exercises. *Front Physiol* 14:1264604. https://www.frontiersin.org/articles/10.3389/fphys.2023.1264604/full (also https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10716453/) — a dumbbell held on the side **opposite** the stance leg (contralateral) gives higher concentric gluteus maximus activity than one on the same side; dumbbell and flywheel did not differ. The basis of the two offset RDLs' load side, which the catalog also sets ("training the leg opposite to the side in which you hold the dumbbell").
- **[Vigotsky 2015]**, **[Schoenfeld 2015]**, **[Maeo 2021]** As in `docs/form/hinges.md`. Schoenfeld 2015 (https://pubmed.ncbi.nlm.nih.gov/25601394/): reps of 0.5–8 s grow muscle alike, the basis for `hypertrophyTempo`.
- **[Schellenberg 2015]**, **[Helme 2020]**, **[DeForest 2014]**, **[Natera]**, **[Glassbrook 2019]**, **[Fry 1993]**, **[Illmeier 2023]**, **[Lorenzetti 2018]** As in `docs/form/squats.md`: split-squat joint moments (rear knee 1.71, front knee 1.14, front hip 1.71, rear hip 0.91 N·m/kg), step length 70–85% of leg length, front-foot share about 70% (65–75%) on the floor, full-depth squat angles (hip 111–121°, knee 113–124°, ankle 30–33°), trunk lean, knees past the toes about 6.4 cm, stance about shoulder width with toes out about 20°.
- **[Comfort 2015]** Comfort P, Jones PA, Smith LC, Herrington L. Joint kinetics and kinematics during common lower limb rehabilitation exercises. *J Athl Train* 50(10):1011–1018. https://pmc.ncbi.nlm.nih.gov/articles/PMC4641539 — hip moments greater in the forward lunge than the reverse lunge; knee and ankle loading lowest in the reverse lunge.
- **[Riemann 2013]** Riemann BL, Lapinski S, Smith L, Davies G. Biomechanical comparison of forward and lateral lunges at varying step lengths. *J Strength Cond Res* 27(11). https://pubmed.ncbi.nlm.nih.gov/23584319/ — standardised forward-lunge step of 60% of body height (1.07 m for this rig); longer steps move work from knee to hip.
- **[Farrokhi 2008]** Farrokhi S, Pollard CD, Souza RB, et al. Trunk position influences the kinematics, kinetics, and muscle activity of the lead lower extremity during the forward lunge exercise. *JOSPT* 38(7):403–409. https://pubmed.ncbi.nlm.nih.gov/18591759/ — a forward-inclined trunk raises peak hip flexion, hip-extensor impulse and gluteus maximus and biceps femoris EMG. The basis of the glute-dominant reverse lunge.
- **[DiStefano 2009]** DiStefano LJ, Blackburn JT, Marshall SW, Padua DA. Gluteal muscle activation during common therapeutic exercises. *JOSPT* 39(7):532–540. https://pubmed.ncbi.nlm.nih.gov/19574661/ — single-limb squat and single-limb deadlift: gluteus maximus 59% MVIC each, gluteus medius high in both.
- **[Knoll 2019]** Comparisons of single leg squat variations on lower limb muscle activation and center of pressure alterations. https://pubmed.ncbi.nlm.nih.gov/31523343/ — the single-leg variant leads the gluteus maximus; the split squat leads the quadriceps.
- **[McCaw 1999]** McCaw ST, Melrose DR. Stance width and bar load effects on leg muscle activity during the parallel squat. *Med Sci Sports Exerc* 31(3):428–436 (summarised in Paoli 2009) — stance width does not change quadriceps activity; it raises adductor longus and gluteus maximus.
- **[Paoli 2009]** Paoli A, Marcolin G, Petrone N. The effect of stance width on the electromyographical activity of eight superficial thigh muscles during back squat with different bar loads. *J Strength Cond Res* 23(1):246–250. https://pubmed.ncbi.nlm.nih.gov/19130646/ ; PDF https://research.unipd.it/bitstream/11577/2461435/1/the%20effect%20of%20stance%20width%202009.pdf — stances of hip width, 1.5× and 2× hip width: only gluteus maximus rose with the widest stance.
- **[Coratella 2021 sumo]** Squat variants in bodybuilders, sumo and externally rotated sumo back squats. https://pmc.ncbi.nlm.nih.gov/articles/PMC7831128/ — sumo stances raise vastus lateralis and adductor longus in the ascent over the conventional back squat.
- **[Isometric squat angle]** Isometric squat EMG at several knee angles on a locked Smith machine. https://pmc.ncbi.nlm.nih.gov/articles/PMC8783452 — the vasti peak at 90° of knee flexion. Supports the wall sit's thighs-level hold.
- **[Wall squat foot distance]** Korean wall-squat EMG study, foot distance from the wall. https://koreascience.kr/article/JAKO202111065910683.pdf — feet closer to the wall raised quadriceps activity; other wall-slide work (https://www.mdpi.com/2076-3417/12/8/4037) names knee angle and the ankles' distance from the wall as the two variables. Single studies; conflicting.
- **[Contreras 2015 / hip thrust variants]** Differences in the electromyographic activity of lower-body muscles in hip thrust variations. *J Strength Cond Res*. https://pubmed.ncbi.nlm.nih.gov/30335717/ — barbell hip thrust beats band and "American" variants for gluteus maximus; the hip thrust loads the gluteus maximus and biceps femoris more than the back squat (Contreras et al. 2015, J Appl Biomech).
- **[Kang 2021 bridge knee angle]** Bridge vs hip thrust at 60°, 90°, 120° of knee flexion. https://koreascience.kr/article/JAKO202122162153681.pdf — knee angle changes gluteus maximus activation; hamstrings fall as the knee bends more.
- **[Lehecka 2017]** Lehecka BJ, et al. Building a better gluteal bridge: electromyographic analysis of hip muscle activity during modified single-leg bridges. *IJSPT* 12(4):543–549. https://pmc.ncbi.nlm.nih.gov/articles/PMC5534144 — single-leg bridge with the working knee at 135° instead of 90° keeps gluteal activity and drops hamstring activity; hamstring cramping is common at 90°.
- **[Frog pump]** No study found. Origin and cues: Bret Contreras's frog pump as described in https://www.yahoo.com/lifestyle/frog-pumps-worth-adding-glute-110000695.html (soles together, knees out, butterfly position, hips driven up; about a third of people don't feel it in the glutes). Popular source, not peer reviewed.
- **[Selkowitz 2013]** Selkowitz DM, Beneck GJ, Powers CM. Which exercises target the gluteal muscles while minimizing activation of the tensor fascia lata? *JOSPT* 43(2):54–64. https://pubmed.ncbi.nlm.nih.gov/23160432/ — quadruped hip extension with the knee bent (a donkey kick) works gluteus maximus and medius well above the TFL (gluteal-to-TFL index 50).
- **[Prone hip extension]** Muscular activation patterns during active prone hip extension exercises. https://pubmed.ncbi.nlm.nih.gov/17764974/ ; and the knee-flexed vs straight comparison https://library.theprehabguys.com/vimeo-video/quadruped-bent-vs-straight-knee-hip-extension — bending the knee shortens the hamstrings and leaves hip extension to the gluteus maximus.
- **[Bolgla 2005]** Bolgla LA, Uhl TL. Electromyographic analysis of hip rehabilitation exercises in a group of healthy subjects. *JOSPT* 35(8):487–494. Summary and table: https://brookbushinstitute.com/articles/emg-analysis-hip-rehabilitation-exercises-group-of-healthy-subjects and https://pmc.ncbi.nlm.nih.gov/articles/PMC3201064 — the pelvic drop (a hip hike) gave the highest gluteus medius activity of six exercises, 57 ± 32% MVIC; a 2020 meta-analysis (https://pubmed.ncbi.nlm.nih.gov/33344003/) rates hip hitch/pelvic drop variants high for every gluteus medius segment.
- **[Ekstrom 2007]** Ekstrom RA, Donatelli RA, Carp KC. Electromyographic analysis of core trunk, hip, and thigh muscles during 9 rehabilitation exercises. *JOSPT* 37(12):754–762 (values as quoted in https://link.springer.com/doi/10.1186/2045-709X-20-12) — side bridge: gluteus medius up to 72–74% MVIC, external oblique 69%, gluteus maximus and hamstrings under 21%.
- **[McGill side bridge]** McGill SM, Juker D, Kropf P. Quantitative intramuscular myoelectric activity of quadratus lumborum during a wide variety of tasks. *Clin Biomech* 1996 (values as quoted in the same Springer review): side bridge quadratus lumborum 54%, external oblique 40%, rectus abdominis 22%, lumbar erectors 24% MVC (4 subjects).
- **[McGill 2009 strongman]** McGill SM, McDermott A, Fenwick CMJ. Comparison of different strongman events: trunk muscle activation and lumbar spine motion, load, and stiffness. *J Strength Cond Res* 23(4):1148–1161. https://pubmed.ncbi.nlm.nih.gov/19528856/ — farmers walk and suitcase carry: the quadratus lumborum and obliques hold the pelvis and trunk in the frontal plane; unilateral carries load the opposite-side lateral trunk.
- **[McGill 2013 carrying]** McGill SM, Marshall L, Andersen J. Low back loads while walking and carrying: comparing the load carried in one hand or in both hands. *Ergonomics* 56(2):293–302. https://www.backfitpro.com/medical-scientific-articles/2013/[48]McGill,S.(2013)Low-back-loads-while-walking-and-carrying[Ergonomics].pdf — 30 kg in one hand loaded the low back about 2800 N against about 1570 N split between two hands.
- **[NSCA loaded carries]** Increase hip and trunk stability with loaded carries for injury prevention, rehabilitation, and performance. *NSCA Coach* 7.3. https://www.nsca.com/education/articles/nsca-coach/increase-hip-and-trunk-stability-with-loaded-carries/ — farmers, suitcase and overhead (waiter) carries; tall posture, level shoulders and pelvis.
- **[Carry EMG 2024]** The quantification of muscle activation during the loaded carry movement pattern. https://pubmed.ncbi.nlm.nih.gov/38665162/ (PMC11042841) — farmers and suitcase carries: abdominal and oblique activity rises in the walking phase; the suitcase carry works the side opposite the load hardest.
- **[Farmers walk kinematics]** Strongman farmers walk vs unloaded walk (6 strongman athletes). Table: https://pmc.ncbi.nlm.nih.gov/articles/PMC6901656/table/Tab2 ; and the 2014 preliminary kinematic analysis https://doaj.org/article/9087b18ed907477aabe6a6c5d08340c0 — stride length about 1.04 m loaded vs 1.43 m unloaded, higher stride rate, a more upright trunk at foot strike.
- **[Kettlebell carry EMG]** Serratus anterior activity in bottoms-up kettlebell carries at 45° and 90° of humeral abduction in pitchers. https://pmc.ncbi.nlm.nih.gov/articles/PMC6863690 — the only carry EMG of the shoulder found; no study of the dumbbell waiter walk turned up.
- **[Ekstrom 2003]** Ekstrom RA, Donatelli RA, Soderberg GL. Surface EMG analysis of exercises for the trapezius and serratus anterior muscles. *JOSPT* 33(5):247–258. https://pubmed.ncbi.nlm.nih.gov/12774999/ — serratus anterior is highest with the arm above 120° in the scapular plane: the overhead arm of the waiter walk and the get-up.
- **[Jefferson curl EMG]** Surface EMG characterization of the Jefferson curl at a submaximal load matched to the Romanian deadlift: a cross-sectional study in resistance-trained adults. *IJSPT*. https://ijspt.scholasticahq.com/article/172559-surface-emg-characterization-of-the-jefferson-curl-at-a-submaximal-load-matched-to-the-romanian-deadlift-a-cross-sectional-study-in-resistance-traine — tests whether the Jefferson curl works the erector spinae harder than an RDL at the same absolute load; its rationale: the curl lengthens the erectors under load and lengthens their moment arm, while the RDL holds the spine still. I could read only the design, not the results.
- **[Deadlift EMG review]** Martín-Fuentes I, Oliva-Lozano JM, Muyor JM. Electromyographic activity in deadlift exercise and its variants. A systematic review. *PLoS One* 15(2):e0229507. https://pmc.ncbi.nlm.nih.gov/articles/PMC7046193 — the RDL works biceps femoris and semitendinosus more than the erector spinae.
- **[Spine ROM]** Lumbar flexion of healthy adults is about 40–60° and thoracic flexion about 20–45° (Pearcy 1984; Troke 2005, as summarised at https://www.physio-pedia.com/Range_of_Motion_Normative_Values). The rig's limits are lumbar 50° and thoracic 35°, both inside the normal range.
- **[ACE squat to overhead press]** ACE Exercise Library, Squat to Overhead Press (dumbbells, advanced). https://acefitness.org/resources/everyone/exercise-library/357/squat-to-overhead-press — the dumbbell thruster's setup: dumbbells at the shoulders, squat, then drive up and press overhead.
- **[CrossFit thruster]** The Thruster. https://www.crossfit.com/essentials/the-thruster — front rack, front squat until the hip crease passes below the top of the knee, then a continuous drive into the press; elbows lock overhead with the load over the middle of the foot.
- **[Soriano 2024 push press]** Soriano MA, et al. Kinetics and kinematics of the push press, push jerk, and split jerk. https://eprints.chi.ac.uk/id/eprint/7743/ — the press half: the legs finish extending before the arms drive, torso vertical.
- **[TGU sources]** NSCA Kinetic Select, *Turkish Get-Up* (Sept 2023). https://www.nsca.com/education/articles/kinetic-select/turkish-get-up — eyes on the weight, weight at arm's length overhead through every stage. ACE Exercise Library, *Turkish Get-Up*. https://www.acefitness.org/education-and-resources/lifestyle/exercise-library/388/turkish-get-up ; ACE technique series, https://www.acefitness.org/prosourcearticle/5686/ace-technique-series-turkish-get-up ; Kettlebell Kings, https://www.kettlebellkings.com/turkish-get-up-how-to ; Breaking Muscle, *Movement medicine: breaking down the Turkish get-up*, https://breakingmuscle.com/movement-medicine-breaking-down-the-turkish-get-up/ — the stages: supine, roll to elbow, to hand, high bridge, leg sweep to the knee, windshield-wiper the back shin, half-kneel, lunge up to standing; reverse to return. Working arm "straight and vertical".
- **[TGU EMG]** A descriptive analysis of shoulder muscle activities during individual stages of the Turkish get-up exercise. *J Bodyw Mov Ther* (2019). https://pubmed.ncbi.nlm.nih.gov/30691756/ — 12 experienced performers: the loaded side's shoulder muscles work hardest in the stages where the other arm is not on the floor; the free side works in the supported stages.
- **[Collum 2022]** Collum JA, et al. Turkish get-up: correcting common kinematic errors and translating movements to more complex lifts. *Strength Cond J* 44. DOI 10.1519/SSC.0000000000000610 — cited for the staging; I could read only the citation.
- Repo: `docs/form/hinges.md`, `docs/form/squats.md`, `src/exercises/dumbbell-romanian-deadlift.ts`, `dumbbell-bulgarian-split-squat.ts`, `smith-machine-split-squat.ts`, `barbell-back-squat.ts`, `_squat.ts`, `_dumbbells.ts`, `_tempo.ts`, `standing-dumbbell-calf-raise.ts`, `push-up.ts`, and the sibling dossiers `g02-bodyweight-other.md` (bodyweight lunges, bridges and wall sits; the `wall-panel` spec) and `g05a-dumbbell-upper.md` (presses and the two-hands-on-one-dumbbell gap).

## Equipment

The group file lists nothing as missing. One thing is.

### Missing: a wall (`wall-panel`), 2 exercises

`weighted-wall-sit`, `weighted-wall-squat`. Both catalog entries say "a wall"; the photos show a plain white panel about 1.2 m wide and 2.2 m tall between the uprights of a power rack. Build the one `g02-bodyweight-other.md` specifies (shared with 5 bodyweight exercises): a free-standing slab 1.40 m wide (X) × 2.40 m tall × 0.08 m deep, working face at z = 0 with normal +Z, one `surfaces.face` anchor (origin [0, 1.2, 0], normal [0, 0, 1]), one box collider, `mat_frame` body and `mat_pad` face. Place it with `pos` so its face is behind the lifter. Contacts: `sacrum` (pelvis) and `upperBack` rest on it with `restOnPlane` and a `rest` contact with `normal: [0, 0, 1]`; the head stays off it (the photos show the head clear of the panel). Leave the photos' rack out: nothing touches it.

### Existing equipment and its state

| Family | Equipment | State |
|---|---|---|
| Hip hike | `aerobic-step` (0.92 × 0.15 × 0.38 m, deck `surfaces.top`) | Flat on the floor. The catalog asks for 8–10 cm and "an aerobic step without risers", so the 0.15 m deck is right. The stance foot stands near one end of the deck with the free foot past the end, over the floor. |
| Everything else | none | Floor only (`y = 0`). Exercise mats appear in one photo; cosmetic, leave out. |

### Props: what the dumbbell needs that it has not got

| Need | Exercises | What is missing | Recommendation |
|---|---|---|---|
| One dumbbell lying across the hip crease, both hands on it | `dumbbell-glute-bridge`, `single-leg-dumbbell-glute-bridge`, `dumbbell-frog-pump` | A prop carried by the body, held by two hands that do little | Place it from body anchors in `propState` like a squat bar on the traps: handle along X, its axis 0.10–0.12 m above `pelvisFront` along the pelvis's front normal (the heads, radius 0.081–0.094, rest on the front of the hips and upper thighs either side). Hold it with `holdGrasp(body, grasp, ctx.live, { at: ±0.04, style: "overhand" })`. The handle's free length is 0.065 m each side of centre and a hand is about 0.085 m wide, so each fist overlaps its head by about 2 cm: either accept that or put the hands on the heads' outer faces (a head grasp, which `g05a` also asks for). Load: the weight acts on the pelvis, not the hands: `{ anchor: "pelvisFront", share: 1 }` (no `grip`). |
| One dumbbell held in both hands by its handle, interlocked | `dumbbell-sumo-squat` | Two grasps on one 0.13 m handle | `graspProp` both hands on the one handle and `keepGraspSpan`, hands at ±0.03 m with the fingers interlaced; the heads hang level (catalog: "the two weighted ends ... horizontally level"). No `"interlocked"` grip style exists; `"overhand"` on both hands with the knuckles forward is the nearest. Raise it as a grip-style gap. |
| A dumbbell squeezed in the knee crease | `weighted-donkey-kick` | Not a grasp | Place it from `kneeBack_R` in `propState`, handle along X through the popliteal crease, heads either side of the knee (the 0.13 m gap between the heads takes a 0.10–0.11 m knee). Load `{ anchor: "kneeBack_R", share: 1 }`. |
| A dumbbell resting on the outer thigh under the top hand | `weighted-side-plank` | Hand-carried but resting on the thigh | Carry it in the top hand (`carryProp`) and add `support.leans: [{ anchor: "grip_R", on: "hip_R", within: … }]` so the thigh carries it, as the RDL's dumbbells rest on the thighs at lockout. |
| A dumbbell on the floor at the bottom of a rep | `dumbbell-deadlift` | Nothing: the handle is 0.081 m up | Add a `required` contact for each dumbbell's lowest head flat at `surfaceY: 0` at the bottom key, or a check that the lower face touches (within 1 cm). |

## Families

### Family: Romanian deadlifts on two feet and a kickstand (3 exercises; nearest: `src/exercises/dumbbell-romanian-deadlift.ts`)

`pause-dumbbell-romanian-deadlift`, `b-stance-dumbbell-romanian-deadlift`, `b-stance-offset-dumbbell-romanian-deadlift`.

**Movement.** The existing dumbbell RDL is the base, unchanged except for stance, pause and how many dumbbells. Standing tall, dumbbells by the front of the thighs in a semi-overhand grip (palms between backward and inward), elbows straight. The hips sit back with knees mildly bent and shins vertical; the dumbbells slide down the front of the legs to the upper shin; the spine and neck stay neutral; reverse.

| Joint | Start (standing) | End (bottom) | Source |
|---|---|---|---|
| `root.pitch` | 3 | 76 (hint) | existing spec |
| `hip.flex` | 0–12 | 92–98 (≥ 85) | `docs/form/hinges.md`; Lee 2018 (80 ± 16) |
| torso off vertical (`torsoAngle`) | ≈ 0 | 72–74 (≥ 65) | `docs/form/hinges.md` |
| `knee.flex` | 9–20 in the rep (8–32 allowed) | 12–20 | catalog "bend mildly"; Lee 2018 (15° taught) |
| `ankle.dorsi` | ≈ 0–5 | ≈ 0–5 (shins vertical: knee within 3 cm of ankle in z) | catalog |
| `lumbar.flex`, `thoracic.flex` | −2 (neutral) | −2, change ≤ 8 | catalog; `checkFlatBack(…, 8)` |
| `neck.flex` | 0 | 2–8 | catalog |
| `elbow.flex` | 0–8 | 0–8 | catalog |
| `forearm.pron` | 25–65 (semi-overhand) | same | catalog |
| `shoulder.elev` / `plane` | 18 / 62 | 16 / 70 | existing hints |
| grip | against the front of the thigh, 3.5–14 cm in front of the leg's face | 12–16 cm below the knee joint | existing goals |

**Kickstand (B-stance) geometry.** Working foot flat, the other on its toes with "toes just slightly behind your lead foot's heel", feet hip width apart (catalog). Put the lead (left) heel at x = +0.10, z = 0 and the rear foot at x = −0.10 with its toe tip 2–4 cm behind the lead heel (its ball at z ≈ −0.07; derived). Rear foot: `plantFootOnToeBreak`, heel up, `ankle.dorsi_R` −25 to −40, toes extended 40–60. Rear knee bent 15–30°, rear hip flexing with the front ("let your rear leg's hip naturally move with it"), about 5–15° less than the lead hip at the bottom (unsourced). "If scales were under both of your feet, the scale under your lead foot should ideally show that you are bearing at least 90% of your weight through your front leg" (catalog): front-foot share 0.9–1.0, the same `frontShare` measure as `dumbbell-bulgarian-split-squat.ts` with the rear forefoot as the rear point. No study measured it; coaching sources say 80% or more (https://www.puregym.com/exercises/legs/hamstring-exercises/deadlifts/b-stance-deadlift/, https://fitnessvolt.com/b-stance-rdl/).

**Engine notes.**
- Support `standing`. Pause RDL: as the base. B-stance: `support.stance: "staggered"`, `support.contacts: [footContact("L"), { kind: "rest", anchors: ["ballIn_R", "ballOut_R", "forefoot_R", "toe_R"] }]`, `mirrored(body, w, { legs: false })`, and a `within(frontShare, 0.9, 1, …)` goal. `required`: lead sole (heel, ballIn, ballOut, toe) at `surfaceY: 0`; rear `forefoot_R`.
- Grasps: `graspProp` on each dumbbell's `grip`, `carryProp`; offset variant: right hand only, left hand free (`grips: "relaxed"`, hanging by the side or on the hip).
- Loads: `{ anchor: "grip_L/R", share: 1, grip: "hang" }`; `support.leans` the grips on the thighs at the top (as the base). Offset: one load on `grip_R`, one lean on `hip_R`. The offset load is contralateral to the lead leg (catalog; Mo 2023).
- Two-key rep, `effort: true`, `hypertrophyTempo("toStart")`. Pause RDL: the same with `bottom: 2.0` ("pause in the bottom position for a brief period of time (e.g., about two seconds)"): `{ lower: 2, bottom: 2, raise: 1.5, top: 0.4 }`.
- Camera: `Side` for the pause RDL (as the base); for the B-stance ones a three-quarter from the lead leg's side (azimuth +50 to +60, 10° up) so the rear foot on its toes shows behind the lead heel.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Grip | Semi-overhand: `forearm.pron` 20–70° every frame | catalog ("palms face at an angle between backward and in toward each other … keep your palms facing this way") |
| Elbows | ≤ 12° every frame | catalog ("keeping your elbows straight") |
| Dumbbells close | Grip ≤ 16 cm in front of the leg's face every frame | catalog ("Avoid letting the dumbbells drift forward") |
| Shins | Knee within 5 cm of the ankle in z (lead shin for the B-stance) | catalog ("keep your lead leg's shin vertical") |
| Knees soft | 8–32° every frame (goal 9–20) | catalog ("let your knees mildly bend"); hinges.md |
| Hip hinge | Hip range ≥ 45° and > 2× the knee's | catalog ("Most of the motion should come from your hips") |
| Depth | Hip ≥ 85°, torso ≥ 65° at the bottom; grip below the knee | catalog ("at least below their knees", "full range"); Lee 2018 |
| Flat back, neutral neck | `checkFlatBack(…, 8)`, `checkNeutralNeck` | catalog |
| Stacked top | Hip ≤ 5 cm off the shoulder-to-midfoot line, shoulders ≤ 1 cm behind the hips | catalog ("Avoid leaning back at the top") |
| Pause (pause RDL) | Bottom held 1.5–2.5 s, grip moves ≤ 1 cm during it | catalog ("about two seconds", "visibly remain stationary") |
| Lead foot share (B-stance) | ≥ 90% every frame | catalog |
| Feet hip width (B-stance) | Lead heel to rear ball 14–30 cm apart in x | catalog ("keeping your feet hip-width apart") |
| Rear foot (B-stance) | Rear heel ≥ 3 cm off the floor; rear toe tip 0–8 cm behind the lead heel in z | catalog ("toes are just slightly behind your lead foot's heel", "keeping its midfoot and heel off the ground") |
| Level shoulders (offset) | Shoulder joints within 2 cm of level; `thoracic.twist` + `lumbar.twist` ≤ 5°; `lumbar.bend` + `thoracic.bend` ≤ 5° | catalog ("avoid letting your torso rotate or bend to the side of the dumbbell") |
| Tempo | `controlled-lowering` | catalog ("In a controlled manner"); Schoenfeld 2015 |

**Muscles.** Catalog primary: hamstrings, glutes, adductors (adductor magnus); secondary: forearms, lower back, upper back. Measured: RDL leads with biceps femoris and semitendinosus, gluteus maximus clearly works (46.9% of peak, Lee 2018), erector spinae below the hamstrings (Martín-Fuentes 2020), rectus femoris quiet. B-stance and offset: the lead leg's gluteus medius and the obliques/QL opposite the dumbbell should work (offset: catalog secondary actions include side bending and rotation; Mo 2023). Add the RDL's measured tiers to `src/measured.ts` for the pause variant.

**Clipping and realism risks.** The dumbbells' inner heads against the thighs and each other at the top (the base uses `besideThigh` and `CLEAR_OF_LEG` = 3.5 cm); with one foot back, the rear thigh passes behind the right dumbbell only if the right hand stays at the lead-thigh line, so keep `besideThigh` on both hands against their own thigh. Rear toes sinking into the floor as the rear knee bends: hold `forefoot_R` at `surfaceY: 0` with `allowSlide` off. The offset variant tends to rotate the trunk toward the dumbbell (the hanging weight pulls the right shoulder down and forward): `steady` on the shoulder line.

**Variants.**

| Slug | Differs from the base | Default load (80 kg lifter, ~10 reps) | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `pause-dumbbell-romanian-deadlift` | Nothing but the pause | 12 kg `perSide` (same as the base spec) | 2 s down, **2 s pause at the bottom**, 1.5 s up, 0.4 s top | — | None. |
| `b-stance-dumbbell-romanian-deadlift` | Kickstand stance, left foot leads, two dumbbells | 14 kg `perSide` (unsourced) | `hypertrophyTempo("toStart")` | Left leg works; the right rests on its toes for balance, ≤ 10% of the weight | Catalog metric `weightPerSidePersistent`: perSide. |
| `b-stance-offset-dumbbell-romanian-deadlift` | Kickstand, left leads, **one** dumbbell in the **right** hand | 20 kg `total` (unsourced) | same | Left leg works; right hand loaded, left hand free | Catalog primary list and catalog metric `weight` (total). |

### Family: single-leg Romanian deadlifts (2 exercises; nearest: `dumbbell-romanian-deadlift.ts`)

`single-leg-dumbbell-romanian-deadlift`, `single-leg-offset-dumbbell-romanian-deadlift`.

**Movement.** Stand on one leg (left); the free (right) foot leaves the floor as the hips sit back, and the free leg swings back in line with the torso "in a see-saw-like manner"; hinge to the end of the hamstrings' range; drive back up. The pelvis stays level (no opening of the free hip toward the ceiling), the stance shin fairly vertical, the stance sole flat.

| Joint | Start | Bottom | Source |
|---|---|---|---|
| `hip_L.flex` (stance) | 0–10 | 85–95 | catalog ("close to parallel" for some); hinges.md window |
| torso off vertical | ≈ 0 | 70–85 | catalog; derived |
| `knee_L.flex` | 5–15 | 12–25 | catalog ("should not keep your knee fully straightened") |
| `ankle_L.dorsi` | 0–5 | 3–10 | derived |
| `hip_R.flex` (free) | 0–10 (foot just off the floor, or down) | −5 to +10: thigh within 15° of the torso's line | catalog ("swing backward as it moves with your torso") |
| `knee_R.flex` | 5–20 | 0–20 | unsourced |
| `ankle_R.dorsi` | free | 0–15 (toes toward the floor) | unsourced |
| pelvis roll (hip bones) | ≤ 5° | ≤ 5–8° | catalog ("keep the tops of your hip bones level") |
| `lumbar.flex`, `thoracic.flex`, `neck.flex` | neutral | change ≤ 8°, neck 2–8 | catalog |
| arms | hanging, elbows ≤ 12°, semi-overhand 20–70° | arms near plumb (within 15°), grips in front of the stance shin | catalog |

**Engine notes.**
- Support `{ kind: "standing", feet: ["L"] }`; required: the left sole. The right foot touches nothing (start the rep with it 2–5 cm off the floor: the catalog lets it rest between reps but the loop should not).
- Grasps and loads as the base: two dumbbells (`grip_L`, `grip_R`) or one in the **right** hand (the free leg's side, contralateral to the stance leg: catalog "the foot on the side of the dumbbell to lift up off the floor"; Mo 2023).
- Two-key, `effort: true`, `hypertrophyTempo("toStart")`. `steady` on the pelvis's roll and yaw; a goal holding the free thigh within 15° of the torso line.
- Free hand (offset): relaxed by the side or out for balance; the catalog's optional hand on a rack post is left out (it would need a rack in the scene).
- Camera: a side view from the free (right) leg's side, 8° up: the line from the free heel through the hips to the head, the hinge and the hanging dumbbells all read in profile, and the free leg is nearer the camera than the stance leg, so it doesn't hide it. Confirm which named `Side` that is (positive azimuth turns toward the lifter's left).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Stance sole | heel, ballIn, ballOut, toe within 12 mm of the floor every frame | catalog ("working leg's sole fully in contact with the ground") |
| Knee soft, shin fairly vertical | stance knee 8–32°; knee within 6 cm of the ankle in z | catalog |
| Hips do the moving | stance hip range ≥ 45° and > 2× the knee's | catalog ("Most of the motion should come from your hip") |
| Depth | stance hip ≥ 85°, torso ≥ 65° at the bottom | catalog; hinges.md |
| See-saw | free thigh within 15° of the hip-to-shoulder line at the bottom | catalog |
| Hips level | pelvic roll ≤ 6° and pelvic yaw ≤ 10° every frame | catalog ("rather than letting the hip bone on the side of your free leg drop down") |
| Shoulders level (offset) | shoulder joints within 3 cm of level, trunk twist ≤ 8° | catalog ("keep … your shoulders level") |
| Elbows straight, grip | ≤ 12°; `forearm.pron` 20–70° | catalog |
| Flat back, neutral neck | `checkFlatBack`, `checkNeutralNeck` | catalog |
| Tempo | `controlled-lowering` | catalog ("in a controlled manner") |

**Muscles.** Catalog primary: hamstrings, glutes, adductors; secondary: forearms, lower back, upper back (offset adds abductors, adductors). Measured: single-limb deadlift gluteus maximus 59% MVIC with high gluteus medius (DiStefano 2009); single-leg vs bilateral deadlift raises the stance gluteus medius (Diamant 2021); contralateral loading raises concentric gluteus maximus (Mo 2023). Expect the stance-side gluteus medius and the hip rotators to work hard holding the pelvis level; that is right, not a mismatch.

**Clipping and realism risks.** The right dumbbell and the right (free) thigh: as the leg swings back the thigh rises behind the hanging right arm, clear unless the solve lets the arm drift back. The left dumbbell and the stance knee/shin: keep the grips 3–14 cm in front of the stance leg's face. Balance: one sole is a small base; the solve tends to lean the stance shin forward or lift the heel to move the centre of pressure; hold the shin and the heel.

**Variants.**

| Slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `single-leg-dumbbell-romanian-deadlift` | Two dumbbells | 10 kg `perSide` (unsourced) | `hypertrophyTempo("toStart")` | Left leg works; right leg swings back | Metric `weightPerSidePersistent`. |
| `single-leg-offset-dumbbell-romanian-deadlift` | One dumbbell in the right hand | 16 kg `total` | same | Left leg works; right hand loaded; left hand free | Optional hand support on a post (catalog) left out. |

### Family: dumbbell deadlift from the floor (1 exercise; nearest: `dumbbell-romanian-deadlift.ts`, `barbell-back-squat.ts` for depth)

`dumbbell-deadlift`.

**Movement.** Dumbbells on the floor beside the feet, "about shoulder-width apart, with their handles parallel to each other", handle centres beside the middle of the feet, neutral grip ("palms … facing in toward your sides"). Hips back and down, chest up, grasp; drive the floor away with hips and knees together, torso angle unchanged until the handles pass mid-shin, then hips through to a stacked lockout; lower the same way to a dead stop on the floor.

Reaching the handles is the hard part. The hex handle's axis is 0.081 m off the floor (anchors), and a hanging grip is 0.683 m below the shoulder joint, so the shoulder joints must come down to about 0.76 m. With the shank 25–40° forward the hip flexion that needs is about 135–145° if the spine stays neutral (derived from the segment lengths above), against the rig's 125° limit, so the bottom takes 10–20° of combined lumbar and thoracic flexion, which the catalog expects: "it is not unusual to have to assume a mildly rounded back position … Strive to have this modest rounding distributed throughout the entirety of your lower, middle, and upper back."

| Joint | Bottom (dumbbells touching) | Top (lockout) | Source |
|---|---|---|---|
| `hip.flex` | 115–125 (at the limit) | 0–5 | derived; catalog |
| `knee.flex` | 80–105 | 0–8 | derived; catalog ("hips … well above your knees") |
| `ankle.dorsi` | 20–30 | 0–5 | derived; squats.md (30–33 at full squat) |
| hip joint above knee joint | ≥ 5 cm | — | catalog |
| `lumbar.flex` | 5–12 | 0 ± 3 | catalog (mild, distributed) |
| `thoracic.flex` | 5–12 | 0 ± 3 | catalog |
| `neck.flex` | 0–10 | 0 | catalog (chest up) |
| `root.pitch` | ≈ 55–65 (hint) | ≈ 0–3 | derived |
| arms | vertical ("arms pointing straight down toward the handles"), elbows 0–8, `forearm.pron` −10 to 10 | vertical beside the thighs | catalog |
| grips | x = ±0.25–0.27 (heads clear of the feet by ≥ 2 cm), z over the midfoot | x = ±0.21–0.24 beside the thighs | derived: heels at x = ±0.10, toes out 5–15°, the heads' corner radius 0.0935 |

**Engine notes.**
- Support `standing`; required: both soles flat every frame; at the bottom key, each dumbbell's lower head flat on the floor (gap ≤ 1 cm).
- Grasps: `graspProp` on each dumbbell, `carryProp`. Loads: `grip_L/R`, `share: 1`, `grip: "hang"`. At the floor the floor carries the dumbbells: either accept the load through the hold (the rep never fully unloads) or add a floor contact on the dumbbells for the bottom frames (engine gap: loads can't be switched off by contact).
- Two-key rep starting at the floor: start = bottom, end = lockout, `hypertrophyTempo("toEnd")` with a ~0.8 s stop at the floor (`top: 0.8`, the start key): "Allow the dumbbells to come to a dead stop on the ground for a moment … not … more than a second".
- `effort: true`; `steady` the torso angle over the first third of the lift (catalog: "your torso should remain in a similar position when initiating the pull").
- Camera: front three-quarter (azimuth −35, 10° up) so the dumbbells beside the feet, the hips above the knees and the arms by the legs all show; from the side the near dumbbell covers the feet.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Setup | handle centres within 4 cm of the midfoot in z; heels 0.16–0.26 m apart | catalog ("center of each handle aligned with the middle of your feet", "near hip-width stance") |
| Neutral grip | `forearm.pron` −15 to 15 every frame | catalog ("palms should be facing in toward your sides") |
| Hips above knees | hip joint ≥ 5 cm above the knee joint at the bottom | catalog ("your hips should remain well above your knees") |
| Hinge more than squat | hip range > knee range | catalog ("more motion should come from your hips than your knees") |
| Back | lumbar + thoracic ≤ 25° at the bottom and thoracic ≥ 0.5× lumbar (rounding spread, not lower back only); 0 ± 5 at lockout | catalog |
| Torso angle in the first pull | torso angle changes ≤ 10° until the grips reach mid-shin height (≈ 0.27 m) | catalog |
| Lockout | shoulders, hips, midfoot stacked (hip ≤ 5 cm off the line), no lean back | catalog |
| Arms down | arm ≤ 10° off plumb every frame, elbows ≤ 10° | catalog ("keep your arms directed straight down") |
| Soles planted | all sole anchors ≤ 12 mm every frame | catalog |
| Dead stop | dumbbells touch the floor and the grip is still ≥ 0.5 s | catalog |

**Muscles.** Catalog primary: glutes, adductors (adductor magnus); secondary: hamstrings, forearms, lower back, quads, upper back. Measured (barbell conventional deadlift, Lee 2018): gluteus maximus and biceps femoris similar to the RDL, rectus femoris and vasti clearly higher than in the RDL; erector spinae high.

**Clipping and realism risks.** Dumbbell heads (neutral grip: handle along z, heads fore and aft of the hand) against the outside of the feet and the shins at the bottom: keep the grips at x ≥ ±0.25. The knees moving forward into the forward heads: the front head reaches 0.162 m ahead of the grip, so with grips over the midfoot the front head sits over the toes, clear of the knee (above it by the head's radius only if the shin tilts past about 35°: cap ankle dorsiflexion near 30°). Heads through the floor at the bottom. Hip joint at its limit: QA will warn "joint at limit": accept at the bottom key only.

**Variants.**

| Slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `dumbbell-deadlift` | — | 24 kg `perSide` (unsourced; catalog metric `weightPerSide`) | lift 1.5 s, top 0.4 s, lower 2 s, floor stop 0.8 s | — | The rig cannot reach a hex handle at 8.1 cm with a neutral spine; needs 10–20° of spinal flexion, which the catalog allows. Raising the dumbbells on plates is not in the catalog. |

### Family: Jefferson curls (2 exercises; nearest: `dumbbell-romanian-deadlift.ts` for the stance and grasps; nothing yet flexes the spine on purpose)

`dumbbell-jefferson-curl`, `dumbbell-fixed-hip-jefferson-curl`.

**Movement.** The one family in the library where the spine is the working joint: it flexes segment by segment under the hanging dumbbells and extends back. Two versions differ in where they start and what else moves.

- **Jefferson curl** (catalog): stand with a shoulder-width stance, dumbbells in front of the thighs, palms back (overhand), elbows and knees straight. Tuck the chin, then roll down through the whole spine and into hip flexion until the hamstrings and spine reach their comfortable range; arms hang straight down; uncoil back to standing and untuck the chin last.
- **Fixed-hip Jefferson curl** (catalog): hinge first into the RDL bottom with a flat back (hip-width stance, semi-overhand grip, knees mildly bent, shins vertical), then, with the hips and knees still, round the lower, middle and upper back "simultaneously" ("bringing the bottom of your ribs toward the top of your hip bones") and uncoil to flat. The rep is flat-hinged ↔ rounded-hinged; the hinge down from standing is setup.

| Joint | Jefferson: standing start | Jefferson: bottom | Fixed-hip: start (flat, hinged) | Fixed-hip: end (rounded) | Source |
|---|---|---|---|---|---|
| `neck.flex` | 0 | 30–45 (chin tucked) | 2–8 | 15–30 (follows the spine) | catalog; unsourced amount |
| `thoracic.flex` | 0 | 25–35 (limit 35) | −2 to 2 | 20–30 | catalog; Spine ROM; rig limit |
| `lumbar.flex` | 0 | 35–48 (limit 50) | −2 to 2 | 30–45 | catalog; Spine ROM (40–60° normal) |
| `hip.flex` | 0–5 | 60–90 (as far as the hamstrings allow) | 85–95 | same ± 3 | catalog; hinges.md for the start |
| `knee.flex` | 0–5 (straight) | 0–8 | 12–20 | same ± 3 | catalog ("knees … straight" / "without moving your lower body") |
| `ankle.dorsi` | 0 | −5 to 5 | 0–5 | same | derived |
| arms | hanging, elbows 0–5, `forearm.pron` 70–85 (palms back) | arms vertical, grips 0.05–0.25 m above the floor | arms vertical, `forearm.pron` 20–70 | arms vertical | catalog ("arms … directed down toward the ground", "arms in a vertical position") |
| stance | heels x = ±0.18–0.20 (shoulder width) | — | heels x = ±0.12–0.13 (hip width) | — | catalog |

**Engine notes.**
- Support `standing`; soles planted; `effort: true` can't decide the spine's shape here, because least effort will hinge at the hips (cheaper) instead of rounding. Pose the spine from the cues: `angleWithin` on `lumbar.flex` and `thoracic.flex` at the end key, and for the fixed-hip version `steady` (or tight `within`) on `hip_L/R.flex` and `knee_L/R.flex` through the rep.
- Never use `checkFlatBack` here; the shared checks assume a neutral spine.
- Segmental roll: a two-key blend flexes neck, thoracic, lumbar and hips together. To show "rounding forward each segment of your spine successively", add two waypoints for the Jefferson curl (W1: neck 35, thoracic 25, lumbar 10, hips 10; W2: lumbar 40, hips 50; W3: full) with `loopMode: "pingpong"`, or accept the blend and note it. The fixed-hip version is fine as two keys (the catalog asks for all three regions "simultaneously").
- Loads: `grip_L/R`, `share: 1`, `grip: "hang"`. No `leans` (the dumbbells hang free of the legs; the catalog contrasts this with the RDL).
- Tempo: slow both ways. Catalog: "slow and controlled" (Jefferson), "a controlled tempo" (fixed-hip). Use 3 s down, 0.5 s bottom, 3 s up, 0.5 s top (unsourced; within Schoenfeld's 0.5–8 s).
- QA: the erector spinae will read lengthened and working, which is the catalog's point; an `overstretch` on the spinal extensors or hamstrings at the bottom means the lumbar or hip window is past the model's passive range: shrink the window, don't loosen the check. Camera: `Side`, 5° up.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Chin tucked first (Jefferson) | `neck.flex` ≥ 25 at the bottom, and neck flexion leads lumbar flexion in the first third of the descent | catalog ("Tuck your chin to your chest") |
| Whole spine rounds | `thoracic.flex` ≥ 20 and `lumbar.flex` ≥ 30 at the bottom | catalog ("round your lower, middle, and upper back"; "rounding your whole back") |
| Knees and elbows straight (Jefferson) | knees ≤ 8°, elbows ≤ 8° every frame | catalog |
| Hips and knees still (fixed-hip) | hip and knee each move ≤ 3° over the rep; root moves ≤ 2 cm | catalog ("without any movement at your hips or knees", "avoid dropping your hips by bending your knees") |
| Arms vertical | arm ≤ 10° off plumb every frame | catalog |
| Untuck at the top (Jefferson) | `neck.flex` ≤ 5 and spine ≤ 5 at the start key | catalog ("untuck your chin and look straight ahead") |
| Soles planted | all sole anchors ≤ 12 mm | catalog |
| Tempo | descent ≥ 2.5 s and ascent ≥ 2.5 s | catalog ("slow and controlled") |

**Muscles.** Catalog primary: lower back (erector spinae, multifidus, rotatores…); Jefferson secondary: hamstrings, glutes, adductors; fixed-hip: none. Measured: no result found; the IJSPT study's hypothesis is higher erector spinae activity than the RDL at the same load. Expect the erectors to lead and the hamstrings to work only in the full Jefferson (hip flexion), with glutes low in the fixed-hip version. Note it in `src/measured.ts` once the paper's results are read.

**Clipping and realism risks.** Head and neck into the thighs at the bottom of the full curl (the head ends near the knees): keep the head capsule clear of the thigh capsules (`keepApart`). Dumbbells into the shins and feet (overhand grip: handle along x, heads beside the hands, in front of the shins): grips ≥ 4 cm in front of the shins; and into the floor: the lowest head face must stay ≥ 1 cm up (catalog allows touching for the very mobile; don't). A spine that bends only at the lumbar joint looks like a hinge with a kink: the thoracic window is what makes it read as a curl.

**Variants.**

| Slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `dumbbell-jefferson-curl` | Standing start, shoulder-width stance, overhand grip, knees straight, hips flex too | 8 kg `perSide` (unsourced; light by intent: catalog recommends trying it unloaded first) | 3 s down, 3 s up | — | Catalog metric `weight` (no per-side) with "Dumbbells": loadUnit is ambiguous; perSide is my reading. |
| `dumbbell-fixed-hip-jefferson-curl` | Starts hinged at the RDL bottom, hip-width, semi-overhand, knees mildly bent; only the spine moves | 8 kg `perSide` (metric `weightPerSide`) | 3 s down, 3 s up | — | — |

### Family: split squats and lunges (7 exercises; nearest: `dumbbell-bulgarian-split-squat.ts`, `smith-machine-split-squat.ts`)

`dumbbell-split-squat`, `offset-dumbbell-split-squat`, `dumbbell-lunge-hold`, `dumbbell-reverse-lunge`, `dumbbell-glute-dominant-reverse-lunge`, `dumbbell-forward-lunge`, `dumbbell-walking-lunge`.

**Movement (the shared bottom).** Every one passes through the same split-stance bottom: front foot flat, rear foot on its forefoot with the heel up and the toes extended, feet hip width apart, rear kneecap tapping (or just above) the floor, front thigh near parallel, torso upright (except the glute-dominant variant), hip bones level, both knees over their feet, arms hanging straight at the sides with neutral palms. They differ in how they get there: from a split stance (split squat, offset, hold), by stepping back (reverse, glute-dominant), forward (forward lunge), or forward and through (walking).

| Joint (left leg forward) | Split-stance top | Bottom | Source |
|---|---|---|---|
| front heel to rear ball, z | 0.75–0.85 m | same | Schellenberg 2015 (70–85% of leg length); `smith-machine-split-squat.ts` uses 0.79 m; derived to let the rear knee reach the floor with the front shin near vertical |
| feet apart, x | front heel at +0.10, rear ball at −0.10 | same | catalog ("hip-width"); BSS spec |
| `hip_L.flex` | 15–30 | 85–100 | derived |
| `knee_L.flex` | 2–20 (soft lockout allowed) | 90–105 | catalog ("slight bend"); derived |
| `ankle_L.dorsi` | 2–8 | 15–25 | derived |
| `hip_R.flex` | −10 to −20 | −5 to −20 | derived |
| `knee_R.flex` | 5–25 | 95–115 | derived |
| `ankle_R.dorsi`, `toes_R.ext` | −20 to −35, toes 30–50 | −30 to −45, toes 45–60 | derived; toe-break as BSS |
| rear kneecap (`kneeFront_R`) height | — | 0.5–2.5 cm (tap); lunge hold 1–4 cm (hover) | catalog |
| front thigh | — | hip joint −5 to +8 cm vs knee joint | catalog ("close to parallel"); BSS check |
| torso lean | 0–10 | 0–15 (glute-dominant: 30–45) | catalog; Farrokhi 2008 for the forward lean |
| arms | elbows 3–10, `shoulder.elev` 0–15, plumb ±12°, `forearm.pron` −15 to 15 | same; the front dumbbell hangs outside the front thigh | catalog ("arms … directed down toward the ground"); BSS spec |
| front-foot share of the weight | — | 65–75% | squats.md (DeForest 2014, Helme 2020, Natera) |

**Engine notes.**
- Support `standing` with `stance: "staggered"`, `contacts: [footContact("L"), { kind: "rest", anchors: ["forefoot_R", "toe_R", "ballIn_R", "ballOut_R"] }]`, `passive: ["toes_R"]`; `mirrored(body, w, { legs: false })`. `within(frontShare, 0.65, 0.75, …)` (squats.md: the engine's even split overloads the rear leg). Front sole and rear `forefoot_R` required.
- Grasps: `graspProp` both (offset: right hand only, the rear leg's side: catalog "With your leg on the same side as the dumbbell, step … backward"). `carryProp`. Loads at the grips, `hang`. Keep the BSS `atSides` clearances (front hand 0.22 m, rear 0.20 m from the hip joints in x).
- **Static split squat, offset split squat**: two-key, top split stance ↔ bottom, `effort: true`, `hypertrophyTempo("toStart")`.
- **Lunge hold**: `isometric: true` at the bottom with the kneecap hovering 1–4 cm. The step back is setup.
- **Reverse and glute-dominant reverse lunges**: waypoints, `loopMode: "cycle"`, `ground: "heel_L"` (the front foot never moves): W0 standing, feet hip width, both flat; W1 rear foot touching down on its forefoot 0.75–0.85 m behind the front heel, knees 10–20°, (glute-dominant: torso already 15–20° forward); W2 bottom (hold 0.2 s); back to W0 (rear foot steps forward to beside the front foot). Durations: W0→W1 0.8 s, W1→W2 1.2 s, W2→W0 1.4 s. The rear foot is in the air between W0 and W1 and between W2 and W0, so its `required` contact can't be listed for the whole rep: engine gap (`required` is per spec). Until per-waypoint contacts exist, require only the front sole and check the rear forefoot at W1–W2 in a custom check.
- **Forward lunge**: waypoints with `ground: "ballIn_R"` (the rear forefoot never leaves the floor; its heel rises): W0 standing; W1 front (left) heel strikes 0.85–1.0 m ahead (Riemann 2013 standardised 60% of height ≈ 1.07 m as the step; the catalog asks only for "far enough" to touch the rear knee), rear heel starting to rise; W2 left sole flat; W3 bottom; back to W0 by pushing back. The front foot is airborne W0→W1 and W3→W0: same contact gap.
- **Walking lunge**: see "Not feasible as a two-pose rep". Recommended depiction until the engine can travel: W0 bottom (left forward) → W1 standing tall on the left foot, right leg passing (right hip 20–30°, knee 30–50°, foot 3–6 cm up) → W2 right heel strikes ahead → W3 bottom (right forward). That is half a stride, and the loop can't close without translating the whole figure back by one step and swapping sides: an engine feature (a per-loop root offset), not a spec. Ship it as the forward lunge's depiction only if the owner accepts a step-and-return.
- Alternating sides: the catalog alternates legs every rep for the lunges. The loop shows one side (left leg forward); note it in the spec. Laterality `asymmetrical`.
- Camera: three-quarter from the front leg's side (BSS: azimuth 60, 10° up, zoom 1.25) for the static ones; the stepping ones need the step in frame: azimuth 70–80, zoom 1.0–1.1.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Rear knee taps | `kneeFront_R` 0.5–2.5 cm above the floor at the bottom (hold: 1–4 cm, never touching) | catalog ("tap the ground gently with the kneecap"; hold: "just barely above the ground") |
| Front thigh near parallel | front hip −5 to +8 cm vs front knee at the bottom | catalog |
| Torso upright | lean ≤ 20° every frame (glute-dominant: 25–50° at the bottom, lumbar neutral) | catalog; Farrokhi 2008 |
| Hips level | pelvic tilt ≤ 6° every frame | catalog ("basin of water") |
| Knees over feet | each knee within 4 cm of its foot line | catalog |
| Front sole planted | heel, ballIn, ballOut ≤ 12 mm whenever the front foot is down | catalog ("the entirety … of your front foot") |
| Rear foot on its forefoot | rear heel ≥ 3 cm up at the bottom | catalog |
| Feet hip width | 14–32 cm apart in x | catalog ("step … in a straight line") |
| Arms down | elbows ≤ 10°, shoulders ≤ 15° every frame | catalog |
| Front share | 65–75% at the bottom | squats.md |
| Soft lockout (split squat) | front knee ≤ 20° at the top | catalog ("finish the ascent with a slight bend") |
| Level shoulders (offset) | trunk side bend ≤ 5°, shoulder joints within 2 cm of level | catalog ("Keep your torso in an upright position") |
| Hold (lunge hold) | grip and hips move ≤ 1 cm | catalog ("remain completely stationary") |
| Tempo | `controlled-lowering` | catalog ("in a controlled manner") |

**Muscles.** Catalog primary for all: glutes, quads (vasti), adductors (adductor magnus); secondary: forearms (offset adds abductors). Measured: front hip 1.71 and rear knee 1.71 N·m/kg, front knee 1.14, rear hip 0.91 (Schellenberg 2015): the trailing quads work as hard as the front ones; hip moments larger in the forward than the reverse lunge (Comfort 2015); a forward trunk raises gluteus maximus and biceps femoris (Farrokhi 2008). Expect the offset variant's front-side gluteus medius and opposite obliques to rise.

**Clipping and realism risks.** The front dumbbell and the front thigh at the bottom (the thigh comes up level with the hand): hang it a head's width outside the thigh (BSS `atSides`). The rear dumbbell and the rear thigh passing behind it: rear arm plumb under the shoulder. The rear knee into the floor (keep `knee_R` ≥ 0.064 m, as the BSS spec). Glute-dominant: with the trunk at 40° the arms hang ahead of the front knee and shin, and the front dumbbell's heads meet the front shin: let the hands sit beside the shin with the heads clear by 2 cm. The stepping foot dragging through the floor between waypoints: a mid-swing waypoint or a `keepAbove` on the swing foot's sole of 1–2 cm.

**Variants.**

| Slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `dumbbell-split-squat` | Static split stance, two keys | 16 kg `perSide` (as BSS) | `hypertrophyTempo("toStart")` | Left forward; both legs work, front more | — |
| `offset-dumbbell-split-squat` | One dumbbell, right hand (rear leg's side) | 20 kg `total` | same | Left forward; right hand loaded, left hand free at the side | — |
| `dumbbell-lunge-hold` | Isometric at the bottom, kneecap hovering 1–4 cm | 14 kg `perSide` | `isometric: true`, hold 30 s (catalog metric `durationPerSide`) | Left forward | — |
| `dumbbell-reverse-lunge` | Steps back from standing and returns (waypoints, ground `heel_L`) | 16 kg `perSide` | step 0.8 s, lower 1.2 s, return 1.4 s | Left (front) leg works; catalog alternates sides | Photos show round-head dumbbells; use the hex. Needs per-waypoint contacts. |
| `dumbbell-glute-dominant-reverse-lunge` | Reverse lunge with the torso inclined 30–45° at the bottom by hinging at the front hip, lumbar neutral; front hip 100–115° | 14 kg `perSide` | as reverse lunge | as reverse lunge | The catalog gives no angle; 30–45° is unsourced (Farrokhi's lean condition reported no single number I could read). |
| `dumbbell-forward-lunge` | Steps forward 0.85–1.0 m and pushes back (waypoints, ground `ballIn_R`) | 14 kg `perSide` | step 0.8 s, lower 1.0 s, push back 1.4 s | Left (front) leg works; catalog alternates | Needs per-waypoint contacts. |
| `dumbbell-walking-lunge` | Steps forward and through, travelling | 14 kg `perSide` | — | alternates every step | Not a closed loop without root travel: see "Not feasible". |

### Family: skater squat (1 exercise; nearest: `dumbbell-bulgarian-split-squat.ts` for the single working leg, `standing-dumbbell-lateral-raise.ts`-style arm raise)

`dumbbell-skater-squat`.

**Movement.** Stand on the left foot; the right knee bends past 90° with its thigh pointing down, so the right foot is behind and up. Squat on the left leg, hinging a little at the hip, while the arms raise the dumbbells forward a short way "as if you started to perform a front raise" for balance, until the right knee taps the floor behind the left heel; stand back up as the arms return to the sides.

| Joint | Top | Bottom | Source |
|---|---|---|---|
| `hip_L.flex` | 0–10 | 95–115 | derived: the right thigh near vertical puts the hips about 0.46–0.50 m up when the right knee touches |
| `knee_L.flex` | 0–10 | 95–115 | derived |
| `ankle_L.dorsi` | 0–5 | 25–33 | derived; squats.md (30–33 at full squat) |
| torso lean | 0–5 | 25–40 ("somewhat inclined") | catalog; unsourced amount |
| `hip_R.flex` | −10 to +10 (thigh down) | −15 to +5 | catalog ("keeping its thigh directed down toward the ground") |
| `knee_R.flex` | 100–125 | 100–125 (held) | catalog ("greater than 90 degrees") |
| `kneeFront_R` | — | 0.5–2.5 cm above the floor, behind the left heel | catalog |
| `shoulder.elev` / `plane` | 0–10 / — | 25–45 / 90 (forward) | catalog ("reaching the dumbbells mildly forward", "relatively small movement") |
| `elbow.flex` | 3–10 | 3–15 ("fairly straight") | catalog |
| `forearm.pron` | −15 to 15 (palms in) | same | catalog |

**Engine notes.** Support `{ kind: "standing", feet: ["L"] }`; left sole required; the right foot touches nothing (the knee taps at the bottom only: a check, not a contact). Grasps both, loads at the grips. Two-key, `effort: true`, `hypertrophyTempo("toStart")`. Keep the free shank behind: `within` on the right ankle's z behind the right knee. Camera: side from the left (working) side, or three-quarter azimuth +60.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Knee taps | `kneeFront_R` 0.5–2.5 cm at the bottom | catalog |
| Free leg | right knee ≥ 95° every frame; right thigh within 20° of vertical | catalog |
| Stance sole | all sole anchors ≤ 12 mm | catalog |
| Knee over 2nd–3rd toe | left knee within 4 cm of its foot line | catalog |
| Hips level | pelvic tilt ≤ 6° | catalog |
| Back neutral | lumbar change ≤ 8° | catalog ("keep your back near a neutral position") |
| Small arm reach | shoulder elevation 15–50° at the bottom, ≤ 15° at the top | catalog |
| Tempo | `controlled-lowering` | catalog |

**Muscles.** Catalog primary: glutes, quads, adductors; secondary: abductors. Measured: single-limb squat gluteus maximus 59% MVIC, gluteus medius high (DiStefano 2009); single-leg squats lead the gluteus maximus over split squats (Knoll 2019). The front delts will work lifting the dumbbells: listed nowhere; expect a `muscle-mismatch` warning on the front delts unless the arm raise stays small (≤ 45°) and light.

**Clipping and realism risks.** The right foot and shin swinging under and into the left calf or the floor; the right knee into the floor; the dumbbells into the left thigh at the bottom (the arms come forward over the thigh: grips stay outside the thigh line). Balance on one foot with the hips far back: the arms' reach is what keeps the centre of pressure over the midfoot; least effort will try to lean the shin instead.

**Variants.**

| Slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `dumbbell-skater-squat` | — | 6 kg `perSide` (light counterbalance; unsourced) | `hypertrophyTempo("toStart")` | Left leg works; right leg held bent behind | The catalog's optional pad under the knee is left out. |

### Family: squats with dumbbells (2 exercises; nearest: `barbell-back-squat.ts`, `_squat.ts`, `standing-dumbbell-calf-raise.ts` for the hanging dumbbells)

`dumbbell-squat`, `dumbbell-sumo-squat`.

**Movement.** Brace, sit back and down with the knees over the toes, torso leaning naturally, soles flat, to about thigh parallel; stand. The dumbbell squat holds a dumbbell at each side (neutral grip); the sumo squat holds one dumbbell by its handle in both hands, arms straight, the dumbbell hanging between the thighs with its heads level, from a stance about 1.5× shoulder width with the toes out 30–45°.

| | `dumbbell-squat` top | bottom | `dumbbell-sumo-squat` top | bottom | Source |
|---|---|---|---|---|---|
| heels, x | ±0.18–0.21 | — | ±0.29–0.31 (1.5 × 0.405 m) | — | catalog; Lorenzetti 2018 |
| toe out | 15–30° | — | 30–45° | — | catalog ("somewhat out"; "about 30-45 degrees") |
| `hip.flex` | 0–5 | 105–120 (limit 125) | 0–5 | 95–115 | squats.md (111–121 at full depth); derived |
| `knee.flex` | 0–8 | 105–120 | 0–8 | 100–120 | squats.md |
| `ankle.dorsi` | 0–5 | 25–33 | 0–5 | 18–28 (knees go out more than forward) | squats.md; derived |
| `hip.abd` | 4–8 | 15–25 | 15–20 | 30–40 | derived from toe-out and "knees over the third toe" |
| hip vs knee height | — | hip joint −3 to +5 cm vs knee | — | −3 to +5 cm | catalog ("fairly close to … parallel") |
| trunk lean (hip–shoulder line) | 0–5 | 25–40 | 0–5 | 15–30 | unsourced: a load at the hands lets the trunk sit between a goblet's and a high-bar squat's 35° (squats.md, Fry 1993) |
| arms | hanging beside the thighs, elbows 3–10, palms in | hands outside the knees, arms 8–15° out from plumb | straight, hanging in front, both hands on one handle | straight, hanging between the thighs | catalog |

The dumbbell squat's depth is not limited by the dumbbells: at parallel the shoulder joints sit about 0.88 m up, so the grips are about 0.20 m and the heads' lower faces about 0.12 m off the floor (derived). The sumo's handle at parallel is about 0.23 m up (derived).

**Engine notes.**
- Support `standing`, soles required, `mirrored`, `effort: true`, two-key, `hypertrophyTempo("toStart")`. Reuse `hipShoulderLean` / `trunkLeanAtBottom` and `hipKneeMomentRatio` (`_squat.ts`) with ranges written from the cues.
- Dumbbell squat: two `graspProp`s, loads at the grips. Sumo: two grasps on one handle with `keepGraspSpan` (hands ±0.03 m; see Props), one load at the handle's centre shared `with` the other hand (`{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }` and `support.bars: [["grip_L","grip_R"]]`).
- Camera: dumbbell squat front three-quarter (azimuth −30, 12° up) so knees over toes and the dumbbells outside the knees show; sumo from the front (azimuth −15, 10° up): knees out, the dumbbell between the thighs.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Depth | hip joint within −3 to +5 cm of the knee joint at the bottom | catalog |
| Soles planted | all sole anchors ≤ 12 mm | catalog ("Keep the entire sole … firmly planted") |
| Knees over 2nd/3rd toe | each knee within 4 cm of its foot line (sumo: third toe, so the line runs 1–2 cm outside the second-toe line) | catalog |
| Back flat, chest up | lumbar change ≤ 8°, thoracic ≤ 8° | catalog |
| Trunk lean | 20–45° (squat) / 10–35° (sumo) at the bottom | catalog ("Let your torso naturally lean forward"); unsourced range |
| Knees forward allowed | knee may pass the toes (no check that forbids it) | catalog; Illmeier 2023 |
| Hips share the work | hip/knee moment ratio ≥ 0.8 (squat), ≥ 0.9 (sumo) at the bottom | squats.md; Paoli 2009 (wider stance raises gluteus maximus) |
| Arms (sumo) | elbows ≤ 10°; heads level: handle tilt ≤ 8° | catalog ("two weighted ends … horizontally level") |
| Arms (squat) | arms within 15° of plumb, elbows ≤ 10° | catalog ("Continue holding the dumbbells by your sides") |
| Tempo | `controlled-lowering` | catalog |

**Muscles.** Catalog primary: glutes, quads, adductors; secondary: lower back. Measured: squat quads lead, gluteus maximus and adductor magnus clearly work, rising with depth (squats.md); wide stance raises adductor longus and gluteus maximus, not the quads (McCaw 1999, Paoli 2009, Coratella 2021 sumo).

**Clipping and realism risks.** Dumbbell squat: the hands pass beside the knees at the bottom; with a neutral grip the handle runs along z and the front head reaches 0.162 m ahead of the grip, into the shin as the knees go forward and out; the arms must hang outside the knees (grips at x ≥ knee x + 0.08). Sumo: the dumbbell's heads span 0.33 m across, wider than the gap between the upper thighs at the top: hold the handle 0.17–0.20 m in front of the hip joints (arms 10–15° forward of plumb) so the heads sit in front of the thighs, and let the thighs open around it on the way down; the lower head through the floor is not a risk at parallel (0.15 m clear) but is if the solve goes deep.

**Variants.**

| Slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `dumbbell-squat` | Dumbbells at the sides, near shoulder-width stance | 20 kg `perSide` | `hypertrophyTempo("toStart")` | — | — |
| `dumbbell-sumo-squat` | One dumbbell in both hands between the thighs, 1.5× shoulder width, toes out 30–45° | 28 kg `total` (catalog metric `weight`) | same | — | Needs a two-hand, one-handle grasp ("interlocked"), which has no grip style. |

### Family: wall squat and wall sit (2 exercises; nearest: `_squat.ts`; needs the missing `wall-panel`)

`weighted-wall-squat`, `weighted-wall-sit`.

**Movement.** Back and pelvis against the wall, feet "about two foot lengths in front of the wall" (heels about 0.52 m from the wall's face; the rig's foot is about 0.26 m long, unsourced), near shoulder width, toes forward or a little out, knees straight. Slide down the wall until the thighs are level (wall squat: "parallel … or somewhat below"); wall squat stands back up, wall sit holds.

| Joint | Top (knees straight) | Bottom | Source |
|---|---|---|---|
| hip joint from the wall | 0.10–0.12 m | 0.10–0.12 m | derived: `upperBack` sits 0.085 m behind the spine; pelvis similar |
| `root.pitch` | 0 (trunk flat on the wall) | 0 to 5 | catalog ("back, pelvis … against a wall") |
| `hip.flex` | 28–34 (feet in front) | 88–100 | derived |
| `knee.flex` | 0–5 | 85–95 (sit), 85–105 (squat) | catalog; Isometric squat angle (vasti peak at 90°) |
| `ankle.dorsi` | −28 to −34 (leaning on the wall) | −5 to +8 | derived (limit −45) |
| `root.y` (hip joint height) | ≈ 0.81 | ≈ 0.51 (knee height) | derived |
| heels, x | ±0.18–0.20 | same | catalog ("near shoulder width") |
| arms | hanging at the sides, elbows 3–10, palms in | same; grips about 0.32 m up, beside the seat | catalog; photo (`weighted-wall-squat` c) |

**Engine notes.**
- Equipment: `wall-panel` (missing), face 0 at the lifter's back. Support `standing` with `contacts: [footContact("L"), footContact("R"), { kind: "rest", anchors: ["sacrum"], normal: [0,0,1] }, { kind: "rest", anchors: ["upperBack"], normal: [0,0,1] }]`; `restOnPlane` for both trunk anchors every frame (the catalog says to keep them on the wall through the rep). Shoe friction (0.8) and the wall's push are solved; least effort will lean on the wall, which is right.
- "If you wish to prioritize training your quads, focus on transmitting pressure to the wall through your pelvis while minimizing how much pressure you transmit into the wall through your upper back": optional, so no check; the solve decides the split.
- Dumbbells at the sides: two grasps, loads at the grips. Wall squat two-key `effort: true`, `hypertrophyTempo("toStart")`; wall sit `isometric: true` at the bottom.
- Camera: side (the photos' side frames), or front three-quarter azimuth −40 with the wall behind.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Back and pelvis on the wall | `sacrum` and `upperBack` within 1.5 cm of the wall's face every frame | catalog ("Continue keeping your back and pelvis against the wall") |
| Thighs level | hip joint within ±4 cm of the knee joint (sit); −8 to +4 cm (squat: "or somewhat below") | catalog |
| Pelvis stays on the wall at depth (squat) | `sacrum` contact holds at the bottom | catalog ("Avoid descending beyond the point where you can still keep your pelvis in contact") |
| Knees over feet | within 4 cm of the foot line | catalog |
| Soles planted | ≤ 12 mm | catalog |
| Knees straight at the top (squat) | ≤ 8° | catalog ("your knees should be straight") |
| Still (sit) | hips move ≤ 1 cm over the hold | catalog ("Statically maintain") |
| Arms by the sides | arm ≤ 12° off plumb, elbows ≤ 10° | catalog |

**Muscles.** Catalog primary: quads (all four); secondary: none listed (action: hip extension). Measured: vasti peak at 90° of knee flexion in isometric squats (Isometric squat angle); feet closer to the wall raised quadriceps EMG in one study, not in others (Wall squat foot distance). The catalog says gluteus maximus and adductors are loaded little: expect a low hip moment because the wall carries the trunk.

**Clipping and realism risks.** The dumbbells' rear heads into the wall: with a neutral grip the handle runs along z and the rear head reaches 0.162 m behind the grip, while the shoulder joint is only about 0.10 m off the wall, so the arms must hang 5–8° forward or the palms turn a little back (semi-overhand); the photo shows the dumbbells beside the seat with the rear heads near the wall. The head into the wall (keep the occiput 2–5 cm off it; the photos show it clear). Hands and dumbbells into the thighs at the bottom: grips at x ≥ ±0.25.

**Variants.**

| Slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `weighted-wall-squat` | Reps from straight knees to level thighs or a little below | 12 kg `perSide` | `hypertrophyTempo("toStart")` | — | Catalog metric `weight` and five load options; the photo shows two dumbbells at the sides, which the group's prop matches. |
| `weighted-wall-sit` | Isometric at level thighs | 12 kg `perSide` | `isometric: true`, 45 s (metric `duration`) | — | **Photo conflict**: the catalog's photo shows a plate on the thighs; the group files it under `prop-dumbbell` and the catalog allows "a pair of dumbbells … at your sides", which this follows. |

### Family: floor glute bridges with a dumbbell on the hips (3 exercises; nearest: `push-up.ts` for `planted` floor contacts; no supine floor rep exists)

`dumbbell-glute-bridge`, `single-leg-dumbbell-glute-bridge`, `dumbbell-frog-pump`.

**Movement.** Supine on the floor, a dumbbell lying across the hip crease held there by both hands (elbows bent, upper arms on the floor), knees bent, feet on the floor. Drive through the heels (frog pump: the outer edges of the feet, soles pressed together, knees falling out) and squeeze the glutes until knee, hip and shoulder line up from the side; lower under control until the buttocks lightly touch. The shoulder blades, head and feet stay put; the hips draw an arc about the shoulders, so the knee angle barely changes.

| Joint | Bottom (buttocks touch) | Top | Source |
|---|---|---|---|
| `root.pitch` | −88 to −95 | −110 to −118 (hips above the shoulders) | derived: with the shoulder joints ≈ 0.09 m up and knee 90°, the straight knee–hip–shoulder line sits ≈ 24° off the floor, hip joint ≈ 0.29 m up |
| `hip.flex` | 40–55 | −5 to +5 (thigh in line with the trunk) | catalog ("straight line from your knee through your hip to your shoulder"); derived |
| `knee.flex` | 90–105 | 85–100 | catalog ("bend your knees to at least 90 degrees"); derived (changes ≤ 10° between the ends) |
| `ankle.dorsi` | −20 to −40 (limit −45: move the feet closer if the solve pins it) | −15 to −30 | derived |
| heels, x / z | x = ±0.10–0.15 (hip to shoulder width; photo: about hip width); about 0.50 m in front of the hip joint | same | catalog; photo |
| `lumbar.flex` | 0 ± 5 | −5 to +3 (no arch: "the bottom of your ribs should remain pointing down") | catalog |
| `neck.flex` | head resting, 0–10 | same | catalog ("you can rest the back of your head") |
| arms | upper arms on the floor beside the trunk, `shoulder.elev` 15–30, `elbow.flex` 80–110, hands on the dumbbell over the hips | same (the dumbbell rides up with the hips) | catalog; photo |

**Frog pump differences.** Soles pressed together ("Position the soles of your feet flat against each other while allowing your knees to spread out"), outer edges of the feet on the floor, `hip.abd` 40–45 (the rig's limit is 45; a real butterfly is 50–70°: the rep will sit at the limit), hip external rotation 25–40° (check `hip.rot`'s sign), `knee.flex` 110–130 (heels near the buttocks), `ankle.inv` 15–30 (onto the outer edge; limit 30). Top: hips to about neutral flexion ("if you have the mobility"), lower than the bridge. Optional head lift with the chin tucked (`neck.flex` 20–35); the catalog lets the head rest, which is cheaper: rest it.

**Single-leg differences.** The right foot comes off the floor with its knee straight ("lift your other foot off the ground by straightening your knee") and stays up; hold the right thigh at a fixed angle to the pelvis, 40–60° of hip flexion (unsourced; common practice keeps the two thighs parallel at the top), knee 0–10. Pelvis level: roll ≤ 5°. Working knee 85–100° (Lehecka 2017 shows 135° shifts work from the hamstrings to the glutes, but the catalog doesn't ask for it).

**Engine notes.**
- Support `planted`: `contacts: [footContact("L"), footContact("R"), { kind: "rest", anchors: ["upperBack"] }, { kind: "rest", anchors: ["occiput"] }]` (the single-leg drops `footContact("R")`; the frog pump replaces the soles with rest contacts on `ballOut_L/R` and `heel_L/R` with the ankles inverted). At the bottom the pelvis touches: add `{ kind: "rest", anchors: ["sacrum", "pelvisBottom"] }` and let it lift off ("one that lifts off … stops carrying"). `restOnPlane` keeps `upperBack` on the floor; `passive: ["thoracic", "neck"]` for the parts the floor carries.
- No helper puts the shoulder blades on the floor (as `g02` notes); `restOnPlane(body, "upperBack", floor, up, …)` is the stand-in.
- The dumbbell: placed from body anchors in `propState` across the hip crease; hands `holdGrasp(…, { at: ±0.04 })`; the load on the pelvis (`{ anchor: "pelvisFront", share: 1 }`), not the hands. See "Props".
- Two-key (bottom ↔ top), `effort: true`, `hypertrophyTempo("toEnd")` (start = bottom, the lift is start→end) with the top squeeze 0.4–1.0 s (catalog "hold the full glute squeeze at the top for a moment").
- `ground`: `heel_L`. Camera: side, 10° up (the photos' angle is a high three-quarter from the feet; side shows the knee–hip–shoulder line best).

**Form points.**

| Point | Form | Source |
|---|---|---|
| Straight line at the top | knee–hip–shoulder angle 170–190° (hip.flex −5 to +5) at the top | catalog |
| No lumbar arch | `lumbar.flex` ≥ −5 at the top; ribs-to-pelvis distance shrinks ≤ 1 cm | catalog ("avoid excessively arching your lower back") |
| Light touch | `sacrum` 0–1.5 cm off the floor at the bottom | catalog ("lightly contact the ground with your buttocks") |
| Feet planted | the working soles ≤ 12 mm every frame (frog: outer edges) | catalog |
| Dumbbell in the hip crease | dumbbell centre within 5 cm of `pelvisFront` every frame | catalog ("continuing to hold the dumbbell in the crease of your hips") |
| Soles together, knees out (frog) | `ballIn_L` to `ballIn_R` ≤ 3 cm; knee spread ≥ 0.5 m | catalog |
| Free leg up (single-leg) | right heel ≥ 10 cm above the floor every frame, knee ≤ 15° | catalog ("Keep one foot off the ground throughout") |
| Pelvis level (single-leg) | pelvic roll ≤ 6° | catalog (implied by "straight line … on the side … with the foot contacting the ground"); unsourced number |
| Tempo | `controlled-lowering` | catalog ("actively control the descent … rather than letting your hips drop abruptly") |

**Muscles.** Catalog primary: glutes (upper and lower gluteus maximus); secondary none (description mentions hamstrings and adductor magnus helping). Measured: the barbell hip thrust beats band and other variants for gluteus maximus (hip thrust variants study); bridges load the hamstrings more the straighter the knee (Kang 2021, Lehecka 2017); no frog-pump EMG exists. Expect the hamstrings to read as clearly working at knee 90°; a `muscle-mismatch` if they out-work the glutes means the feet are too far out.

**Clipping and realism risks.** The dumbbell's heads into the belly and thighs (it lies on the body: hold the heads 1–2 cm off the skin capsules, let the handle bridge the crease). Forearms into the ribs. Hands overlapping the heads on a 0.13 m handle. Frog pump: knees through the floor at the bottom (thighs fall outward; the knee's lowest point must stay ≥ 2 cm up), feet sliding apart; hip abduction pinned at its limit (a QA warning, real anatomy). Single-leg: the raised heel swinging through the other knee.

**Variants.**

| Slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `dumbbell-glute-bridge` | — | 30 kg `total` | lift 1.5 s, squeeze 0.5 s, lower 2 s | — | Photos show the bottom only, feet about hip width. |
| `single-leg-dumbbell-glute-bridge` | Right leg straight and raised; left foot works | 14 kg `total` | same | Left works; right leg held up, knee straight | Free-hip angle unsourced. |
| `dumbbell-frog-pump` | Soles together, knees out, outer foot edges down, heels near the buttocks, smaller hip range | 20 kg `total` | same, squeeze 0.5 s | — | `hip.abd` limit (45°) sits below a real butterfly's range; no study. |

### Family: quadruped donkey kick (1 exercise; nearest: `push-up.ts` for palms on the floor)

`weighted-donkey-kick`.

**Movement.** On palms, knees and toes, upper arms and thighs vertical, back neutral. With a dumbbell held in the back of the right knee crease (handle between the upper calf and lower hamstring), drive the right knee back and up in an arc, knee held at about 90°, until the glute squeezes, commonly with the thigh about parallel to the floor; lower until the thighs line up again. Only the right hip moves.

| Joint | Start | Top | Source |
|---|---|---|---|
| `root.pitch` | 72–82 (shoulders a little higher than the hips: arm to palm ≈ 0.63 m against thigh plus kneecap ≈ 0.49 m) | same | derived |
| palms | under the shoulder joints, x = ±0.19–0.20 | same | catalog ("upper arms … directed straight down") |
| knees (left) | under the hip joint, x ≈ +0.09–0.10 | same | catalog |
| `hip_L.flex`, `knee_L.flex` | thigh vertical, so hip flexion ≈ `root.pitch` (72–82); knee 85–95 | same | catalog |
| `ankle_L.dorsi`, `toes_L.ext` | −20 to −35, toes 40–60 (on the toes) | same | catalog ("palms, knees, and toes") |
| `hip_R.flex` | thigh vertical (≈ `root.pitch`) | −8 to −18 (thigh within 15° of horizontal; the hip has −20 of extension) | catalog ("thigh … approximately parallel to the ground") |
| `knee_R.flex` | 85–95 | 80–100 | catalog ("keeping it bent by about 90 degrees") |
| `lumbar.flex` | 0 ± 3 | ≥ −5 (no arch) | catalog ("avoid excessively arching or twisting") |
| `lumbar.twist`, pelvic roll | 0 | ≤ 5° | catalog |
| elbows | 0–8 | 0–8 | catalog ("elbows straight") |

**Engine notes.** Support `planted`, `contacts: [palmContact("L"), palmContact("R"), { kind: "rest", anchors: ["kneeFront_L"] }, { kind: "rest", anchors: ["forefoot_L", "toe_L"] }, …the right knee and toes at the start only]`. `palmOnFloor` for the hands; `restOnPlane` for `kneeFront_L` and the left toes (no kneeling-contact helper exists). The right knee and toes lift at once: their contacts fade as they lift. The dumbbell: placed from `kneeBack_R` in `propState`, handle along x; load `{ anchor: "kneeBack_R", share: 1 }`. The catalog also allows an ankle weight (no GLB); the dumbbell is the group's prop. Two-key, `effort: true`, `hypertrophyTempo("toEnd")` with a 0.4 s squeeze. `steady` on the pelvis and trunk. Camera: side from the working (right) side, 10° up.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Knee at 90° | right knee 80–100° every frame | catalog |
| Thigh to about parallel | right thigh within 15° of horizontal at the top | catalog |
| Thighs aligned at the bottom | right thigh within 10° of the left at the start | catalog ("lowering your leg to the starting position, where your thighs are aligned") |
| Back still | lumbar change ≤ 5°, twist ≤ 5°, pelvic roll ≤ 5° | catalog ("the rest of your body should remain stationary") |
| Arms and thighs vertical | upper arms and the left thigh within 10° of vertical | catalog |
| Dumbbell stays put | handle within 3 cm of `kneeBack_R` every frame | catalog ("Keep the dumbbell in this position throughout") |
| Tempo | `controlled-lowering` | catalog ("rather than letting your leg abruptly swing down") |

**Muscles.** Catalog primary: glutes. Measured: quadruped hip extension with the knee bent works the gluteus maximus and medius well above the TFL (Selkowitz 2013); bending the knee unloads the hamstrings (Prone hip extension). Expect hamstrings low, gluteus maximus leading, erectors ticking over.

**Clipping and realism risks.** The dumbbell through the calf and thigh: the handle must sit in the crease, between the two capsules, with each head 1–1.5 cm clear of the knee's sides (0.13 m between the heads; knee about 0.10–0.11 m wide). The right foot near the ceiling of the camera frame at the top (the shank points up). The left knee and toes sinking into the floor. Hands under the shoulders crowding the face at low camera angles.

**Variants.**

| Slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `weighted-donkey-kick` | — | 5 kg `total` (unsourced) | lift 1.5 s, squeeze 0.4 s, lower 2 s | Right hip works; the left knee, both hands and the left toes hold | Catalog category "bodyweight" with dumbbell or ankle weight; metric `weight` (total). |

### Family: hip hike on a step (1 exercise; nearest: `standing-dumbbell-calf-raise.ts` for a standing dumbbell rep on a support)

`weighted-hip-hike`.

**Movement.** Stand side-on at the end of an aerobic step with the left foot on the deck and the right foot hanging past its end, both knees straight, toes forward, the dumbbell in the right hand (the free leg's side: "hold it by the side of your body that you will not train") with the arm straight by the side; the right ankle pulled up so the toes can't touch the floor. Let the right hip bone drop as far as it goes, then hike it up past level, all at the hip: torso upright, legs straight.

| Joint | Bottom (right hip dropped) | Top (right hip hiked) | Source |
|---|---|---|---|
| pelvic tilt (right side down −) | −8 to −12° | +5 to +8° | catalog ("fully tilted", "finish with your free leg's hip bone higher"); unsourced amounts |
| `hip_L.abd` (stance) | −8 to −12 (adducted) | +5 to +8 | follows the pelvis with the stance leg vertical |
| `hip_R.abd` | +8 to +12 (keeps the right leg vertical) | −5 to −8 | derived |
| `knee_L.flex`, `knee_R.flex` | 0–5 | 0–5 | catalog ("stance leg straight", "legs straight") |
| `ankle_R.dorsi` | 10–20 | 10–20 | catalog ("pull your toes and the ball of your foot up toward your shin") |
| `lumbar.bend` + `thoracic.bend` | opposite the pelvis, so the trunk stays vertical (≤ 5° lean) | same | catalog ("keeping your torso upright") |
| right sole's lowest point | ≥ 1 cm above the floor | — | catalog (the toes must not touch) |
| arms | right arm straight down, elbow 3–10, palm in; left by the side or on the hip | same | catalog |

Pelvic drop at 10° moves the right hip joint about 3 cm (0.176 m between hip joints × sin 10°): the right foot travels about 5 cm over the rep. The 0.15 m deck leaves room.

**Engine notes.** Equipment `aerobic-step` at the floor, oriented so the right foot hangs past its end (the deck is 0.92 m along x: put its right end 0.05–0.08 m right of the left foot's outer edge). Support `{ kind: "standing", feet: ["L"] }`, required: the left sole on `aerobic-step.deck`. Grasp the right dumbbell; load at `grip_R`. Two-key: start = bottom (dropped), end = top (hiked), `hypertrophyTempo("toEnd")`. Write the pelvic tilt as a `within` on the pelvis's x-axis against level (the BSS spec's `pelvisTilt`, signed). `steady` the thoracic tilt so the trunk stays plumb. Camera: from the front (azimuth −10, 5° up): the pelvis tilt only reads face-on.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Full drop | pelvis tilted ≥ 7° right-side-down at the bottom | catalog ("until you feel that your hip bones are fully tilted") |
| Hike past level | pelvis ≥ 4° right-side-up at the top | catalog ("finish with your free leg's hip bone higher up than your stance leg's") |
| Torso upright | trunk lean ≤ 5° every frame | catalog |
| Legs straight | both knees ≤ 8° every frame | catalog |
| Free foot clear | right sole's lowest anchor ≥ 1 cm above the floor every frame | catalog |
| Stance sole on the step | heel, ballIn, ballOut, toe ≤ 12 mm off the deck | catalog |
| Arm straight | right elbow ≤ 10°, arm ≤ 10° off plumb | catalog ("with your arm straight by your side throughout") |
| Tempo | `controlled-lowering` | catalog ("rather than just letting your hip bone abruptly drop") |

**Muscles.** Catalog primary: abductors (gluteus medius, minimus, TFL, piriformis); secondary: glutes. Measured: the pelvic drop leads the gluteus medius of six hip exercises at 57 ± 32% MVIC (Bolgla 2005); hip-hitch variants rate high in every gluteus medius segment (2020 meta-analysis). The opposite (right) quadratus lumborum and obliques hike the pelvis: they will work and aren't listed; the catalog does name the action as hip abduction of the stance side.

**Clipping and realism risks.** The right foot's toes into the floor or the step's end at the bottom; the right dumbbell into the right thigh (hangs beside it); the left foot sliding along the deck. The trunk leaning toward the stance leg to cheat the hike (the cue's "torso upright").

**Variants.**

| Slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `weighted-hip-hike` | — | 12 kg `total` (unsourced) | `hypertrophyTempo("toEnd")` | Left hip works; dumbbell in the right hand; right foot hangs | Catalog offers the floor version (stance knee straight, other knee bent) too; the step version is the first listed and keeps both legs straight, which reads better. |

### Family: weighted side plank (1 exercise; nearest: `push-up.ts` for a `planted` isometric-capable floor pose)

`weighted-side-plank`.

**Movement.** An isometric hold on the left forearm and the outer edge of the left foot, the right foot stacked on the left (inner edges touching), body straight from heel through hip to shoulder seen from above and from head to between the feet seen from the front; the right arm lies along the right side with the palm down, holding the dumbbell against the outside of the right thigh (straight elbow) or hip (mildly bent elbow).

| Joint | Hold | Source |
|---|---|---|
| `root.roll` | −74 to −80 (left side down: the shoulder joint about 0.37 m up over the elbow, the feet about 0.05 m up, 1.4 m apart: about 13° off the floor) | derived; catalog ("bottom forearm … elbow … stacked directly underneath your shoulder") |
| `hip.flex`, `hip.abd`, `knee.flex` | 0 ± 5, 0 ± 5 (right leg resting on the left), 0–5 | catalog ("Your legs, torso, and head should be in the same alignment as … standing upright with your feet together") |
| `lumbar.bend`, `thoracic.bend` | 0 ± 5 | catalog ("Avoid letting your lower hip sag") |
| `neck` | neutral, in line | catalog |
| left shoulder | upper arm vertical: `shoulder_L.elev` 75–80 in the frontal plane (`plane` ≈ 0), `elbow_L.flex` 85–95, forearm along +z on the floor | catalog |
| right shoulder | `shoulder_R.elev` 5–15, `elbow_R.flex` 0–15, `forearm_R.pron` 70–85 (palm down) | catalog |
| `ankle_L.inv` | 10–25 (onto the outer edge) | derived |

**Engine notes.** `isometric: true`. Support `planted`: contacts on the left forearm (`elbowTip_L`, `forearmMid_L`, and the fist's `knuckles_L` or a flat palm, catalog allows either) and the left foot's outer edge (`ballOut_L`, `heel_L`). No forearm-on-floor helper and no lateral-foot anchors exist: `restOnPlane` on those anchors with the floor plane, and a small `ankle.inv` window. The right foot rests on the left: keep `ballIn_R` and `heel_R` within 1 cm of the left foot's upper side (a goal; there is no body-on-body contact type, so the right leg is held by its own muscles, which slightly overstates the adductors). The dumbbell: `carryProp` in the right hand and `support.leans: [{ anchor: "grip_R", on: "hip_R", within: … }]` so the thigh carries it. Load at `grip_R`. Camera: from the front (the cues are about the front and top views): azimuth 0–15, 5° up.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Hips up, no sag | `lumbar.bend` + `thoracic.bend` within ±5°, hip joint within 3 cm of the line from the mid-feet to the shoulder joints in the frontal plane | catalog ("Avoid letting your lower hip sag") |
| No pike | `hip.flex` −5 to +5 both sides | catalog ("Avoid letting your buttocks drift backward by bending your hips") |
| Elbow under shoulder | `elbowTip_L` within 5 cm of under the left shoulder joint | catalog |
| Feet stacked | inner edges touching (≤ 2 cm) | catalog |
| Weight held on the thigh | dumbbell centre within 6 cm of the right thigh's outer surface | catalog ("keep the weight stable against the side of your thigh/hip") |
| Still | root moves ≤ 1 cm over the hold | catalog ("Statically hold") |

**Muscles.** Catalog primary: abductors (gluteus medius, minimus, TFL), obliques and quadratus lumborum; secondary: side delts, lower back. Measured: side bridge gluteus medius up to 72–74% MVIC, external oblique 69% (Ekstrom 2007); quadratus lumborum 54%, external oblique 40%, erectors 24%, rectus abdominis 22% (McGill side bridge). The bottom (left) side's muscles carry it.

**Clipping and realism risks.** The right dumbbell into the right thigh (it should rest on it, 0–1 cm, not in it); the left shoulder collapsing (clavicle elevation pinned); the feet's edges sinking; the left hip resting on the floor (it must be up: the pelvis's lowest point ≥ 10 cm).

**Variants.**

| Slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `weighted-side-plank` | — | 10 kg `total` (unsourced) | `isometric: true`, 30 s (metric `durationPerSide`) | Left side down works; right arm holds the weight | Catalog also allows a vest, plate, ankle weight or kettlebell. |

### Family: loaded carries (3 exercises; nearest: `standing-dumbbell-calf-raise.ts` for dumbbells hanging at the sides; `seated-dumbbell-overhead-press.ts` for the overhead arm)

`dumbbell-farmers-carry`, `dumbbell-suitcase-carry`, `dumbbell-waiter-walk`.

**Movement.** Walking with the weight held still: two dumbbells at the sides (farmer's), one at one side (suitcase), or one locked out overhead (waiter). The upper body is still and tall, shoulders level, pelvis level, the arms don't swing (the suitcase and waiter's free arm may); the legs walk normally with shorter strides when heavy.

| | Farmer's | Suitcase | Waiter | Source |
|---|---|---|---|---|
| loaded arm(s) | both hang, elbows 0–8, palms in (`forearm.pron` −15 to 15) | right hangs | right: `shoulder_R.elev` 165–178, plane 80–100, elbow 0–10, palm in (neutral), the grip within 5 cm of over the shoulder joint | catalog |
| trunk | upright, side bend ≤ 3° | upright: no lean away from the dumbbell, side bend ≤ 5° | upright, ribs down: `lumbar.flex` ≥ −8, side bend ≤ 5° | catalog |
| shoulders | level within 2 cm, `clavicle.elev` −5 to 10 | level within 3 cm (no shrug or drop to the dumbbell) | shoulder blades back ("proud chest": `clavicle.prot` −15 to 0) | catalog |
| pelvis | level within 4° | same | same | catalog ("Keep the tops of your hip bones approximately level") |
| gait (if animated) | stride ≈ 1.0 m, faster cadence than unloaded (1.04 m vs 1.43 m in strongmen) | — | — | Farmers walk kinematics |

**Engine notes.** Walking can't loop in place: the `ground` anchor is pinned, and each foot's `required` contact holds for the whole rep. Two depictions:
1. **Now (recommended):** an isometric hold of the carry posture (`isometric: true`), feet hip width, both flat. Every catalog cue is a posture cue, so the form checks all apply. The waiter walk holds the dumbbell overhead; its curl-and-push-press setup is left out.
2. **Later:** a march in place, four waypoints with `loopMode: "cycle"`, `ground: "sacrum"`: W0 double support; W1 right foot 4–8 cm up (right hip 20–30°, knee 40–55°); W2 double support; W3 left foot up; 0.45–0.55 s each (a cadence near 120 steps a minute, unsourced). Needs per-waypoint `required` contacts (a lifted foot fails a whole-rep sole contact) and does not travel; a true walk needs root travel per loop. Both are engine gaps.

Grasps and loads: farmer's both grips `hang`; suitcase and waiter right grip only. Waiter's load points down through a straight arm; the shoulder's switching rule from the presses (elbow 12.5–14° at lockout, hand a few degrees inside the elbow line) applies if it flickers. Support `standing`. Camera: front three-quarter (azimuth −30, 8° up) for the farmer's; front (azimuth −10) for the suitcase and waiter, where the cues (level shoulders, no side lean) read face-on.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Upright | trunk lean ≤ 5° forward or back | catalog ("maintaining an upright posture") |
| Shoulders level | shoulder joints within 2 cm (farmer's) / 3 cm (suitcase, waiter) of level | catalog |
| No side lean | `lumbar.bend` + `thoracic.bend` ≤ 5° (suitcase: and not away from the dumbbell) | catalog ("Avoid leaning your torso away from the dumbbell") |
| Hips level | pelvic tilt ≤ 4° | catalog |
| Arms straight and still | loaded elbows ≤ 10°; hanging arm ≤ 8° off plumb | catalog ("You will not swing your arm(s)") |
| Overhead lockout (waiter) | elbow ≤ 12°, the grip within 5 cm of over the shoulder joint, upper arm within 15° of vertical | catalog ("arm … directed straight up … dumbbell situated vertically over your shoulder") |
| Neutral grip (waiter) | `forearm.pron` −20 to 20 | catalog ("palm … facing inward") |
| Ribs down (waiter) | `lumbar.flex` ≥ −8 | catalog ("avoid excessively arching your lower back") |

**Muscles.** Catalog primary: forearms (farmer's), obliques and QL (suitcase), front delts and upper back/serratus/traps (waiter); secondaries: upper traps, upper back, lower back, triceps, obliques. Measured: unilateral carries load the opposite-side QL and obliques and the low back more than split loads (McGill 2009, McGill 2013: 2800 N vs 1570 N for 30 kg); abdominal and oblique activity rises while walking (Carry EMG 2024); serratus anterior is highest with the arm above 120° (Ekstrom 2003). The model has no finger flexors to show the farmer's grip work: the forearms, the catalog's primary, will read only what the wrist holds. That is a model limit, not a pose fault; expect a `muscle-mismatch` "listed prime mover idle" warning on the farmer's carry.

**Clipping and realism risks.** Dumbbells into the thighs (neutral grip keeps the heads fore and aft; the hand sits beside the thigh at x ≈ ±0.22). Waiter: the dumbbell's heads over the head (handle along z with a neutral grip: the rear head 0.162 m behind the grip, about over the back of the head; keep the grip over the shoulder joint, not over the ear); the upper arm into the ear (shoulder elevation near 180° with the arm in line with the head).

**Variants.**

| Slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `dumbbell-farmers-carry` | Two dumbbells at the sides | 30 kg `perSide` (unsourced) | isometric hold (metric `distanceShort`) | — | Locomotion; depicted as a hold. |
| `dumbbell-suitcase-carry` | One at the right side; left arm free (by the side) | 24 kg `total` | same | Right hand loaded; left-side trunk works | same |
| `dumbbell-waiter-walk` | One overhead in the right hand, neutral grip | 12 kg `total` | same | Right arm loaded | Setup (curl, push press) omitted. |

### Family: dumbbell thruster (1 exercise; nearest: `barbell-back-squat.ts` + `seated-dumbbell-overhead-press.ts` / `_dumbbell-press.ts`)

`dumbbell-thruster`. No catalog instructions; the description follows ACE (squat to overhead press) and CrossFit (the thruster).

**Movement.** Dumbbells racked at the shoulders, neutral grip, the rear heads resting on the front of the shoulders, elbows forward and down. Front-squat until the hip crease is below the top of the knee, keeping the torso tall; drive up and, as the legs finish extending, press the dumbbells overhead to straight elbows, dumbbells over the shoulders and midfoot, in one continuous movement; bring the dumbbells back to the shoulders and squat into the next rep.

| Joint | Bottom (front-rack squat) | Standing rack | Overhead lockout | Source |
|---|---|---|---|---|
| `hip.flex` | 105–120 | 0–5 | 0–5 | CrossFit ("crease of the hips … below the top of the knees"); squats.md |
| `knee.flex` | 105–125 | 0–8 | 0–5 | same |
| `ankle.dorsi` | 28–35 | 0–5 | 0–5 | squats.md |
| trunk lean (hip–shoulder) | 15–30 (more upright than a back squat: the load is in front) | 0–5 | 0–5 | unsourced (front-squat direction from Fry 1993's comparison) |
| `shoulder.elev` / `plane` | 55–75 / 80–100 | same | 165–178 / 80–100 | ACE; press family |
| `elbow.flex` | 120–140 | same | 8–14 (the press family's lockout window) | `docs/decisions/exercise-motion.md` (presses finish at 12.5–14°) |
| `forearm.pron` | −15 to 15 (palms in) | same | same | ACE photos; unsourced |
| grip | the rear head on `frontRack_L/R`, grips 3–8 cm in front of the shoulder joints | same | within 5 cm of over the shoulder joints | ACE |
| heels | x = ±0.18–0.21, toes out 15–30° | same | same | squats.md |

**Engine notes.** A rep of three stages: waypoints with `loopMode: "pingpong"` (the descent mirrors the ascent closely enough): W0 bottom (hold 0.1 s), W1 standing rack (reached in 0.6 s; hold 0), W2 overhead (0.5 s; hold 0.3 s). The pingpong return runs W2→W1 (0.8 s, lowering) → W0 (1.2 s, squatting). W1 sequences the legs before the arms, as the push press does (Soriano 2024); a plain two-key blend from W0 to W2 would press while still squatting. Support `standing`, soles required (heels may not rise: CrossFit faults list). Two grasps, loads at the grips; at the rack the dumbbells rest partly on the shoulders, but `support.leans` only takes a limb (a joint and its axis), so the rack's shoulder rest is an engine gap: the arms hold the dumbbells in the rack, overstating the front delts there. `effort: true` with the cue windows. Camera: front three-quarter (azimuth −35, 12° up, zoom 0.9 so the overhead dumbbells stay in frame).

**Form points.**

| Point | Form | Source |
|---|---|---|
| Depth | hip joint ≥ 2 cm below the knee joint at the bottom | CrossFit |
| Heels down | sole anchors ≤ 12 mm every frame | CrossFit faults ("heels lifting"); ACE |
| Knees over feet | within 4 cm of the foot line | CrossFit faults ("knees collapsing inward") |
| Lumbar curve held | lumbar change ≤ 8° | CrossFit faults ("loss of lumbar curve") |
| Full lockout | elbows ≤ 14°, the grips within 5 cm of over the shoulder joints and within 6 cm of over the midfoot in z | CrossFit |
| Legs then arms | the elbows start extending only after the knees reach ≤ 20° | Soriano 2024 (push press); CrossFit ("one fluid movement") |
| Rack | the rear heads within 3 cm of `frontRack_L/R` at the bottom and the standing rack | ACE |

**Muscles.** Catalog primary: none; secondary: triceps, glutes, quads, front delts, upper traps, upper back, serratus. No thruster EMG exists; front squat (quads, glutes) plus push press (front delts, triceps, upper traps, serratus) is the expectation. Because the catalog names no primary mover, QA's "listed prime mover idle" can't fire; watch for the lower back out-working the listed muscles at the bottom.

**Clipping and realism risks.** The rear heads into the chest and the chin in the rack; the forearms into the thighs and the elbows into the knees at the bottom of the squat (with neutral grip the elbows point forward and down, toward the knees: keep them above or outside the knees); the dumbbells' inner heads clashing overhead (keep the grips ≥ 0.36 m apart overhead, the heads 0.065 m beyond each hand); the upper arms into the ears.

**Variants.**

| Slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `dumbbell-thruster` | — | 12 kg `perSide` (metric `weightPerSide`; unsourced) | squat 1.2 s, drive 0.6 s, press 0.5 s, hold 0.3 s, lower 0.8 s | — | No catalog instructions; the rack orientation (neutral, handles along z) is the common one in ACE/CrossFit material but is my choice. |

### Family: Turkish get-up (1 exercise; nearest: none; floor contacts from `push-up.ts`, overhead arm from the press builders)

`dumbbell-turkish-get-up`. No catalog instructions; the stages follow NSCA, ACE, Kettlebell Kings and Breaking Muscle.

**Movement.** From lying to standing and back with the dumbbell held at arm's length straight above the shoulder the whole time, eyes on it. The bell (right hand) side's knee is bent with its foot planted, and that foot never moves until the stand; the left arm and leg lie out on the floor at about 45°.

| Waypoint | Pose | Contacts (floor) | Source |
|---|---|---|---|
| W0 supine | `root.pitch` −88; right arm vertical (`shoulder_R.elev` 85–95, plane 90, elbow 0–5, palm in); left arm on the floor 40–50° from the trunk, palm down; right hip 50–60°, knee 90–110°, right foot flat; left leg straight, `hip_L.abd` 25–40 | back, pelvis, left arm, left leg, right foot | ACE; Kettlebell Kings ("leg out at an angle") |
| W1 roll to elbow | trunk up 35–45° off the floor and turned toward the left; left elbow on the floor under or behind the left shoulder; right arm still vertical in the room | left elbow and forearm, pelvis, left leg, right foot | NSCA; Kettlebell Kings ("a roll, not a sit-up"); Dummies ("press through the grounded heel and pull from the planted elbow") |
| W2 to hand | left elbow straight, left palm on the floor 0.25–0.35 m behind and left of the hip; trunk 60–75° up | left palm, pelvis, left leg, right foot | ACE; Breaking Muscle |
| W3 high bridge | hips up until the right knee, hip and shoulder line up; left leg straight on its heel | left palm, left heel, right foot | Breaking Muscle; Dummies |
| W4 leg sweep | the left leg sweeps under: left knee on the floor under the hips, in line with the left hand; trunk leaning over the left hand ≈ 45° | left palm, left knee and toes, right foot | Dummies ("the knee lands in line with the planted hand") |
| W5 windmill up | left hand leaves the floor, trunk upright, half-kneeling with the left shin still angled | left knee and toes, right foot | Peloton/ACE (half-kneeling windmill) |
| W6 windshield wiper | left shin turns to point straight back: right hip and knee ≈ 90/90, left hip −5 to 0, left knee ≈ 90 | same | Breaking Muscle; Dummies |
| W7 stand | lunge up: both knees straight, feet hip width (left foot steps up beside the right) | both feet | Sweat; ACE |

Bell arm in every waypoint: elbow ≤ 10°, the grip within 5 cm of plumb over the right shoulder joint, `forearm_R.pron` −20 to 20 (NSCA: "at arm's length overhead"; NASM/Breaking Muscle: "ramrod straight and vertical"). Head turned toward the bell (`neck` twist and flexion so the face points within 25° of the grip) through W0–W4 (NSCA: "keep the gaze fixed on the kettlebell").

**Engine notes.** `waypoints` W0–W7 with `loopMode: "pingpong"` (the get-up's descent reverses the ascent, as every source says), `ground: "heel_R"` (the right foot stays planted from W0 to W7). Segment durations 1.0–1.5 s, holds 0.3–0.5 s: 12–16 s for up and down (unsourced). **Not buildable as the engine stands**, for three reasons: (1) `support.contacts` and `required` are per spec, but every waypoint has a different set of floor contacts (back → elbow → hand → heel → knee → feet); (2) there are no helpers for the back, pelvis, elbow/forearm, knee or a straight leg's heel on the floor (only soles and palms); (3) the effort solve needs a support kind per waypoint (`planted` until W6, `standing` at W7). Recommend leaving it out until per-waypoint support exists. Load at `grip_R`.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Arm vertical | grip within 5 cm of over the shoulder joint, every frame | NSCA; NASM |
| Elbow locked | ≤ 10° every frame | NASM ("ramrod straight") |
| Eyes on the bell | face within 25° of the grip direction through the floor stages | NSCA |
| Roll, not sit-up | W1 reached with trunk rotation ≥ 20° toward the left | Kettlebell Kings |
| High bridge line | right knee–hip–shoulder within 15° of straight at W3 | Breaking Muscle |
| Knee in line with the hand | left knee within 10 cm of the left hand's line at W4 | Dummies |
| Planted foot | right sole ≤ 12 mm every frame | all sources |

**Muscles.** Catalog primary: none; secondary: side and front delts, obliques, upper back, serratus. Measured: the loaded side's shoulder muscles work hardest when the other arm is off the floor; the free side works in the supported stages (TGU EMG 2019).

**Clipping and realism risks.** The dumbbell over the face at W0 (it must be over the shoulder, not the nose); the swept leg passing through the right foot and the floor at W4; the left hand under the hips at W3; the head into the bell arm when looking up.

**Variants.**

| Slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `dumbbell-turkish-get-up` | — | 12 kg `total` (unsourced) | 8 waypoints up, reversed down, 12–16 s | Right arm holds the bell; left arm and leg support | No catalog instructions; recommend leaving out until per-waypoint support exists. |

## Not feasible as a two-pose rep

| Slug | Why | Recommended depiction |
|---|---|---|
| `dumbbell-farmers-carry`, `dumbbell-suitcase-carry`, `dumbbell-waiter-walk` | Locomotion: both feet leave the floor in turn and the body travels. `ground` is pinned and `required` contacts hold for the whole rep. | An isometric hold of the carry posture now (every catalog cue is a posture cue). Later: a march in place (W0 double support, W1 right foot 4–8 cm up, W2 double support, W3 left foot up; 0.45–0.55 s each; `ground: "sacrum"`) once per-waypoint contacts exist; a real walk needs root travel per loop. |
| `dumbbell-walking-lunge` | Travels a step per lunge and swaps legs; no loop closes in place. | Half a stride (W0 left-forward bottom → W1 tall on the left, right leg passing → W2 right heel strike → W3 right-forward bottom) with an engine feature that offsets the root by one stride and mirrors at the wrap. Until then, leave it out rather than ship a step-and-return (that is the forward lunge). |
| `dumbbell-forward-lunge`, `dumbbell-reverse-lunge`, `dumbbell-glute-dominant-reverse-lunge` | A step out, a descent, a step back: four stages, and the stepping foot is in the air for two of them. | Waypoints (listed in the lunge family) with the planted foot as `ground`. Buildable once `required` contacts can be scoped to waypoints; before that, require only the planted foot and check the stepping foot with a custom check limited to the bottom frames. |
| `dumbbell-thruster` | Squat and press joined; a two-key blend presses while still squatting. | Three waypoints, pingpong: bottom rack → standing rack → overhead. |
| `dumbbell-turkish-get-up` | Eight floor-to-standing stages with a different set of floor contacts in each. | Eight waypoints, pingpong (listed above). **Leave out** until support and required contacts can change per waypoint and the floor-contact helpers (back, elbow, knee, heel) exist. |
| `dumbbell-jefferson-curl` (optional) | The catalog's segment-by-segment roll is sequential. | Two keys are acceptable; three or four pingpong waypoints show the sequence (neck and thoracic first, then lumbar, then hips). |
| `dumbbell-lunge-hold`, `weighted-wall-sit`, `weighted-side-plank` | Holds, not reps. | `isometric: true` (supported). |

## Engine and library gaps (summary)

1. **`wall-panel` prop** (missing; shared with g02): `weighted-wall-sit`, `weighted-wall-squat`.
2. **Per-waypoint `required` contacts and `support`**: every stepping exercise (3 lunges), the march depiction of the carries, and the get-up.
3. **Root travel per loop** (with a left/right mirror at the wrap): walking lunge, a true carry walk.
4. **Floor-contact helpers** for the upper back, pelvis, a forearm, a knee, a straight leg's heel and the outer edge of a foot: bridges, frog pump, donkey kick, side plank, get-up. `restOnPlane` plus `rest` contacts are the stand-in.
5. **One dumbbell in two hands** (an interlocked grip style; hands on the heads): sumo squat, the bridges' hip-crease hold.
6. **A body-carried dumbbell** resting on the hips (bridges), in the knee crease (donkey kick), on the shoulders (thruster rack: `leans` takes only a limb axis): placement from body anchors works; the shoulder rest of the rack has no support entry.
7. **Joint limits that bind**: hip flexion 125° (the dumbbell deadlift's bottom needs 10–20° of spinal flexion to reach a 0.081 m handle), hip abduction 45° (the frog pump's butterfly needs 50–70° in reality), ankle plantarflexion −45° (bridges with the feet far out).
8. **No finger flexors** in the muscle model: the farmer's carry's primary (grip) can't light up.

## Coverage check

| # | Slug | Family |
|---|---|---|
| 1 | `pause-dumbbell-romanian-deadlift` | Romanian deadlifts on two feet and a kickstand |
| 2 | `b-stance-dumbbell-romanian-deadlift` | Romanian deadlifts on two feet and a kickstand |
| 3 | `b-stance-offset-dumbbell-romanian-deadlift` | Romanian deadlifts on two feet and a kickstand |
| 4 | `single-leg-dumbbell-romanian-deadlift` | Single-leg Romanian deadlifts |
| 5 | `single-leg-offset-dumbbell-romanian-deadlift` | Single-leg Romanian deadlifts |
| 6 | `dumbbell-deadlift` | Dumbbell deadlift from the floor |
| 7 | `dumbbell-jefferson-curl` | Jefferson curls |
| 8 | `dumbbell-fixed-hip-jefferson-curl` | Jefferson curls |
| 9 | `dumbbell-split-squat` | Split squats and lunges |
| 10 | `offset-dumbbell-split-squat` | Split squats and lunges |
| 11 | `dumbbell-lunge-hold` | Split squats and lunges |
| 12 | `dumbbell-reverse-lunge` | Split squats and lunges |
| 13 | `dumbbell-glute-dominant-reverse-lunge` | Split squats and lunges |
| 14 | `dumbbell-forward-lunge` | Split squats and lunges |
| 15 | `dumbbell-walking-lunge` | Split squats and lunges |
| 16 | `dumbbell-skater-squat` | Skater squat |
| 17 | `dumbbell-squat` | Squats with dumbbells |
| 18 | `dumbbell-sumo-squat` | Squats with dumbbells |
| 19 | `weighted-wall-squat` | Wall squat and wall sit |
| 20 | `weighted-wall-sit` | Wall squat and wall sit |
| 21 | `dumbbell-glute-bridge` | Floor glute bridges |
| 22 | `single-leg-dumbbell-glute-bridge` | Floor glute bridges |
| 23 | `dumbbell-frog-pump` | Floor glute bridges |
| 24 | `weighted-donkey-kick` | Quadruped donkey kick |
| 25 | `weighted-hip-hike` | Hip hike on a step |
| 26 | `weighted-side-plank` | Weighted side plank |
| 27 | `dumbbell-farmers-carry` | Loaded carries |
| 28 | `dumbbell-suitcase-carry` | Loaded carries |
| 29 | `dumbbell-waiter-walk` | Loaded carries |
| 30 | `dumbbell-thruster` | Dumbbell thruster |
| 31 | `dumbbell-turkish-get-up` | Turkish get-up |
