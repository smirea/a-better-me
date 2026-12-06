# Cable: single tower (trunk, pulls, chest, hips, rotations), crossover, dual adjustable pulley, cable + bench

64 exercises on the three cable rigs that already exist (`single-cable-tower`, `cable-crossover`, `dual-adjustable-pulley`), four of them with the `adjustable-bench`. They fall into **19 families**: bilateral flies (5), single-arm flies (3), standing cable presses (3), crossover curls (4), cable triceps extensions (3), seated cable wrist work (2), rear-delt flies (4), lateral and Y raises (3), 90/90 shoulder rotation (2), face pulls and the high row (5), standing single-arm rows (2), single-arm kneeling/prone pulldowns (4), straight-arm lat work (2), trunk anti-rotation and chops (5), trunk flexion and side bend (2), ankle-cuff hip isolation (4), single-cable hinges (2), dual-cable bar lifts (8) and the dual-cable shoulder press (1). Nothing is listed as missing in the group file, but four things the library can't show today decide 15 exercises: **a long two-cable bar** (the "Tonal" Smart Bar, about 1.02 m, one cable at each end; 8 exercises), **two hands on one D-handle or one rope strand** (Pallof presses and chops; 5), **pulleys closer than 1.6 m** (the dual cable triceps press needs a Freemotion-style rig whose arms swing in to shoulder width), and **a cuff on the wrist** (no wrist-cuff anchor; 1). One rig change, a `halfWidth` state on `dual-adjustable-pulley`, fixes the pulley-width problem and also straightens the cables of the eight bar lifts and the cable shoulder press. What is hard: cables that cross the body (katana, behind-the-back Y-raises, crossed lateral raise, cross-body rear-delt flies and pull-around), lifters on the floor (seated and lying face pulls, the prone moto row: no floor-seated or floor-lying spec exists), half-kneeling (5 exercises; no `POSTURE_HINTS` entry), trunk rotation near the engine's twist limits (chops), and every one-arm exercise where the cable would twist the trunk and the cue says it mustn't.

Body numbers below are for the engine's 1.78 m figure: standing shoulder (acromion) ≈ 1.45 m, sternum ≈ 1.30 m, lower chest ≈ 1.22 m, eyes ≈ 1.66 m, head top 1.78 m, elbow with the arm hanging ≈ 1.10 m, hip joint ≈ 0.92 m, knee ≈ 0.50 m, mid-shin ≈ 0.30 m, shoulder-to-grip ≈ 0.63 m, biacromial 0.405 m (`BIACROMIAL` in `_form.ts`), wingspan ≈ 1.78 m. Seated on the bench (seat top 0.445 m): shoulder ≈ 1.03 m, head top ≈ 1.35 m. Unless marked as from a source, these are the engine's own geometry (`POSTURE_HINTS`, anchors) and are given so placements can be computed, not as research findings.

**Loads** are what the lifter logs: the pinned stack (per stack for two-cable work). Every rig in the library is 2:1 (`travelRatio` 0.5), so a hand feels half the pinned weight; specs pass `share: travelRatio`, as `horizontal-cable-fly.ts` does. Existing specs set the scale: horizontal fly 10 kg per side, face pull 10, rear-delt fly 5, external rotation 7.5, front raise 15, standing leg curl 25, kneeling crunch 80. The defaults below follow that scale and are judgement for an 80 kg trained lifter doing a controlled 10, not measurements (no study reports cable-stack loads that transfer across machines).

**Tempo**: unless a row says otherwise, every rep uses `hypertrophyTempo("toEnd")` (1.5 s lift, 0.4 s pause, 2 s lower). Almost every catalog entry says "avoid letting the cable abruptly yank…", which `checkControlledLowering` already tests.

## Sources

