# Single cable tower: triceps, biceps, lateral and front delts, forearms, shrugs

41 single-joint (and one scapular) cable exercises, all on the built `single-cable-tower` with a D-handle, rope, V-bar, straight bar, the bare cable's ball stop or an ankle cuff. They fall into 15 families: four curl families (facing the tower, arm out to the side, behind the body, concentration), wrist curls, the single-arm front raise, seven cross-body lateral raises, the Lu raise, the upright row, four shrugs, five pushdowns, two overhead-extension families (low-to-high and high-to-low), the cross-body triceps extension and two kickbacks. Every one is a two-key rep; none is locomotion. Six existing specs already cover the nearest moves (`cable-straight-bar-biceps-curl`, the three pushdowns, `cable-rope-overhead-triceps-extension`, `cable-front-raise`), so most families are a new setting on an existing builder. What is hard: (1) the tower has to be turned and placed per family, often to the lifter's side, with the cable routed in front of, between or behind the body without crossing it; (2) three things the library lacks: a grab handle on the tower's column (six lateral raises hold the column with the free hand, and the leaning raise hangs from it), a cable EZ (multi-grip curl) bar, and a cuff worn on the forearm; (3) body-on-body bracing (elbow against the inner thigh in the concentration curl, free hand holding the working triceps in the wrist curl), which the support model has no contact for; (4) the shoulder's gimbal: the front raise sweeps through the arm hanging straight down, the Lu raise and the overhead extensions finish near 180°, where `shoulder.plane` is undefined.

Conventions in this file: the lifter stands with the midpoint between his heels at the origin, facing +Z, his left +X (engine convention). Unilateral exercises work the **right** arm, as the existing single-arm specs do. Positions of the tower are given as the pulley **outlet** (the tower's `pulleys.pulley.pos`), which sits 0.31 m from the tower's origin toward the lifter: with `yawDeg` θ the outlet is at `pos + 0.31·(−sin θ, 0, −cos θ)`, so θ = 0 puts the tower in front facing him, 180 behind him, +90 on his left (+X), −90 on his right (−X). The outlet's height runs 0.28 m (lowest) to 1.94 m (highest) (`bindExitY` 1.148 + rail −0.868…+0.792). The towers are 2:1 (`travelRatio` 0.5): a load's `share` is 0.5 and the logged weight is the pin's. The 1.78 m lifter (standing hint, measured with `fk`): shoulder joints at y 1.436, ±0.19 m; elbows 1.105; wrists 0.845; hips 0.947; knees 0.51; head top 1.777; upper arm 0.331 m, forearm 0.26 m, shoulder to grip centre ≈ 0.69 m; `sternum` z +0.123, `belly` z +0.10, `thighFront` z +0.087, `sacrum` ≈ z −0.10. Kneeling (`POSTURE_HINTS.kneeling`, root.y 0.5) puts the shoulders near y 0.99. Default loads are the pin weight for an 80 kg trained lifter doing a controlled set of 10; the hand feels half.

## Sources

- **[Maeo 2023]** Maeo S, Wu Y, Huang M, et al. Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position. *Eur J Sport Sci* 23(7):1240–50. https://pubmed.ncbi.nlm.nih.gov/35819335/ — cable overhead extension grew the long head 1.5× and the whole triceps 1.4× more than the pushdown.
- **[Kholinne 2018]** Kholinne E, Zulkarnain RF, Sun YC, et al. The different role of each head of the triceps brachii muscle in elbow extension. *Acta Orthop Traumatol Turc* 52(3):201–5. https://pmc.ncbi.nlm.nih.gov/articles/PMC6136322 — elbow extension at 0/45/90/135/180° of shoulder elevation: the long head leads at 0°, the medial head from 90° up; every head works in every position.
- **[ACE triceps 2011]** Boehler B, Porcari JP, et al. ACE-sponsored research: best triceps exercises (University of Wisconsin–La Crosse; 15 women, 70% 1RM, long and lateral heads; thesis: https://minds.wisc.edu/items/4876923b-3a14-47c3-9a69-decf731bd027). https://www.acefitness.org/certifiednewsarticle/1562/ace-sponsored-research-best-triceps-exercises/ — the kickback ranks with dips and triangle push-ups at the top; overhead extension and the rope pushdown a little above the bar pushdown. Column labels in the article are unclear, so only the order is used here.
- **[ACE biceps 2014]** ACE-sponsored study led by Porcari JP (University of Wisconsin–La Crosse; 16 adults aged 18–24). ACE study reveals best biceps exercises. https://www.acefitness.org/education-and-resources/professional/prosource/august-2014/4933/ace-study-reveals-best-biceps-exercises/ (data sheet: https://www.acefitness.org/certifiednews/images/article/pdfs/ACE%20BicepsStudy.pdf) — 8 curls incl. the cable curl; the concentration curl reads significantly highest for the biceps and lowest for the front delt, because the upper arm is pinned against the leg.
- **[Oliveira 2009]** Oliveira LF, Matta TT, Alves DS, et al. Effect of the shoulder position on the biceps brachii EMG in different dumbbell curls. *J Sports Sci Med* 8(1):24–9. https://pmc.ncbi.nlm.nih.gov/articles/PMC3737788/ — with the shoulder extended (incline curl) the biceps works across the whole range.
- **[Bayesian vs preacher 2025]** Comparison between shoulder flexed and extended positions in elbow flexion resistance training on regional hypertrophy and maximum strength: preacher versus Bayesian cable curls. https://pmc.ncbi.nlm.nih.gov/articles/PMC11906226/ (PubMed 40082069) — the Bayesian (shoulder-extended) cable curl and the preacher curl, matched for resistance profile, grew the elbow flexors alike; no regional difference.
- **[Pedrosa 2023]** Pedrosa GF, Simões MG, Figueiredo MOC, et al. Training in the initial range of motion promotes greater muscle adaptations than at final in the arm curl. *Sports* 11(2):39. https://pmc.ncbi.nlm.nih.gov/articles/PMC9960616/ — the stretched half of the curl (0–68°) grew the distal flexors more: use the straight-elbow end.
- **[Kleiber 2015]** Kleiber T, Kunz L, Disselhorst-Klug C. Muscular coordination of biceps brachii and brachioradialis in elbow flexion with respect to hand position. *Front Physiol* 6:215. https://pmc.ncbi.nlm.nih.gov/articles/PMC4526813/ — the brachioradialis takes more of the work as the forearm turns from supinated to neutral and pronated (hammer and reverse curls).
- **[Marcolin 2018]** Marcolin G, Panizzolo FA, Petrone N, et al. Differences in electromyographic activity of biceps brachii and brachioradialis while performing three variants of curl. *PeerJ* 6:e5165. https://peerj.com/articles/5165 — straight-bar, EZ-bar and dumbbell curls: both muscles work through the full range in all three; the EZ bar's semi-supinated grip changes little.
- **[Coratella 2020]** Coratella G, et al. An electromyographic analysis of lateral raise variations and frontal raise in competitive bodybuilders. *Int J Environ Res Public Health* 17(17):6015. https://pmc.ncbi.nlm.nih.gov/articles/PMC7503819 — 10 bodybuilders: lateral raise with the humerus externally rotated, neutral and internally rotated, with flexed elbows, and the front raise; external rotation raised anterior and medial deltoid activity; the front raise is led by the anterior deltoid and pectoralis major.
- **[Larsen 2025]** Larsen S, et al. Dumbbell versus cable lateral raises for lateral deltoid hypertrophy: an experimental study. *Front Physiol* 16:1611468. https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2025.1611468/full — within-subject, 8 weeks: cable and dumbbell raises grew the lateral deltoid alike (3.3–4.6%); the cable loads the bottom (lengthened) of the raise, the dumbbell the top. Cites Botton et al. 2013: cable and dumbbell lateral raises read alike on EMG and above the shoulder press.
- **[Kolber 2014]** Kolber MJ, et al. Characteristics of shoulder impingement in the recreational weight-training population. *J Strength Cond Res* 28(4):1081–9. https://pubmed.ncbi.nlm.nih.gov/24077379/ — lateral raises and upright rows taken above 90° of elevation are associated with impingement signs.
- **[Schoenfeld 2011]** Schoenfeld BJ, Kolber MJ, Haimes JE. The upright row: implications for preventing subacromial impingement. *Strength Cond J* 33(5):25–8. https://nsuworks.nova.edu/hpd_pt_facarticles/179/ — keep the upright row's arm elevation at or below shoulder height unless pain-free.
- **[McAllister 2013]** McAllister MJ, et al. Effect of grip width on electromyographic activity during the upright row. *J Strength Cond Res* 27(1):181–7. https://pubmed.ncbi.nlm.nih.gov/22362088/ — grips at 50/100/200% of biacromial breadth: wider grips raise deltoid and trapezius activity and lower the biceps'.
- **[Ekstrom 2003]** Ekstrom RA, et al. Surface electromyographic analysis of exercises for the trapezius and serratus anterior muscles. *J Orthop Sports Phys Ther* 33(5):247–58. https://pubmed.ncbi.nlm.nih.gov/12774999/ — the unilateral shrug gives the highest upper-trapezius activity of 10 exercises; the serratus works hardest in exercises with much scapular upward rotation (abduction above 120°).
- **[Pizzari 2014]** Pizzari T, et al. Modifying a shrug exercise can facilitate the upward rotator muscles of the scapula. *Clin Biomech* 29(2):201–5. https://pubmed.ncbi.nlm.nih.gov/24342452/ — a shrug with the arm abducted 30° in the frontal plane works the upper and lower trapezius and serratus harder than a shrug at 0°: the geometry of the shrug-in.
- **[SC joint]** Physiopedia, Sternoclavicular joint. https://physio-pedia.com/Sternoclavicular_Joint — clavicle elevation about 40–45° active, depression about 10°; protraction–retraction 35° in total.
- **[Wrist ROM]** Physiotutors, Wrist & hand active range of motion. https://www.physiotutors.com/wiki/wrist-hand-active-range-of-motion/ and Physiopedia, Range of motion normative values. https://www.physio-pedia.com/Range_of_Motion_Normative_Values — wrist flexion 80–90°, extension 70° (textbook); measured active adult values cluster near 74° flexion and 66° extension.
- **[Soucie 2011]** Soucie JM, Wang C, Forsyth A, et al. Range of motion measurements: reference values and a database for comparison studies. *Haemophilia* 17(3):500–7. https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html — elbow flexion 145–150° passive, shoulder flexion ~165°.
- **[Wilk 2021]** Wilk M, Zajac A, Tufano JJ. The influence of movement tempo during resistance training on muscular strength and hypertrophy responses: a review. *Sports Med* 51(8):1629–50. https://pmc.ncbi.nlm.nih.gov/articles/PMC8310485/ — slower lowering, faster lift.
- **[Schoenfeld 2015]** Schoenfeld BJ, Ogborn DI, Krieger JW. Effect of repetition duration during resistance training on muscle hypertrophy. *Sports Med* 45(4):577–85. https://pubmed.ncbi.nlm.nih.gov/25601394/ — 0.5–8 s reps grow muscle alike.
- **[ACE pushdown]** ACE exercise library, triceps pressdown. https://www.acefitness.org/resources/everyone/exercise-library/185/triceps-pushdowns/ and Human Kinetics, cable push-down. https://us.humankinetics.com/blogs/excerpt/cable-push-down — elbows pinned, wrists straight, only the forearms move; faults are elbows drifting forward, leaning over, shrugging.
- **[Lu raise]** Catalyst Athletics exercise library, overhead lateral raise. https://catalystathletics.com/exercise/865/Overhead-Lateral-Raise/ — the weightlifting coach's description: a lateral raise continued past horizontal to straight overhead, palms forward. No study of the Lu raise exists (BoxRox review, https://www.boxrox.com/is-the-lu-raise-the-perfect-upper-body-exercise-for-jacked-shoulders/).
- **[Rogue rope]** Rogue Tricep Rope Attachment. https://www.roguefitness.com/tricep-rope-attachment — 28 in (0.71 m) overall with rubber ends, ~11.5 in (0.29 m) per side once doubled; longer ropes sold at 36–40 in (Power Systems 40" "super" rope: https://www.bestbuy.com/product/power-systems-40-super-tricep-rope-long-braided-cotton-cable-machine-attachment-black/J36Y75C8KY/sku/11985353).
- **[Curl bar attachment]** American Barbell Revolving Curl Bar. https://www.americanbarbell.com/products/revolving-solid-curl-bar — 27 in (0.69 m) overall, 23.5 in grip length, 25.5 mm handle. SMAI EZ curl bar revolving attachment (https://www.bunnings.com.au/smai-ez-curl-bar-revolving-attachment-for-cable-machine-_p1176497): 0.74 m, 25 mm grip, 3.05 kg. Rogue curl bar cable attachment (https://www.roguefitness.com/rogue-curl-bar-cable-attachment): 35.5 in (0.90 m), 28.5 mm, "longer than most".
- **[Ankle cuff]** Rogue Ankle Cuff Cable Attachment. https://www.roguefitness.com/rogue-ankle-cuff-cable-attatchment-pair — 15 × 4 in (0.38 × 0.10 m) pad, 9–14 in (0.23–0.36 m) circumference, 1.5 in strap, welded D-ring; Power Systems Gym Cuffs 17 × 4 in, sold as "ankle & wrist" (https://www.bestbuy.com/product/power-systems-gym-cuffs-padded-ankle-wrist-cable-attachment-strap-17-x-4-in-black/J36Y74VSWT/sku/11985299).
- **Repo references** used for numbers already settled: `exercise-motion/docs/form/arms.md` (pushdowns, overhead extension, cable curls), `docs/form/shoulders-core.md`, the specs named per family, `src/machines/anchors.json` (tower and prop geometry).

## Equipment

The group file lists no missing machine or prop: every exercise maps to `single-cable-tower` plus a built attachment. Three gaps it doesn't list stand in the way all the same.

### Missing 1: a grab handle on the tower's column (6 exercises need it, 1 can't be built without it)

The catalog tells the lifter to "grasp part of the cable station for stability" with the free hand in `leaning-cable-lateral-raise`, `single-arm-cable-lateral-raise-with-cable-between-legs`, `single-arm-behind-the-back-cable-lateral-raise`, `single-arm-cable-cuffed-lateral-raise`, `single-arm-high-cable-lateral-raise` and `single-arm-cross-body-cable-y-raise` (and optionally in the kickbacks and the cross-body triceps extension). The tower model has no `handles` anchor: its column is a 0.09 m square box (`column`, centred at tower-local (0, 1.156, −0.1)) and the stack guard a 0.40 × 0.18 m box behind it. A closed grasp needs a handle, so:

- **Add** a vertical grab bar to the tower: `handles.upright`, axis along Y, radius 0.016 (a 32 mm tube), length 0.6 m, centred at tower-local (±0.075, 1.30, −0.10) on the column's side faces (span y 1.0–1.6 m), `grip: "neutral"`. Real single stacks mostly have no such bar and lifters grab the column itself or the frame upright; the bar is the honest stand-in for "grasp part of the cable station" (unsourced dimension; a 32 mm grab tube matches common frame tube). Expose it on both sides so either arm can hold it.
- The **leaning lateral raise** hangs part of the body's weight from that hand (`support.contacts: [{ kind: "hold", anchors: ["grip_L"] }, footContact("L"), footContact("R")]`, support kind `planted`); it can't be built without the handle. The other five can be built today with the free hand braced flat on the column's face (`braceHandOnSurface`, `grips: "flat-floor"`), at shoulder height, or simply hanging relaxed; the catalog makes the stabilising hand optional in effect ("for stability"), so this is a fallback, not a conflict.

### Missing 2: a cable EZ (multi-grip curl) bar attachment (1 exercise; 2 more may use it)

`cable-ez-bar-biceps-curl` asks for "an EZ bar (also known as a multi-grip curl bar) attachment" with a "near shoulder width semi-underhand grip". The group file maps it to `prop-d-handle`, which is wrong; `prop-ez-bar` is the 1.25 m loaded EZ barbell with sleeves and collars, not a cable attachment. The catalog also offers the curl bar for `cable-shrug` and the two straight-bar overhead extensions.

- **What it is:** a short cambered bar on a revolving centre swivel with the cable eye at the middle. Real ones: 0.69 m overall with 0.60 m of grip and 25.5 mm handles [Curl bar attachment, American Barbell]; 0.74 m, 25 mm [SMAI]; 0.90 m, 28.5 mm (long) [Rogue]. Build it at **0.70 m overall, 25 mm grip diameter (radius 0.0125–0.0128), eye 0.08 m above the bar on a swivel**, with the same camber as `prop-ez-bar`'s inner bends: two angled grips per side; the semi-underhand (inner, angled ~20–30° from the bar's axis) grips centred about ±0.15–0.17 m from the middle. Handles `grip_L`/`grip_R` on the angled inner sections, `palmNormal` turned ~25° from straight underhand, `grip: "bar"`; `points.eye` at (0, 0.08, 0). Rigid, no moving nodes; mass ~3–3.5 kg (ignored by the 2:1 load).
- **Depiction until it exists:** `prop-straight-bar` with `forearm.pron` −55° instead of −80° (a semi-underhand forearm on a straight bar is a wrist twist QA will flag), or leave the exercise in `_drafts/`. Recommended: build the prop; it is one GLB in `build_machines.py` cloned from `prop-ez-bar`'s camber, shortened.

### Missing 3: a cuff worn on the forearm (1 exercise)

`single-arm-cable-cuffed-lateral-raise` straps "an ankle cuff just above your wrist" with a D-ring facing the same way as the palm, and the cable clips to it. `prop-ankle-cuff` exists (strap around a shin, axis Y, D-ring eye at (0, 0.045, 0.088)) and is sized for the lower shin; the body has only `ankleCuff_L/R`.

- Real cuffs are 0.10 m tall pads closing from 0.23 m round [Ankle cuff, Rogue]; a muscular forearm just above the wrist is ~0.17–0.19 m round (unsourced, typical male anthropometry), so on a wrist the strap overlaps itself. Sold "ankle & wrist" [Ankle cuff, Power Systems].
- **Needed:** a body anchor `wristCuff_L/R` about 0.05 m proximal of the wrist joint centre on the forearm's axis, and the cuff placed from the forearm in `propState` (like `standing-cable-leg-curl.ts` places it from the shin), scaled to ~0.8 of the ankle cuff's radius (or a `prop-wrist-cuff` variant 0.06 m tall). The hand holds nothing (`grips: "relaxed"` or `"open"`); the load is `{ anchor: "wristCuff_R", share: 0.5, pulley, eye, rest }`. Load at the forearm rather than the hand shortens the lever by ~0.12 m: that is the point of the variant (less grip and forearm, same deltoid line).
- **Depiction until it exists:** the cuff at `forearmMid_R` is 0.13 m too far up the forearm; better to add the anchor.

### Other gaps that are engine, not equipment

- **Body-on-body bracing** (`cable-concentration-curl`: working elbow against the inner thigh, free forearm on the other thigh; `single-arm-cable-wrist-curl`: free hand optionally holding the working triceps). `support.contacts` contacts the floor or equipment and `support.leans` lets a carried weight rest on the body; there is no contact for a limb pushing on the body. Depiction: hold the geometry with goals (`within` on the distance from `elbowTip_R`/`upperArmBack_R` to `thighInner_R`, 0–2 cm, and `keepApart` against sinking), and in the wrist curl put the free hand on the hip or by the side (the catalog allows "whichever position you prefer"). Expect the working shoulder's muscles to hold what the thigh would; check `muscle-mismatch` and say so if the front delt reads high.
- **Finger roll** (both wrist curls): the catalog lets the handle roll down the fingers to the last joints at the bottom. A grasp has one fixed wrap; depict the wrist motion with the fist closed and say so in the spec. Not worth a new grasp style.
- **Half-kneeling posture** (2 exercises): no `POSTURE_HINTS` entry; compose it (see family 2). Contacts exist: `{ kind: "rest", anchors: ["kneeFront_L"] }` plus `footContact` for the front foot and the rear toes, as in `kneeling-cable-crunch.ts`.
- **Single rope end:** three triceps exercises allow "a rope pulled fully to one side". `cableRope` makes two ends. Use the catalog's other option, the ball stop (`cableAttachment(id, "prop-cable-ball")`, handle `grip: "ball-stop"`, radius 0.022, eye 0.022 above), which is built and is what the catalog's photos show for the single-arm pushdown.

### Existing equipment: the state each family needs

| Family | Tower placement (outlet, metres; right arm working) | `yawDeg` | Outlet height | Attachment |
|---|---|---|---|---|
| 1 Curls facing the tower | (0, ·, +0.40…0.50) in front; for the single-arm curl x = −0.19 (in front of the right hand) | 0 | lowest, 0.28 | straight bar / curl bar (missing) / `cableRope` / D-handle |
| 2 Arm-out curls | on the right: standing elbow-out (−1.30, ·, +0.15); standing crucifix (−1.55, ·, 0); kneeling, the same distances from the kneeling shoulder | −90 | elbow-out standing 0.95 (hip), kneeling 0.45 (knee); crucifix standing 1.50 (just above shoulder), kneeling 1.00 | D-handle |
| 3 Bayesian curl | behind, (−0.22, ·, −0.90) | 180 | 0.80 (catalog "near hip height" is 0.95; see family 3 for why a little lower) | D-handle |
| 4 Concentration curl | behind, (0, ·, −0.55), between the heels' line | 180 | lowest | D-handle |
| 5 Wrist curls | standing: in front (0, ·, +0.38) under the hands; single-arm: behind the right shoulder (−0.19, ·, −0.55) | 0 / 180 | standing 0.28; single-arm 0.95 | straight bar / D-handle |
| 6 Front raise | behind the right shoulder, 6 cm outside it: (−0.25, ·, −0.90) | 180 | 0.80 (catalog "near hip height"; see family 6) | D-handle |
| 7 Cross-body lateral raises | on the left: x +0.55…0.65; z by route (in front +0.30…0.40, between the legs 0, behind −0.30…−0.40) | +90 | 0.28 (low variants), 1.00 (waist), 0.85 (wrist, behind-the-back) | D-handle / wrist cuff |
| 8 Lu raise | on the right, (−1.55, ·, 0) | −90 | 1.44 (shoulder) | ball stop |
| 9 Upright row | in front, (0, ·, +0.40) | 0 | lowest | straight bar |
| 10 Shrugs | bilateral: in front (0, ·, +0.35); single-arm shrug: on the right (−0.40, ·, 0); shrug-in: on the right (−0.80, ·, 0) | 0 / −90 | lowest | straight bar / D-handle |
| 11 Pushdowns | in front, z +0.40…0.60; single-arm: x = −0.23 (in front of the right shoulder, as `single-arm-underhand…` does) | 0 | highest (`pulleyY: 5` clamps to 1.94) | rope (`cableRope`, long strand), V-bar, straight bar, D-handle, ball |
| 12 Overhead ext., low-to-high | behind, (0, ·, −0.80) (as `cable-rope-overhead-triceps-extension.ts`); single-arm x = −0.10 | 180 | 1.00 (waist) | straight bar, V-bar, ball |
| 13 Overhead ext., high-to-low | behind, (0, ·, −0.70…−0.90); single-arm press x = −0.19 | 180 | highest 1.94; the press 1.70 (head) | `cableRope`, straight bar, V-bar, ball |
| 14 Cross-body triceps ext. | on the left, (+0.55, ·, +0.30) | +90 | 1.78 (top of the head) | ball |
| 15 Kickbacks | in front, (−0.28, ·, +0.85…1.0) | 0 | 0.95 (hip) | ball / D-handle |

`restCable` (cable paid out with the stack on its pin) should be a little shorter than the shortest outlet-to-eye distance in the rep, so the stack is off its pin at the slack end ("you should feel tension … throughout"); the engine rests the stack at the rep's slackest frame automatically, so ~0.05–0.10 m less than that distance is enough.

## Families

Shared across every family unless the family says otherwise:

- **Tempo:** lift ~1.3–1.5 s, a 0.3 s pause at the top, lower ~2 s, a short pause at the stretch [Wilk 2021; Schoenfeld 2015]. The catalog says the same thing in every exercise: "you do not have to perform an extremely slow lowering phase, but avoid letting the cable abruptly yank …". Use `LIFT_FIRST`/`LOWER_FIRST` from `_arms.ts` for the curls and triceps work and `hypertrophyTempo` with `checkControlledLowering` from `_tempo.ts` for the raises and shrugs, and quote that sentence in the check.
- **Shoulders set** on every arm exercise except the shrugs, the Lu raise and the upright row: `holdShouldersSet` / `checkShouldersSet` (`SHOULDERS_SET`: `clavicle.elev` −6…10°, `clavicle.prot` −14…8°) from `_arms.ts`. The lateral and front raises allow the girdle's natural upward rotation, which the engine reads as clavicle elevation: allow up to `clavicleRhythm(elev)` (`0.22·(elev − 30)`, capped 30°, `body.ts`) + 5°, i.e. ≤18° at 90° of arm elevation.
- **Wrists** "mostly/fairly straight": ≤15–20° of flexion or deviation (`checkWristsNeutral` in `_arms.ts`), except the wrist curls.
- **Standing cable stillness:** hold the trunk lean, pelvis, knees and shins `steady` (`torsoLean` from `_dumbbells.ts`; `pelvisTilt`, `kneeBend`, `shinLean` from `_standing-cable.ts`) so least effort doesn't rock the body toward the stack ([decisions](../../../docs/decisions/exercise-motion.md), "A standing cable lift holds its body still"). Unilateral standing exercises with a square stance add `legsAlike`; staggered ones set `support.stance: "staggered"` and `mirrored(body, w, { legs: false })`.
- **Cable load:** one hand: `{ anchor: "grip_R", share: 0.5, grip: "hang", pulley, eye, rest }` with `eye` the attachment's eye distance (`cableEye(kind)` length: D-handle 0.16, straight bar 0.082, V-bar 0.24, ball 0.022, cuff 0.098). A bar or rope in two hands: one load on `grip_L` `with: "grip_R"`. Attachments roll toward the pulley with `carryProp(…, { toward: pulley })`; draw the cable with `cableTether`, the rope with `cableRope`.
- **Default effort posing** (`effort: true`) with the instruction's cues as ranges, as every recent cable spec does.

### Family 1: Low-pulley curls facing the tower (4 exercises; nearest builder: `cable-straight-bar-biceps-curl.ts`)

**Movement.** Low pulley (0.28 m), lifter facing it, one small step back so the cable runs "mildly diagonal" from the outlet up to the hands. Start: standing upright, elbows straight, upper arms ~5–10° forward of the torso to keep the straight arm in the cable's line, hands in front of the thighs. End: elbows fully flexed, forearm against the biceps, upper arms exactly where they started. Only the forearms move.
- Start: `hip.flex` 2–5, `knee.flex` 3–8, `ankle.dorsi` 2–4, `lumbar.flex` −2, `thoracic.flex` 0, `shoulder.elev` 6–10, `shoulder.plane` 85–90, `shoulder.twist` 0, `elbow.flex` 3–8, `forearm.pron` −80 (underhand) / −55 (EZ semi-underhand) / 0 (rope) / +80 (reverse), `wrist.flex` 0.
- End: the same with `elbow.flex` 128–135 (130 is the existing check). The hands finish at about y 1.30–1.38, 0.10–0.15 m in front of the chest.
- Grip widths: straight/curl bar hands ±0.17…0.20 m (shoulder width; the model's biacromial is 0.38 m); rope ends ±0.065…0.12 m (fists may spread a little as the rope hangs); single-arm hand under the right shoulder (x −0.19).
- Load path: from in front of the thighs (z +0.10…0.15, y 0.75–0.80) in an arc of radius ~0.36 m (elbow to grip) about the elbow, to in front of the chest.

**Engine notes.** `support: { kind: "standing" }` (bilateral); the single-arm curl adds `legsAlike` and may stand square. Two-key rep, start key = straight arms; `LIFT_FIRST`. Grasps: straight bar `graspProp` on `propHandles("prop-straight-bar").grip` with `at: ±GRIP` and `keepGraspSpan`; rope `cableRope(body, "rope")` (default 0.24 m strand), stopper "little finger" (the catalog asks the index fingers against the end caps: the rope leaves past the thumb, the stopper under the little finger); curl bar: the missing prop's `grip_L/R`; single arm: D-handle `grip`, style "underhand". Load: `with` pattern for two hands; `support.bars: [["grip_L","grip_R"]]` for the bar. Gap: the curl bar (Equipment, Missing 2).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Step back | "take a small step backward … the cable will now have a mildly diagonal line of pull": cable 8–20° from vertical at the start | catalog |
| Upper arms | "slightly in front of your body … keep your upper arms fixed": 4–12° forward of the torso, moving ≤5° | catalog; arms.md (7°) |
| Bottom | "fully straightened your elbows": ≤8° | catalog; Pedrosa 2023 |
| Top | "until they are fully bent": ≥128° | catalog; Soucie 2011 |
| Torso | "the rest of your body should remain stationary": lean ≤6°, moving ≤3° | catalog; arms.md |
| Grip | bar underhand (`forearm.pron` ≤ −70), EZ "semi-underhand … forward and inward" (−40…−65), rope "neutral … palms face in" (−15…+15), reverse "overhand … palms … back toward you" (≥ +70) | catalog |
| Grip width | "approximately shoulder width": 0.8–1.2 × biacromial (0.30–0.46 m between grip centres) | catalog |
| Wrists | straight, ≤16–20° | arms.md; ACE pushdown (same cue) |

**Muscles.** Catalog: biceps (long and short head, brachialis, brachioradialis) primary for all four; reverse curl adds forearms secondary. Measured: biceps and brachioradialis work through the whole range in straight-bar and EZ curls alike [Marcolin 2018]; the brachioradialis takes more of the work in the neutral (rope) and pronated (reverse) grips, the biceps less [Kleiber 2015]. Front delt ticks over holding the arms forward against the diagonal cable (the arms.md cable curl already reads lats, rear delts and triceps highest at the top rest: the cable pulls the hands toward the body there).

**Clipping and realism risks.** Forearms into the belly and upper arms into the chest at the top (arms.md: 0.8–1.1 cm on the bar curl; hold `keepApart` on forearm/belly and upper arm/chest); the rope's strands and stoppers against the forearms at the top; the bar or rope swinging into the thighs at the bottom (keep the hands ≥3 cm in front of `thighFront`); the cable against the shins or knees if the lifter stands too close (cable 8–20° from vertical clears them); the curl bar's cambers against the wrists.

**Variants.**

| slug | Differs from base (exact settings) | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| cable-ez-bar-biceps-curl | curl-bar attachment (missing), semi-underhand `forearm.pron` −55, grips ±0.16 | 20 kg total | base | — | group file says D-handle: wrong, catalog says EZ attachment; prop missing |
| cable-reverse-curl | straight bar, overhand `forearm.pron` +80, grips ±0.18; top ≥120° (a pronated forearm stops earlier against the biceps; catalog says "fully flexed") | 15 kg total | base | — | none |
| cable-rope-hammer-curl | `cableRope` (strand 0.24), neutral `forearm.pron` 0, fists ±0.07…0.12 | 20 kg total | base | — | catalog's lowering cue says "swing the bar down" (copy error for rope); quote as written |
| single-arm-cable-biceps-curl-facing-toward-machine | D-handle, right hand only, outlet at x −0.19; underhand −80; free left arm hangs relaxed by the side | 10 kg perSide | base | right works; left hangs relaxed | none |

### Family 2: Arm-out cable curls from the side (4 exercises; nearest: `low-pulley-dual-cable-biceps-curl.ts` for the arm-to-pulley line, `kneeling-cable-crunch.ts` for kneeling contacts; no direct builder)

**Movement.** The tower stands on the working (right) side; the right hand holds a D-handle and the cable holds the straight arm out toward it. The upper arm stays pointing at the pulley; the elbow curls the hand in toward the head (crucifix: toward the ear, "flexing for a biceps pose"; elbow-out: "across your body toward your opposite shoulder"). Chest square to the front ("imaginary belt buckle facing about 90° away from the cable station"), shoulder blades back with a "proud chest", shoulders level.

- **Crucifix** (pulley just above shoulder height): start `shoulder.elev` 85–95, `shoulder.plane` 0–10, `shoulder.twist` −80…−90 (external rotation, so the elbow bends upward), `elbow.flex` ≤8, `forearm.pron` −80 (palm up). End: same shoulder, `elbow.flex` 120–135 (catalog allows less if the hand reaches the head), hand 5–12 cm from `headSide_R`. Check `shoulderElevationLimit(plane)` and the twist limit (−100): −85° at 90° abduction is within range but near it; if it pins, raise the pulley 5 cm and drop elevation to 80°.
- **Elbow-out** (pulley at hip height standing, knee height kneeling): start `shoulder.elev` 40–55 ("diagonally outward and downward … mildly forward"), `shoulder.plane` 10–25, `shoulder.twist` −10…+20, `elbow.flex` ≤8, `forearm.pron` −80 (palm forward). End: `elbow.flex` ≥128, the hand medial of the right shoulder joint (x > −0.15), moving toward the left shoulder; upper arm unchanged.
- **Trunk:** `clavicle.prot` −10…−20 (proud chest: retracted), `thoracic.flex` −5…0, `lumbar.flex` −5…0, no twist toward the pulley (`thoracic.twist` and `lumbar.twist` ±5).
- **Standing:** elbow-out uses a staggered stance ("step forward with your foot further away from the cable"): left heel 0.20–0.30 m ahead of the right, heels 0.20–0.25 m apart. Crucifix: square stance heels ±0.15 or staggered (catalog allows either; use square, simpler).
- **Half-kneeling** (no hint exists; compose): root.y ≈ 0.50, `root.pitch` 0. Kneeling leg (catalog: elbow-out kneels on "your leg closer to the cable" = right; crucifix "whichever feels most stable", use right for symmetry with elbow-out): `hip.flex` −5…5, `knee.flex` 85–95, `ankle.dorsi` −30 (toes tucked, `toes.ext` 50–60) or −45 (instep flat). Front (left) leg: `hip.flex` 80–90, `knee.flex` 85–95, `ankle.dorsi` 5–10, foot flat 0.45–0.55 m ahead of the right knee, 0.15–0.25 m to the side. Free (left) hand on the front knee (elbow-out: "brace your free hand against your front knee") — a palm on the body is the bracing gap above; put it on `kneeFront_L`'s top with a distance goal and `grips: "relaxed"`, carrying nothing.

**Engine notes.** Support: standing `{ kind: "standing", stance: "staggered" }` (elbow-out) or `standing` (crucifix); half-kneeling `{ kind: "planted", contacts: [{ kind: "rest", anchors: ["kneeFront_R"] }, footContact("R") /* toes */, footContact("L")] }` with `required` on `kneeFront_R`, `forefoot_R`/`toe_R` and the left sole. Grasp: D-handle, style "underhand". Load: one hand toward the side outlet. Two-key rep. Upper arm held still: `steady` on the upper arm's direction in the chest's frame (as `cable-shoulder-external-rotation…` reads `upperArm()`). Don't use `limbAlongForce` on the forearm: it leaves the cable's line by design as the elbow bends; hold the humerus along the cable at the start key only.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Arm toward the pulley | crucifix: "a straight line from your shoulder through your arm to the cable and then the pulley": humerus within 10° of the shoulder-to-outlet line at the start; elbow-out: arm 40–55° from hanging, 10–25° forward | catalog |
| Upper arm still | "keep your upper arm stationary" / "resist the urge to swing your elbow forward": humerus moves ≤6° | catalog |
| Top | "elbow fully bent as your forearm is contacting your biceps or very close": ≥128° (crucifix ≥120° if the hand is within 8 cm of the head) | catalog; Soucie 2011 |
| Bottom | "elbow fully straightened": ≤8° | catalog |
| Torso square | "chest … facing the same direction as your imaginary belt buckle, rather than twisted toward the pulley": thoracic + lumbar twist ≤8°, shoulders level (`thoracic.bend` ≤5°) | catalog |
| Proud chest | "pull your shoulder blades back together": `clavicle.prot` ≤ −5 | catalog |
| Palm | crucifix "palm to point up toward the ceiling": palm normal within 25° of +Y at the start; elbow-out "palm forward" | catalog |
| Wrist | "keep your wrist mostly straight": ≤20° | catalog |
| Half-kneeling | rear knee on the floor, front foot flat, torso upright (lean ≤8°) | catalog |

**Muscles.** Catalog: biceps group primary, nothing secondary. No EMG study of either curl was found. With the shoulder abducted ~90° and externally rotated the long head is shortened at the shoulder; the biceps still leads elbow flexion [Oliveira 2009 shows shoulder position changes the curve, not who leads]. Expect the side and rear delts to hold the arm out against the cable (abduction moment from the cable's pull on an abducted arm is small because the cable runs along the arm at the start and turns across it as the elbow bends): side delt may out-work listed muscles at the top; if `muscle-mismatch` fires, check the humerus is still pointed at the pulley.

**Clipping and realism risks.** Hand and D-handle into the head or ear at the top of the crucifix (stop 5–8 cm short: `keepApart` hand/head); the elbow-out hand across the face; the cable running across the front of the chest at the elbow-out top (the outlet is low and to the side, the hand at the opposite shoulder: cable passes in front of the right pectoral; keep ≥3 cm); the kneeling knee sliding or the front shin vertical with the knee over the toes; free hand floating off the knee.

**Variants.**

| slug | Differs from base | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| single-arm-crucifix-curl | standing, square heels ±0.15; outlet (−1.55, 1.50, 0); start elev 90 plane 5 twist −85 | 10 kg perSide | `LIFT_FIRST` | right works; left hangs relaxed (catalog: "wherever you like") | none |
| half-kneeling-single-arm-crucifix-curl | half-kneeling (right knee down), outlet (−1.45, 1.00, 0); free hand on the front (left) lower thigh | 10 kg perSide | `LIFT_FIRST` | right works; left hand on left thigh | which knee is down is the lifter's choice; pick right |
| single-arm-cable-biceps-curl-elbow-out | standing staggered (left foot forward 0.25), outlet (−1.30, 0.95, +0.15); start elev 45 plane 15 | 10 kg perSide | `LIFT_FIRST` | right works; left arm relaxed | none |
| half-kneeling-single-arm-cable-biceps-curl-elbow-out | half-kneeling, right (cable-side) knee down, outlet (−1.20, 0.45, +0.10); start elev 50 plane 15 | 10 kg perSide | `LIFT_FIRST` | right works; left hand braced on the left knee | the arm is "diagonally … downward" but a knee-height pulley is below the hand by only ~0.05 m: the cable runs near horizontal; fine |

### Family 3: Behind-the-body (Bayesian) curl (1 exercise; nearest: `cable-straight-bar-biceps-curl.ts` + `incline-dumbbell-biceps-curl.ts` for the extended shoulder)

**Movement.** Facing away from a hip-height pulley, beside it so the cable runs past the right side of the body. Step forward until the straight arm is pulled behind the torso, "forearm and upper arm form a straight line with the cable that is diagonally angled forward and upward" from the pulley. Curl with the upper arm fixed behind; lower to straight.
- Geometry: for the arm, cable and pulley to be one line the outlet must sit below the hand. With a hip-height (0.95 m) outlet the arm has to point ≥59° behind vertical in the room (cable ≥ 0.95 m from shoulder to outlet = arm 0.69 + eye 0.16 + 0.10 cable); 45–50° of shoulder extension plus ~8° of forward lean gives 53–58°. So: outlet at 0.80 m (low end of "near hip height"; hip crease 0.85–0.95), 0.86–0.90 m behind the shoulder.
- Start: staggered stance (left foot forward 0.30 m, heels 0.20 apart), `hip.flex` 8–12 front, slight knee bend 5–10, `root.pitch` 6–10, `shoulder.elev` 40–50, `shoulder.plane` −85…−95 (straight back), `shoulder.twist` 0…+10, `elbow.flex` ≤8, `forearm.pron` −80. End: same shoulder, `elbow.flex` 125–135; the hand rises in front of the elbow to about the front of the shoulder, still behind the chest's front plane.
- Load path: grip from ~(−0.22, 0.88, −0.45) behind the hip in a 0.36 m arc about the elbow to about (−0.22, 1.35, −0.20).

**Engine notes.** `support: { kind: "standing", stance: "staggered" }`, `legsAlike` off. D-handle, style "underhand", toward the pulley behind. Load one hand. Two-key, `LIFT_FIRST`. Upper arm `steady`. Shoulder extension of 45–50° is near the model's limit in the back plane (`shoulderElevationLimit(-90)`); if it pins, take more lean (up to 12°) instead of more extension.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Arm behind | "allowing the cable's resistance to pull your upper arm backward at an angle behind your torso": humerus 30–50° behind the trunk's line | catalog; Bayesian vs preacher 2025 (shoulder-extended position) |
| In line | "forearm and upper arm should form a straight line with the cable": at the start, elbow ≤8° and the arm within 10° of the cable | catalog |
| Upper arm fixed | "keeping your upper arm fixed … rather than allowing your upper arm to swing forward": moves ≤6° | catalog |
| Top | "elbow has fully flexed": ≥125° | catalog |
| Bottom | "returned to an extended position": ≤8° | catalog; Pedrosa 2023 |
| Torso | still, lean held within 5° | catalog ("keep … fixed") |

**Muscles.** Catalog: biceps group primary; stretched: biceps long and short head, brachialis, brachioradialis. Measured: the shoulder-extended cable curl and the preacher curl grow the elbow flexors alike, no regional difference [Bayesian vs preacher 2025]; with the shoulder extended the biceps works through the whole range [Oliveira 2009]. Front delt ticks over (it holds the arm against the cable's backward pull: the cable pulls the hand back and up at the top).

**Clipping and realism risks.** Forearm and hand against the buttock and back of the thigh at the bottom (keep the hand ≥4 cm behind `sacrum`/thigh back; the stagger with the right foot back may put the right glute in the way: step the right foot forward instead if it clips, catalog doesn't fix which foot); the cable against the back of the right thigh and calf (outlet 0.03–0.06 m outside the shoulder line, x −0.22); the shoulder at its extension limit.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| single-arm-bayesian-curl | base | 10 kg perSide | `LIFT_FIRST` | right works; left arm relaxed by the side | catalog says pulley "near hip height"; 0.80 m keeps its "straight line with the cable" possible for this lifter |

### Family 4: Cable concentration curl (1 exercise; nearest: none — `cable-straight-bar-biceps-curl.ts` for the cable, `standing-cable-leg-curl.ts` for a cable along the floor)

**Movement.** Back to the tower, D-handle from the lowest pulley between the feet, a step or two forward, then a deep squat-hinge in a wide stance with the right knee and foot turned out. The right upper arm hangs vertically with the elbow (inside of the upper arm just above it) pinned against the inside of the right thigh near the knee; the left forearm rests on the left thigh. The cable pulls the hand backward between the legs. Curl the handle "forward and upward in an arcing manner" until the forearm is about level ("resistance from the cable will be minimal beyond that point"), lower to straight.
- Stance: heels ±0.30…0.35 m (wide), right foot turned out 30–40°, left 15–20°.
- Start: `hip.flex` 75–90, `knee.flex` 70–90, `ankle.dorsi` 15–25, `root.pitch` 45–55 (torso 45–55° forward), `lumbar.flex` 0–10, `thoracic.flex` 5–15, right `hip.abd` 20–30, right `hip.rot` 20–30 (out); right arm: upper arm plumb in the room, i.e. `shoulder.elev` ≈ torso lean (45–55), `shoulder.plane` 85–95; `elbow.flex` ≤8; `forearm.pron` −80 (catalog: "palm facing forward" while standing; after the hinge the palm faces forward-down, i.e. supinated).
- End: `elbow.flex` 90–105 (forearm about level), upper arm unchanged.
- Load path: handle from ~0.30 m above the floor between the knees, arcing forward-up to knee height ~0.36 m in front of the elbow. The cable runs back nearly horizontally (outlet 0.28 m) between the feet.

**Engine notes.** `support: { kind: "standing" }` with both soles `required`. The elbow-on-thigh and forearm-on-thigh contacts are body-on-body (gap above): hold them with goals: `within(distance(upperArm/elbowTip_R, thighInner_R), 0, 0.02)` every frame and the left forearm on `thighFront_L`; `keepApart` so they don't sink past 1–2 cm. Grasp: D-handle "underhand". Load one hand toward the outlet behind. Two-key, `LIFT_FIRST`. The camera wants the near (right) side from the front three-quarter: the curl is between the knees.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Elbow pinned | "keeping your elbow pinned against your inner thigh": elbow region ≤2 cm from the inner thigh every frame | catalog; ACE biceps 2014 (pinned arm isolates the biceps) |
| Arm down | "directed down toward the ground with a straight elbow": upper arm within 10° of plumb; start elbow ≤8° | catalog |
| Finish | "once your forearm is approximately parallel to the ground": forearm within 15° of horizontal at the top (elbow ~90–105°) | catalog |
| Still | "the rest of your body should remain still": hips and knees move ≤3°, torso lean ≤3° | catalog |
| Stance | "fairly wide apart", working knee and foot turned out: heel spread ≥1.5 × hip width (≥0.55 m), right foot ≥25° out | catalog |

**Muscles.** Catalog: biceps group primary. Measured: the concentration curl reads significantly highest of 8 curls for the biceps and lowest for the front delt [ACE biceps 2014]. In the model, without the thigh's push the front/rear delt and lats may hold the arm against the cable's backward pull; that is the engine gap's cost.

**Clipping and realism risks.** Upper arm sinking into the thigh (≤2 cm); the D-handle and fist against the left knee or shin as it curls forward (keep the right hand ≥5 cm off the left leg: the wide stance does it); the cable along the floor between the feet against the right calf; the head dropping (neck neutral, `checkNeutralNeck`); heels lifting in the deep squat (`ankle.dorsi` ≤25).

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| cable-concentration-curl | base | 10 kg perSide | `LIFT_FIRST` (short arc) | right works; left forearm braced on the left thigh | the top stops at ~90–105°, not "fully flexed": the catalog says so; body-on-body contacts are an engine gap |

### Family 5: Cable wrist curls (2 exercises; nearest: `cable-straight-bar-biceps-curl.ts` for the standing bar; none for wrist motion)

**Movement.** Only the wrist flexes; the fingers would roll the handle to their last joints at the bottom (not modelled, see gaps).
- **Standing (two-handed):** low pulley, straight bar, shoulder-width underhand grip; curl to forearms level (elbows ~90°) and hold that static curl; the wrists go from extended ("palms forward, knuckles below the wrists") to fully flexed ("palms back toward you, knuckles above the wrists"). Upper arms at the sides (`shoulder.elev` 5–10, plane 90), `elbow.flex` 85–95 held, `forearm.pron` −80. `wrist.flex` start −55…−65 (extension), end +65…+75 (flexion) [Wrist ROM: active ~66° extension, ~74° flexion; engine −70…80]. The outlet sits under the hands so the cable is near vertical and square to the hand at mid-range.
- **Single-arm (facing away):** pulley near hip height behind; right arm hangs straight by the side (`shoulder.elev` 0–5, plane 90), elbow ≤5, palm forward (`forearm.pron` −80); the cable pulls the hand back toward the pulley. `wrist.flex` start −50…−60 (knuckles behind the wrist, "palm angled down"), end +60…+70 ("knuckles … in front of your wrist … palm angled diagonally forward and upward"). The free hand may hold the working triceps (body-on-body gap) or sit anywhere ("whichever position you prefer"): put it on the left hip / relaxed by the side.

**Engine notes.** `support: { kind: "standing" }`. Standing: bar `with` load, `support.bars`; single-arm: D-handle "underhand", one load. Two-key: start key = wrists extended; tempo: lift 1 s, lower 1.5–2 s (`LIFT_FIRST` is close: 1.3/2.0). Wrist motion is the whole rep: check `wrist.flex` range, not elbows. The fist stays closed (finger roll not modelled; say so in the spec). Shoulder in the single-arm version: the catalog says unopposed the cable pulls the arm behind the torso, held by "a static front raise effort" if the free hand doesn't help: expect the front delt to read although the catalog lists no secondary muscle; note it in the spec rather than tuning it away.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Forearms level (standing) | "keeping your forearms parallel to the ground": forearm within 10° of horizontal every frame; elbow 85–95° | catalog |
| Arm still (single) | "keeping your arm pinned by your side and your elbow straight": upper arm within 8° of the trunk's line, elbow ≤8° | catalog |
| Full flexion | standing "fully curl your wrists … knuckles up above your wrists"; single "knuckles … in front of your wrist": `wrist.flex` ≥60 | catalog; Wrist ROM |
| Stretch | "full range of motion that is comfortable … knuckles below/behind your wrists": `wrist.flex` ≤ −45 | catalog; Wrist ROM |
| Body still | "keep the rest of your body stationary": torso lean moves ≤2°, shoulder ≤3° | catalog |
| Grip width (standing) | "near shoulder-width apart": grips ±0.17…0.20 | catalog |

**Muscles.** Catalog: forearms (palmaris longus, FCR, FCU, FDS, FDP, FPL) primary; standing version adds biceps secondary (the static curl). No EMG study of cable wrist curls was found; the wrist flexors are the only movers by anatomy. In the model the forearm group should lead; the biceps (standing) holds a steady isometric load (~the bar's moment at 0.30 m) and must not flicker (keep the elbow angle steady).

**Clipping and realism risks.** Standing: bar against the belly at full flexion (bar ~0.25–0.30 m in front of the belly, fine); forearms into the ribs (upper arms at the sides, elbows 3–5 cm off the flank). Single-arm: the D-handle and fist behind the thigh at the stretch (hand passes 5–8 cm behind the thigh's side; keep ≥3 cm); the cable against the back of the forearm.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| standing-cable-wrist-curl | base standing; outlet (0, 0.28, +0.38); straight bar ±0.18 | 15 kg total | 1 s up, 0.2 s top, 1.5 s down, 0.3 s bottom | — | finger roll not modelled |
| single-arm-cable-wrist-curl | facing away, outlet (−0.19, 0.95, −0.55); D-handle, arm straight by the side | 7.5 kg perSide | same | right works; left hand on the left hip (catalog's triceps-hold is an engine gap) | catalog says instructions describe one of several setups (bench/thigh, facing low or high pulley): build the described one |

### Family 6: Single-arm cable front raise, facing away (1 exercise; nearest: `cable-front-raise.ts`)

**Movement.** Facing away from the tower with the handle under the right arm; walk forward until the straight arm is pulled behind the torso to the end of comfortable shoulder extension, "forearm and upper arm … a straight line with the cable that is diagonally angled forward and upward from the pulley". Staggered stance, hip-width, knees mildly bent, chest up. Sweep the straight arm forward and up ("the side of your shoulder … the center of a clock") to about level in front, palm down; lower back behind the body.
- The same line-up arithmetic as the Bayesian curl: outlet 0.80 m high, ~0.90 m behind the shoulder, 0.06 m outside it (x −0.25), so the cable runs past the right hip rather than through it.
- Start: `shoulder.elev` 40–50, `shoulder.plane` −90 (behind), `shoulder.twist` 0, `elbow.flex` 3–10, `forearm.pron` +80 (overhand: "palm facing back toward the cable"), `wrist.flex` 0. Body: left foot forward 0.30 m, heels 0.18–0.24 apart, knees 8–15°, `hip.flex` 5–10, lean 3–8°.
- End: `shoulder.elev` 85–95, `shoulder.plane` 85–90, twist 0, elbow 3–10, palm down. `clavicle.elev` up to ~15 (upward rotation).
- Path: the hand sweeps a 0.69 m-radius arc in the sagittal plane through x −0.20…−0.25, from ~0.5 m behind the hip (y ~0.95) past the thigh (y ~0.75, 5–8 cm lateral of the thigh's outer surface) to straight ahead at shoulder height (y 1.43, z +0.69). Total sweep 130–140°.

**Engine notes.** `support: { kind: "standing", stance: "staggered" }`. D-handle, "overhand", one load. Two-key, `hypertrophyTempo("toEnd")`. **Gimbal:** the sweep passes the arm straight down, where `shoulder.plane` flips from −90 to +90: hints must not interpolate plane linearly through 0 elevation. The rep is the weight's path solved per frame, so give the solver a waypoint or hold the arm in the sagittal plane with a goal (the grip's x within 0.03 of the shoulder's) and let plane be whatever the solve finds; if the solver pops at the bottom, author it as two waypoints (start behind, mid at `shoulder.elev` 10 plane 90, end in front) with `duration`s summing to the tempo.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Elbow straight | "While keeping your elbow straight, sweep your arm": ≤12° every frame | catalog; cable-front-raise (15) |
| Level finish | "until your arm is approximately parallel to the ground": 80–100° above straight down at the top | catalog |
| Behind start | "pull your arm backward at an angle behind your torso through a range that your shoulder mobility permits": ≥25° behind the trunk's line at the start | catalog |
| Body still | "the rest of your body should remain stationary": lean moves ≤4°, knees and hips ≤4° | catalog |
| Stance | staggered, "approximately hip width", "mildly bending your knees": stagger 0.20–0.40 m, heels 0.15–0.30 apart, knees 5–20° | catalog |
| Wrist | "your wrist should be straight throughout": ≤15° | catalog |
| Palm | "palm facing down toward the ground" at the top: palm normal within 25° of −Y | catalog |

**Muscles.** Catalog: front delt primary, side delt secondary; description adds upper pec, supraspinatus. Measured: the frontal raise is led by the anterior deltoid with the pectoralis major (clavicular) working clearly; the medial deltoid works less than in lateral raises [Coratella 2020]. The cable loads the bottom, where a dumbbell front raise is unloaded (the cable's pull is across the arm when the arm is behind the body).

**Clipping and realism risks.** Hand and handle passing the right thigh and hip at the bottom of the sweep (keep the grip ≥4 cm lateral of `thighOuter_R`); the cable against the right buttock and hip early in the sweep (the outlet's 6 cm outside offset); the arm crossing the trunk's plane through the gimbal; the shoulder at its extension limit at the start.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| single-arm-cable-front-raise | base | 7.5 kg perSide | `hypertrophyTempo("toEnd")` | right works; left hand rests on the left hip (catalog: "resting by your side or on top of your hip bone") | catalog's "near hip height" pulley (0.95) can't make the arm and cable one line for this lifter; use 0.80 |

### Family 7: Cross-body single-arm cable lateral raises (7 exercises; nearest: `standing-dumbbell-lateral-raise.ts` for the raise, `cable-shoulder-external-rotation-with-arm-at-side.ts` for a tower turned to the side; no builder)

**Movement.** The tower stands on the non-working (left) side; the right hand (or right forearm cuff) is pulled toward it, across or beside the body; the straight arm sweeps out and up to a "half of a T-shape" (upper arm about level), palm down at the top, then lowers back toward the pulley. Free left hand holds the tower (gap: column handle) except where noted. Body still; scapula "move naturally".

Base settings (`single-arm-high-cable-lateral-raise`):
- Outlet (+0.60, 1.00, +0.35) (waist height; "a small step backward, so that the cable is slightly in front of you"). Square stance, heels ±0.15, knees 3–8°, upright (lean ≤5°).
- Start: hand "just in front of your opposite side's thigh", palm toward the pulley: `shoulder.elev` 20–30, `shoulder.plane` 120–140 (forward and across), `shoulder.twist` 0…+20, `elbow.flex` 3–10, `forearm.pron` 0…+20, grip at ≈ (+0.08, 0.85, +0.25). "Elbow just in front of your torso."
- End: `shoulder.elev` 85–95, `shoulder.plane` 15–30 (a few degrees forward of the frontal plane; the scapular plane is ~30°), `shoulder.twist` 0…+10 (neutral; external rotation raises front and side delt activity [Coratella 2020] but the catalog asks palm down), `elbow.flex` 3–10, `forearm.pron` +60…+80 (palm down), `clavicle.elev` 10–18.
- The cable must stay in front of the trunk: at the top the line from the outlet to the hand (≈ −0.85, 1.44, +0.30) crosses the midline at z ≈ +0.33, 0.20 m in front of the sternum. A raise in the pure frontal plane (plane 0) brings it to z ≈ +0.15, into the chest: keep plane ≥15 or move the outlet forward.

Variant geometry:
- **Cuffed:** as base; the cuff on the right forearm 0.05 m above the wrist (missing anchor), hand open and relaxed, `forearm.pron` free (palm faces the pulley at the start, down at the top per catalog).
- **Cable in front of body:** outlet (+0.60, 0.28, +0.30) (lowest); "slightly lean forward by hinging at your hips, slightly bend your elbow": lean 8–15° held, `elbow.flex` 10–20 held; start hand in front of the left thigh (`shoulder.plane` 125–140, elev 20–30); end upper arm "close to parallel" (elev 80–95, plane 20–35).
- **Cable between the legs:** outlet (+0.50, 0.28, 0) lowest; staggered stance with the left (pulley-side) foot 0.20 m forward and the right 0.20 m back of the outlet's line ("one foot a little in front of the pulley and your other foot a little behind"), knees 8–15° ("a slight bend in your knees"). Start: arm "in a vertical position close to your body", hand by the right hip: `shoulder.elev` 5–15, `shoulder.plane` 60–100, palm in toward the pulley (`forearm.pron` 0). End: elev 85–95, plane 0–20. Finish of the lowering: "arm lightly contacts your torso" (upper arm 0–3 cm from the flank). The cable rises from the outlet between the front left shin and the rear right shin, crossing the body's midline at y ≈ 0.55–0.70: ~0.10–0.15 m from each leg with the 0.40 m stagger.
- **Leaning:** as between-the-legs (same outlet, same staggered stance, same start and end) plus the lean: the whole body tilts 15–25° away from the tower (`root.roll` +15…+25, right ear down), held by the straight left arm on the column handle at ~1.35–1.45 m; the near (left) foot ~0.30–0.35 m from the column. The raise's end is "upper arm close to parallel with the ground" in the room, so with the body tilted the arm is 105–115° from the trunk. Lean held every frame ("maintain this leaned body position").
- **Behind the back:** outlet (+0.50, 0.85, −0.35) ("near wrist height", "the cable is slightly behind you"); start hand "just behind your buttocks with your palm facing the pulley": `shoulder.elev` 20–30, `shoulder.plane` −130…−150 (behind and across), arm "predominantly pointing downward … angled backward just enough" (hand 4–8 cm behind the sacrum's surface). End: elev 85–95, `shoulder.plane` −5…+10 ("move your arm slightly forward so that your elbow finishes in alignment with your shoulders when viewed from your side"), palm down. The cable crosses behind the lower back at z ≈ −0.21 at the top: 0.08 m clear of the lumbar surface.
- **Cross-body Y-raise:** outlet (+0.55, 0.28, +0.30) lowest; "take a step forward with your foot that is further away from the pulley": right foot 0.25 m forward. Start as in-front-of-body (hand across in front of the left thigh). End: "angled out to the side and mildly upward": `shoulder.elev` 100–120, `shoulder.plane` 30–45 (a Y in the scapular plane), palm down-forward. Path: "initially arc forward in front of you as it moves across your body … more lateral raise motion than front raise": a straight joint-space blend from (elev 25, plane 130) to (elev 110, plane 35) passes through about (elev 68, plane 82): in front of the chest. Good enough for two keys; if the solve cuts across the torso, add a mid waypoint at elev 65 plane 85. Chest and belt buckle "straight ahead": `thoracic.twist` and `lumbar.twist` ±5.

**Engine notes.** Support: `standing` (square variants), `{ kind: "standing", stance: "staggered" }` (between legs, Y-raise), leaning: `{ kind: "planted", contacts: [footContact("L"), footContact("R"), { kind: "hold", anchors: ["grip_L"] }] }` with the column handle as a machine grasp. Free hand on the column handle (`machine.grasp("L", "upright")` once it exists) or braced flat on the column face as a fallback. Working grasp: D-handle, "neutral" at the start turning overhand; the cuffed version has no grasp on the right (`grips: "relaxed"`), load at the new `wristCuff_R` anchor. Two-key with `hypertrophyTempo("toEnd")`. The tower's `yawDeg` is +90 (it stands on the lifter's left, its pulley facing him along −X), so `pos.x` = outlet.x + 0.31, `pos.z` = outlet.z. Give the torso `steady` and twist ±5; least effort will otherwise turn the chest toward the cable (catalog forbids it in the Y-raise).

**Form points.**

| Point | Form | Source |
|---|---|---|
| T at the top | "your upper arm is close to parallel with the ground … half of a 'T-shape'": humerus 80–100° from hanging in the room (Y-raise: 100–125°) | catalog; Kolber 2014 (not above ~90–100 for comfort) |
| Elbow | "without bending your elbow"/"elbow straightened": ≤12° (in-front-of-body: 10–25° held, "slightly bend your elbow … maintain") | catalog |
| Palm down at the top | "your palm should be facing down": palm normal within 30° of −Y | catalog |
| Stretch start | high/cuffed/Y: "hand … just in front of your opposite side's thigh … elbow just in front of your torso": grip x ≥ 0 (past the midline) and z 0.15–0.35; behind-back: hand behind the buttocks, grip z ≤ `sacrum`.z − 0.03; between-legs/leaning: "arm lightly contacts your torso": upper arm ≤3 cm off the flank | catalog |
| Behind-back finish | "elbow finishes in alignment with your shoulders when viewed from your side": elbow z within ±0.06 of the shoulder joint's | catalog |
| Body still | "the rest of your body should remain stationary": lean and knees move ≤4°, no trunk twist ≥6° | catalog |
| Lean held (leaning) | "maintain this leaned body position": tilt 15–25°, moving ≤3°; left elbow ≤10° | catalog |
| Hinge held (in front) | "slightly lean forward … maintain": 5–15° held | catalog |
| Shoulder girdle | "let your shoulder blade move naturally": `clavicle.elev` ≤ `clavicleRhythm(elev)` + 6° (no shrugging the weight up) | catalog; body.ts rhythm |

**Muscles.** Catalog: side delt and supraspinatus primary; front delt and upper trap secondary (Y-raise: front delt primary too). Measured: dumbbell and cable lateral raises read alike on EMG and grow the lateral deltoid alike; the cable keeps the deltoid loaded at the bottom, where the arm is lengthened across the body [Larsen 2025, citing Botton 2013]. In the lateral raise the medial and anterior deltoid lead, the upper trapezius works clearly, the pectoralis and triceps are quiet; turning the humerus outward raises anterior and medial deltoid activity [Coratella 2020]. Shoulder raises above 90° are associated with impingement signs in gym-goers [Kolber 2014]: the T finish at ~90° is the safe range.

**Clipping and realism risks.** The cable crossing the trunk (in front: keep its closest point ≥4 cm from `sternum`/`belly`/`thighFront`; behind: ≥4 cm from the sacrum and lumbar back); between the legs: against the inner thighs and shins (≥5 cm; stagger ≥0.35 m); the hand and handle passing in front of the left thigh at the start (≥3 cm); the upper arm against the flank at the start of the between-legs/leaning variants (contact "lightly": ≤1 cm sink); the free arm's hand on the column (needs the handle, or the palm flat on the column face, never floating); the leaning body's near foot against the tower's base bar (`base_front`, 0.6 m along X at tower-local z −0.36: the foot must stay outside it).

**Variants.**

| slug | Differs from base (exact settings) | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| single-arm-high-cable-lateral-raise | base: outlet (+0.60, 1.00, +0.35), square stance | 10 kg perSide | `hypertrophyTempo("toEnd")` | right works; left holds the column | needs the column handle (or flat-palm fallback) |
| single-arm-cable-cuffed-lateral-raise | as base; wrist cuff on the right distal forearm, hand relaxed; load at `wristCuff_R` | 10 kg perSide | same | right works; left holds the column | missing wrist-cuff anchor and cuff sizing |
| single-arm-cable-lateral-raise-with-cable-in-front-of-body | outlet (+0.60, 0.28, +0.30); lean 8–15° held; elbow 10–20° held; no column hold (catalog doesn't mention one: left arm relaxed) | 7.5 kg perSide | same | right works; left relaxed | none |
| single-arm-cable-lateral-raise-with-cable-between-legs | outlet (+0.50, 0.28, 0); staggered (left foot forward 0.20, right back 0.20); start arm by the side, ends at "lightly contacts your torso" | 7.5 kg perSide | same | right works; left holds the column | column handle; cable-between-legs clearance |
| leaning-cable-lateral-raise | as between-legs + whole-body tilt 15–25° away, left arm straight on the column handle at ~1.40 m | 7.5 kg perSide | same | right works; left hangs on the column | **needs the column handle** (a `hold` contact); can't be built until it exists |
| single-arm-behind-the-back-cable-lateral-raise | outlet (+0.50, 0.85, −0.35); start hand behind the buttocks, plane −140; end plane ~0 | 7.5 kg perSide | same | right works; left holds the column | column handle; cable-to-back clearance tight |
| single-arm-cross-body-cable-y-raise | outlet (+0.55, 0.28, +0.30); right foot 0.25 forward (staggered); end elev 110, plane 35 | 7.5 kg perSide | same | right works; left holds the column | column handle; possible mid waypoint |

### Family 8: Cable Lu raise (1 exercise; nearest: `standing-dumbbell-lateral-raise.ts`, `cable-rope-overhead-triceps-extension.ts` for the overhead shoulder; no builder)

**Movement.** Pulley at shoulder height on the working (right) side, no attachment: the right fist holds the cable's ball stop, the cable leaving the little-finger side. Walk out until the straight arm, raised out to the side in line with the cable, feels tension. Feet hip-width, upright, palm forward. Sweep the arm "upward and inward … biceps toward your ear" to fully overhead; lower until the elbow is near shoulder height (arm about level). So the rep runs from 90° to ~165–175° of abduction: the top half of a Lu raise, which the catalog keeps loaded by the cable's pull toward the side.
- Start: `shoulder.elev` 85–95, `shoulder.plane` 0–15, `shoulder.twist` −30…−60 (external, which keeps the palm forward as the arm rises; anatomical palm-forward abduction), `elbow.flex` 3–15 ("mostly straight"), `forearm.pron` −30…0, `wrist` straight. Heels ±0.12 (hip width), knees 0–5°.
- End: `shoulder.elev` 160–172, `shoulder.plane` 0–20, `clavicle.elev` 25–30 (upward rotation and elevation: the engine's `clavicleRhythm` gives 30 at 170°), hand above the head, the upper arm beside the ear (≤0.08 m).
- The cable runs from the outlet (−1.55, 1.44, 0) to the hand: at the top it passes ~0.6 m above the right shoulder. No clearance issue.

**Engine notes.** `support: { kind: "standing" }`, `legsAlike`. Grasp: `cableAttachment("ball", "prop-cable-ball")`, handle `grip: "ball-stop"`, oriented so the cable leaves the ulnar side (palm normal toward −Y in the prop frame, the eye on +Y turned toward the pulley). One load, `eye` 0.022. Two-key, `hypertrophyTempo("toEnd")`. **Gimbal near 180°:** the overhead triceps spec caps elevation at 162° to keep the shoulder out of its gimbal; take 160–165° as the top and say so (the catalog's "as close to fully overhead as your shoulder mobility comfortably permits" covers it). Healthy shoulder flexion/abduction ~165° [Soucie 2011].

**Form points.**

| Point | Form | Source |
|---|---|---|
| Overhead | "finish with your arm fully overhead or as close to fully overhead as your shoulder mobility comfortably permits": humerus ≥155° from hanging | catalog; Soucie 2011 |
| Low end | "lowering your arm toward the pulley until your elbow is close to shoulder height … close to parallel to the ground": 80–100° | catalog |
| Elbow | "mostly straight … slightly bent or fully straight": ≤20° | catalog |
| Wrist | "your wrist should be straight … keep your wrist straight": ≤15° | catalog |
| Upright, not slouched | "avoid standing with your shoulders rolled forward": `clavicle.prot` ≤10; lean ≤5° | catalog |
| Body still | "keep the rest of your body stationary": no side bend toward or away from the cable ≥5° | catalog |
| Palm | "with your palm facing forward": palm normal within 30° of +Z at the start | catalog |

**Muscles.** Catalog: side delt and supraspinatus primary; front delt, upper trap, serratus secondary; "biases your upper trap and serratus anterior to a greater degree than standard lateral raises". Measured: no study of the Lu raise [Lu raise, BoxRox]; the serratus works hardest in exercises with much scapular upward rotation, such as abduction in the scapular plane above 120° [Ekstrom 2003], which is this whole rep. Expect the upper trap and serratus to rise sharply above 120° and the deltoid to lead throughout.

**Clipping and realism risks.** Hand and ball into the head at the top (upper arm by the ear but ≥4 cm off `headSide_R`); the shoulder pinned at its elevation limit or flipping plane through the gimbal; the trunk side-bending away from the cable to fake height (hold `lumbar.bend`/`thoracic.bend` ±5); the fingers' wrap on a 44 mm ball (the `ball-stop` grip exists for this).

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| cable-lu-raise | base | 5 kg perSide | `hypertrophyTempo("toEnd")` | right works; left hand on the left hip | the catalog's range is 90°→overhead, not hanging→overhead as Lu does it with plates; follow the catalog |

### Family 9: Cable upright row (1 exercise; nearest: `smith-machine-shrug.ts` (bar held at the thighs), `cable-straight-bar-biceps-curl.ts` (low-pulley bar); no builder)

**Movement.** Low pulley, straight bar, shoulder-width overhand grip, a small step back so the cable is mildly diagonal. Start: elbows straight, bar in front of the thighs, upper arms slightly forward. Drive the elbows "upward and out to your sides" while bending them; the bar travels "predominantly vertically" and slightly back toward the body, to about the lower chest with the upper arms "close to parallel to the ground". Lower to straight arms.
- Grip: hands ±0.18…0.20 (≈1.0 × biacromial breadth); wider raises deltoid and trapezius activity [McAllister 2013] but the catalog says shoulder width.
- Start: `shoulder.elev` 5–10, `shoulder.plane` 70–90, `shoulder.twist` +20…+40 (internal: elbows point out), `elbow.flex` 3–10, `forearm.pron` +80, `wrist.flex` 0…+10.
- End: `shoulder.elev` 80–90, `shoulder.plane` 10–30 (elbows out to the sides, a little forward), `shoulder.twist` +40…+70 (internal), `elbow.flex` 95–120, elbows above the wrists, bar at y 1.20–1.32 (sternum to lower chest), 0.10–0.15 m in front of the chest; `wrist.flex` +20…+40 (the bar hangs from flexed wrists at the top, unavoidable with a straight bar); `clavicle.elev` 10–20 (the traps work: shrug follows).
- Path: the bar rises ~0.45–0.55 m within 2–5 cm of the body's front, drifting 3–6 cm back toward the body.

**Engine notes.** `support: { kind: "standing" }`, `support.bars: [["grip_L","grip_R"]]`. Bar grasped "overhand" with `keepGraspSpan`, load on `grip_L` `with: "grip_R"`, `eye` 0.082, outlet (0, 0.28, +0.40). Two-key, `hypertrophyTempo("toEnd")`. Don't use `SHOULDERS_SET` (the traps are primary): allow `clavicle.elev` up to 25. Internal rotation near the top approaches the engine's +100 limit at 90° elevation only if the elbows go above the shoulders: cap at 90°.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Height | "people often can lift their upper arms until they are close to parallel to the ground": humerus 75–92° from hanging at the top; not above shoulder height | catalog; Schoenfeld 2011; Kolber 2014 |
| Elbows lead | "driving your elbows upward and out to your sides": elbows above the wrists (elbow y ≥ grip y) at the top | catalog |
| Bar path | "predominantly vertically, but … slightly back toward you": bar within 0.15 m of the chest/belly front at every frame, horizontal drift ≤0.08 m | catalog |
| Bottom | "returned to the starting position with straight elbows … bar … in front of your thighs": elbows ≤10°, bar 2–10 cm in front of the thighs | catalog |
| Grip | "approximately a shoulder-width grip and an overhand grip": 0.8–1.2 × biacromial, `forearm.pron` ≥ +70 | catalog; McAllister 2013 |
| Arms slightly forward | "upper arms slightly in front of your body" at the start: 3–12° | catalog |

**Muscles.** Catalog: side delts and upper traps primary (supraspinatus), front delts secondary. Measured: deltoid and trapezius activity rise and biceps activity falls as the grip widens [McAllister 2013]; at shoulder width the biceps works clearly (elbow flexion against the load).

**Clipping and realism risks.** The bar against the belly, chest and chin (keep ≥3 cm; the cable's backward drift pulls it toward the body); forearms against the chest at the top; bar against the thighs at the bottom; wrists bent past 40°; the elbows rising above the shoulders.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| cable-upright-row | base | 30 kg total | `hypertrophyTempo("toEnd")` | — | catalog calls the overhand grip "AKA reverse grip" (the reverse curl's wording): it means palms back; ignore the alias |

### Family 10: Cable shrugs (4 exercises; nearest: `smith-machine-shrug.ts`)

**Movement.** Elbows straight throughout; only the shoulder girdle moves. Bilateral: low pulley, bar in front of the thighs, overhand shoulder width, a step back if needed. Unilateral: the tower on the working (right) side, a D-handle in the right hand with the palm facing the body's side, the arm in line with the cable.
- **Cable shrug (bar):** start `clavicle.elev` −5…−10 ("a little lower than where they are normally situated"), `clavicle.prot` 0…+5; end `clavicle.elev` +25…+35 (engine max 35; active clavicle elevation ~40–45° [SC joint]), `clavicle.prot` −5…+5. `shoulder.elev` 5–10 plane 80–90, elbows ≤8°, `forearm.pron` +80; neck neutral (`neck.flex` −5…+10). The bar rises ~0.08–0.12 m.
- **Single-arm cable shrug:** outlet (−0.40, 0.28, 0); "stand … above the pulley … step out … until you do [feel tension]": the arm 5–10° out from vertical toward the pulley (`shoulder.elev` 5–10, plane 0), `forearm.pron` 0 (palm to the side). Start: right `clavicle.elev` −8…−12 ("lower than your other side"); end +25…+35 ("up toward your earlobe"); left side stays ~0. No side bend: `lumbar.bend` and `thoracic.bend` ±4.
- **Shrug-in:** outlet (−0.80, 0.28, 0); the arm "diagonally out to the side and downward in line with the cable": `shoulder.elev` 20–30, plane 0, elbow ≤8. Start: right `clavicle.elev` −8…−12 and `clavicle.prot` +10…+20 ("pull your shoulder blade downward and out toward the pulley"); end: `clavicle.elev` +25…+35 and `clavicle.prot` −15…−25 ("upward while simultaneously pulling them in toward your body's midline", i.e. elevated and retracted). Feet shoulder width (±0.18), knees 10–15° ("athletic stance"), chest up, torso upright (no side bend ≥4°).
- **Pause shrug-in:** the same with a ~2 s hold at the top.

**Engine notes.** Bilateral: `support: { kind: "standing" }`, bar `with` load and `support.bars`, `eye` 0.082; like `smith-machine-shrug.ts`, let the bar rest against the thighs at the bottom only if it touches (`support.leans`), but on a cable stepped back it usually hangs 3–6 cm off them. Unilateral: `standing` + `legsAlike`; D-handle "neutral"; one load. Two-key; start key = depressed. Tempo `hypertrophyTempo("toEnd", pause)`: plain shrugs pause 0.4 s at the top; the pause shrug-in sets the top pause to 2.0 s. Don't apply `SHOULDERS_SET`; the shrug *is* the clavicle. Elevation and retraction share the clavicle: least effort may trade one for the other: write both as key-goal ranges.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Range up | "shrug your shoulders upward through your available range" / "up toward your earlobe": `clavicle.elev` ≥ +22 at the top | catalog; SC joint |
| Range down | "a little lower than where they are normally situated" / "lower than your resting side's shoulder": `clavicle.elev` ≤ −4 at the bottom (unilateral: ≥8° below the other side) | catalog |
| In and up (shrug-in) | "upward while simultaneously pulling them in toward your body's midline": `clavicle.prot` falls ≥20° from bottom to top | catalog; Pizzari 2014 |
| Elbows straight | "keeping your elbows extended" / "as you keep your elbow straight": ≤10° | catalog |
| Neck | "keep your neck in a neutral position … looking straight ahead": `neck.flex` −10…+15, head level | catalog |
| No side bend | "avoid letting the cable's resistance bend your torso toward the pulley": lumbar + thoracic bend ≤5° | catalog |
| Arm in line (unilateral) | "keeping your straight arm aligned with the cable": arm within 10° of the cable | catalog |
| Pause | "pause in the fully shrugged-in position … about two seconds": top hold 1.5–2.5 s | catalog |
| Lowering | "avoid letting the cable abruptly yank your arm": lowering ≥ lift, 1.5–3 s | catalog; `checkControlledLowering` |

**Muscles.** Catalog: upper trapezius and levator scapulae primary; forearms (grip) and upper back secondary; shrug-ins add retraction (middle trap, rhomboids) and trunk side-bending resistance. Measured: the unilateral shrug gives the highest upper-trapezius activity of ten scapular exercises [Ekstrom 2003]; a shrug with the arm abducted ~30° (the shrug-in's arm line) raises upper and lower trapezius and serratus activity over a shrug at 0° [Pizzari 2014]. Obliques/quadratus lumborum on the free side hold the trunk upright against the unilateral load.

**Clipping and realism risks.** Shoulders into the ears or head (`clavicle.elev` ≤35 keeps the acromion clear); the neck poking forward (hold `neck.flex`); the bar against the thighs (≥2 cm or a declared lean); unilateral: the trunk leaning away from the cable to lift instead of shrugging, and the handle against the right thigh's side (the arm is out 5–30°, so ≥5 cm).

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| cable-shrug | bar, outlet (0, 0.28, +0.35), grips ±0.19, overhand | 90 kg total (near a typical 90–100 kg stack's top; hand feels 45) | 1.5 s up, 0.4 s top, 2 s down | — | catalog also allows a multi-grip curl bar (missing); use the straight bar |
| single-arm-cable-shrug | D-handle, outlet (−0.40, 0.28, 0), arm 5–10° out | 50 kg perSide | same | right works; left hand on the left hip | none |
| cable-shrug-in | D-handle, outlet (−0.80, 0.28, 0), arm 20–30° out, elevation + retraction | 40 kg perSide | same | right works; left relaxed or out to the side | none |
| pause-cable-shrug-in | as shrug-in, top pause 2.0 s | 35 kg perSide | 1.5 s up, **2.0 s top**, 2 s down, 0.3 s bottom | right works | none |

### Family 11: High-pulley triceps pushdowns (5 exercises; nearest: `cable-straight-bar-triceps-pushdown.ts`, `cable-rope-triceps-pushdown.ts`, `single-arm-underhand-grip-cable-triceps-pushdown.ts`)

**Movement.** Highest pulley (1.94), facing it, a step back and a slight forward hinge held; upper arms pulled down to the sides with the elbows close to fully bent, hands in front of the chest; extend the elbows until straight with only the forearms moving; return to fully bent. The settled numbers in `docs/form/arms.md` apply: lean 14–15° held, upper arms ~13° forward of the torso and still, start elbow ≥130°, lockout 6–7°, wrists ≤15–20°, shoulders set.
- Start: `hip.flex` 12–18, `knee.flex` 5–12, `root.pitch` 12–16, `shoulder.elev` 10–16, `shoulder.plane` 85–95, `elbow.flex` 132–140, wrists 0 ±15.
- End: same shoulder, `elbow.flex` 4–8.
- Bar/V-bar finish in front of the thighs (2–8 cm); rope ends spread to ±0.15…0.22 m, "slightly out to the sides of your torso" for the diverging pushdown; the single-arm hand finishes "by your side" (grip within 0.10 m of the thigh's side, x ≈ −0.20…−0.25).

**Engine notes.** As the three existing specs: `support: { kind: "standing" }`, tower `pulleyY: 5` (clamped to the top), outlet z +0.40 (rope), +0.45 (bar), +0.60 (single arm, x −0.23). Rope: `cableRope(body, "rope", { strand })`; V-bar: `cableAttachment("vbar", "prop-v-bar")` with `grip_L/R` at ±0.055, eye 0.24 ahead of the grips (it turns to face up toward the pulley, so the V's eye hangs above the hands); straight bar underhand: style "underhand" on the bar; single arm: ball stop (neutral) or D-handle (overhand). Two-key, `LIFT_FIRST`-equivalent (push 1.3 s, lockout 0.35 s, return 2 s, stretch 0.3 s). Reuse `checkLeanHeld`, `armFromTorso`, `checkShouldersSet`.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Lean held | "slightly lean forward by hinging at your hips. Maintain this slight torso lean": 5–20° held, drift ≤6° | catalog; arms.md |
| Arms at the sides | "Pull your upper arms down and back until they are at your sides … Maintain this upper arm position": −20…+20° from the trunk's line, moving ≤12° | catalog; arms.md; ACE pushdown |
| Start bent | "elbows close to fully bent": ≥130° | catalog; Soucie 2011; arms.md |
| Lockout | "extending your elbows until they are straightened": ≤10° | catalog |
| Finish place | bar/V-bar "in front of your thighs"; single arm "by your side"; diverging rope "hands finishing slightly out to the sides of your torso": rope ends ≥0.30 m apart at lockout | catalog |
| Grip | V-bar "palms facing at an angle downward and inward" (`forearm.pron` +30…+60); underhand bar "an underhand grip such that your palms are facing back toward you" (supinated, `forearm.pron` ≤ −70); single-arm neutral 0 ±15; single-arm overhand ≥ +70 | catalog |
| Wrists | "keeping your wrists fairly straight" (V-bar, overhand): ≤20° | catalog |
| Elbow flare (diverging) | "allow your elbows to flare slightly out": elbows 0.02–0.08 m wider at lockout than at the start, never forward/back of the trunk's line by >12° | catalog |
| Shoulders | no shrug, no rolling forward to finish | arms.md; ACE pushdown |

**Muscles.** Catalog: triceps (lateral, long, medial heads) primary. Measured: with the arm at the side the long head leads the force [Kholinne 2018]; the overhead position grows the long head more than the pushdown [Maeo 2023]; among triceps exercises the rope pushdown reads a little above the bar pushdown [ACE triceps 2011]. Forearm flexors hold the grip; the underhand bar loads the wrist flexors and lets the forearms read high (arms.md: the existing underhand single-arm rep's forearms at 66–67%).

**Clipping and realism risks.** Elbows pressed into the ribs (they sit beside, not into); the rope's strands crossing the forearms as the ends spread (arms.md: held shoulders-set tightly crossed them, so the rope's retraction allowance is −27°); the V-bar's eye body against the wrists; the bar against the thighs at lockout (2–8 cm); the cable against the face at the start (outlet ≥0.40 m ahead keeps it off the nose); underhand grip on a straight bar twisting the wrists past 20°.

**Variants.**

| slug | Differs from base (exact settings) | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| cable-v-bar-triceps-pushdown | V-bar, `forearm.pron` +45, hands ±0.055; outlet z +0.45 | 25 kg total | base | — | none |
| underhand-grip-cable-straight-bar-triceps-pushdown | straight bar underhand, hands ±0.14…0.18 (catalog gives no width; shoulder width or a little narrower), `forearm.pron` −80 | 20 kg total | base | — | width unstated in the catalog |
| cable-dual-rope-diverging-triceps-pushdown | `cableRope` with `strand` 0.40 (a 36–40 in long rope [Rogue rope; Power Systems] less stoppers, or two ropes pulled to one side), ends spread to ≥0.30 m at lockout, elbows flare 2–8 cm | 25 kg total | base | — | catalog allows a long strap with loops: depict the rope |
| single-arm-neutral-grip-cable-triceps-pushdown | ball stop, `forearm.pron` 0, outlet x −0.23 z +0.60 | 12 kg perSide | base | right works; left hand relaxed or on the hip | catalog's other option is a rope end; the ball is what the photos show and is built |
| single-arm-overhand-grip-cable-triceps-pushdown | D-handle overhand, `forearm.pron` +80, outlet x −0.23 z +0.60 | 12 kg perSide | base | right works; left relaxed | none |

### Family 12: Low-to-high cable overhead triceps extensions (3 exercises; nearest: `cable-rope-overhead-triceps-extension.ts`)

**Movement.** Pulley at waist height (1.00) behind; facing away, the attachment held behind the head with the upper arms raised high and the elbows close to fully bent; staggered stance, slight forward hinge, held. Press up until the elbows are straight, the attachment above the head; return to the deepest comfortable bend. The existing rope rep's settled numbers: front heel 0.18 m ahead, lean 22°, upper arms 144° from the trunk's line (check ≥140°), stretch 139°, lockout 6°, wrists ≤15°; elevation capped at 162° to stay off the gimbal.
- Start (stretch): `shoulder.elev` 140–150 relative to the trunk, `shoulder.plane` 85–95, `elbow.flex` 130–140, hands behind the head at y ~1.55–1.65, 0.08–0.15 m behind the occiput.
- End: same upper arm, `elbow.flex` ≤8, attachment above the head at y ~1.95–2.05.
- Straight bar: overhand, hands ±0.15…0.20 (palms forward/up). V-bar: neutral grips ±0.055.
- **Single arm:** upright torso ("lower back … near a neutral position"; lean ≤8°), knees slightly bent, the foot opposite the working arm (left) stepped forward. Upper arm "vertical … by the side of your head": elevation 155–165 (capped 162), plane 90–110 (a little across, behind the head), `shoulder.twist` external −10…−30, `elbow.flex` 135–145 at the stretch ("fully bent"; "typical to … bend beyond 90°"), ≤8 at the top. Grip: ball stop (or D-handle/rope end), neutral. Free (left) hand "by your side or on the cable station's beam": relaxed by the side.

**Engine notes.** `support: { kind: "standing", stance: "staggered" }` and `armsAlike`/`mirrored(…, { legs: false })` for the two-handed ones. Tower `yawDeg` 180, outlet (0, 1.00, −0.80); single arm outlet x −0.10 (behind the right half of the head). Straight bar: `graspProp` both hands on the bar, `keepGraspSpan`, `with` load, `eye` 0.082. V-bar: `grip_L/R`, eye 0.24 (the V points down toward the pulley behind). Two-key; start key = stretch, `LOWER_FIRST`-equivalent (press 1.3 s, top 0.35, lower 2 s). Elevation cap 162°.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Arms overhead | "upper arms are raised up high" / single "upper arm should remain in a vertical position by the side of your head": ≥140° from the trunk's line (single: ≥150°) | catalog; Maeo 2023; arms.md |
| Elbows high | "While keeping your elbows high … press": upper arm moves ≤9° | catalog; arms.md |
| Stretch | "elbows as close to fully bent as you can": ≥130° | catalog |
| Lockout | "extending your elbows until they are straightened … above your head": ≤10°, attachment above the top of the head | catalog |
| Stance | two-handed: "staggered stance … slightly lean forward … Maintain": stagger 0.15–0.35 m, lean 10–25° held; single: upright, lean ≤8°, slight knee bend 5–15° | catalog |
| Wrists | "fairly straight wrists": ≤15–20° | catalog |
| Head clear | "If the cable contacts the back of your head … tuck your chin": cable ≥2 cm from `occiput`/`headTop` every frame | catalog |

**Muscles.** Catalog: triceps primary; stretched: all heads + anconeus. Measured: overhead extension grew the long head 1.5× more than the pushdown [Maeo 2023] (Stasinaki 2018 found no difference in novices; arms.md); from 90° of shoulder elevation up the medial head produces the most force [Kholinne 2018].

**Clipping and realism risks.** The cable and attachment against the back of the head and neck (outlet below and behind: the cable runs up the back of the head at the stretch; chin tuck `neck.flex` 10–20 and the hands behind, not above, the head); bar against the head top at the stretch; elbows flaring wide (bar ±0.15–0.20 keeps them shoulder width); shoulder in its gimbal near 162°; the single arm's hand into the opposite shoulder or neck at the stretch (forearm behind the head).

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| cable-straight-bar-overhead-triceps-extension | straight bar overhand, hands ±0.17 | 15 kg total | press 1.3 / top 0.35 / lower 2 / stretch 0.3 | — | catalog also allows a lat bar or a curl bar; the straight bar is built |
| cable-v-bar-overhead-triceps-extension | V-bar neutral ±0.055 | 15 kg total | same | — | none |
| single-arm-cable-overhead-triceps-extension | ball stop, right arm, upright torso, left foot forward 0.25, upper arm ≥150° and vertical by the head | 7.5 kg perSide | same | right works; left hand relaxed by the side | catalog uses both hands to swing into place: not shown |

### Family 13: High-to-low cable overhead extensions and the single-arm triceps press (4 exercises; nearest: `cable-rope-overhead-triceps-extension.ts` reversed; no builder)

**Movement.** Pulley high behind (1.94; the single-arm press at head height, 1.70), facing away; staggered stance, moderate forward hinge held; upper arms "parallel to the ground or raised up a little higher", chin tucked; hands behind the head at the stretch. Press "forward and somewhat downward" until straight, the attachment in front of the head; return with the upper arms still.
- Stance: front (left) heel 0.40–0.60 m ahead of the rear, knees 15–30° front / 5–10 rear, `hip.flex` 30–45, lean ("moderately") 30–40° held.
- Upper arm in the room: 0–20° above horizontal, i.e. relative to the trunk `shoulder.elev` ≈ 90 + lean + 0…20 = 125–150, plane 85–95.
- Start: `elbow.flex` 125–140, hands 0.05–0.12 m behind and above the head (y ~1.55–1.70 depending on lean). End: `elbow.flex` ≤8, attachment in front of the forehead at about head height.
- **Single-arm triceps press:** head-height pulley (1.70), ball stop, "a couple of steps forward", staggered, "slightly bend your front knee and slightly lean your torso forward" (lean 8–15°); "upper arm approximately parallel to the ground with your elbow bent" (`shoulder.elev` 95–105 relative to the trunk, plane 85–95); stretch: elbow bent "until your forearm is aligned with" the cable: ~110–130°, hand beside the right ear; end: straight, hand ahead at shoulder height. Outlet (−0.19, 1.70, −0.70).

**Engine notes.** `support: { kind: "standing", stance: "staggered" }`, `steady` lean. Outlet (0, 1.94, −0.75) for the two-handed ones (hands at the stretch ~0.5–0.7 m in front of it). Rope: `cableRope` default strand; bar and V-bar as in family 12. Two-key, start key = stretch; same tempo as family 12. The head must stay under the cable's line: the line from the outlet (y 1.94) to the hands (y ~1.6) slopes down ~25–35° forward; with the lean the head top sits at y ~1.55–1.65 and 0.15–0.25 m ahead of the hands at the stretch. Hold `neck.flex` 10–25 (chin tucked) and check cable clearance every frame.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Arms level or higher | "upper arms are situated parallel to the ground or raised up a little higher": humerus −5…+25° from horizontal in the room | catalog |
| Upper arms still | "while not moving your upper arms" / "Keep your elbow up as your upper arm remains essentially stationary": moves ≤8° | catalog |
| Lockout | "until they are straightened … in front of you": ≤10°, attachment ahead of the forehead (z beyond `forehead`.z) | catalog |
| Stretch | "Strive to continue keeping your upper arms stationary" with the hands behind the head: elbow ≥120° (press: forearm within 15° of the cable) | catalog |
| Lean held | "moderately leaning forward … Maintain this forward torso lean": 25–45° held, drift ≤5° (press: "slightly", 5–15°) | catalog |
| Chin tucked | "Tuck your chin toward your chest": `neck.flex` ≥8; cable ≥2 cm off the head | catalog |
| Wrists | "Maintain fairly straight wrists" (bar, V-bar): ≤20° | catalog |

**Muscles.** Catalog: triceps primary (all heads), stretched. Measured: with the shoulder flexed past 90° the medial head produces the most force and the long head is lengthened [Kholinne 2018; Maeo 2023]. The cable pulls the hands back and down toward the outlet behind, so the shoulder flexors (front delt, upper pec) hold the upper arms up and forward and will read clearly; the long head also extends the shoulder, so least effort may let the arms drift down: hold them with the "arms level" range.

**Clipping and realism risks.** The cable across the back of the head and neck (the catalog's own warning; lean and chin tuck clear it); rope stoppers against the ears; the bar against the back of the head at the stretch; the front knee past the toes in the deep stagger; elbows splaying (hands ±0.15 on the bar).

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| high-pulley-cable-rope-overhead-triceps-extension | `cableRope`, neutral, stopper under the little finger | 20 kg total | press 1.3 / top 0.35 / lower 2 / stretch 0.3 | — | none |
| high-pulley-cable-straight-bar-overhead-triceps-extension | straight bar overhand ("palms facing forward"), hands ±0.15 | 20 kg total | same | — | catalog allows a lat or curl bar; straight bar is built |
| high-pulley-cable-v-bar-overhead-triceps-extension | V-bar neutral ±0.055 | 20 kg total | same | — | none |
| single-arm-cable-triceps-press | ball stop, pulley 1.70, lean 8–15°, upper arm ~level, stretch with the forearm along the cable | 10 kg perSide | same | right works; left arm relaxed (catalog: "your preferred position") | none |

### Family 14: Single-arm cross-body cable triceps extension (1 exercise; nearest: `single-arm-underhand-grip-cable-triceps-pushdown.ts` for one arm on a cable; no builder)

**Movement.** Pulley at the top of the head (1.78) on the non-working (left) side, no attachment. The right hand reaches across and up to hold the ball; the elbow is driven "diagonally downward and across your body until it is level with your side when viewed from the side", the upper arm flared ~45° out from the side, the elbow bent so that "a straight line from your elbow that passes your wrist and the cable to the pulley" (viewed from the front). A small step back puts the pulley slightly in front. Extend the elbow "diagonally outward and downward" to straight; return to fully bent with the forearm back in the cable's line.
- Upper arm: `shoulder.elev` 40–50, `shoulder.plane` −5…+10 (level with the side: neither in front nor behind), held.
- Start: `elbow.flex` 130–145 (fully bent), the hand near the left side of the upper chest/the left shoulder at y ~1.35–1.50, z +0.10–0.20; the forearm points up and across toward the pulley.
- End: `elbow.flex` ≤8; the hand out and down at 45° (≈ x −0.68, y 0.95, z +0.05).
- `shoulder.twist` 0…+30 (left to effort; the hand passes in front of the elbow mid-rep). Ball stop, the cable leaving the thumb side toward the pulley.
- Outlet (+0.55, 1.78, +0.30); feet square ±0.15, upright, free left hand on the column (optional: "you can grasp part of the cable station").

**Engine notes.** `support: { kind: "standing" }`, `legsAlike`. Tower `yawDeg` +90. Ball-stop grasp; one load. Two-key, start key = bent; push 1.3 / lockout 0.35 / return 2 / stretch 0.3. Hold the upper arm with `steady` on its direction in the chest's frame (as the external-rotation spec does) and a check on elevation 35–55 and plane ±10.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Elbow flare | "upper arm flared out reasonably close to 45 degrees from your side": 35–55° | catalog |
| Elbow level with the side | "not in front of your torso or behind your torso when viewed from the side": elbow z within ±0.06 of the shoulder joint's | catalog |
| Upper arm still | "Without moving your upper arm … without letting your elbow move forward or backward": moves ≤6° | catalog |
| In line at the start | "a straight line from your elbow that passes your wrist and the cable to the pulley": forearm within 15° of the cable at the start; elbow ≥125° | catalog |
| Lockout | "Finish with your elbow fully straightened": ≤10° | catalog |
| Cable angle | "move the cable at about a 45-degree angle": cable 35–55° from vertical at mid-rep | catalog |

**Muscles.** Catalog: triceps primary, stretched. No study of this variant; with the arm at ~45° the long head leads by Kholinne 2018's 45° condition (long head and lateral head alike there). The side delt holds the 45° abduction against the cable's pull up and across and is not listed: if `muscle-mismatch` fires, check the upper arm sits at 45° and level with the side rather than tuning it away.

**Clipping and realism risks.** The cable across the face and chest at the start (the outlet in front keeps it in front of the chin: ≥3 cm off `mouth`/`sternum`); the fist against the chest or left shoulder at full bend; the forearm against the upper arm; elbow drifting forward.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| single-arm-cross-body-cable-triceps-extension | base | 7.5 kg perSide | push 1.3 / lockout 0.35 / return 2 / stretch 0.3 | right works; left holds the column (optional) or hangs relaxed | none |

### Family 15: Bent-over cable triceps kickbacks (2 exercises; nearest: `single-arm-dumbbell-row-elbow-in.ts` for the hinged trunk, `single-arm-underhand…pushdown.ts` for one arm on a cable)

**Movement.** Facing the tower, pulley at hip height, the cable in front of the working arm; a step back, then a hip hinge until the torso is "fairly close to being in a horizontal position", held. The upper arm is driven back and up until "approximately parallel to the ground", the elbow "somewhat above the side of your torso", bent ≥90°. Extend the elbow, the hand arcing back and up, to straight; return to ≥90° (further if the cable keeps pulling).
- Trunk: `root.pitch` 65–80, `hip.flex` 75–90, `knee.flex` 15–25, `ankle.dorsi` 8–15, `lumbar.flex` −5…+5 (flat back), neck neutral. Square stance ±0.15, or the left foot a little forward.
- Upper arm: horizontal in the room, pointing back: relative to the trunk `shoulder.elev` 10–25 behind (plane −85…−95), held.
- Start: `elbow.flex` 95–115, forearm hanging toward the floor and a little forward (the cable pulls the hand toward the pulley ahead). End: `elbow.flex` ≤8, the arm straight back along the line of the trunk, hand ~0.6 m behind the shoulder at hip height.
- Load path: the hand arcs 0.36 m about the elbow from under it to behind it, rising ~0.3 m.
- Outlet (−0.28, 0.95, +0.85…1.0): 0.04–0.08 m outside the right shoulder so the cable runs past the right side of the head and chest, not into them.

**Engine notes.** `support: { kind: "standing" }`, with `checkFlatBack`; the free left hand "against the cable station's beam" is optional: brace it flat on the column's face (`braceHandOnSurface`) or let it hang; a hand on the own knee would be the body-on-body gap. Grasp: neutral = ball stop; underhand = D-handle, style "underhand", `forearm.pron` −80 ("directs your palm up" with the arm back). One load. Two-key, start key = bent, push 1.3 / lockout 0.35 / return 2 / stretch 0.3. The hinge is held by `steady` lean; least effort would stand up toward the stack.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Torso near horizontal | "incline your torso so that it is fairly close to being in a horizontal position … Maintain": 60–85° forward, drift ≤5° | catalog |
| Upper arm level | "keeping your upper arm parallel to the ground": humerus within 15° of horizontal every frame, moving ≤8° | catalog |
| Elbow above the side | "somewhat above the side of your torso … rather than being aligned with your torso": humerus 10–30° behind the trunk's line | catalog |
| Start bend | "your elbow should be bent by at least 90 degrees": ≥90° | catalog |
| Lockout | "until you have fully straightened your elbow": ≤10° | catalog |
| Still | "keep the rest of your body stationary": hips and knees move ≤4° | catalog |
| Back | flat: `checkFlatBack` | catalog ("hinge at your hips"); hinges.md convention |

**Muscles.** Catalog: triceps primary, stretched (lateral, medial, anconeus). Measured: the dumbbell kickback ranks with dips and triangle push-ups at the top of eight triceps exercises for EMG [ACE triceps 2011]. With the arm behind the trunk the long head is shortened at the shoulder; the rear delt and lats hold the arm up against gravity and the cable (expected; the cable's pull toward the pulley ahead also flexes the shoulder, so the extensors work harder than with a dumbbell).

**Clipping and realism risks.** The cable against the right side of the head, ear and shoulder (outlet outside the shoulder line); the hand and handle against the right thigh at the start (forearm hangs ~5–10 cm outside the thigh); the elbow dropping into the ribs; rounding the back to reach horizontal (knees 15–25° allow the hinge); the head hanging (neck neutral).

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| neutral-grip-cable-triceps-kickback | ball stop (catalog: rope or bare cable; the ball is built), `forearm.pron` 0 | 5 kg perSide | push 1.3 / lockout 0.35 / return 2 / stretch 0.3 | right works; left braced on the column face or hanging | none |
| underhand-grip-cable-triceps-kickback | D-handle, underhand, `forearm.pron` −80 | 5 kg perSide | same | right works; left as above | none |

## Not feasible as a two-pose rep

None. Every exercise in the group is a rep between two postures on a fixed stance:

- **pause-cable-shrug-in** is two keys with a 2 s top pause (`Tempo.top` 2.0).
- **single-arm-cable-front-raise** is two keys but sweeps through the shoulder's gimbal (arm straight down); if a two-key solve flips `shoulder.plane` there, author three waypoints: start (elev 45, plane −90), bottom (elev 8, plane 90, arm in the sagittal plane), end (elev 90, plane 90), with `duration`s 0.6 + 0.9 s up and the reverse down.
- **single-arm-cross-body-cable-y-raise** may want a mid waypoint (elev 65, plane 85) so the arm arcs in front of the body as the catalog says.
- The **wrist curls** depict wrist motion only; the finger roll is out of scope (state it in the spec).
- **leaning-cable-lateral-raise** is buildable as a two-key rep once the column grab handle exists; until then leave it in `_drafts/` (it can't be depicted honestly without the hanging hand).

Recommended to leave out for now: none outright. Three wait on equipment: `leaning-cable-lateral-raise` (column handle), `cable-ez-bar-biceps-curl` (curl-bar attachment), `single-arm-cable-cuffed-lateral-raise` (wrist-cuff anchor and cuff sizing).

## Coverage check

| slug | Family |
|---|---|
| single-arm-cable-wrist-curl | 5 Wrist curls |
| standing-cable-wrist-curl | 5 Wrist curls |
| cable-concentration-curl | 4 Concentration curl |
| cable-ez-bar-biceps-curl | 1 Low-pulley curls facing the tower |
| cable-reverse-curl | 1 Low-pulley curls facing the tower |
| cable-rope-hammer-curl | 1 Low-pulley curls facing the tower |
| half-kneeling-single-arm-cable-biceps-curl-elbow-out | 2 Arm-out curls |
| half-kneeling-single-arm-crucifix-curl | 2 Arm-out curls |
| single-arm-bayesian-curl | 3 Behind-the-body curl |
| single-arm-cable-biceps-curl-elbow-out | 2 Arm-out curls |
| single-arm-cable-biceps-curl-facing-toward-machine | 1 Low-pulley curls facing the tower |
| single-arm-crucifix-curl | 2 Arm-out curls |
| single-arm-cable-front-raise | 6 Front raise |
| cable-lu-raise | 8 Lu raise |
| cable-upright-row | 9 Upright row |
| leaning-cable-lateral-raise | 7 Cross-body lateral raises |
| single-arm-behind-the-back-cable-lateral-raise | 7 Cross-body lateral raises |
| single-arm-cable-cuffed-lateral-raise | 7 Cross-body lateral raises |
| single-arm-cable-lateral-raise-with-cable-between-legs | 7 Cross-body lateral raises |
| single-arm-cable-lateral-raise-with-cable-in-front-of-body | 7 Cross-body lateral raises |
| single-arm-cross-body-cable-y-raise | 7 Cross-body lateral raises |
| single-arm-high-cable-lateral-raise | 7 Cross-body lateral raises |
| cable-dual-rope-diverging-triceps-pushdown | 11 Pushdowns |
| cable-straight-bar-overhead-triceps-extension | 12 Overhead ext., low-to-high |
| cable-v-bar-overhead-triceps-extension | 12 Overhead ext., low-to-high |
| cable-v-bar-triceps-pushdown | 11 Pushdowns |
| high-pulley-cable-rope-overhead-triceps-extension | 13 Overhead ext., high-to-low |
| high-pulley-cable-straight-bar-overhead-triceps-extension | 13 Overhead ext., high-to-low |
| high-pulley-cable-v-bar-overhead-triceps-extension | 13 Overhead ext., high-to-low |
| neutral-grip-cable-triceps-kickback | 15 Kickbacks |
| single-arm-cable-overhead-triceps-extension | 12 Overhead ext., low-to-high |
| single-arm-cable-triceps-press | 13 Overhead ext., high-to-low |
| single-arm-cross-body-cable-triceps-extension | 14 Cross-body triceps extension |
| single-arm-neutral-grip-cable-triceps-pushdown | 11 Pushdowns |
| single-arm-overhand-grip-cable-triceps-pushdown | 11 Pushdowns |
| underhand-grip-cable-straight-bar-triceps-pushdown | 11 Pushdowns |
| underhand-grip-cable-triceps-kickback | 15 Kickbacks |
| cable-shrug | 10 Shrugs |
| cable-shrug-in | 10 Shrugs |
| pause-cable-shrug-in | 10 Shrugs |
| single-arm-cable-shrug | 10 Shrugs |

41 slugs. Per family: 1: 4, 2: 4, 3: 1, 4: 1, 5: 2, 6: 1, 7: 7, 8: 1, 9: 1, 10: 4, 11: 5, 12: 3, 13: 4, 14: 1, 15: 2.