- **[Schoenfeld 2015]** Schoenfeld BJ, Ogborn DI, Krieger JW. Effect of repetition duration during resistance training on muscle hypertrophy. *Sports Med* 45(4):577–85. https://pubmed.ncbi.nlm.nih.gov/25601394/ — 0.5–8 s reps grow muscle alike; tempo is a presentation choice.
- **[ACSM 2009]** ACSM position stand: progression models in resistance training. *Med Sci Sports Exerc* 41(3):687–708. https://pubmed.ncbi.nlm.nih.gov/19204579/ — 1–2 s each way for hypertrophy.
- **[Santana 2007]** Santana JC, Vera-Garcia FJ, McGill SM. A kinetic and electromyographic comparison of the standing cable press and bench press. *J Strength Cond Res* 21(4):1271–7. https://pubmed.ncbi.nlm.nih.gov/18076235/ (full text https://www.backfitpro.com/medical-scientific-articles/2007/Santana-and-McGill.pdf) — standing pushing force is capped near 41% of body weight by balance; the one-arm standing press works the opposite-side abdominals hardest, the bench press the chest and shoulders. Sets the cable-press loads and says the trunk muscles must show in the one-arm press.
- **[Paton & Brown 1994]** Paton ME, Brown JMM. An electromyographic analysis of functional differentiation in human pectoralis major muscle. *J Electromyogr Kinesiol* 4(3):161–9 (full text not retrieved; summarised at https://legionathletics.com/lower-chest-cable-fly/) — the sternocostal fibres lead when the arm moves down and across (high-to-low line), the clavicular when it moves up and across. Cited second-hand only for flies; no primary cable-fly EMG study was found.
- **[Schoenfeld 2013]** Schoenfeld B, Sonmez RGT, Kolber MJ, Contreras B, Harris R, Ozen S. Effect of hand position on EMG activity of the posterior shoulder musculature during a horizontal abduction exercise. *J Strength Cond Res* 27(10):2644–9. https://pubmed.ncbi.nlm.nih.gov/23302754/ — neutral grip works the posterior deltoid a little more than pronated in the reverse fly; the infraspinatus is active in both.
- **[Coratella 2020]** Coratella G, Tornatore G, Longo S, Esposito F, Cè E. An electromyographic analysis of lateral raise variations and frontal raise in competitive bodybuilders. *Int J Environ Res Public Health* 17(17):6015. https://pmc.ncbi.nlm.nih.gov/articles/PMC7503819 — already the lateral-raise source in `docs/form/shoulders-core.md`: scapular-plane raise to shoulder height, neutral humeral rotation.
- **[Reinold 2004]** Reinold MM et al. Electromyographic analysis of the rotator cuff and deltoid musculature during common shoulder external rotation exercises. *J Orthop Sports Phys Ther* 34(7):385–94. https://pubmed.ncbi.nlm.nih.gov/15296366/ — infraspinatus and teres minor lead external rotation; the posterior deltoid joins strongly at 90° abduction.
- **[Myers 2005]** Myers JB, Pasquale MR, Laudner KG, Sell TC, Bradley JP, Lephart SM. On-the-field resistance-tubing exercises for throwers: an electromyographic analysis. *J Athl Train* 40(1):15–22. https://chs.uky.edu/sites/default/files/2023-12/JAT_On-the-field%20resistance-tubing%20exercises%20for%20throwers-an%20electromyographic%20analysis.pdf — external rotation at 90° abduction is among seven exercises that work every rotator-cuff muscle above 20% MVIC.
- **[Decker 2003]** Decker MJ, Tokish JM, Ellis HB, Torry MR, Hawkins RJ. Subscapularis muscle activity during selected rehabilitation exercises. *Am J Sports Med* 31(1):126–34. https://pubmed.ncbi.nlm.nih.gov/12531769/ — internal rotation at 90° abduction works the upper subscapularis more than the lower; pec major and lats join.
- **[Oliveira 2009]** Oliveira LF, Matta TT, Alves DS, Garcia MAC, Vieira TMM. Effect of the shoulder position on the biceps brachii EMG in different dumbbell curls. *J Sports Sci Med* 8(1):24–9. https://jssm.org/jssm-08-24.xml-abst — with the shoulder extended (incline curl) the biceps is long at the start and its activity across the range matches the standard curl.
- **[Attarieh 2025]** Preacher (shoulder flexed) versus Bayesian (shoulder extended) cable curls, randomized training study. *Eur J Sport Sci*. https://pmc.ncbi.nlm.nih.gov/articles/PMC11906226/ — similar moderate-to-large gains in elbow-flexor thickness and strength from both; the Bayesian curl is the shoulder-extended cable curl this group's Bayesian family depicts.
- **[Contreras 2015]** Contreras B, Vigotsky AD, Schoenfeld BJ, Beardsley C, Cronin J. A comparison of gluteus maximus, biceps femoris, and vastus lateralis EMG activity in the back squat and barbell hip thrust exercises. *J Appl Biomech* 31(6):452–8. https://pubmed.ncbi.nlm.nih.gov/26214739/ — the hip thrust works the gluteus maximus more than the squat, peaking at lockout (hips extended).
- **[Neto 2020]** Neto WK, Soares EG, Vieira TL, Aguiar R, Chola TA, Sampaio VL, Gama EF. Gluteus maximus activation during common strength and hypertrophy exercises: a systematic review. *J Sports Sci Med* 19(1):195–203. https://pubmed.ncbi.nlm.nih.gov/32132843/ — ranks hip-extension exercises by gluteus maximus %MVIC; hip thrusts and deadlifts sit in the very-high band (>60%).
- **[Selkowitz 2013]** Selkowitz DM, Beneck GJ, Powers CM. Which exercises target the gluteal muscles while minimizing activation of the tensor fascia lata? *J Orthop Sports Phys Ther* 43(2):54–64. https://pubmed.ncbi.nlm.nih.gov/23160432/ — fine-wire EMG of gluteus medius, superior gluteus maximus and TFL across 11 exercises; standing and side-lying abduction recruit the TFL too, so the TFL working alongside the gluteus medius is expected, not a fault.
- **[Muyor 2022]** Muyor JM, López-Miñarro PA, Alacid F. Comparison of electromyographic activity during barbell pullover and straight arm pulldown exercises. *Appl Sci* 12(21):11138. https://doi.org/10.3390/app122111138 — straight-arm pulldown at 1–1.5× biacromial width works the lats and triceps long head (already in `docs/form/pulls.md`).
- **[Gill, SBS]** Gill C. Does your rowing grip actually affect back development? https://www.strongerbyscience.com/rowing/ — 0–30° of elbow flare is mostly shoulder extension (lats, teres major); 60–90° mostly horizontal extension (rear delts, upper back). Sets the row/pulldown elbow paths.
- **[ExRx]** ExRx.net exercise pages, each the standard description: cable glute kickback https://exrx.net/WeightExercises/GluteusMaximus/CBGluteKickback ; standing hip extension https://exrx.net/WeightExercises/GluteusMaximus/CBStandingHipExtension ; hip abduction https://exrx.net/WeightExercises/HipAbductor/CBHipAbduction ; hip adduction https://exrx.net/WeightExercises/HipAdductors/CBHipAdduction ; barbell hip thrust (bar across the hip creases) https://exrx.net/WeightExercises/GluteusMaximus/BBHipThrust.html ; standing cable crunch https://exrx.net/WeightExercises/RectusAbdominis/CBStandingOverheadCrunch .
- **[Tonal]** Tonal resource hub (cable Pallof press, cable lat pulldown and other on-Tonal moves): https://tonal.com/pages/resource-hub-exercises/pallof-press-with-cables ; arm height, angle and rotation adjust with click stops: https://knowledge.tonal.com/s/article/Arm-Position-Indicator ; Smart Bar listed at 40 in × 1 in, ≈ 4 lb in a Tonal training deck (third-party, not an official spec sheet): https://view.genially.com/6580a2664a710f001448bedc/presentation-tonal-product-overview .
- **Existing form references reused, not re-cited here:** `docs/form/hinges.md` (Romanian deadlift, Smith good morning), `docs/form/squats.md` (back squat depth, torso angle), `docs/form/presses.md` (bench grip width, bar path, overhead press), `docs/form/pulls.md` (pulldowns, rows, straight-arm pulldown), `docs/form/shoulders-core.md` (face pull, rear-delt fly, rotations, kneeling and standing cable crunch), `docs/form/arms.md` (curls, triceps).

**Not found:** no peer-reviewed EMG study of the cable fly by pulley angle, the Pallof press (only a 4-subject pilot, https://digitalcommons.wku.edu/ijesab/vol8/iss9/12 , and a single-subject thesis), cable chops, the cable pull-through, the cable side bend, the crucifix curl, the katana extension or the moto row. Those families quote the catalog for form and give coaching consensus where a number is needed, marked as such.

## Equipment

Nothing in this group is listed under `missing`. What the existing rigs can do (from `src/machines/anchors.json`):

| Rig | Columns | Pulley exit | Exit height range | Notes |
|---|---|---|---|---|
| `single-cable-tower` | one, at x = 0 | (0, y, −0.31) local, faces −Z toward a lifter standing at −Z | 0.28–1.94 m | swivel tracks the handle, stack lifts at 0.5× cable payout |
| `dual-adjustable-pulley` | x = ±0.80 | (±0.80, y, +0.21), faces +Z | 0.28–1.94 m (each side may differ: `pulleyYL/R`) | 1.60 m between pulleys: inside the 1.78 m wingspan; has a pull-up bar at 2.12 m |
| `cable-crossover` | x = ±1.70 | (±1.70, y, +0.21), faces +Z | 0.28–2.10 m | 3.40 m apart: wider than the wingspan |

Placement convention used below: the lifter stands at the origin facing +Z (left is +X), and each placement gives where the **pulley exit** must be, in metres, in that frame; the implementer sets the machine's `pos` and `yawDeg` to put it there.

### Labels and which rig

- The catalog's "Pin-loaded cable crossover" and "Plate-loaded cable crossover" collapse to `cable-crossover`, and "Motorized dual cable machine" to `dual-adjustable-pulley`. The catalog's photos for the flies, chest press and lateral raise are all a compact functional trainer, not a wide crossover. Keep `cable-crossover` for the flies and rear-delt flies (its wide stance is what lets fly cables pass outside the arms, per `horizontal-cable-fly.ts`) and for the crucifix curls (the catalog requires pulleys wider than the wingspan). Use `dual-adjustable-pulley` for every exercise whose catalog text says the pulleys must be "no further apart than your wingspan": both Bayesian curls, the katana extension, the cable shoulder press, the behind-the-back Y-raises and the dual cable lateral raise (its photos show the functional trainer). That overrides the group file's `cable-crossover` for the Bayesian curls and the lateral raise, which is a clustering choice, not a catalog one.
- **Freemotion-style pulleys at shoulder width (missing as a state, not a machine):** the dual cable triceps press's catalog text says it "requires a dual cable station that specifically allows you to position its pulleys reasonably close to shoulder-width apart… Dual cable stations that have their pulleys situated further apart will not be feasible." Neither rig can: `dual-adjustable-pulley`'s `halfWidth` is fixed at 0.80. Recommended fix: make `halfWidth` a state of `dual-adjustable-pulley` (0.25–0.80 m, the columns sliding on the top beam and base), which also lets the Bayesian curls and the katana use the narrower setting the catalog prefers ("as close to shoulder width apart as you can"). Commercial swivel-arm dual cable machines put the pulleys roughly 0.4–1.6 m apart (unsourced: no manufacturer sheet was retrieved). Until then, build the triceps press on the 1.6 m rig with the lifter far enough forward that each cable comes in under 20° from straight back, and flag it (see that family).
- **Motorized dual cable ("Tonal") lifts:** the eight dual-cable bar exercises name a Tonal (a wall unit with two arms whose height, angle and rotation click into stops) or a functional trainer. Depict them on `dual-adjustable-pulley`, which the catalog allows ("a functional trainer or motorized dual cable machine"). Its lowest exit, 0.28 m, is higher than a Tonal arm can reach; the catalog's own fix for a functional trainer is "a sufficiently sturdy step centered between the pulleys/arms", so the floor lifts stand on the `aerobic-step` (0.15 m, built). Exact Tonal arm heights: not found.

### Missing prop: the dual-cable bar (8 exercises)

Every "Dual Cable Bar …" exercise holds one long bar with a cable clipped to each end. No prop fits: `prop-straight-bar` is 0.6 m on one swivel eye, `prop-barbell` is 2.2 m and would run through both columns (1.6 m apart).

- **What it is:** Tonal's Smart Bar: about 1.02 m (40 in) long, about 25 mm (1 in) thick, about 1.8 kg (4 lb) [Tonal deck; third-party]. Functional-trainer "long bars" are 1.2–1.5 m with an eye at each end (unsourced).
- **Model:** a 1.02 m straight bar, 28 mm knurled grip section between the eyes (0.80 m usable), one cable eye on each end cap pointing along the bar's axis and swivelling to its cable. Two `cableTether`s, one per eye, to `pulley_L` and `pulley_R`.
- **Engine gap:** "a bar hung from a cable" is one cable on one eye (`{ anchor, with, eye, rest }`). This bar needs two eyes on one prop. Until a two-eye load exists, use one load per hand (`grip_L` → `pulley_L`, `grip_R` → `pulley_R`, each `share: travelRatio`, each pulled toward its own pulley) plus `support.bars: [["grip_L", "grip_R"]]`, which is what AUTHORING.md says for a wide bar on a cable. The hands are 0.15–0.20 m inside the eyes, so the line of pull is off by under 3°.
- **Cable angle:** from a pulley at x = ±0.80 to an eye at ±0.51, each cable leans 0.29 m inward over its rise. That matters only where the bar is near pulley height (deadlift start, row bottom, hip thrust): there the cable runs almost sideways and carries almost none of the weight's vertical share. The catalog says as much ("the point where you start feeling resistance … will be a bit higher than the pulleys"); its fix is to swing the arms in until "the distance between the arm ends matches the length of your bar attachment". Recommended: the `halfWidth` state (below) at 0.51 m, which puts each cable straight under its bar end (see the dual-cable bar family). At the fixed 0.80 m, the cable is at least 45° up from horizontal only once the bar is ≥ 0.29 m above the exit.

### Two hands on one handle (5 exercises) and other library gaps

- **Interlocked D-handle (Pallof press ×2, horizontal chop):** "Firmly grasp the handle with your hands interlocked and palms facing each other." The D-handle's grip (≈ 0.13 m) takes one hand. Depict: the hand nearer the station `graspProp`s the handle (`style: "neutral"`), the far hand wraps over its fist with a relaxed grip, held there by a goal pinning `palmFlat` of the far hand to the near hand's `knuckles`/back within 1–2 cm. A closed grip without a grasp throws, so the far hand must stay `relaxed`. Load the cable on the near hand only, and put both hands in `support.bars` so the far arm shares the push.
- **Rope pulled to one side (high-to-low and low-to-high chops):** "Pull the rope fully to one side of the attachment … grasp the rope with your palms about shoulder-width apart while facing down." `cableRope` models a rope hanging evenly from its hub. Depict with the catalog's allowed alternative ("you can also use a D-handle attachment") and the interlocked grip above, and note it; or add a one-strand rope state (hub at one end, a straight 0.6 m strand the hands hold 0.40 m apart) if the chops should match the photos (the photos show the rope).
- **Wrist cuff (behind-the-back cuffed Y-raise):** "attach an ankle cuff just above each wrist." `prop-ankle-cuff` exists, but the body has `ankleCuff_L/R` only on the legs. Add `wristCuff_L/R` (distal forearm, 3–4 cm above the wrist crease, on the palm side so the ring "is facing the same direction as your palm"), place the cuff from the forearm's frame, and load the cable there. Hands open and relaxed.
- **Holding the column (glute kickback, both hip abductions, hip adduction, single-arm 45° rear-delt fly):** the tower has no handle anchors (`contacts: () => ({})`). The catalog says "grasp part of the cable station (with your fingers away from the weight stack)… such as by its vertical beam". Add a `column` handle on `single-cable-tower` (vertical, on the column's front face, 0.09 m box section, any height 0.9–1.6 m), or brace the palm flat on the column face with `braceHandOnSurface`.
- **Half-kneeling (5 exercises):** no `POSTURE_HINTS.halfKneeling`. Joint angles are in the families below. The down knee rests on `kneeFront` with the toes tucked (`toes` extended about 40–50°, ankle dorsiflexed 15–25°); the front foot is flat, its knee over the ankle.
- **On the floor (seated face pull, lying pause face pull, moto row):** no floor-seated or floor-lying spec exists (`POSTURE_HINTS.supineFloor` and `pronePlank` do). Use `support.kind: "planted"` with rest contacts on body anchors against y = 0, as `kneeling-cable-crunch.ts` does for the knees. Details in each family.
- **Bench placement:** every bench exercise here sets the `adjustable-bench` flat (0°) or upright (85°); both exist.

### State each family needs (existing rigs)

| Family | Rig | Exit height (m) | Attachment | Other |
|---|---|---|---|---|
| Bilateral flies | crossover | 1.94–2.00 high, 1.22–1.25 mid, 0.60–0.75 low, 1.90 bent-over, 0.85 seated | 2 D-handles | seated: bench at 85° |
| Single-arm flies | tower | as bilateral | D-handle | |
| Standing presses | crossover (bilateral), tower | 1.20–1.25 | D-handle(s) | |
| Crossover curls | crossover (crucifix), dual (Bayesian) | 1.55 / 1.30 seated / 0.95 / 0.75 | 2 D-handles | seated: bench at 85° |
| Triceps | tower+bench, dual | 0.28–0.45 (skull crusher), 1.70, 1.00 | straight bar / 2 cable balls | skull crusher: bench flat |
| Wrist work | tower+bench | 0.28 | straight bar | bench flat |
| Rear-delt flies | crossover, tower | 1.95 / 1.45–1.50 | balls or D-handles | |
| Lateral / Y raises | dual | 0.28 | D-handles / wrist cuffs | |
| 90/90 rotation | tower | 1.00 / 1.75 | D-handle | |
| Face pulls, high row | tower | 1.94 / 1.05 / 1.30 / 0.28 / 0.90–1.10 | rope / D-handle | |
| Standing 1-arm rows | tower | 1.45 / 1.94 | D-handle | |
| Kneeling 1-arm pulls | tower | 1.94 / 1.50 / 0.28 | D-handle | |
| Straight-arm lat | tower | 1.94 | straight bar / D-handle | |
| Trunk rotation | tower | 1.25 / 0.95 / 1.70 / 0.28 | D-handle (rope) | |
| Trunk flexion | tower | 1.94 / 0.28 | rope / D-handle | |
| Ankle-cuff hips | tower | 0.28–0.32 | ankle cuff | column handle |
| Single-cable hinges | tower | 0.28 | rope / straight bar | |
| Dual-cable bar | dual, `halfWidth` 0.51 (proposed) | 0.28 (floor lifts, on the step), 0.28 (squats, press) | dual-cable bar (missing) | bench flat or 85°; aerobic step |
| Cable shoulder press | dual, `halfWidth` 0.45 (proposed) | 0.28 | 2 D-handles | |

## Families

Angles are the engine's (`AUTHORING.md`): `shoulder.elev` 0 hanging to 180 overhead; `shoulder.plane` 0 out to the side, 90 forward, −90 back, above 90 across the body; `shoulder.twist` + internal; `forearm.pron` + overhand, 0 neutral, − underhand; `root.pitch` + forward lean. Ranges are what a cue allows (write them as `within`/`angleWithin` bands, per AUTHORING's least-effort rule), not single targets.

### Family: bilateral cable flies (5 exercises; nearest: `horizontal-cable-fly.ts`)

**Movement.** Two D-handles, palms forward then turning to face each other, elbows fixed at a mild bend, the arms sweep in an arc about the shoulders from spread (stretch) to hands meeting in front of the body. Only the shoulders and shoulder blades move. The pulley height sets the arc's plane:

| Variant | Start (spread) | End (hands meet) |
|---|---|---|
| Horizontal crossover (exit 1.22–1.25 m) | elev 80–86, plane −20 to −5 (elbows a little behind the chest), twist −40, `clavicle.prot` −12 | elev 78–84, plane 100–110 (forearms crossed in an X, each hand in front of the opposite shoulder; one arm 4–6 cm above the other), twist +55 to +65, prot +4 |
| High-to-low (exit 1.94–2.00 m) | elev 100–115 (hands above the head line, up and back), plane −15 to 0 | elev 40–55, plane 80–90, hands 0.95–1.15 m high (below the chest), 5–15 cm apart |
| Low-to-high (exit 0.60–0.75 m) | elev 45–60 ("45–60 degrees with your torso"), plane −15 to 0 | elev 80–95, hands 1.40–1.50 m (shoulder height), 5–15 cm apart, plane 85–90 |
| Bent-over (exit ≈ 1.90 m) | torso pitched so each cable meets the torso at 90° seen from the side; arms then as the horizontal fly relative to the chest: elev 80–90, plane −20 to −5 | hands about to touch, arms 90° to the torso (elev 80–90, plane 85–90 relative to the chest) |
| Seated (exit ≈ 0.85 m = lower chest seated) | as horizontal, relative to the backrest | hands about to touch in front of the chest, plane 85–90 |

Elbows 15–35° throughout, changing ≤ 12° (the existing check). Standing variants: staggered, hip-width stance (feet ±0.11 m, front heel 0.30–0.35 m ahead of the back heel), knees 5–25°, front `hip.flex` ≈ 12, back ≈ −8; torso upright or (high-to-low only) "a slight forward torso lean", ≤ 10°. Bent-over: front hip 60–75°, front knee 20–30°, back knee straight (0–8°), back flat (`lumbar.flex` 0–10, `thoracic.flex` 0–10); with the exit at 1.90 m and shoulders ≈ 1.20 m high in the lean, the torso is 45–55° forward of vertical (`root.pitch` 45–55). Seated: bench at 85°, hips ≈ 90°, feet flat, back against the pad.
**Placement.** Crossover centred on the lifter. Standing: the pulley line (z of the exits) 0.55–0.70 m behind the heels' midpoint, as the existing spec (`MACHINE_Z −0.65`); the hands must stay in front of the pulleys at full stretch ("This will involve your hands being in front of the cable pulleys with tension still present"). Seated: bench seat front edge 0.50–0.60 m in front of the pulley line, bench along Z.
**Engine notes.** `support: { kind: "standing", stance: "staggered" }` (seated: `kind: "seated"`, `passive` lumbar/thoracic against the pad, required contact on the back pad). Grasps `graspProp` per D-handle, `holdGrasp … style: "neutral"`, handles carried `{ toward: pulley }`. Loads: per hand toward its own exit, `share: travelRatio`, `grip: "hang"`. Two-key rep, start spread (the existing spec starts spread and uses `tempo { lower: 1.8, bottom: 0.3, raise: 2.2, top: 0.35 }`: squeeze, then a slower return). Horizontal crossover: the X finish is asymmetric by design: drop `mirrored` for the arms at the end key and expect the same `asymmetric` warnings the overhand rear-delt fly carries (`docs/form/shoulders-core.md`).
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Elbows mildly bent, fixed | "keeping your elbows mildly bent" → 15–35°, span ≤ 12° | catalog; existing check `elbows-mild` |
| Stretch | "elbows slightly behind the torso" → upper arm 5–20° behind the chest's side line at the start | catalog |
| Horizontal arc | "upper arms … 'T-shape' with your torso as your elbows are close to shoulder height" → 70–100° raised at the start | catalog |
| Low-to-high start | "upper arms should form approximately 45–60-degree angles with your torso" → 45–60° raised | catalog |
| Low-to-high finish | "your hands should be fairly close to shoulder height" → hands within ±0.10 m of shoulder height | catalog |
| High-to-low finish | "your hands should be below the height of your chest" → hands ≥ 0.10 m below the sternum | catalog |
| Crossover finish | "your right hand is in front of your left shoulder, and your left hand is in front of your right shoulder" → each grip past the midline by 0.12–0.22 m (biacromial/2 ± 0.05) | catalog |
| Bent-over torso | "cables form approximately 90-degree angles with your torso when viewed from the side" → 80–100°, held; back flat | catalog |
| Chest up | "Keep your chest up … avoid hunching" → torso tilt held, `clavicle.prot` ≤ +8 | catalog; `checkFlatBack` |
| Seated finish | "hands about to touch each other in front of your chest" → hand gap ≤ 0.10 m, hands within 0.10 m of sternum height | catalog |

**Muscles.** Catalog: pec major (both heads) primary, front delts secondary (low-to-high lists front delts as primary too). Measured: sternocostal fibres lead when the arm comes down and across, the clavicular when it comes up and across [Paton & Brown 1994, second-hand]; no cable study by angle. Expect pecs > front delt > biceps (holding the bend); lats should stay low except in the high-to-low finish.
**Clipping and realism risks.** Cables against the upper arms at the finish (the reason for the crossover's width); hands colliding as they meet (keep 5–15 cm apart, thumbs up; the crossover variant must cross the forearms, not the D-handles: forearms cross at mid-forearm, handles 0.15–0.25 m apart in depth); high-to-low hands against the thighs or belly at the finish (hands ≥ 0.15 m in front of the pelvis); bent-over: the hands meet 0.25–0.40 m above the front knee, so the front thigh must not rise into them; seated: the elbows pass the backrest's edges (pad 0.29 m wide, elbows at ±0.45 m: clear) and the cables clear the bench uprights.
**Variants.**

| slug | Differs from base (exact settings) | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `horizontal-cable-crossover` | exit 1.22; forearms cross in an X at the end | 10 kg perSide | base | — | which arm is on top is free; pick left over right and keep it |
| `high-to-low-cable-fly` | exit 1.97 (above the 1.78 m head by ≈ 0.2); end hands 0.95–1.15 m | 10 kg perSide | base | — | photos show a functional trainer |
| `low-to-high-cable-fly` | exit 0.65; start elev 45–60; end hands at shoulder height | 7.5 kg perSide | base | — | catalog lists front delt as primary |
| `bent-over-cable-fly` | exit 1.90; `root.pitch` 45–55; front hip 60–75, front knee 20–30, back knee ≤ 8; arms horizontal relative to the chest | 10 kg perSide | base | — | no photos; the catalog's own geometry: "your shoulders being in essentially the same position as if you positioned the pulleys to shoulder height" |
| `seated-cable-fly` | `adjustable-bench` backrest 85°, seat 0°; exit 0.85; seated hints from the bench's seat anchor | 10 kg perSide | base | — | group support "Seated bench"; catalog setup has the lifter walk in from half-kneeling (setup only, not depicted) |

### Family: single-arm cable flies (3 exercises; nearest: `horizontal-cable-fly.ts` for the arm, `cable-shoulder-external-rotation-with-arm-at-side.ts` for a one-arm tower stance)

**Movement.** One D-handle in the hand nearer the tower. The lifter stands side-on, steps away until the stack lifts, then pivots the feet 45° away so the chest faces ≈ 135° away from the station ("You will now be facing near a 135-degree angle away from the cable station"). The working arm sweeps from out and behind the chest to in front of the chest, elbow mildly bent, trunk not twisting. Free hand on the hip or by the side.
Angles (working arm; right arm shown, tower behind-right): start elev as the bilateral variant, plane −25 to −5, twist −40; end plane 85–100 ("arm … close to facing the same direction as your chest"), twist +40 to +60. `thoracic.twist` and `lumbar.twist` 0 ± 5 throughout; pelvis and chest yaw equal ("the lasers from your breastbone and belt buckle should be facing the same direction").
**Placement** (lifter frame, right arm): exit at x ≈ −0.85 to −0.95, z ≈ −0.65 to −0.80 (≈ 130° round from the facing direction, 1.1–1.2 m from the working shoulder), height per variant: horizontal 1.22, high-to-low 1.97, low-to-high 0.65. Staggered hip-width stance; the catalog doesn't say which foot leads: put the foot opposite the working arm forward (the left), which braces the trunk against the cable's turn.
**Engine notes.** `support: { kind: "standing", stance: "staggered" }`. One grasp, `style: "neutral"` (palm forward at the start turning to face in). One load toward the exit, `share: travelRatio`. The free hand: relaxed, `palmFlat_L` on the left iliac crest (`pelvisFront` side) within 2 cm, or hanging. Steady goals: chest yaw = pelvis yaw. No `mirrored`; `legsAlike` doesn't apply to a staggered stance. Two-key rep.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Facing | "facing near a 135-degree angle away from the cable station" → the chest's forward axis 120–150° from the horizontal direction to the exit | catalog |
| No twist | "avoid letting the cable's resistance twist your trunk toward the cable" → chest yaw − pelvis yaw within ±6° every frame | catalog |
| Elbow mildly bent | 15–35°, span ≤ 12° | catalog |
| Stretch | "elbow slightly behind the torso" → 5–25° behind the chest's side line | catalog |
| HtL finish | "your hand should be below the height of your chest" → ≥ 0.10 m below the sternum | catalog |
| LtH / horizontal finish | "hand should be close to shoulder height" (LtH) / "close to chest height" (horizontal) → within ±0.10 m | catalog |

**Muscles.** As the bilateral flies, plus the obliques holding the trunk square [Santana 2007 found the opposite-side abdominals lead in one-arm standing pushes]. Expect the left external oblique (right arm working) to show.
**Clipping and realism risks.** Cable from behind-right against the right upper arm or the back at the stretch: the 135° stance is what keeps it clear; hand passing the midline into the chest at the finish (hand ≥ 0.25 m in front of the sternum); free hand floating (pin it to the hip).
**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `single-arm-high-to-low-cable-fly` | exit 1.97; end hand below chest | 12.5 kg total | base | right arm works; left hand on hip | — |
| `single-arm-horizontal-cable-fly` | exit 1.22 | 12.5 kg total | base | as above | — |
| `single-arm-low-to-high-cable-fly` | exit 0.65; start elev 45–60 | 10 kg total | base | as above | — |

### Family: standing cable presses (3 exercises; nearest: `horizontal-cable-fly.ts` for the stance and rig; `_dumbbell-press.ts` for the press path)

**Movement.** D-handle(s) at chest height; elbows level with the chest and behind the torso at the start, forearms along the cable; press forward and in to straight elbows; return under control. Trunk still, staggered stance, knees 5–20°.
- **Bilateral (`cable-chest-press`)**: palms down. Start: elev 75–85, plane −25 to −10 (elbows behind the torso), elbow 90–110, `forearm.pron` +70 to +85, wrists straight. End: elev 80–90, plane 80–90, elbow 0–10, hands 0.25–0.40 m apart at lower-chest height.
- **One-arm (`single-arm-cable-chest-press`)**: facing away from the tower, the handle just in front of the working arm, palm "facing downward and inward at an angle" (`forearm.pron` +35 to +55); the opposite leg forward. Same arm angles; the chest square.
- **Press-around (`cable-press-around`)**: side-on, pivoted 45° away from the pulley; elbow flared toward the pulley, forearm level; press across: end elbow 0–15°, plane 115–130 ("the hand finishing in front of the opposite shoulder"), elbow in front of the sternum; free hand on the column if reachable.
**Placement.** Bilateral: crossover centred, pulley line 0.40–0.55 m behind the heels (shorter than the fly: the hands start nearer the body). One-arm: tower directly behind the working shoulder, exit (−0.20, 1.22, −0.55) for the right arm. Press-around: exit at the working side, 45° behind side-on: (−0.75, 1.22, −0.75).
**Engine notes.** `support: { kind: "standing", stance: "staggered" }`. `holdGrasp style: "overhand"` (bilateral) / `"neutral"` with the pron above. `limbAlongForce(body, "elbow_X", "grip_X", force)` for "forearms … aligned with the cables". Loads toward each exit. One-arm and press-around: steady chest yaw = pelvis yaw.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Elbow height | "Your elbows should be level with your chest" → elbow within ±0.08 m of sternum height at the start | catalog |
| Forearm on the cable | "Keep your mostly straight wrists stacked in front of your elbows … forearms … aligned with the cables" → forearm within 15° of the cable line | catalog |
| Lockout | "until your arms are outstretched in front of you with straight elbows" → elbow ≤ 10° | catalog |
| Stretch | "elbows at least slightly behind the torso" → elbow 0.03–0.15 m behind the chest plane | catalog |
| Press-around finish | "elbow finishing in front of the breastbone, … hand … in front of the opposite shoulder" → elbow x within ±0.06 m of the midline; grip past the midline by 0.12–0.25 m | catalog |
| No twist (one-arm) | "Do not let your chest twist toward the cable station" → chest yaw − pelvis yaw ±6° | catalog |

**Muscles.** Pec major primary; triceps, front delts secondary. [Santana 2007]: the standing press is limited by balance near 41% of body weight in force, and the one-arm version recruits the opposite-side obliques strongly; the catalog's one-arm description says the same ("While statically training your obliques").
**Clipping and realism risks.** Cable running into the upper arm or armpit at the start (elbow level with the cable keeps it clear); handles touching at lockout (keep ≥ 0.20 m apart); press-around hand into the chest/opposite shoulder (≥ 0.20 m in front).
**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `cable-chest-press` | crossover, exit 1.22, palms down | 20 kg perSide | base | — | photos show a functional trainer |
| `single-arm-cable-chest-press` | tower behind, palm down-in 45°, left foot forward | 20 kg total | base | right arm; left arm relaxed at the side | — |
| `cable-press-around` | side-on +45°; press across to the opposite shoulder | 15 kg total | base | right arm; left hand relaxed (no column within reach on the tower) | no photos; grip "palm facing in, down, or between": use 45° |

### Family: crossover curls (4 exercises; nearest: `low-pulley-dual-cable-biceps-curl.ts`, `_standing-curl.ts`, `incline-dumbbell-biceps-curl.ts` for the shoulder-extended curl)

**Movement.** Two D-handles, palms up / forward, elbows bend from straight to fully bent with the upper arms still; wrists straight.
- **Crucifix** (standing and seated): arms out to the sides toward the pulleys, the line pulley–shoulder–shoulder–pulley straight ("you should be able to draw a straight line from one pulley through your head to the other pulley"). Start: elev 85–95, plane −5 to +5, twist −60 to −80 (upper arms turned out so the elbows bend in a vertical plane and palms face up), `forearm.pron` −70 to −85, elbow 0–10. End: same upper arm, elbow 120–140 ("hands are about to contact your head"), hands beside the ears 0.08–0.15 m out. A double-biceps pose.
- **Bayesian** (standing and seated): pulleys behind, arms pulled back "about 45 degrees behind your torso" (standing) or as far as the backrest allows (seated). Start: elev 30–45, plane −80 to −95 (arm behind the trunk in the sagittal plane), elbow 0–10, palms forward (`forearm.pron` −75 to −85). End: upper arm unchanged ("elbows remaining behind your torso"), elbow 125–140 ("forearms contact your biceps").
**Placement.**
- Crucifix: crossover centred, exits at shoulder z (machine `pos.z` = −0.21 so the exits' z = 0), exit height "slightly above shoulder height" = 1.55 m. The 3.4 m span is what the catalog asks for ("the two pulleys … further apart than your wingspan").
- Seated crucifix: bench along Z at x = 0, seat centred under the exits' z, backrest 85°; exits "near the height of the top of your head" seated = 1.30–1.35 m.
- Bayesian (standing): `dual-adjustable-pulley` (catalog: "no further apart than your wingspan"), exits at "near hip height" = 0.95 m, pulley line 0.75–0.90 m behind the shoulders, staggered hip-width stance.
- Seated Bayesian: `dual-adjustable-pulley`, exits at "hand height when standing with your arms relaxed by your sides" = 0.75 m; bench at 85°, its back pad's rear face 0.45–0.60 m in front of the exits.
**Engine notes.** Crucifix standing: `support.kind "standing"`, feet near shoulder width (±0.13–0.16 m), `mirrored`. Seated: `kind "seated"`, `passive` trunk with the backrest (seated crucifix: the catalog allows no back support; use the upright backrest). Bayesian standing: `stance: "staggered"`. Loads per hand toward its exit. `steady` the elbow positions (upper arm still). Two-key rep, `LIFT_FIRST` tempo from `_arms.ts`.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Upper arm still | "Keep your upper arms stationary" → elbow travel ≤ 4 cm, shoulder angles span ≤ 8° | catalog |
| Crucifix alignment | "arms … fully aligned with the cables … a straight line from each shoulder through your arm to the cable" → upper arm within 10° of the cable at the start | catalog |
| Crucifix finish | "forearms … contacting your biceps or … close" / "hands … about to contact your head" → elbow ≥ 120°, grip ≥ 0.06 m from the head surface | catalog |
| Bayesian stretch | "arms are angled about 45 degrees behind your torso" → upper arm 35–50° behind the torso line at the start | catalog |
| Bayesian finish | "elbows remaining behind your torso" → elbow ≥ 0.03 m behind the chest's side plane at the end; elbow ≥ 125° | catalog |
| Wrists | "Your wrists should be mostly straight" → `wrist.flex` within ±20° (`checkWristsNeutral`) | catalog |
| Proud chest | "Pull your shoulder blades back together" → `clavicle.prot` −20 to −5 | catalog |

**Muscles.** Biceps (both heads), brachialis, brachioradialis primary. A shoulder-extended curl starts with the long head lengthened and its activity across the range matches the standard curl [Oliveira 2009]; growth from shoulder-extended and shoulder-flexed cable curls was similar [Attarieh 2025]. Crucifix: front and side delts hold the arms abducted against the cable's pull outward-up; expect lateral delts to read high (they hold the arm level) — that is real, not a mismatch, but it may trip `muscle-mismatch`; check the cable line before suspecting the pose.
**Clipping and realism risks.** Crucifix hands into the ears/head at the finish; D-handle frames against the forearms at full bend; seated crucifix: cables pass just over the shoulders, so the exits must sit ≥ 0.15 m above the acromion. Bayesian: the hands pass the hips/buttocks at the start (hands ≥ 0.10 m behind and outside the buttocks); seated Bayesian: elbows behind the torso meet the back pad (pad half-width 0.145 m, elbows at ±0.20–0.25 m: 5–10 cm clear; keep the stretch at 15–30° behind the torso, which the pad sets).
**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `crucifix-curl` | crossover, exits 1.55 at shoulder z, standing | 7.5 kg perSide | `LIFT_FIRST` | — | catalog: a tall lifter may need half-kneeling; 1.78 m reaches with exits at 1.55 |
| `seated-crucifix-curl` | + bench at 85°, exits 1.32 | 7.5 kg perSide | `LIFT_FIRST` | — | — |
| `dual-cable-bayesian-curl` | dual pulley (not crossover), exits 0.95, staggered stance | 7.5 kg perSide | `LIFT_FIRST` | — | group file says crossover; the catalog's pulleys must be ≤ wingspan apart |
| `seated-dual-cable-bayesian-curl` | dual pulley, exits 0.75, bench at 85° in front | 7.5 kg perSide | `LIFT_FIRST` | — | group support says none; the catalog seats the lifter on "a seated exercise bench (or an adjustable bench positioned fully upright)": add `adjustable-bench` |

### Family: cable triceps extensions (3 exercises; nearest: `ez-bar-skull-crusher.ts` (lying), `cable-rope-overhead-triceps-extension.ts` (standing))

**Movement.** Elbow extension with the upper arms held still.
- **Cable skull crusher**: lying on a flat bench, head toward the tower; straight bar, near shoulder-width overhand grip (hands at ±0.20–0.24 m); upper arms vertical (or "angled slightly backward" if the cable brushes the head); bend the elbows to bring the bar just above the forehead, then extend. Start (lockout): elev 85–95 relative to the trunk (arms pointing at the ceiling), plane 90, elbow 0–10, `forearm.pron` +80. End: same upper arm, elbow 110–130, bar 3–8 cm above the forehead.
- **Dual cable triceps press**: facing away from the base, cable balls in the fists; staggered stance, slight forward lean (5–15°); upper arms "approximately parallel to the ground" pointing forward (elev 80–95, plane 80–90), elbows fully bent so the hands are beside the head (elbow 120–140); extend forward to straight (elbow 0–10).
- **Katana**: each hand holds the opposite column's cable ball, cables crossed behind the back; staggered stance, slight forward lean; upper arms "angled out to your sides, upward, and somewhat forward" (elev 120–140, plane 25–45), elbows fully bent (130–145) with the hands close together behind the neck; extend "upward, outward, and mildly forward" to straight elbows.
**Placement.** Skull crusher: tower exit 0.28 m (or 0.45 m, "second-to-lowest"), bench flat, along Z, its head end 0.20–0.30 m from the exit. Triceps press: exits ≈ 1.70 m ("near head height"), the lifter "centered between the pulleys, slightly behind" then two steps forward: shoulders 0.70–0.90 m in front of the exit line. Katana: exits ≈ 1.00 m ("near waist height"), lifter's heels 0.30–0.45 m in front of the exit line.
**Engine notes.** Skull crusher: `support.kind "lying"`, feet planted (`footContact`), `passive` trunk on the pad; a straight bar on one cable: `{ anchor: "grip_L", with: "grip_R", share, grip: "hang", pulley, eye, rest }` and `support.bars`. Triceps press and katana: `prop-cable-ball` in each fist (catalog: "leave the cables without any handle attachments … grasp the ball-shaped stoppers"), `holdGrasp` with a fist round the ball (`style: "neutral"` is closest; check the finger wrap round a 40 mm ball); loads per hand to the exit it comes from (katana: the right hand to `pulley_L`). `limbAlongForce` is wrong here (the forearm should *not* line up with the cable mid-rep); `steady` the elbow positions instead.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Upper arm still | "Essentially all the motion should occur from your forearms hinging at your elbows" → elbow travel ≤ 4 cm, shoulder angles span ≤ 8° | catalog |
| Skull-crusher depth | "Finish lowering the bar just before it reaches your forehead" → bar 2–8 cm from the forehead surface at the bottom | catalog |
| Skull-crusher lockout | "elbows fully straightened as the bar is vertically above you" → elbow ≤ 10°, bar within 0.10 m of over the shoulders | catalog |
| Grip width | "near shoulder-width overhand grip" → 0.9–1.2 × biacromial | catalog |
| Triceps press start | "upper arms approximately parallel to the ground" → 80–100° raised | catalog |
| Katana start | "hands close to each other behind your neck as your elbows are fully bent and raised to head height" → elbows within ±0.08 m of head-centre height, hands ≤ 0.15 m apart | catalog |
| Lockout | "Finish with your elbows fully straightened" → ≤ 10° | catalog |

**Muscles.** Triceps (all three heads) primary. Overhead and lying positions lengthen the long head; [`docs/form/arms.md`] has the triceps sources. Katana and triceps press: expect the front and side delts to read high holding the upper arm up against a cable that pulls it down-back; that is real.
**Clipping and realism risks.** Skull crusher: the cable from the bar to a low exit brushes the head end of the bench and the head. With the shoulders 0.55 m from the exit horizontally and the bar 1.15 m high at lockout, the cable passes the head's top at ≈ 0.45 m height and the bench end at ≈ 0.40 m: it touches the pad (top 0.445). Fix as the catalog says: angle the upper arms 10–15° back toward the tower, or raise the exit to 0.45 m. Bar into the face at the bottom. Katana: the crossed cables run down the back; they must pass behind the scapulae, not through them (shoulders ≥ 0.10 m in front of each cable line), and behind the head (the hands start behind the neck). Triceps press: the hands start beside the ears; the balls must not touch the head.
**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `cable-skull-crusher` | tower exit 0.28–0.45, bench flat, `prop-straight-bar` | 25 kg total | `LOWER_FIRST`-style: start locked out, lower first | — | group says D-handle; catalog uses a straight bar |
| `dual-cable-triceps-press` | dual pulley, exits 1.70, balls | 12.5 kg perSide | base, start bent | — | **catalog says pulleys ≈ shoulder width; the rig is 1.6 m** (see Equipment); group says D-handle, catalog says balls |
| `katana-triceps-extension` | dual pulley, exits 1.00, cables crossed behind the back | 10 kg perSide | base, start bent | — | group says D-handle; catalog says balls |

### Family: seated cable wrist curl and extension (2 exercises; nearest: none (`_arms.ts` for checks))

**Movement.** Seated on the end of a flat bench facing the tower, leaning forward at the hips, forearms resting along the thighs with the wrists "slightly in front of your knees"; straight bar from the lowest exit; only the wrists move.
- **Curl**: underhand (`forearm.pron` −75 to −85). Start: wrist extended, "palms … facing forward" (`wrist.flex` −50 to −65). End: wrist flexed, "palms … angled back toward you" (`wrist.flex` +55 to +70). Mid-rep "palms … facing straight up" at 0.
- **Extension**: overhand (`forearm.pron` +75 to +85). Start: wrist flexed, "palms directed at an angle down and back toward you" (+45 to +60). End: extended, "palms … angled forward" (−45 to −60).
Posture: `hip.flex` 100–115 (trunk 15–30° forward), `knee.flex` 85–95, feet flat ≈ 0.15 m apart; `elbow.flex` 70–90; `shoulder.elev` 15–30, plane 90.
**Placement.** Bench flat, along Z, the lifter on its end nearest the tower, facing the tower (as the photos: the bench runs away from the tower behind him). Knees ≈ 0.30–0.40 m from the exit horizontally, so the cable runs down and toward the tower at 35–55° below horizontal from a bar ≈ 0.50 m high.
**Engine notes.** `support.kind "seated"` on the seat anchor; forearm-on-thigh: no lean/contact type exists for a forearm resting on a thigh. Use `support.passive` for the shoulders and elbows (the thighs carry the forearms) and `required` contacts measuring `forearmMid_X` to the thigh's top surface (gap ≤ 1.5 cm). Straight bar, single cable: the bar load form above with both hands in `support.bars`; hands at ±0.12–0.16 m (near shoulder width is too wide for forearms on the thighs; the photo shows hands at about thigh width). Two-key rep; small range so check `too-fast` at the wrist.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Forearms rest on the thighs | "keeping your forearms resting on your thighs" → `forearmMid` within 1.5 cm of the thigh surface every frame | catalog |
| Only the wrists move | "All motion should come from your wrists" → elbow span ≤ 4°, shoulder span ≤ 4° | catalog |
| Wrists past the knees | "wrists situated slightly in front of your knees" → wrist 0.03–0.10 m ahead of the kneecap | catalog |
| Bar clear of the legs | "the bar should not be contacting your legs" → bar ≥ 2 cm from the shins/knees every frame | catalog |
| Range | curl −55 → +60; extension +50 → −50 (`wrist.flex`) | catalog palms cues |

**Muscles.** Curl: wrist and finger flexors. Extension: wrist and finger extensors. No study; the engine's forearm groups should be the only ones well above rest. The extension is markedly weaker (wrist extensors ≈ 55–60% of flexor strength, unsourced).
**Clipping and realism risks.** Bar against the knees/shins at the bottom of the curl (the catalog's "scoot your forearms forward"); fingers round the bar at full wrist extension (the bar rolls toward the fingertips in real life; keep `wrist.flex` ≥ −65); cable against the shins (it runs down between the legs toward the tower; feet ≥ 0.12 m apart).
**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `seated-cable-wrist-curl` | underhand, flex −55 → +60 | 20 kg total | base | — | group says D-handle; catalog says straight bar |
| `seated-cable-wrist-extension` | overhand, +50 → −50 | 10 kg total | base | — | as above; no photos |

### Family: cable rear-delt flies (4 exercises; nearest: `overhand-grip-cable-rear-delt-fly.ts`)

**Movement.** Upright torso, arms crossed in front (each hand on the opposite side's cable), elbows slightly bent and fixed; the arms sweep out and back to a T (horizontal) or out, down and back (45°).
- **Neutral grip (horizontal)**: exits "approximately level with your shoulders or slightly above" = 1.45–1.55 m. Start: elev 85–95, plane 110–125 (crossed, hands past the midline), `forearm.pron` 0 (palms toward the stacks). End: elev 85–95, plane −10 to +5 ("until they form a 'T-shape'"), elbow 10–25 throughout.
- **45°**: exits "a little higher than your head" = 1.95 m. Start: elev 105–120 (hands above shoulder height), plane 110–125. End: elev 55–75, plane −15 to 0 ("elbows … slightly behind your shoulders or at least horizontally level"), an even mix of out and down ("roughly even balance between sweeping horizontally outward and vertically downward").
- One-arm variants: the same arm path for the arm opposite the tower; the lifter stands side-on with the non-working shoulder toward the tower and a step back; the working arm reaches across the body.
**Placement.** Bilateral: crossover centred, the lifter "with your arms crossed in front of your torso … as the pulleys are situated a little in front of you": pulley line 0.30–0.60 m in front of the shoulders (the existing spec uses the machine 0.9 m ahead). One-arm: tower on the non-working side, exit at (+0.45 to +0.60, h, +0.35 to +0.50) for a right-arm set (tower front-left).
**Engine notes.** `support.kind "standing"`, feet near hip width. Grip: the catalog allows the bare cable ball ("grasp the ball at the end of the cable … or the D-handle"); D-handle `style: "neutral"` for the neutral variant, palm down for the bare ball. Loads per hand toward the opposite exit. 45° single-arm: the free hand "grasp[s] the cable station's beam" (column handle, see Equipment). Two-key, start crossed. `asymmetric` warnings on the bilateral X start are expected (one arm over the other).
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Elbows | "slightly bent elbows throughout" → 5–25°, span ≤ 10° | catalog |
| Crossed start | "arms should resemble an 'X-shape'" → each grip past the midline by ≥ 0.08 m | catalog |
| T finish (neutral, single-arm) | "form a 'T-shape' with your torso" → upper arm 80–100° raised, within ±12° of the frontal plane | catalog |
| 45° finish | "elbows … slightly behind your shoulders or at least horizontally level" → elbow 0–0.10 m behind the shoulder; upper arm 55–75° raised | catalog |
| Torso still | "Keep your torso upright with your chest up" → tilt ≤ 6°, twist ±6° | catalog |

**Muscles.** Posterior deltoid primary; traps, rhomboids, infraspinatus, teres minor, and (45°) lats and teres major secondary. The neutral grip works the posterior deltoid slightly more than overhand [Schoenfeld 2013]; the 45° line adds shoulder extension, which is why the catalog lists the lats.
**Clipping and realism risks.** Forearms colliding in the X (one arm 4–6 cm above the other); cables crossing in front of the face in the 45° start (exits above the head: the cables must pass in front of the forehead by ≥ 0.10 m); single-arm: the working arm across the chest presses into it (hand ≥ 0.20 m in front of the opposite shoulder).
**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `neutral-grip-cable-rear-delt-fly` | exits 1.50, D-handles, palms to stacks | 5 kg perSide | base | — | — |
| `45-deg-cable-rear-delt-fly` | exits 1.95; finish down and back | 5 kg perSide | base | — | balls or D-handles; use balls (no handle) to show the difference from the neutral variant |
| `single-arm-45-deg-cable-rear-delt-fly` | tower exit 1.95 front-left; free hand on the column | 7.5 kg total | base | right arm; left hand on the column | needs the column handle |
| `single-arm-cable-rear-delt-fly` | tower exit 1.45 front-left; D-handle, palm toward the pulley | 7.5 kg total | base | right arm; left hand relaxed (column optional) | — |

### Family: cable lateral and Y raises (3 exercises; nearest: `standing-dumbbell-lateral-raise.ts`, `cable-front-raise.ts`)

**Movement.** Straight or slightly bent elbows; the arms rise out to the sides in the scapular plane from the lowest exits.
- **Dual cable lateral raise**: cables crossed in front (each hand on the opposite column's handle), hands start "just in front of your thighs", palms facing; slight hip hinge (10–20°), elbows 10–20°, held. End "upper arms … slightly below parallel": elev 75–85, plane 15–30.
- **Behind-the-back Y-raise** (D-handles) and **cuffed Y-raise** (wrist cuffs): back to the stacks, cables crossing behind the back to the opposite hands, "shoulders … mildly in front of the pulleys"; staggered stance, lead knee slightly bent; elbows straight. Start: arms at the sides, wrists "slightly behind your shoulders … near your buttocks" (elev 5–15, plane −30 to −10). End: "wrists near shoulder height as your arms are angled outward and slightly forward" (elev 80–95, plane 20–40).
**Placement.** `dual-adjustable-pulley` (1.6 m), exits 0.28. Lateral raise: the lifter centred on the column line (z = exit z ± 0.10). Y-raises: shoulders 0.15–0.30 m in front of the exit line, facing away (+Z with the machine behind).
**Engine notes.** `support.kind "standing"` (Y-raises `stance: "staggered"`). Loads per hand toward the opposite exit. Cuffed: needs `wristCuff_L/R` (Equipment); hands `relaxed`. `mirrored` (arms). Two-key.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Lateral raise top | "upper arms are slightly below parallel with the ground" → 75–88° raised | catalog |
| Lateral raise hinge | "Slightly lean forward by hinging at your hips … Maintain this position" → 8–20°, span ≤ 5° | catalog |
| Y-raise top | "wrists near shoulder height … arms … angled outward and slightly forward" → grip within ±0.10 m of shoulder height, 15–40° forward of the frontal plane | catalog |
| Y-raise bottom | "finish with your wrists near your buttocks" → grip ≤ 0.10 m behind the gluteal surface | catalog |
| Elbows (Y) | "keep your elbows straight" → ≤ 10° | catalog |
| Scapular plane | raises 15–30° forward of the frontal plane recruit the lateral delt best | [Coratella 2020] |

**Muscles.** Lateral delt, supraspinatus primary; front delt (primary for the Y-raises), upper traps secondary [Coratella 2020].
**Clipping and realism risks.** Lateral raise: the crossed cables run across the front of the thighs and pelvis at the bottom (hands ≥ 0.08 m in front of the thighs). Y-raises: the cables cross behind the buttocks and thighs: each must clear the opposite buttock by ≥ 0.05 m at the bottom, which is why the shoulders sit in front of the pulleys; the cuffed version's cuff must not clip the hand.
**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `dual-cable-lateral-raise` | dual pulley, crossed in front, D-handles | 5 kg perSide | base | — | group says crossover; photos show a functional trainer |
| `behind-the-back-cable-y-raise` | crossed behind, D-handles | 5 kg perSide | base | — | — |
| `behind-the-back-cable-cuffed-y-raise` | as above with wrist cuffs, open hands | 5 kg perSide | base | — | needs `wristCuff` anchors |

### Family: 90/90 shoulder rotation (2 exercises; nearest: `cable-shoulder-external-rotation-with-arm-at-side.ts`)

**Movement.** Upper arm held out to the side, level (elev 85–95, plane 0 to +15), elbow 85–95 throughout; the forearm turns about the upper arm like a clock hand.
- **External rotation**: facing the tower, a step back, the working shoulder in line with the cable. Start: forearm level pointing forward, palm down (`shoulder.twist` −5 to +10). End: "forearm near a vertical position" (twist −75 to −90).
- **Internal rotation**: facing away, a step forward. Start: forearm near vertical, palm forward (twist −75 to −90). End: forearm level, pointing forward (twist −5 to +10).
**Placement.** ER: exit "near the height of your waist" = 1.00 m, at (−0.20, 1.00, +0.75) for the right arm (in front, under the elbow line). IR: exit "near the top of your head" = 1.75 m, at (−0.20, 1.75, −0.65) (behind, above).
**Engine notes.** `support.kind "standing"`, feet hip width. One D-handle, `style: "overhand"` (palm down at the forward-pointing start). Load toward the exit. `steady` the elbow's position (≤ 3 cm travel). The free arm relaxed at the side. Twist −90 is 10° inside the engine's −100 limit: QA will warn if the end key sits within 3°; aim for −80.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Upper arm out and level | "raise your upper arm approximately 90 degrees out to your side (so that it is parallel to the ground) … Maintain this position" → 80–100° raised, within ±15° of the frontal plane, span ≤ 6° | catalog |
| Elbow 90 | "bending your elbow to approximately 90 degrees" → 80–100° | catalog |
| Elbow fixed | "your elbow is the center about which rotation occurs without any side-to-side motion" → ≤ 3 cm travel | catalog |
| ER end | "finish … with your forearm near a vertical position" → forearm within 20° of vertical | catalog |
| IR end | "until your forearm is situated parallel to the ground" → within 15° of level | catalog |

**Muscles.** ER: infraspinatus, teres minor primary; posterior deltoid joins at 90° abduction [Reinold 2004]; every cuff muscle > 20% MVIC [Myers 2005]. IR: subscapularis primary, upper portion more at 90° abduction; pec major, lats, front delt secondary [Decker 2003]. The side delt must read high (it holds the arm up): expect it, but it shouldn't exceed the rotator.
**Clipping and realism risks.** Cable against the forearm or the head: in ER the cable from in front runs to the hand; at the vertical end it passes in front of the face by ≈ 0.3 m (fine). IR: the cable from behind-high passes beside the head at the start (hand beside the head, cable ≥ 0.10 m from it).
**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `cable-shoulder-external-rotation-with-arm-elevated` | exit 1.00 in front; level → vertical | 5 kg total | base | right arm; left relaxed | — |
| `cable-shoulder-internal-rotation-with-arm-elevated` | exit 1.75 behind; vertical → level | 10 kg total | base | right arm; left relaxed | catalog says "if [no tension] take another step backward" while facing away: means away from the tower (forward) |

### Family: face pulls and the rope high row (5 exercises; nearest: `cable-face-pull.ts`, `low-pulley-cable-face-pull.ts`)

**Movement.** From arms straight toward the pulley, pull the hands toward the face, elbows flaring out to a T, shoulder blades together; face pulls finish with the hands at or above the elbows (external rotation, a double-biceps shape), the high row with the hands in front of the shoulders.
- **High pulley face pull**: exit "above head height" = 1.94 m; long rope (or two ropes). Start: elev 110–125, plane 85–90, elbows 0–10. End: elev 85–95 ("upper arms … approximately parallel"), plane −10 to +5, elbow 85–100 ("about 90 degrees"), hands above the elbows (twist −60 to −80), rope toward the eyes (1.60–1.70 m).
- **Seated face pull** (on the floor, feet against the tower base): exit 0.28 m. Seated upright: `root.pitch` 0 to −5, `hip.flex` 85–95, `knee.flex` 10–35 ("straighten your knees to scoot back"). End: rope "close to your face at approximately eye level" (seated eye height ≈ 0.80 m), elbow "mildly greater than 90" (95–110), upper arms level, T.
- **Lying pause face pull** (supine on the floor, feet toward the tower): exit 0.90–1.10 m ("allows you to just reach the rope when you are sitting on the ground"). Start: arms up toward the pulley (shoulder flexion 55–80 relative to the trunk, toward the feet), elbows straight. End: upper arms on the floor in a T (elev 85–95 relative to the trunk, plane 0), elbows ≈ 90, hands on the floor behind the elbows (twist −70 to −90). **2 s pause at the bottom.**
- **Single-arm face pull**: D-handle, exit "approximately level with your elbows" = 1.05 m; palm down; end "upper arm … in line with your torso and approximately parallel with the ground while your palm is facing forward" (elev 85–95, plane −5 to +5, elbow 80–100, twist −70 to −85).
- **Rope high row**: exit "near chest height" = 1.30 m; palms down. End: "elbows … pointing straight out to your sides as your upper arms are approximately parallel", "hands should remain in front of your shoulders rather than above": elev 85–95, plane −10 to +5, elbow 95–115, twist −10 to +15 (forearms near level, pointing forward).
**Placement.** Standing: facing the tower, heels 0.95–1.15 m from the exit's floor projection (arms straight to the rope at the start). Seated floor: heels against the tower base front (z ≈ −0.40 local), hips ≈ 0.95 m back. Lying: feet 0.30–0.50 m from the base, the shoulders ≈ 1.45 m from the exit's floor point.
**Engine notes.** Rope: `cableRope` (as the existing face pulls); the long rope ("two standard rope attachments") lets the hands finish over the elbows. Standing: `support.kind "standing"`, near hip width or slight stagger. Seated floor: `support.kind "planted"` with rest contacts `pelvisBottom` (and both `heel_X`) at y = 0, `passive` none (the trunk holds itself upright: sitting on the floor with the legs out is active for the hip flexors and spine). Lying: `support.kind "lying"` on the floor or `"planted"` with rest contacts `upperBack`, `sacrum`, `occiput` at y = 0, knees bent, feet flat; `passive` lumbar/thoracic; required contacts the elbows (`elbowTip`) on the floor at the end. Pause: `tempo { …, bottom: 2.0 }` at the pulled position. Single-arm: one D-handle, `style: "overhand"`.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| T finish | "elbows … pointing straight out to your sides, … upper arms … approximately parallel with the ground … 'T-shape'" → 80–100° raised, within ±12° of the frontal plane | catalog; [NSCA face pull, in `shoulders-core.md`] |
| Face-pull hands | "hands vertically above your elbows with your elbows bent by about 90 degrees" (long rope) → grip 0.20–0.35 m above the elbow; elbow 80–100° | catalog |
| Rope height | high face pull "toward your eyes"; seated "approximately eye level" → rope hub within ±0.08 m of eye height | catalog |
| High-row hands | "hands should remain in front of your shoulders rather than above" → grip ≤ 0.05 m above shoulder height and ≥ 0.15 m in front | catalog |
| Blades | "shoulder blades fully pulled back together" → `clavicle.prot` −20 to −10 at the end; ≥ 0 at the start | catalog |
| Lying pause | "Pause in the bottom position … about two seconds" with "arms on the ground" → elbows within 2 cm of the floor for ≥ 1.8 s | catalog |
| Seated line | "a diagonal motion that involves more horizontal motion than vertical" → hand path ≥ 1.5× as long horizontally as vertically | catalog |

**Muscles.** Infraspinatus, teres minor primary; rear delts, upper traps secondary (face pulls). High row: rear delts, upper back primary. [Reinold 2004]: posterior deltoid and infraspinatus peak in horizontal abduction with external rotation, the face pull's finish.
**Clipping and realism risks.** Rope hub into the face (keep 0.05–0.10 m in front of the nose at the end); rope ends against the ears; lying: hands and rope ends into the floor (the hands rest *on* it, not through), the rope strands across the face as they come down; seated: the cable from the low exit runs between the legs to the hands: knees ≥ 0.15 m apart, or the cable passes over the thighs: knees bent 20–35° so it clears.
**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `high-pulley-cable-face-pull` | exit 1.94; long rope | 12.5 kg total | base | — | no photos |
| `seated-cable-face-pull` | on the floor, feet on the tower base; exit 0.28 | 12.5 kg total | base | — | group support "Chair"; the catalog sits on the ground |
| `lying-pause-cable-face-pull` | supine on the floor, feet toward the tower; exit 1.00 | 10 kg total | 2 s pause at the pulled position | — | no `lying`-on-floor spec yet |
| `single-arm-cable-face-pull` | D-handle; exit 1.05 | 7.5 kg total | base | right arm; left relaxed | group says rope; catalog D-handle |
| `cable-rope-high-row` | exit 1.30; hands in front of the shoulders | 20 kg total | `PULL_TEMPO` | — | — |

### Family: standing single-arm cable rows (2 exercises; nearest: `_rows.ts`, `neutral-grip-cable-row.ts`)

**Movement.** Facing the tower, the working shoulder in line with the cable, a mild hip and knee bend ("sitting your buttocks somewhat backward": `hip.flex` 15–30, `knee.flex` 10–25), feet ≈ shoulder width; neutral grip. Start: arm straight along the cable, shoulder blade drawn forward (`clavicle.prot` +10 to +20). End: elbow by the side, "level with your torso or slightly behind" (0–0.08 m behind), elbow tucked (flare 0–30°), forearm along the cable, blade back (prot −15 to −5). Trunk square ("center of your breastbone … facing the same way as the center of your hips").
- **Standing row**: exit "near shoulder height" = 1.45 m. Start elev 85–95, plane 85–90. End elev 15–30, plane −70 to −90, elbow 95–110.
- **High-to-low row**: exit "above the height of your shoulders" = 1.94 m (or 1.70). Start elev 125–140, plane 85–90. End elev 10–25, plane −60 to −90, elbow 100–120.
**Placement.** Exit at (−0.20, h, z) for the right arm, z = 0.95–1.15 m in front of the shoulders (arm straight plus a little cable).
**Engine notes.** `support.kind "standing"`, `legsAlike` (stance symmetric, one arm). One D-handle `style: "neutral"`; load toward the exit; `limbAlongForce` for the forearm. Steady trunk twist 0 ± 5. `PULL_TEMPO`.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Elbow tucked | "keep your elbow tucked near your side" → flare 0–30° | catalog; [Gill, SBS] |
| End | "elbow being level with your torso or slightly behind" → 0–0.08 m behind the chest's side plane | catalog |
| Forearm on the cable | "Keep your forearm mostly aligned with the cable" → within 15° | catalog |
| No twist | "breastbone faces the same direction throughout" → chest yaw − pelvis yaw ±6° | catalog |
| Stretch | "let the cable's resistance pull your shoulder blade beyond its resting position" → `clavicle.prot` ≥ +8 at the start | catalog |

**Muscles.** Lats, teres major, rear delt, traps, rhomboids primary; biceps, forearms secondary. A tucked elbow is mostly shoulder extension (lats, teres major) [Gill, SBS]. Expect the trunk rotators on the opposite side to work ("The cable will impart a rotational force to your trunk").
**Clipping and realism risks.** Handle into the ribs/side at the end (grip ≥ 0.05 m in front of the torso surface); elbow behind the torso passing into the back plane.
**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `standing-single-arm-cable-row` | exit 1.45; level pull | 25 kg total | `PULL_TEMPO` | right arm; left relaxed at the side | — |
| `single-arm-high-to-low-cable-row` | exit 1.94; pull down and back | 25 kg total | `PULL_TEMPO` | right arm; left relaxed | grip free (catalog: neutral feels most natural): neutral |

### Family: single-arm kneeling and prone cable pulls (4 exercises; nearest: `_pulldown.ts` for the arm, `kneeling-cable-crunch.ts` for kneeling contacts)

**Movement.** One D-handle, one arm pulls the elbow down to the side from overhead or across; the trunk stays square.
- **Half-kneeling single-arm lat pulldown**: exit 1.94; half-kneeling with the working side's knee down; elbow in front ("the bony prominence on the back of your elbow should be pointing predominantly forward"). Start: elev 160–175, plane 70–90, elbow 0–10, neutral grip. End: elev 10–25, plane 40–80 (upper arm in front of the body, elbow by the ribs, "level with your torso or slightly behind"), elbow 120–135, handle at the side of the upper chest.
- **Single-arm lat pull-in**: as above but the arm out to the side: start "half of a 'Y-shape'": elev 145–160, plane −5 to +15, palm forward. End: elbow "fairly close to the side of your torso", elev 10–25, plane −5 to +10, elbow 120–135.
- **Cross-body lat pull-around**: exit "near shoulder height or slightly higher" = 1.50 m, the non-working side toward the tower; half-kneeling on the knee *away* from the pulley (the working side's knee down, the near knee up in front); the free hand braced on the front thigh. Start: arm "fully across your body", elev 95–110, plane 115–135, elbow 10–25, palm back. End: "elbow bent by your side, as the handle is in front of your torso": elev 10–25, plane −10 to +10, elbow 95–110.
- **Moto cable row** (prone): exit 0.28; lying face down, the working shoulder in line with the pulley; the working-side knee bent out to the side ("inner thigh is facing the ground": hip.abd 35–45, hip.flex 50–80, knee 80–100, hip.rot external 20–35); the other forearm propped on the floor (elbow 80–95, shoulder flexed 60–80), chest lifted 0.15–0.25 m. Start: arm straight forward toward the pulley (overhead relative to the trunk: elev 160–175, plane 80–90). End: "upper arm ending directly by your side": elev 5–20, elbow 80–110.
Half-kneeling posture (down side D, up side U): D `hip.flex` −5 to +10, D `knee.flex` 85–95, D ankle plantarflexed with toes tucked (ankle.dorsi +15 to +25, toes extended 40–50); U `hip.flex` 80–95, U `knee.flex` 85–100, U foot flat 0.40–0.50 m ahead of the down knee; trunk upright (tilt ≤ 8°), pelvis level.
**Placement.** Pulldowns: exit at (∓0.20, 1.94, +0.45 to +0.60) from the kneeling hips, i.e. the working shoulder under and slightly behind the pulley line so the cable hangs a few degrees off vertical. Pull-around: exit at (+0.70 to +0.90, 1.50, +0.20) for a right arm (tower to the lifter's left). Moto: exit on the line of the right shoulder, 0.30–0.40 m beyond the outstretched hand.
**Engine notes.** Half-kneeling: `support.kind "planted"`, contacts `{ kind: "rest", anchors: ["kneeFront_D"] }`, `footContact(D)` on the toes (`forefoot`, `toe`), `footContact(U)` flat; `required` the down knee and the front sole. Pull-around free hand: `palmFlat` on `thighFront_U` within 2 cm. Moto: `support.kind "planted"` with rest contacts `elbowTip_L` and `forearmMid_L` (the propped forearm), `pelvisFront`, `thighFront_L`, `kneeFront_L`, `thighInner_R` and `kneeFront_R`'s inner side (frog leg) at y = 0; no body anchor sits on the medial knee: use `thighInner_R` alone if a knee-inner anchor is missing. One load toward the exit; `limbAlongForce` the forearm. `PULL_TEMPO`.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Elbow in front (lat pulldown) | "elbow … pointing predominantly forward as your upper arm is situated in front of your body" → plane 40–90 at the end | catalog |
| Elbow out (pull-in) | "pointing predominantly out to your side … half of a 'T-shape'" mid-pull → plane −10 to +15 | catalog |
| Pull-around stretch | "elbow in front of your breastbone or slightly further across your body" → elbow past the midline by 0–0.10 m at the start | catalog |
| Forearm on the cable | "Keep your forearm aligned in the same direction as the cable" → within 15° | catalog |
| Square trunk | "keep the center of your breastbone facing the same way as the center of your hips" → twist ±6° | catalog |
| Half-kneeling upright | "Maintain an upright torso position" → tilt ≤ 8° | catalog |
| Moto end | "upper arm ending directly by your side" → upper arm within 20° of the trunk's long axis | catalog |
| Scapula down (pulldowns) | "pull your shoulder blade down away from your ear" → `clavicle.elev` ≤ +5 at the end | catalog |

**Muscles.** Lats, teres major (and biceps, listed primary for the two pulldowns and moto); rear delts, upper back secondary. A tucked elbow (lat pulldown, moto) is mostly shoulder extension; the elbow-out pull-in is shoulder adduction, also lats [`docs/form/pulls.md`].
**Clipping and realism risks.** Handle into the head at the top (the cable hangs beside the head: exit offset ∓0.20 m); half-kneeling: the down knee and toes through the floor; the front thigh vs the elbow at the end of the pull-around (elbow ≥ 0.05 m above the thigh); moto: the face and chest into the floor, the propped elbow placement, the working knee's thigh flat on the floor without sinking.
**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `half-kneeling-single-arm-cable-lat-pulldown` | exit 1.94; elbow in front; right knee down | 25 kg total | `PULL_TEMPO` | right arm; left hand on the left thigh or relaxed | group says lat bar; catalog uses a D-handle |
| `single-arm-cable-lat-pull-in` | exit 1.94; elbow out in the frontal plane; palm forward | 20 kg total | `PULL_TEMPO` | right arm | group says lat bar; catalog D-handle |
| `cross-body-cable-lat-pull-around` | exit 1.50 to the left; pull across → side; right knee down; left hand on the left thigh | 20 kg total | `PULL_TEMPO` | right arm; left palm braced on the front thigh | group says lat bar; catalog D-handle |
| `moto-cable-row` | prone on the floor, exit 0.28; frog right leg; left forearm propped | 20 kg total | `PULL_TEMPO` | right arm; left forearm on the floor | no floor-prone spec; biggest contact set in the group |

### Family: straight-arm lat work (2 exercises; nearest: `_straight-arm-pulldown.ts`, `cable-bar-straight-arm-lat-pulldown.ts`)

**Movement.** Elbows straight (0–10°), the arm(s) sweep down from overhead to beside the thighs about the shoulder.
- **Kneeling straight-arm pulldown**: kneeling on both knees facing the tower, exit 1.94, straight bar, shoulder-width overhand (0.9–1.1× biacromial). Hips back and the torso "moderately" inclined so arms, shoulders and hips form a line with the cable: `hip.flex` 30–50 (with `knee.flex` 90–100), `root.pitch` 25–40, back flat. Start: shoulder flexion 160–175 relative to the trunk (elev 160–175, plane 90). End: "hands are right by your thighs": elev 5–20, plane 90 (hands at the thigh's front, 0.05–0.10 m off it).
- **Cable shoulder adduction** (no catalog instructions; alternative names "Cable Rope Straight Arm Sideways Lat Pulldown", "Straight Arm Single Arm Cable Shoulder Adduction"): standing side-on to the tower, the working (near) arm raised out to the side, elbow straight, pulled down in the frontal plane to the side of the thigh. Start: elev 140–160, plane −5 to +10. End: elev 5–15, plane 0–10. Trunk upright, no side bend. Exit 1.94 at (−0.70 to −0.90, 1.94, 0) for the right arm. This is derived from the catalog's names and the frontal-plane straight-arm pulldown in coaching sources (https://www.puregym.com/exercises/back/lat-exercises/single-arm-lat-pulldown/ ); no authoritative description of this exact exercise was found.
**Engine notes.** Kneeling: `support.kind "planted"`, contacts both `kneeFront` and toes (as `kneeling-cable-crunch.ts`). Straight bar on one cable with `support.bars`. Shoulder adduction: `support.kind "standing"`, one D-handle `style: "neutral"` (palm toward the body at the bottom), `legsAlike`; the catalog lists "rope" in the alternative name: one rope end in the hand is also fine.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Elbows straight | "While keeping your elbows straightened" → ≤ 10° | catalog |
| Kneeling line | "draw a mostly straight line from your arms through your shoulders to your hips" → at the start, upper arm within 15° of the shoulder–hip line | catalog |
| Kneeling finish | "until your hands are right by your thighs" → grip ≤ 0.12 m from the thigh surface | catalog |
| Torso still | "the rest of your body should be stationary" → hip and spine spans ≤ 5° | catalog |
| Adduction plane | arm within ±15° of the frontal plane; trunk side bend ≤ 6° | name-derived (no catalog text) |

**Muscles.** Lats, teres major primary; chest and rear delts (kneeling) secondary. The straight-arm pulldown works the lats and the triceps long head [Muyor 2022]; expect the long head to read moderately high.
**Clipping and realism risks.** Kneeling: the bar into the head at the top (head goes through the arms; the bar passes 0.10–0.20 m in front of the forehead); the bar into the thighs at the end. Adduction: the hand into the thigh at the bottom (stop 0.05–0.10 m outside it).
**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `kneeling-cable-straight-arm-lat-pulldown` | kneeling, straight bar, exit 1.94 | 25 kg total | `PULL_TEMPO` | — | catalog allows rope/bar/EZ; use the straight bar (group prop) |
| `cable-shoulder-adduction` | standing side-on, one arm, frontal plane | 10 kg total | `PULL_TEMPO` | right arm; left relaxed | **no catalog instructions**; depiction is name-derived |

### Family: trunk anti-rotation and chops (5 exercises; nearest: none (stance from `cable-shoulder-external-rotation-with-arm-at-side.ts`))

**Movement.** Side-on to the tower; the arms connect the cable to the trunk.
- **Pallof press** (standing): exit "approximately chest height" = 1.25–1.30 m; feet ≈ shoulder width (±0.18–0.22 m), hips and knees slightly bent (`hip.flex` 10–20, `knee.flex` 10–20); the handle at the sternum with the upper arms by the sides (start: elev 10–25, plane 90, elbow 110–130); press straight forward to straight elbows, arms "close to parallel to the ground" (end: elev 80–95, plane 85–90, elbow 0–10). The chest never turns: `thoracic.twist`, `lumbar.twist` 0 ± 3 every frame. The cable is at 90° to the chest's forward axis.
- **Half-kneeling Pallof press**: exit "the height of your chest when you are in a half-kneeling position … near hip height when standing" = 0.95 m; the knee nearer the station down; otherwise as standing.
- **Horizontal chop**: exit chest height 1.25; standing as the Pallof; arms pressed out straight and kept in front of the chest; the chest rotates toward the station then away, pelvis still. Start (toward): `thoracic.twist` −30 to −35 and `lumbar.twist` −8 to −10 toward the tower (≈ −40 to −45 total); end (away): the same magnitude the other way. The engine caps trunk twist at 35° + 10° = 45°; real thoracolumbar rotation is about 40–50° each way, so set the end keys at 85–90% of the cap and expect a `joint-at-limit` warning if they sit on it.
- **High-to-low chop** (half-kneeling): exit "near head height" = 1.70 m; rope (or interlocked D-handle), hands shoulder width, palms down, elbows straight. Start: chest turned "diagonally up and toward the cable station": twist toward the tower 35–45 total, `thoracic.flex` −5 to −10 (slight extension), hands up near the tower side at 1.20–1.40 m. End: turned "diagonally down and away": twist 35–45 total the other way, `lumbar.flex` + `thoracic.flex` 10–20 (slight flexion), hands beside the far hip at 0.50–0.70 m.
- **Low-to-high chop** (half-kneeling): exit 0.28; the reverse: start low toward the station (hands beside the near hip, 0.40–0.55 m), end up and away (hands above the far shoulder, 1.20–1.40 m), slight extension at the end.
Half-kneeling posture: as the kneeling-pull family; for the Pallof and chops the knee *nearer the station* is down ("stepping back with your leg closer to the cable").
**Placement.** Pallof/horizontal chop: exit at (−0.95 to −1.10, h, +0.20) for a tower on the right; the handle starts 0.15–0.20 m in front of the sternum, the cable perpendicular to the chest's forward axis ("form a 90-degree angle between the cable and an imaginary laser beam shooting straight forward from the center of your chest"). Chops: exit at (−1.20 to −1.40, h, 0) so the cable keeps tension at the near end.
**Engine notes.** Standing: `support.kind "standing"`, `legsAlike`. Half-kneeling: `planted` contacts as above. Grip: interlocked D-handle or a one-side rope (see Equipment). Load toward the exit on the gripping hand (`support.bars` on both). Pallof: a two-key rep (press, return) with a `steady` chest yaw; the "anti-rotation" shows as oblique activity at every frame. Chops: two-key, the arms locked to the chest (`steady` the hands' position in the chest frame: "If the middle of the rope no longer remains directly in front of your chest's imaginary laser beam, you are moving your arms through shoulder motion"), the pelvis yaw fixed.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Cable square to the chest (Pallof) | "a 90-degree angle between the cable and … the center of your chest" → 80–100° at the start | catalog |
| No rotation (Pallof) | "The center of your chest should be facing the same direction throughout" → chest yaw span ≤ 4° | catalog |
| Pallof lockout | "elbows fully straightened as your arms are outstretched … close to parallel to the ground" → elbow ≤ 10°, upper arm 75–100° raised | catalog |
| Pallof return | "handle directly in front of your chest as your upper arms are right by your sides" → grip within 0.20 m of the sternum, upper arm ≤ 25° raised | catalog |
| Belt buckle still (chops) | "Keep your imaginary belt buckle pointing straight ahead" → pelvis yaw span ≤ 5° | catalog |
| Hands on the chest line (chops) | "keep that laser beam pointing toward the middle of the rope" → grip midpoint within 10° of the chest's forward axis every frame | catalog |
| Elbows straight (chops) | "Keep … your elbows straightened throughout" → ≤ 12° | catalog |
| Rotation range | "through the full range of motion that your spinal mobility comfortably permits" → total trunk twist 35–45° each side (engine cap 45°) | catalog; engine limits |
| Back neutral | "your back and neck should be near a neutral position" → lumbar/thoracic flex within ±10° (chops allow their 10–20° diagonal) | catalog |

**Muscles.** Internal and external obliques primary; chest (Pallof) secondary; rotatores (chops). Only a 4-subject pilot measured the Pallof press (oblique activity differs between anti-rotation and rotation versions: https://digitalcommons.wku.edu/ijesab/vol8/iss9/12 ). Expect the oblique on the side away from the tower to lead the Pallof (it resists the turn toward the cable) and both obliques to swap through a chop.
**Clipping and realism risks.** Hands into the chest at the Pallof return (grip ≥ 0.10 m off the sternum); the cable across the near arm at the chop's near end (the arms are in front of the chest; the cable comes from the side: keep the near hand ≥ 0.10 m in front of the near shoulder); half-kneeling chops: the rope/handle into the up knee at the low end (hands ≥ 0.10 m outside it), and the cable from the low exit across the down thigh.
**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `cable-pallof-press` | standing, exit 1.28 | 15 kg total | base, 0.4 s at lockout | asymmetrical: tower on the right; both hands on the handle | interlocked grip needs the two-hand depiction |
| `half-kneeling-cable-pallof-press` | half-kneeling, right knee down, exit 0.95 | 12.5 kg total | as above | as above | no photos |
| `horizontal-cable-chop` | standing, exit 1.25, arms out, twist ±40 | 15 kg total | base | tower on the right | trunk twist near the engine cap |
| `high-to-low-cable-chop` | half-kneeling, right knee down, exit 1.70; up-near → down-far | 15 kg total | base | tower on the right | catalog uses a rope pulled to one side; depict with the interlocked D-handle unless a one-strand rope is built |
| `low-to-high-cable-chop` | half-kneeling, exit 0.28; low-near → up-far | 12.5 kg total | base | tower on the right | as above |

### Family: trunk flexion and side bend (2 exercises; nearest: `kneeling-cable-crunch.ts`, `_drafts/standing-cable-crunch.ts`)

**Movement.**
- **Standing cable crunch**: back to the tower, exit 1.94, rope ends beside the head ("hands … approximately in front of your shoulders with your elbows bent … throughout"); near shoulder-width stance, knees 10–20°, a mild hinge (`hip.flex` 20–40) held still; the spine moves from slightly arched to fully rounded: start `lumbar.flex` −10 to 0, `thoracic.flex` −5 to 0; end `lumbar.flex` +35 to +45, `thoracic.flex` +25 to +35, `neck.flex` +15 to +25. Hips span ≤ 6°.
- **Cable side bend**: side-on, exit 0.28, D-handle in the near hand, palm in, arm straight along the cable; upright start; bend toward the station: end `lumbar.bend` 15–25 + `thoracic.bend` 15–25 toward the tower (30–45° total lateral flexion), hip bones level (pelvis roll ≤ 4°), no forward or back bend (`lumbar.flex` ±6).
**Placement.** Crunch: see `docs/form/shoulders-core.md` ("Standing cable crunch (draft, research only)"): the catalog puts the buttocks on the column; with the cable then running close in front of the spine the abs stay idle; standing 0.30–0.50 m forward of the column moves the cable in front of the face and loads the spine. The catalog cue wins for the variant, so the conflict stands; the draft's recommendation (a stronger hands-to-head goal, or the forward stance flagged as a conflict) still applies. Side bend: exit at (−0.60 to −0.75, 0.28, 0) for a tower on the right; the hand hangs ≈ 0.25 m out from the thigh at the start ("allow the cable's tension to raise your arm somewhat out away from your side").
**Engine notes.** Crunch: `cableRope` (catalog: rope; group: D-handle), hands held to the head by goals, `support.kind "standing"`, `required` the buttocks within 2 cm of the column face if the catalog stance is kept. Side bend: `support.kind "standing"`, `legsAlike`, the free hand relaxed or on the hip; the handle `style: "neutral"`; `limbAlongForce` the whole arm.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Crunch: hips and arms still | "Without moving your hips or arms" → hip span ≤ 6°, grip-to-head ≤ 3 cm travel | catalog |
| Crunch: round the whole back | "If you finish … with your back fairly flat … you most likely are bending at your hips" → lumbar + thoracic flexion change ≥ 50° | catalog; [`shoulders-core.md`] |
| Crunch: buttocks on the beam | "sit your buttocks back to contact the cable station's beam" → `sacrum`/glute surface within 2 cm of the column | catalog (conflicts with loading; see above) |
| Side bend: hips level | "The tops of your hip bones should remain level" → pelvis roll ≤ 4° | catalog |
| Side bend: no flexion | "Avoid bending your lower back forward or arching it backward" → `lumbar.flex` within ±6° | catalog |
| Side bend: arm on the cable | "keep your arm directed in a straight line with the cable" → whole arm within 10° of the cable; elbow ≤ 10° | catalog |
| Side bend: range | "comfortable full range" → 30–45° total lateral flexion (AAOS-style normal trunk lateral flexion ≈ 35°, unsourced here) | catalog |

**Muscles.** Crunch: rectus abdominis primary, obliques secondary. Side bend: obliques and quadratus lumborum (both sides: the far side lengthens under load), erector spinae secondary. The QL's EMG peaks in same-side trunk flexion (https://pubmed.ncbi.nlm.nih.gov/11415651/ ).
**Clipping and realism risks.** Crunch: rope strands against the face and the cable against the back of the head (the cable must pass in front of the face: the reason for the forward stance); side bend: the handle into the thigh (the arm hangs out on the cable line, 0.15–0.30 m from the thigh).
**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `standing-cable-crunch` | back to the tower, exit 1.94, rope | 40 kg total | base | — | group D-handle vs catalog rope; buttocks-on-column vs a loading stance (draft exists) |
| `cable-side-bend` | side-on, exit 0.28, D-handle | 25 kg total | base, lower (bend) first: the catalog's step 1 is the bend toward the station | right side (tower on the right); left hand on the hip | — |

### Family: ankle-cuff hip isolation (4 exercises; nearest: `standing-cable-leg-curl.ts`)

**Movement.** An ankle cuff just above the working ankle, the cable from the low exit; the standing leg slightly bent and still; pelvis level ("keep your hip bones and shoulders level"), belt buckle forward; only the working hip moves.
- **Glute kickback**: facing the tower, cuff ring to the front, hands on the column, torso "somewhat closer to horizontal than vertical" (`root.pitch` 50–65), standing knee 10–20. Start ("marching"): working `hip.flex` 70–90, knee 70–90, the knee "mildly in front of your other knee". End: "a straight line from your knee through your hip to your shoulder": working `hip.flex` −5 to +5 relative to the trunk line (thigh aligned with the torso), knee 20–40. Lumbar span ≤ 8° ("avoid arching your lower back excessively at the top").
- **Hip abduction, leg behind**: side-on, the working leg away from the tower, cuff ring inside; the non-working foot a step forward; a hinge at the front hip "only as far … as required" to lift the working foot with a straight knee (trunk 10–25° forward), the working thigh "aligned with your torso when viewed from the side" (working `hip.flex` −5 to +5). Start: working `hip.abd` −15 to −22 (crossed behind the standing leg, foot "slightly … closer to the pulley than the non-working leg's foot"). End: `hip.abd` +30 to +40 ("at least 30 degrees from a vertical position"). Knee 0–5, `hip.rot` 0 ± 5 ("knee cap pointing straight ahead"), ankle dorsiflexed 0–15 to clear the floor.
- **Hip abduction, leg in front**: as above with the non-working foot a step *back*, the torso upright (tilt ≤ 6°), the working leg slightly in front (working `hip.flex` +5 to +15); start −15 to −22, end +30 to +40.
- **Hip adduction**: side-on with the working leg *near* the tower, cuff ring outside, the near hand holding the column "near shoulder height" with the elbow fully straight, the non-working foot a step back. Start: the leg "as far out to the side as the cable's resistance enables" (`hip.abd` +30 to +40). End: "slightly crossed" past the standing leg (`hip.abd` −8 to −15), in front of it.
**Placement.** Exit 0.28–0.32 ("mid-shin height"; lowest for the abductions). Kickback: the cuff 0.70–0.90 m behind the exit with the leg marching; the hands on the column at 1.0–1.2 m. Abductions: standing foot 0.80–1.00 m from the exit line sideways (step "just far enough so that the cable can provide resistance throughout"). Adduction: the near shoulder ≈ arm's length (0.70 m) from the column, so the cuff sits 0.60–0.80 m out.
**Engine notes.** `support: { kind: "standing", feet: ["<standing side>"] }` (single-leg balance, as the leg curl), `required` the standing sole. Cuff: `cableAttachment("cuff", "prop-ankle-cuff")` on `ankleCuff_X` with the ring facing as the catalog says; load toward the exit. The column hand needs the column handle (Equipment); until then `braceHandOnSurface` against the column face, with the contact in `support.contacts` so balance can use it. Two-key; `hypertrophyTempo("toEnd")`; the kickback may hold "the full glute squeeze at the top for a moment" (0.4–0.8 s).
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Pelvis level | "keep your hip bones and shoulders level with each other" → pelvis roll ≤ 4°, shoulder line ≤ 4° | catalog |
| Belt buckle forward | "chest and imaginary belt buckle pointing straight ahead" → pelvis yaw span ≤ 5° | catalog |
| Kneecap forward (abduction) | "keep your knee cap pointing straight ahead" → working `hip.rot` within ±8° | catalog |
| Abduction range | "at least 30 degrees from a vertical position"; start crossed past the midline → end ≥ 30°, start ≤ −12° | catalog |
| Kickback end | "a straight line from your knee through your hip to your shoulder" → knee–hip–shoulder angle 170–190° | catalog |
| Kickback torso | "torso maintaining essentially the same degree of inclination … back mostly flat" → trunk pitch span ≤ 6°, lumbar span ≤ 8° | catalog |
| Adduction end | "finish with their legs slightly crossed" → working ankle past the standing ankle by 0.03–0.12 m | catalog |
| Standing leg still | "keep your other leg still" → standing hip/knee spans ≤ 4° | catalog |

**Muscles.** Kickback: gluteus maximus primary, adductors (magnus) secondary; hip-extension exercises with the hip reaching full extension work the gluteus maximus hardest near lockout [Contreras 2015; Neto 2020]. Abductions: gluteus medius, minimus, TFL, piriformis primary; glutes secondary; standing and side-lying abduction recruit the TFL alongside the medius [Selkowitz 2013]. Adduction: the adductor group.
**Clipping and realism risks.** The cuff cable against the standing leg: kickback (the cable runs forward under the standing foot area: cuff leg offset ≥ 0.10 m sideways), abduction-behind (the cable crosses behind the standing ankle: the reason the standing foot steps forward), abduction-in-front (crosses in front: the standing foot steps back), adduction (the working leg crosses in front of the standing leg; the standing foot steps back). The working foot scuffing the floor when crossed (ankle dorsiflexed, a small hinge). The catalog photo for leg-behind shows the lifter standing on a bumper plate to clear the foot; the text doesn't: follow the text.
**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `cable-glute-kickback` | facing the tower, torso 50–65° forward, hands on the column, march → extend | 15 kg total | base; optional 0.6 s top hold | right leg works; left stands, knee 10–20 | needs the column handle |
| `cable-hip-abduction-leg-behind-body` | side-on, front foot steps forward, small hinge; −18 → +35 abd | 10 kg total | base | right leg works (tower on the left); left stands; left hand on the column | photo shows a plate under the standing foot; text doesn't |
| `cable-hip-abduction-leg-in-front-of-body` | side-on, standing foot steps back, upright | 10 kg total | base | as above | catalog step 7.1 says "non-working leg's foot still in front", contradicting step 4 (step back): follow step 4 (in front leg variant) |
| `cable-hip-adduction` | side-on, working leg near the tower; +35 → −12 abd; near hand on the column at shoulder height, elbow straight | 15 kg total | base | right leg works (tower on the right); left stands | — |

### Family: single-cable hinges (2 exercises; nearest: `barbell-romanian-deadlift.ts`, `dumbbell-romanian-deadlift.ts`)

**Movement.** A hip hinge with the knees mildly bent (shins near vertical), back neutral, arms straight and passive ("Your arms should function merely to transmit force"), from upright to the hamstrings' end range and back.
- **Pull-through**: back to the tower, the rope from the low exit between the legs; stance near shoulder width or wider (feet ±0.20–0.28 m); start upright with the arms straight down between the thighs; hinge: end `hip.flex` 70–90, `knee.flex` 15–30, trunk 50–70° forward, `lumbar.flex` 0–10, neck neutral; the rope travels back between the legs. Finish upright without leaning back (hips under the shoulders).
- **Cable RDL**: facing the tower, straight bar, shoulder-width overhand; "a couple of steps backward" so the arms angle up toward the cable at the top (arms 15–30° forward of vertical); hip-width stance; hinge with the arms staying on the cable line: end `hip.flex` 75–95, `knee.flex` 15–25, the bar moving toward the pulley. Top: "a straight line from your shoulders through your hips to the middle of your feet".
**Placement.** Pull-through: heels 0.90–1.20 m in front of the exit (facing away), so the cable is taut at the deepest hinge ("if you lose resistance … take another step forward"). RDL: heels 0.80–1.00 m from the exit, facing it.
**Engine notes.** `support.kind "standing"`, `checkFeetPlanted`, `checkFlatBack`. Pull-through: `cableRope`, hands neutral on the rope ends, `limbAlongForce` the arms; the rope runs between the thighs: a collision goal keeping it ≥ 3 cm from each `thighInner`. RDL: straight bar on one cable with `support.bars`, `limbAlongForce`. Two-key; RDL lowers first (as the barbell RDL: start upright).
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Mild knees, vertical shins | "shins should remain … close to vertical … but you should not keep your knees fully straightened" → knee 10–30°, shin lean ≤ 10° | catalog; [`hinges.md`] |
| Neutral back | "lower back near a neutral position" / "mildly arched or flat" → `lumbar.flex` −10 to +10 every frame | catalog |
| Arms on the cable (RDL) | "keeping your straight arms aligned with the cable" → arm within 10° of the cable; elbow ≤ 8° | catalog |
| Upright finish | "a straight line from your shoulders through your hips to the middle of your feet" → shoulder–hip–midfoot within 8° of straight; no lean back (trunk tilt ≥ −5°) | catalog |
| Depth | hinge to the hamstrings' end range without rounding → `hip.flex` ≥ 70 with `lumbar.flex` ≤ 10 | catalog; [`hinges.md`] |
| Feet planted | "Keep the soles of your feet fully planted" → `checkFeetPlanted` | catalog |

**Muscles.** Gluteus maximus, hamstrings, adductor magnus primary; lower back (static), forearms, (pull-through) upper back secondary. No EMG of the pull-through was found; hip-extension exercises are ranked in [Neto 2020].
**Clipping and realism risks.** Pull-through: rope and hands between the thighs (the deepest risk in the group: knees must stay apart, stance ≥ shoulder width, hands 0.05–0.15 m below the crotch at the top, not in it); the cable against the inner calves. RDL: bar into the shins (it moves away toward the pulley; fine) and arms into the thighs at the top (arms angled forward on the cable, clear).
**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `cable-pull-through` | back to the tower, rope between the legs, wider stance | 40 kg total | base; optional 0.4 s glute squeeze at the top | — | group says D-handle; catalog uses a rope |
| `cable-romanian-deadlift` | facing the tower, straight bar | 50 kg total | base, lower first | — | group says D-handle; catalog straight bar (alternatives allowed) |

### Family: dual-cable bar lifts (8 exercises; nearest: `barbell-romanian-deadlift.ts`, `barbell-back-squat.ts`, `barbell-bench-press.ts`, `_smith.ts` (bar on the traps, front rack), `smith-machine-overhead-press.ts`)

**What is common.** The same barbell lift with a 1.02 m bar whose ends are clipped to two low cables instead of plates. The resistance is the cables' pull, which is vertical (like gravity) only if each cable runs straight up/down from its pulley to its bar end. On a Tonal the arms swing in to the bar's length ("adjust them to where the distance between the arm ends matches the length of your bar attachment"); `dual-adjustable-pulley`'s exits sit 0.29 m outside each end of a 1.02 m bar.
**Recommended rig change (one change fixes the family):** make `halfWidth` a state of `dual-adjustable-pulley` (see Equipment) and set it to 0.51 for this family, so both cables are vertical under the bar ends. With 1.02 m between the columns the lifter fits (hips ±0.18 m, the stack guards' inner edges at ±0.31 m), and the bench (rear foot ±0.26 m) fits between them. Without it, each cable leans 0.29 m inward over its rise and the load near the bottom of the deadlift, row and hip thrust turns mostly sideways; the engine would compute that correctly, but it isn't the exercise.
**The step.** The lowest exit is 0.28 m. Floor lifts stand on the `aerobic-step` (0.15 m), as the catalog's functional-trainer setup says, so "the bar near mid-shin" sits above the exit: deadlift bar start ≈ 0.45 m world (0.30 m above the step), row bottom ≥ 0.33 m.

**Movement, by lift** (posture angles; see the linked form docs for the barbell sources):

| Lift | Setup | Start | End |
|---|---|---|---|
| Deadlift | on the step, hip-width stance, midfoot under the bar, shoulder-width overhand grip (1.0–1.15× biacromial), arms vertical | bar at mid-shin; `hip.flex` 75–90, `knee.flex` 70–85, `ankle.dorsi` 15–20, trunk 40–55° forward, `lumbar.flex` −5 to +5 | standing: hips and knees 0–5, shoulders over the hips; glutes squeezed, no lean back |
| Romanian deadlift | as the deadlift; starts standing | standing | `hip.flex` 75–95, `knee.flex` 15–25, bar just below the knees (catalog: "at least below their knees"), shins vertical |
| Bent-over row | on the step; overhand "slightly outside shoulder-width" (1.1–1.3×) | hinged and held: `hip.flex` 70–85, `knee.flex` 15–25, trunk 60–75° forward; arms hanging vertical (elev 60–75 relative to the trunk, plane 90), elbows straight | bar to the upper abdomen: elbows behind the torso, upper arms ≈ 45° from the trunk (flare), elev 40–60, plane −30 to −50, elbow 80–100; blades together |
| Back squat | standing between the columns, bar on the upper traps, grip 1.3–1.6× biacromial | standing | high-bar depth as `docs/form/squats.md`: `hip.flex` 100–120, `knee.flex` 110–125, `ankle.dorsi` 25–35, trunk 35–50° forward, thighs at or below parallel |
| Front squat | bar in the front rack on the shoulders (`frontRack_L/R`), clean grip ±0.22–0.25 m, elbows high (upper arm elev 75–95, plane 90, elbow 130–150) | standing | `knee.flex` 115–130, `hip.flex` 95–115, trunk 20–35° forward, elbows stay high |
| Bench press | flat bench along Z between the columns, bar over the chest at the exits' z; grip 1.5–2× biacromial; feet flat | lockout over the shoulders, elbows 0–10 | bar touching the lower sternum, elbows 45–70° from the trunk, forearms vertical |
| Hip thrust | upper back (lower scapulae) on the end of the flat bench, bench along Z behind the lifter; feet flat ±0.15–0.20 m; bar across the hip creases | bottom: `hip.flex` 75–90, buttocks 0.15–0.25 m off the floor, bar ≥ 0.33 m | top: `hip.flex` −5 to +5, thighs and trunk in one line, `knee.flex` 85–95 (shins vertical), chin tucked (`neck.flex` 15–30) |
| Overhead press (seated) | bench at 85° between the columns; grip 1.0–1.3× biacromial | bar at the clavicles: elev 70–85, plane 50–70, elbow 100–120, forearms vertical | lockout: elev 165–175, elbow 0–10, bar over the shoulders and mid-foot line |

**Engine notes.** The bar: the missing two-eye prop (Equipment); per-hand loads toward each exit, each `share: 0.5 × travelRatio` of the logged total, `support.bars: [["grip_L","grip_R"]]`. Deadlift/RDL/row: `support.kind "standing"` on the step's top (soles at y = 0.15), `support.leans` the bar against the thighs at the deadlift lockout (as AUTHORING says). Back squat: bar placed from body anchors (`barOnBack` pattern in `_smith.ts`) but with no rails: free balance, the cables pulling straight down like weight. Front squat: bar on `frontRack`, hands `holdGrasp … { at: ±0.23 }`. Bench: `kind "lying"`, feet planted, `support.passive` blades pinned (as `barbell-bench-press.ts`). Hip thrust: `kind "planted"`, contacts the upper back on the bench end (rest) and both feet; no hip-thrust spec exists. OHP: `kind "seated"`, backrest. Deadlift pause: the bar's stack rests on its pins at the bottom (cable at `rest`), `tempo.bottom` ≈ 1.0 s ("Pause in the bottom position for a moment … there should not be any momentum transferred between reps").
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Neutral back (floor lifts) | "keep your lower back flat and chest up" → `lumbar.flex` −10 to +10 every frame | catalog; [`hinges.md`] |
| Bar close (deadlift/RDL) | "the bar close to your legs" / "just in front of your legs" → grip ≤ 0.08 m from the shins/thighs | catalog |
| Hips don't shoot up (deadlift) | "torso should remain in a similar position when initiating the pull" → trunk angle changes ≤ 8° while the bar travels the first 0.15 m | catalog |
| Lockout | "a straight line from your legs through your hips to your shoulders" → within 8° of straight, no lean back | catalog |
| RDL knees | "shins should remain vertical … do not keep your knees fully straight" → knee 10–25°, shin lean ≤ 8° | catalog |
| Row torso still | "maintain the same angle of bend in your hips and knees" → hip/knee spans ≤ 5° | catalog |
| Row finish | "until it touches near your upper abdomen … elbows … behind your torso" → bar ≤ 0.05 m from the belly; elbow ≥ 0 behind the back plane | catalog |
| Row flare | "upper arms forming near a 45-degree angle with your torso" → 30–60° | catalog |
| Squat depth | thighs at or below parallel (hip crease at or below the knee top) | [`squats.md`] (no catalog text) |
| Front-squat elbows | elbows high, upper arms ≥ 60° raised at the bottom | coaching consensus via [`squats.md`] |
| Bench touch and lockout | bar touches the chest (≤ 1 cm from `sternum` surface); lockout elbows ≤ 10° | [`presses.md`] |
| Hip-thrust lockout | hips fully extended, thighs in line with the trunk, shins vertical at the top | [ExRx BB hip thrust]; [Contreras 2015] |
| OHP path | bar over the shoulders at lockout, forearms vertical at the start | [`presses.md`] |

**Muscles.** Deadlift/RDL: gluteus maximus, hamstrings, adductor magnus primary; lower back, forearms (and quads, upper back for the deadlift) secondary [Neto 2020]. Row: lats, rear delts, upper back primary. Squats: quads, glutes, adductors primary. Bench: pecs primary; triceps, front delts secondary. Hip thrust: gluteus maximus primary, peaking at lockout [Contreras 2015]. OHP: front delts primary; side delts, triceps, upper traps, serratus secondary.
**Clipping and realism risks.** The cables run vertically at x = ±0.51: clear of the hands (≤ ±0.40 on the widest bench grip) and hips, but the bench press elbows at the bottom reach ±0.45: 6 cm clear; front-squat elbows in front, clear. Bar into the knees on the deadlift's way up (bar path within 2 cm of the shins, not through them; the usual barbell risk). Hip thrust: the bar on the pelvis (place from `pelvisFront` with an offset for the soft tissue, 0.04–0.06 m), the bench end under the scapulae, the step not used. OHP: the bar passes the face (head may tilt back 5–10°; bar ≥ 0.03 m from the nose and chin).
**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `dual-cable-bar-deadlift` | on the step; floor start, 1 s rest at the bottom | 90 kg total | lift 1.5, top 0.4, lower 2.0, bottom 1.0 | — | catalog allows a mixed grip; use double overhand |
| `dual-cable-bar-romanian-deadlift` | on the step; starts standing, lowers first | 70 kg total | base, lower first | — | — |
| `bent-over-dual-cable-bar-row` | on the step; hinged and held | 50 kg total | `PULL_TEMPO` | — | — |
| `dual-cable-bar-back-squat` | bar on the traps | 80 kg total | base, lower first | — | **no catalog instructions**; Tonal lists the move (https://legionathletics.com/tonal-workout ) |
| `dual-cable-bar-front-squat` | bar in the front rack | 60 kg total | base, lower first | — | **no catalog instructions** |
| `dual-cable-bar-bench-press` | flat bench between the columns | 60 kg total | base, lower first | — | **no catalog instructions** |
| `dual-cable-bar-hip-thrust` | back on the bench end; bar on the hips | 80 kg total | base; 0.5 s hold at lockout | — | **no catalog instructions**; ExRx and [Contreras 2015] for form |
| `dual-cable-bar-overhead-press` | seated, bench at 85° | 35 kg total | base | — | **no catalog instructions**; the catalog's alternative name says seated |

Loads: Tonal's advertised maximum is commonly given as 200 lb (≈ 90 kg) total across both arms (widely reported; not verified here), which caps the deadlift and squat defaults.

### Family: dual-cable shoulder press (1 exercise; nearest: `seated-dumbbell-overhead-press.ts`, `smith-machine-overhead-press.ts`)

**Movement.** Standing between the columns, D-handles at the shoulders, palms in then pressing with the elbows flared "about 60–75 degrees" (0 = wrists in front of the shoulders, palms facing; 90 = fully out to the sides, palms forward), forearms vertical throughout; press "upward and inward in an arcing manner until you are directed straight up". Start: handles at 1.40–1.50 m, elev 75–90, plane 15–30 (the flare), elbow 95–115, `forearm.pron` 0 to +30. End: elev 165–175, plane 20–40, elbow 0–10, hands ≈ shoulder width. Knees and hips straight, no back arch.
**Placement.** `dual-adjustable-pulley` exits at 0.28, centred, the lifter on the exit line (z). The catalog wants the pulleys "moderately outside shoulder width … about the same distance between your elbows when your arms are raised straight out" (≈ 0.9 m apart): with the halfWidth state, set 0.45; at 0.80 the cables lean in ≈ 25° at lockout.
**Engine notes.** `support.kind "standing"`, `mirrored`; two D-handles `style: "neutral"` rotating toward overhand; loads per hand toward its exit; `steady` forearm verticality. The setup's cheat-curl to the shoulders is not depicted.
**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Elbow flare | "about 60–75 degrees of elbow flare is commonly appropriate" → upper arm 60–75° out from forward at the start | catalog |
| Forearms vertical | "your forearms should be in a vertical position throughout the press" → within 12° of vertical every frame | catalog |
| Depth | "elbows bending by greater than 90 degrees" at the bottom → ≥ 95° | catalog |
| Lockout | "until you are directed straight up" → elbow ≤ 10°, upper arm ≥ 160° raised | catalog |
| No leg drive or arch | "keeping your knees and hips straightened … avoid … leaning your torso back via lower back arching" → knee ≤ 5°, `lumbar.flex` ≥ −10 | catalog |

**Muscles.** Front delts primary; side delts, triceps, upper traps, serratus secondary.
**Clipping and realism risks.** Handles into the head at lockout ("inward": stop ≥ 0.10 m apart); the cables run up past the hips and the forearms: with exits at ±0.80 they clear; with 0.45 they pass 0.20 m outside the hips.
**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `cable-shoulder-press` | — | 15 kg perSide | base | — | pulley width (needs the halfWidth state to match the catalog) |

## Not feasible as a two-pose rep

None. Every exercise in the group is a rep between two postures (the deadlift with a pause, the lying face pull with a 2 s pause). Nothing is locomotion, ballistic or a complex; the setups the catalog describes (walking out, stepping over a cable, pivoting 180°, the cheat curl into the shoulder press) are not part of the rep and are not depicted.

What blocks or weakens exercises today, and the recommendation:

| Gap | Exercises | Recommendation |
|---|---|---|
| Dual-cable bar prop (two eyes, 1.02 m) | the 8 dual-cable bar lifts | build `prop-dual-cable-bar`; until a two-eye load exists, per-hand loads plus `support.bars` |
| `dual-adjustable-pulley` pulley width fixed at 1.6 m | dual cable triceps press (catalog: infeasible at this width); the 8 bar lifts and the cable shoulder press (cables off vertical); Bayesian curls and katana (catalog prefers narrower) | add a `halfWidth` state, 0.25–0.80 m |
| Two hands on one D-handle | 2 Pallof presses, horizontal chop | near hand grasps, far hand relaxed over it by goal, both in `support.bars` |
| Rope pulled to one side | high-to-low and low-to-high chops | interlocked D-handle (catalog alternative) or a one-strand rope state |
| No wrist-cuff anchor | behind-the-back cuffed Y-raise | add `wristCuff_L/R` |
| No handle on the tower column | glute kickback, 2 hip abductions, hip adduction, single-arm 45° rear-delt fly | add a `column` handle, or brace the palm on the column face |
| No half-kneeling hint, no floor-sitting/lying/prone spec | 5 half-kneeling; seated and lying face pull; moto row | write the half-kneeling hint (angles above); `planted` rest contacts on body anchors at y = 0 |
| Trunk twist capped at 45° | horizontal and diagonal chops | set the ends at 85–90% of the cap; expect `joint-at-limit` warnings |
| Forearm resting on a thigh | wrist curl and extension | `passive` shoulders/elbows plus a measured forearm-to-thigh gap |

**Recommended to leave out (or last):** `cable-shoulder-adduction` has no catalog instructions and no authoritative description was found; the depiction here is derived from its alternative names, so build it last and flag it. `dual-cable-triceps-press` should wait for the pulley-width state: the catalog itself says the exercise is not feasible on a rig whose pulleys can't come to shoulder width.

## Coverage check

| # | slug | Family |
|---|---|---|
| 1 | `standing-cable-crunch` | Trunk flexion and side bend |
| 2 | `seated-cable-wrist-curl` | Seated cable wrist work |
| 3 | `crucifix-curl` | Crossover curls |
| 4 | `dual-cable-bayesian-curl` | Crossover curls |
| 5 | `seated-crucifix-curl` | Crossover curls |
| 6 | `seated-dual-cable-bayesian-curl` | Crossover curls |
| 7 | `bent-over-cable-fly` | Bilateral cable flies |
| 8 | `high-to-low-cable-fly` | Bilateral cable flies |
| 9 | `horizontal-cable-crossover` | Bilateral cable flies |
| 10 | `low-to-high-cable-fly` | Bilateral cable flies |
| 11 | `seated-cable-fly` | Bilateral cable flies |
| 12 | `single-arm-high-to-low-cable-fly` | Single-arm cable flies |
| 13 | `single-arm-horizontal-cable-fly` | Single-arm cable flies |
| 14 | `single-arm-low-to-high-cable-fly` | Single-arm cable flies |
| 15 | `cable-glute-kickback` | Ankle-cuff hip isolation |
| 16 | `cable-hip-abduction-leg-behind-body` | Ankle-cuff hip isolation |
| 17 | `cable-hip-abduction-leg-in-front-of-body` | Ankle-cuff hip isolation |
| 18 | `cable-hip-adduction` | Ankle-cuff hip isolation |
| 19 | `cable-pull-through` | Single-cable hinges |
| 20 | `cable-romanian-deadlift` | Single-cable hinges |
| 21 | `dual-cable-bar-deadlift` | Dual-cable bar lifts |
| 22 | `dual-cable-bar-hip-thrust` | Dual-cable bar lifts |
| 23 | `dual-cable-bar-romanian-deadlift` | Dual-cable bar lifts |
| 24 | `bent-over-dual-cable-bar-row` | Dual-cable bar lifts |
| 25 | `cable-rope-high-row` | Face pulls and the rope high row |
| 26 | `single-arm-high-to-low-cable-row` | Standing single-arm cable rows |
| 27 | `standing-single-arm-cable-row` | Standing single-arm cable rows |
| 28 | `cable-chest-press` | Standing cable presses |
| 29 | `cable-press-around` | Standing cable presses |
| 30 | `dual-cable-bar-bench-press` | Dual-cable bar lifts |
| 31 | `single-arm-cable-chest-press` | Standing cable presses |
| 32 | `cable-shoulder-adduction` | Straight-arm lat work |
| 33 | `kneeling-cable-straight-arm-lat-pulldown` | Straight-arm lat work |
| 34 | `behind-the-back-cable-cuffed-y-raise` | Cable lateral and Y raises |
| 35 | `behind-the-back-cable-y-raise` | Cable lateral and Y raises |
| 36 | `dual-cable-lateral-raise` | Cable lateral and Y raises |
| 37 | `cable-pallof-press` | Trunk anti-rotation and chops |
| 38 | `cable-side-bend` | Trunk flexion and side bend |
| 39 | `half-kneeling-cable-pallof-press` | Trunk anti-rotation and chops |
| 40 | `high-to-low-cable-chop` | Trunk anti-rotation and chops |
| 41 | `horizontal-cable-chop` | Trunk anti-rotation and chops |
| 42 | `low-to-high-cable-chop` | Trunk anti-rotation and chops |
| 43 | `seated-cable-wrist-extension` | Seated cable wrist work |
| 44 | `45-deg-cable-rear-delt-fly` | Cable rear-delt flies |
| 45 | `neutral-grip-cable-rear-delt-fly` | Cable rear-delt flies |
| 46 | `single-arm-45-deg-cable-rear-delt-fly` | Cable rear-delt flies |
| 47 | `single-arm-cable-rear-delt-fly` | Cable rear-delt flies |
| 48 | `cable-shoulder-external-rotation-with-arm-elevated` | 90/90 shoulder rotation |
| 49 | `cable-shoulder-internal-rotation-with-arm-elevated` | 90/90 shoulder rotation |
| 50 | `dual-cable-bar-back-squat` | Dual-cable bar lifts |
| 51 | `dual-cable-bar-front-squat` | Dual-cable bar lifts |
| 52 | `cable-skull-crusher` | Cable triceps extensions |
| 53 | `dual-cable-triceps-press` | Cable triceps extensions |
| 54 | `katana-triceps-extension` | Cable triceps extensions |
| 55 | `high-pulley-cable-face-pull` | Face pulls and the rope high row |
| 56 | `lying-pause-cable-face-pull` | Face pulls and the rope high row |
| 57 | `seated-cable-face-pull` | Face pulls and the rope high row |
| 58 | `single-arm-cable-face-pull` | Face pulls and the rope high row |
| 59 | `cross-body-cable-lat-pull-around` | Single-arm kneeling and prone cable pulls |
| 60 | `half-kneeling-single-arm-cable-lat-pulldown` | Single-arm kneeling and prone cable pulls |
| 61 | `moto-cable-row` | Single-arm kneeling and prone cable pulls |
| 62 | `single-arm-cable-lat-pull-in` | Single-arm kneeling and prone cable pulls |
| 63 | `cable-shoulder-press` | Dual-cable shoulder press |
| 64 | `dual-cable-bar-overhead-press` | Dual-cable bar lifts |

Family counts: bilateral flies 5, single-arm flies 3, standing presses 3, crossover curls 4, triceps extensions 3, wrist work 2, rear-delt flies 4, lateral/Y raises 3, 90/90 rotation 2, face pulls and high row 5, standing single-arm rows 2, kneeling/prone single-arm pulls 4, straight-arm lat work 2, trunk rotation 5, trunk flexion and side bend 2, ankle-cuff hips 4, single-cable hinges 2, dual-cable bar lifts 8, dual-cable shoulder press 1 = 64.
