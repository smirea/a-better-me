# Dip / pull-up station: pull-ups, chin-ups, dips, captain's chair, hangs

48 bodyweight exercises the catalog maps to `dip-pullup-station`, in 9 families: hanging leg and knee raises from the bar (5), captain's chair raises (4), dead hangs (3), scapular pull-ups (2), parallel-bar dips (12), pull-ups and chin-ups on the straight bar (14), pull-ups on parallel (neutral) handles (5), the swinging pulls (kipping pull-up, muscle-up: 2), and one misfiled cable belt squat (1). The station exists and already carries one built rep (`hanging-knee-raise.ts`), so most of the group is settings on two builders: a hang-from-the-bar builder and a dip builder. What is hard:

1. **The station is missing parts the catalog asks for.** It has one pair of parallel handles, 0.80 m apart, so the shoulder-width and close neutral-grip pull-ups have nothing to hold. It has no arm pads, so the captain's chair would rest the forearms on 4 cm dip tubes. Every weighted dip and pull-up in the catalog photos uses a **dip belt with a chain and a plate**, and there is no belt prop (`prop-belt` is in `equipment-map.ts` but not built). The group file lists `missing: []` for all 48 because the cluster map only checks machine ids. Details under Equipment.
2. **The bar is too high for the feet-on-floor regressions.** The bar's grip is at 2.26 m. The engine's 1.78 m figure hangs with its hips at about 1.16 m (`hanging-knee-raise.ts`), so its grip-to-sole length is about 2.05 m. Flat-footed, it can't reach the bar. The catalog photos for both feet-on-floor regressions show the lifter on an aerobic step, which exists.
3. **Dips put the feet into the tower.** The lifter faces away from the tower. The catalog photos (freestanding dip bars) show the knees bent about 90° with the feet behind. On this station that sweeps the feet into the crossbeam (y 0.50, z −0.32) and the buttocks toward the back pad. The leg position has to be set for this station (see Dips, clipping).
4. **Shoulder extension.** A bar dip reaches 78 ± 10° of shoulder extension [McKenzie 2022]. The engine allows only 60° straight back (`ELEVATION_BY_PLANE`, plane −90), rising to 78° at plane −75 and 97° at plane −60. The 0.55 m bars put the elbows out to about plane −70 anyway, so dips fit. A triceps dip held to plane −85..−90 would not.
5. **Swinging.** The kipping pull-up and muscle-up move the centre of mass ±0.1–0.2 m fore and aft of the bar in a swing. The engine is quasi-static, and a hanging lifter's centre of mass is held under the bar (`hanging-knee-raise.ts` holds it ±1 cm). See "Not feasible as a two-pose rep".

Body numbers come from the engine's 1.78 m, 80 kg figure: standing hip joint at 0.9475 m, shoulder joints at x = ±0.19 (`docs/form/pulls.md`), biacromial width ≈ 0.40 m. Where I derived a number from geometry rather than a source, it says "derived"; confirm it with `batch-qa.ts --explain`. Default loads for weighted variants are estimates for an 80 kg trained lifter doing about 10 controlled reps; no source gives them.

## Sources

- **[Catalog]** The app catalog through `bun exercise-motion/scripts/exercise-brief.ts --concise <slug>`. 45 of 48 have instructions; `captains-chair-knee-raise`, `captains-chair-weighted-straight-leg-raise`, `cable-belt-squat` and `muscle-up` have none (the first is covered by its weighted twin's instructions). 30 have reference photos (listed per family).
- **[Youdas 2010]** Youdas JW, Amundson CL, Cicero KS, Hahn JJ, Harezlak DT, Hollman JH. Surface electromyographic activation patterns and elbow joint motion during a pull-up, chin-up, or Perfect-Pullup rotational exercise. *J Strength Cond Res* 24(12):3404–14. https://pubmed.ncbi.nlm.nih.gov/21068680/ — lats 117–130% MVIC and lower trapezius 45–56%; the chin-up works the pectoralis major and biceps harder, the pull-up the lower trapezius; elbow range 93 ± 15° (pull-up) and 101 ± 15° (chin-up); the lower trapezius and pectoralis start the pull, the biceps and lats finish it.
- **[Dickie 2017]** Dickie JA, Faulkner JA, Barnes MJ, Lark SD. Electromyographic analysis of muscle activation during pull-up variations. *J Electromyogr Kinesiol* 32:30–6. https://pubmed.ncbi.nlm.nih.gov/28011412/ — supinated, pronated, neutral and rope pull-ups: peak and average EMG of the shoulder–arm complex alike across grips; concentric and eccentric differ.
- **[Prinold 2016]** Prinold JAI, Bull AMJ. Scapula kinematics of pull-up techniques: avoiding impingement risk with training changes. *J Sci Med Sport* 19(8):629–35. https://pmc.ncbi.nlm.nih.gov/articles/PMC4916995/ — front (pronated), reverse (supinated) and wide pull-ups have different humerothoracic and scapular kinematics; wide and reverse carry more impingement-risk patterns.
- **[Andersen 2014]** Andersen V et al. Effects of grip width on muscle strength and activation in the lat pull-down. *J Strength Cond Res* 28(4):1135–42. https://pubmed.ncbi.nlm.nih.gov/24662157/ — grip widths as multiples of biacromial width (1, 1.5, 2×); already the pulldown grip source in `docs/form/pulls.md`. Used here for what "wide" means.
- **[McKenzie 2022]** McKenzie A, Crowley-McHattan Z, Meir R, Whitting J, Volschenk W. Bench, bar, and ring dips: do kinematics and muscle activity differ? *IJERPH* 19(20):13211. https://pmc.ncbi.nlm.nih.gov/articles/PMC9603242/ — bar dip peak shoulder extension 78.2 ± 9.8° (bench 88°, rings 62°); triceps peak 1.04 mV on the bar, the triceps leads every dip. Already cited in `docs/form/machines.md`.
- **[McKenzie 2022b]** McKenzie A et al. Fatigue increases muscle activations but does not change maximal joint angles during the bar dip. *IJERPH* 19(21):14390. https://pmc.ncbi.nlm.nih.gov/articles/PMC9659300/ — joint angles at the bottom of a bar dip hold steady through a set to failure.
- **[Kinesiologia Slovenica 2021]** Triceps brachii and pectoralis major activation at different elbow angles in parallel-bar dips. https://www.dlib.si/stream/URN:NBN:SI:DOC-YPXBNDWF/0872ad76-1dc8-4250-8264-a13958a9da48/TEXT — trunk kept straight, elbows close; triceps activity changed with the bottom elbow angle (highest at their 75° condition), pectoralis did not.
- **[ACE 2001]** Anders M. New study puts the crunch on ineffective ab exercises (research by Francis P, San Diego State University, for ACE). https://www.acefitness.org/getfit/studies/BestWorstAbExercises.pdf — 13 ab exercises, 30 subjects: captain's chair 2nd for rectus abdominis (about 212% of a crunch) and 1st for the obliques.
- **[Escamilla 2006]** Escamilla RF et al. Electromyographic analysis of traditional and nontraditional abdominal exercises: implications for rehabilitation and training. *Phys Ther* 86(5):656–71. https://pubmed.ncbi.nlm.nih.gov/16649890/ — the hanging knee-up (with arm straps) is among the highest for rectus abdominis and external oblique. Already the source for `hanging-knee-raise`.
- **[Andersson 1997]** Andersson EA, Nilsson J, Ma Z, Thorstensson A. Abdominal and hip flexor muscle activation during various training exercises. *Eur J Appl Physiol* 75(2):115–23. https://pubmed.ncbi.nlm.nih.gov/9118976/ — the hip flexors (fine-wire iliacus) work hard in every leg lift; bilateral, not unilateral, leg lifts also recruit the abdominals.
- **[Kipping abstract]** Kinematic and muscle activation differences between a standard pull-up and a dynamic CrossFit "kipping" pull-up. *Int J Exerc Sci Conf Proc* 8(5):61. https://digitalcommons.wku.edu/ijesab/vol8/iss5/61 — 11 CrossFit athletes: kipping reached a larger maximum hip angle (about 49°), knee angle and hip range than strict, with faster hip motion.
- **[Toes-to-bar 2023]** Kipping versus strict toes-to-bar and rectus abdominis activity, 12 men. *CBU J Phys Educ Sport Sci*. https://dergipark.org.tr/en/download/article-file/2865212 — found, numbers not read (full text needed).
- **[CrossFit standards]** CrossFit Games workout standards: bar muscle-up https://games.crossfit.com/workouts/onlinequalifiers/2026/2 — start with arms fully extended and feet off the ground, pass through some portion of a dip, lock out over the bar (kipping allowed; pull-overs, rolls and glide kips not). Toes-to-bar https://games.crossfit.com/workouts/onlinequalifiers/2023 — hang with arms extended, heels behind the bar at the start, both feet touch the bar inside the hands.
- **[Muscle-up coaching]** BarBend, Muscle-up guide. https://barbend.com/muscle-up/ ; Gymshark, How to do a muscle-up. https://www.gymshark.com/blog/article/how-to-do-a-muscle-up — three phases (swing and pull, transition with the shoulders rotating over the bar, press out); the bar stays close to the body. Coaching, not measured.
- **[Sternum chin]** Bodybuilding.com, Gironda sternum chins. https://www.bodybuilding.com/exercises/gironda-sternum-chins ; Hevy, Gironda sternum pull-up. https://www.hevyapp.com/exercises/sternum-pull-up-gironda/ — lean back throughout and bring the lower chest or sternum to the bar; no study.
- **[Body-Solid GVKR82B]** Body-Solid Vertical Knee Raise / Pull-Up. https://bodysolid.com/body-solid-vertical-knee-raise-pull-up and spec sheet https://bodysolid.com/content/GVKR82B_PDS_0326.pdf — 58 × 42 × 82 in (1.47 × 1.07 × 2.08 m); dip handle tops 54 in (1.37 m), arm pad tops 59 in (1.50 m), 16 in (0.41 m) between the arm pads.
- **[Multi-grip bars]** Rogue X-43M multi-grip crossmember https://www.roguefitness.com/x-43m-multi-grip-crossmember — neutral pairs 8, 16 and 24 in apart (0.20, 0.41, 0.61 m), 1.25 in (32 mm) bar. Titan ceiling multi-grip https://titan.fitness/products/ceiling-mounted-multi-grip-pull-up-bar — neutral pairs 6 in inside and 27.5 in outside, 33 mm handles. REP multi-grip https://repfitness.com/products/multi-grip-pull-up-bar — 6 to 28.4 in.
- **[Rogue Echo dip belt]** https://www.roguefitness.com/rogue-echo-dip-belt — 30 in (0.76 m) steel chain, 1/4 in links; belt 6.25 in wide at the back tapering to 4 in.
- **[Cable belt squat]** ExRx, Cable belt squat. https://exrx.net/WeightExercises/Quadriceps/CBSquat — stand on a platform between two low, close pulleys, belt clipped to the cable. PRx Performance, Cable pulley belt squat https://prxperformance.com/blogs/home-gym-hacks/cable-pulley-belt-squat — stand on two platforms, cable straight down between the feet, upright torso. Blogs beyond ExRx; used for setup only.
- **[Schoenfeld 2015]** Schoenfeld BJ, Ogborn DI, Krieger JW. Effect of repetition duration during resistance training on muscle hypertrophy. *Sports Med* 45(4):577–85. https://pubmed.ncbi.nlm.nih.gov/25601394/ — 0.5–8 s reps grow alike; the basis of `hypertrophyTempo`.

## Equipment

### The station as built (`dip-pullup-station`, no state)

From `src/machines/anchors.json` and `scripts/machines/machines.py:917`. Lifter faces +Z.

| Part | Position (m) | Notes |
|---|---|---|
| Posts | x ±0.40, z −0.32, 0–2.23 high | Crossbeams between them at y 0.50 and 1.60 (z −0.32, 0.06 thick), floor beam at z −0.70 |
| Back pad | 0.30 W × 0.50 H × 0.07 D, centre (0, 1.15, −0.25), front face z −0.215, y 0.90–1.40 | Surface `back` |
| Steps | y 0.40–0.41, centre x ±0.30, z −0.20, 0.18 × 0.16 | Mounting steps / captain's chair foot plates |
| Dip handles `dip_L/R` | y 1.22, x ±0.275 (0.55 m centre to centre, inner edges 0.51 apart), rubber z 0.02–0.31, centre z 0.165, r 0.0198, axis Z | Neutral grip. Arms run back to the posts at y 1.22 |
| Pull-up bar `pullup` | y 2.26, z 0.29, x −0.62..0.62, r 0.016 (32 mm) | Node `pullup_bar` (static). Rubber at \|x\| 0.08–0.37 and 0.43–0.60; **a 5 cm bracket box at \|x\| 0.375–0.425: no hand there** |
| Parallel handles `neutral_L/R` | y 2.195, x ±0.40 (0.80 m apart), z −0.14..0.11 (centre −0.015), r 0.0168, axis Z | On the cantilever arms; the only neutral pair |

Derived reach: hanging from the bar with straight arms and shrugged shoulders, the hip is at about 1.16 m, so straight legs leave the soles about 0.21 m off the floor. That fits every straight-leg hang in the group. The figure stands flat with its grip at about 2.05 m, so it can't stand under this bar with straight arms.

### Missing 1: parallel handles at shoulder and close width

- Catalog: `neutral-grip-pull-up`, `neutral-grip-weighted-pull-up` and `negative-neutral-grip-pull-up` want "parallel handles that are near shoulder-width apart"; `neutral-close-grip-pull-up` wants handles "closer than shoulder-width apart". `neutral-wide-grip-pull-up` ("outside shoulder width") fits the existing 0.80 m pair.
- Real bars: Rogue X-43M 0.20 / 0.41 / 0.61 m; Titan 0.15 inside, 0.70 outside; REP 0.15–0.72 m [Multi-grip bars]. Handle diameter 28–33 mm.
- Recommended: add two more parallel pairs to the station as part of the `pullup_bar` node: close at x ±0.10 (0.20 m, Rogue's 8 in) and medium at x ±0.21 (0.42 m, Rogue's 16 in, ≈ biacromial), each 0.15 m long, axis Z, r 0.016, `grip: "hang"`, at y 2.195 like the existing pair. **Where along Z matters:**
  - Not behind the bar (z ≤ 0.10). A lifter hanging at z ≈ 0 has his back 0.15 m behind his centre and his buttocks reach the back pad's face (z −0.215) when he leans back at the top. The close pair at x ±0.10 would also sit right behind the head of a straight-bar pull-up (back of the head at about z 0.05–0.12 at the top, derived).
  - Recommended: in front of the bar on a short forward bracket, handle centres at z ≈ 0.58 (z 0.50–0.66). The face of a straight-bar puller at the top is at about z 0.39, so that leaves 0.11 m; the neutral puller's back (z ≈ 0.44 at the hang) clears the dip handles' tips (z 0.31) by 0.13 m.
  - Name them `neutralClose_L/R` and `neutralMid_L/R`.
- Until they exist, the two shoulder-width variants can't be built faithfully. Don't substitute the 0.80 m pair: that is the wide variant.

### Missing 2: arm pads for the captain's chair

- Catalog: "place the bottom of your forearms onto the arm pads while firmly grasping the handles with your palms facing in toward each other", back "contacting the backrest", start by stepping "onto its foot plates". The photos show a power tower: two horizontal arm pads with vertical-ish handles at their front ends, a back pad, and foot plates.
- Real: Body-Solid GVKR82B arm pad tops at 1.50 m, 0.41 m between the pads, dip handle tops 1.37 m [Body-Solid GVKR82B].
- The station has the back pad and the steps but rests the forearm on a 4 cm dip tube. Derived: elbows on the dip tube put the hips at about 1.04 m and the straight-leg soles about 0.10 m off the floor, which is enough.
- Recommended, in the same GLB: `arm_pad_L/R`, 0.10 W × 0.06 T × 0.30 L pads lying on the rear half of each dip arm. Centre x ±0.275, z −0.20..+0.10, top at y 1.30. Each pad gets a surface anchor (normal +Y). The front part of each dip tube (z 0.12–0.31) stays bare and serves as the captain's chair handle, held neutral. That keeps the pad inner edges 0.45 m apart (GVKR82B: 0.41).
  - Check dips against it. At the bottom of a dip the elbow is about 0.25 m above and 0.25 m behind the hand (derived): with the hands at z 0.20–0.28 the elbow sits at about y 1.45, z −0.05..0.03, so 0.15 m above the pad. Re-render a dip after adding the pads.
  - Elbows on pads at 1.30 put the hips at about 1.10 and the straight-leg soles about 0.16 m up (derived). Raise the back pad to y 0.95–1.55 so it meets the shoulder blades (the lifter's back spans about 1.10–1.65); today's pad (0.90–1.40) only meets the lower back.
- Alternative: a separate `captains-chair` machine built to the GVKR82B numbers. Not needed if the pads fit.

### Missing 3: a dip belt (`prop-dip-belt`)

- Catalog for every weighted dip and pull-up: "add your desired load (in the form of weight plates or a kettlebell) to a dip/pull-up belt"; a weighted vest is the second option; "holding a dumbbell between your thighs or feet ... is suboptimal and will limit how much weight you can use". For the weighted hanging and captain's chair raises the belt comes first too, but "Situate the plate flat against the front of your legs (rather than between your legs)". All 11 photographed weighted exercises show belt, chain and plate.
- Real: belt 0.16 m wide at the back tapering to 0.10 m, 0.76 m chain [Rogue Echo dip belt]. The back sits "on top of your buttocks", the front hangs low on the hips, and the chain runs from one front D-ring through the plate's hole to the other. In the photos the plate (about 10–20 kg, 0.45 m bumper or iron) hangs centred between or just in front of the thighs, its centre at about knee height. That is 0.40–0.50 m below the front of the pelvis.
- Model: the belt is a loop placed from body anchors (`sacrum` at the back, `pelvisFront` at the front, tilted with the pelvis). The plate (`prop-plate-10`/`-20`) hangs straight down under the midpoint of the two D-rings on a chain drawn as two tethers. It is a pendulum, so it stays plumb under its hanging point unless a thigh touches it. Load: `{ anchor: "pelvisFront", share: 1 }` with gravity, plus the plate itself as a collider the thighs must clear or rest on (`support.leans` with `on: "hip_L"` when the plate rests on the thighs).
- Until it exists, the group file's `prop-dumbbell` is the catalog's own fallback. Build with a dumbbell held vertically between the feet: the upper head rests on the arches, the handle squeezed between the insoles, the feet 0.04–0.06 m apart. Note the conflict in each spec's comments.

### Existing equipment used

- **Aerobic step** (`aerobic-step`, 0.92 × 0.15 × 0.38 m, top 0.15 m): stands the two feet-on-floor regressions under the 2.26 m bar; the catalog photo for `regressed-scapular-pull-up-feet-on-floor` shows one. On it the grip is 2.11 m above the soles against the figure's 2.05 m flat-foot reach, so the heels lift and the knees bend 10–20° (derived), which is what the catalog asks: "bend your knees to lift your heels up off the ground while keeping the balls of your feet and your toes in contact". Placed across the station (long axis along X) it would reach x ±0.46, past the posts at ±0.40, so turn it 90° (`yawDeg: 90`, long axis along Z) and centre it under the bar: it then spans x ±0.19, z −0.17..0.75, under the dip handles (0.15 m against 1.22 m) and inside the mounting steps (\|x\| ≥ 0.21).
- **Plyo box** (0.51/0.61/0.76): too tall for the regressions (1.75 m from box top to bar needs a deep squat). Not needed for the negatives either (see Pull-ups).
- **Single cable tower** (`single-cable-tower`, pulley y 0.28–1.94, outlet at z −0.31): only for `cable-belt-squat`.
- **Medicine ball** (r 0.144) and **dumbbell** (head r 0.081, handle 0.13) for the weighted leg raises.

## Families

### Family A: Hanging leg and knee raises (5 exercises; nearest: `hanging-knee-raise.ts`)

**Movement.** Hang from the straight bar, overhand, hands ±0.22 m (near shoulder width or somewhat wider; `hanging-knee-raise` uses ±0.18, inside the 1.0–1.6× shoulder-joint check). Elbows straight throughout. Raise the legs by flexing the hips while the pelvis curls under (lumbar flexion), the torso staying vertical ("Keep your chest facing straight ahead rather than leaning your torso backward"). Lower under control to thighs straight down, no swing back.

| | Start (hang) | End |
|---|---|---|
| root.y | ≈1.16 (bar y 2.26) | rises 0.03–0.06 (the pelvis curls up) |
| root.z | bar.z − 0.02 | the centre of mass stays under the bar ±1 cm, so the hips move back 0.08–0.15 |
| hip.flex | 0–8 | knee raise 105–125; straight-leg raise 95–120 (legs past horizontal, "arc ... upward and backward after they lift beyond being parallel"); L-sit 85–95; toes-to-bar 125 (max) with the trunk flexing |
| knee.flex | straight-leg: 0–5 (feet 0.21 m off the floor, derived); knee raise: whatever keeps the feet off, 0–60 | knee raise 90–130; straight leg 5–25 ("only allowing your knees to bend mildly ... feet clearly in front of your knees"); L-sit 0–10 |
| lumbar.flex | −6..4 | 20–40 ("buttocks facing forward"); L-sit 0–10 ("lower back should naturally flatten") |
| thoracic.flex | 0 ±10 | 0 ±10; toes-to-bar 10–25 |
| shoulder.elev / plane | 165–172 / 20–30 | 150–165 / 20–30 |
| clavicle.elev | 20–26 (bodyweight-shrugged); 5–12 for the L-sit and toes-to-bar ("pull your shoulder blades down") | same as start |
| elbow.flex | 0–8 | 0–10 |
| forearm.pron | +80 | +80 |
| ankle.dorsi | −20 (relaxed) | −20 |

Toes-to-bar specifics: the toes touch the bar between the hands, legs together. The bar is at y 2.26, 0.30 m in front of the start hang, so the trunk leans back ("normal to lean the torso slightly back ... head slightly behind your arms"). Derived end pose: torso 25–40° back off vertical (root.pitch −25..−40), hip.flex 115–125, lumbar 30–40, knee 10–30, shoulder.elev 120–140 (the arms angle forward to the bar). Bottom: "wrists, shoulders, hips, knees, and ankles ... vertically aligned when viewed from the side"; CrossFit adds heels behind the bar plane at the start.

**Engine notes.** `support: { kind: "hanging" }`, `machine.grasp(side, "pullup")`, `holdGrasp(..., { at: ±0.22, style: "overhand" })`; the centre of mass held under the bar (`within(underBar, −0.01, 0.01, 400)`, as in the knee raise). Loads: bodyweight none; weighted variants see the table. Two-key rep with `hypertrophyTempo("toEnd")` and `checkControlledLowering`. `hanging-l-sit-hold` is `isometric: true` (start = end = the L), phase labels Hold. Toes-to-bar needs a contact check on `toe_L/R` (or `toesTop`) to the bar within 3 cm at the end, inside the hands (\|x\| < 0.22). Effort posing reads the lats and upper back above the abs in a dead hang (`muscle-mismatch` warning already on the knee raise, `docs/form/shoulders-core.md`), so expect it here too.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Grip | Overhand, hands near shoulder width or somewhat wider: grip width 1.0–1.6× shoulder-joint width | Catalog: "palms facing forward ... near shoulder-width apart or somewhat wider" |
| Hang | Thighs ≤10° off straight down, torso ≤6° off vertical, legs in line with torso at frame 0 | Catalog: "draw a straight line vertically down from your torso through your legs" |
| Elbows | ≤10° flexion every frame | Catalog: "maintain a firm grip on the bar with straightened elbows throughout your set" |
| Feet | Soles ≥3 cm above the floor every frame | Catalog: "bend your knees by the minimum needed to lift your feet just off the ground" |
| Pelvis curl | lumbar.flex ≥ +15° more at the top than at the hang (L-sit: ≤10° total, the back flattening) | Catalog: "Curling your hips forward will round your lower back" |
| Straight-leg knees | knee.flex ≤25° at the top; feet ahead of the knees (toe z > knee z) | Catalog: "only allowing your knees to bend mildly ... feet clearly in front of your knees" |
| Height, straight leg | hip.flex ≥ 95° at the top | Catalog: arc "beyond being parallel to the ground" |
| Torso | Lean back ≤ 20° every frame (toes-to-bar ≤ 45° at the top) | Catalog: "Keep your chest facing straight ahead"; toes-to-bar "slight lean should not become excessive" |
| No back swing | Thighs ≤ 3° behind their start angle | Catalog: "legs swinging back behind the starting position" |
| L-sit shape | Legs 80–100° from the torso, held still ≤2° drift | Catalog: "legs approximately parallel to the ground ... 'L shape'" |
| Toes-to-bar touch | toe within 3 cm of the bar surface, between the hands, legs together (feet ≤8 cm apart) | Catalog: "touch the bar with your toes ... touch close to the center of the bar between your hands"; [CrossFit standards] |
| Tempo | Lift 1–2 s, lower 1.5–3 s and no faster than the lift | [Schoenfeld 2015], `_tempo.ts` |

**Muscles.** Catalog primary: abs, hip flexors (rectus abdominis, iliopsoas, rectus femoris, sartorius, TFL, pectineus). Secondary: obliques, forearms. Measured: the hanging knee-up is among the highest for rectus abdominis and external oblique [Escamilla 2006]; the iliacus is highly active in every leg lift and bilateral lifts also recruit the abs [Andersson 1997]. Expect the hip flexors to lead the straight-leg versions (longer leg moment, derived) and the abs to lead the knee raise's curl. Forearms work to hang.

**Clipping and realism risks.**
- Hips and thighs between the dip handles: the body hangs at z ≈ 0.27, right above the handles (y 1.22, z 0.02–0.31, inner edges x ±0.255). Pelvis half-width ≈0.18 leaves ≈7 cm each side. Keep hip.abd −2..12 and hip.rot −10..15 (as the knee raise does).
- Straight legs rising sweep the feet forward through z 0.3–1.2 at y 1.0–2.0: clear. Toes-to-bar brings the feet past the face; with the hands at ±0.22 and legs together, the shins pass between the arms. Keep the head behind the arms (neck.flex 0..−15) so the shins don't cross the face.
- The knee raise's camera note: from the side the dip handle crosses the hips; use the right front three-quarter (−35°, 5° up).
- Weighted: a dumbbell or ball between the feet must clear the dip handles' ends (y 1.22, z 0.31) as the legs rise: a 0.29 m ball between the feet in a straight-leg raise passes them at y ≈1.0–1.3, z ≈0.5–0.8, clear (derived). The belt's plate (the catalog's first option) sits against the front of the thighs and rises with them, so model it resting on the thighs (`leans`).

**Variants.**

| slug | Differs from base (exact settings) | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `hanging-straight-leg-raise` | knee.flex 0–5 start, 5–25 end; hip.flex end 95–120; lumbar end 20–35 | 0 total | `hypertrophyTempo("toEnd")` | — | 1 photo (front, power tower bar). Has instructions |
| `hanging-weighted-knee-raise` | Base `hanging-knee-raise` + weight between the feet: `prop-dumbbell` vertical, feet 0.05 m apart, load `{anchor: "ballIn_L", share: 0.5}` + `ballIn_R` | 5 total | same | — | No photos. Catalog's first choice is the belt with the plate against the front of the thighs; dumbbell is listed (group file prop). Use the dumbbell until the belt exists |
| `hanging-weighted-straight-leg-raise` | Straight-leg base + `prop-medicine-ball` (r 0.144) squeezed between the feet: feet 0.29 m apart at the arches, load at the ball's centre as two halves on `ballIn_L/R` | 4 total | same | — | No photos. Catalog: belt, ankle weights or ball; the group file chose the ball |
| `toes-to-bar` | Grip ±0.22, clavicle.elev 5–12 ("pull your shoulder blades down ... lift your chest slightly up"), end: toes touch the bar, torso 25–40° back, hip.flex 115–125, knee 10–30, lumbar 30–40, thoracic 10–25 | 0 total | same; lowering at least as slow as the lift (strict version) | — | No photos. The centre of mass can't stay under the bar ±1 cm with the trunk leaning back 30° and the legs overhead: derived, it balances when the hips swing back under the bar. Let the hips move rather than the hands; widen nothing |
| `hanging-l-sit-hold` | Isometric. hip.flex 85–95, knee 0–10, lumbar 0–10, torso vertical ±6°, clavicle.elev 5–12 (depressed), elbows 0–8 | 0 total | `isometric: true`, a 3 s still loop | — | No photos. Catalog grip "slightly outside shoulder-width": ±0.24 |

### Family B: Captain's chair raises (4 exercises; nearest: `hanging-knee-raise.ts` for the legs, none for the support)

**Movement.** Back against the back pad, forearms on the arm pads with elbows bent about 90°, hands on the handles palms in, shoulders not shrugged, legs hanging straight down. Raise the knees (or straight legs), curling the pelvis; upper body stationary; lower under control.

| | Start | End |
|---|---|---|
| root | hips ≈ pad top − 0.20 (≈1.10 with pads at 1.30; ≈1.04 on the bare dip tube), pelvis back at the pad (sacrum z ≈ −0.21) | the pelvis curls forward off the pad's lower edge, upper back stays on it |
| hip.flex | 0–8 | knee raise 100–120; straight leg 80–110 |
| knee.flex | 0–10 | knee raise 90–120; straight leg 5–25 |
| lumbar.flex | −5..5 | 20–35 |
| thoracic.flex | 0–5 | 0–10 |
| shoulder.elev / plane | 10–25 / 80–90 (upper arm vertical, a little forward) | same, still |
| clavicle.elev | 0–8 ("rather than letting your shoulder blades and shoulders shrug up") | 0–8 |
| elbow.flex | 80–100 | same |
| forearm.pron | 0 (neutral, "palms facing in toward each other") | 0 |

**Engine notes.** `support: { kind: "planted", contacts: [...] }`: `{kind:"rest", anchors:["elbowTip_L","forearmMid_L"], normal:[0,1,0]}` and the same for R on the arm pads; `{kind:"rest", anchors:["upperBack"], normal:[0,0,1]}` on the back pad; the hands as grasps on the handle part of the dip tubes (`machine.grasp(side, "dip_L")` with `style: "neutral"`, `at` toward the front, z ≈ 0.25). No spec uses a forearm-on-pad contact yet; the anchors exist but this is unverified, so build one variant first. `required` contacts for the forearms on the pads (`part: "dip-pullup-station.arm_pad_L"` once the pads exist). Two-key rep, `hypertrophyTempo("toEnd")`. **Needs the arm pads** (Missing 2) to look right; buildable on the bare dip tubes as a stopgap, which would read as forearms balanced on a pipe. Expect the shoulder depressors (lats, pectoralis minor, lower traps) to work holding the trunk up off the pads; that is real ("bearing the force from your bodyweight through your elbows").

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Back on pad | upperBack within 2 cm of the back pad every frame | Catalog: "Your back should be contacting the backrest while your torso is in an upright position" |
| Forearms on pads | elbowTip and forearmMid within 2 cm of the pad top every frame; elbow.flex 75–105 | Catalog: "place the bottom of your forearms onto the arm pads" |
| Grip | forearm.pron −15..15 | Catalog: "palms facing in toward each other" |
| No shrug | clavicle.elev ≤ 10 every frame | Catalog: "rather than letting your shoulder blades and shoulders shrug up" |
| Hang | Thighs ≤10° off straight down at the start | Catalog: "allow them to hang straight down toward the ground" |
| Pelvis curl | lumbar.flex ≥ +15° more at the top | Catalog: "Curling your hips forward will round your lower back" |
| Height | knee raise hip.flex ≥ 100; straight leg ≥ 80 | Catalog: "through your available range of motion"; photos (knee raise: thighs about horizontal; straight leg: legs about 50–60° up) |
| Straight-leg knees | knee.flex ≤ 25 at the top, feet ahead of the knees | Catalog |
| Upper body still | thoracic and shoulder angles move ≤ 5° | Catalog: "Keep your upper body stationary" |
| No back swing | thighs ≤ 3° behind start | Catalog |
| Tempo | as Family A | [Schoenfeld 2015] |

**Muscles.** Catalog primary abs, hip flexors; secondary obliques. Measured: captain's chair 2nd of 13 for rectus abdominis (≈212% of a crunch), 1st for the obliques [ACE 2001].

**Clipping and realism risks.** Knees rising pass the dip tubes' front ends (y 1.22, x ±0.275, z ≤0.31): with the knees together (\|x\| ≤ 0.12) they clear by 0.13 m. Feet hanging straight: at hips 1.04–1.10 the soles are 0.10–0.16 m off the floor and above the steps' z range only if the feet stay forward of z −0.12 (steps at y 0.41, z −0.28..−0.12): the lifter's legs hang at z ≈ −0.05..0.05, fine. Elbows on the pads sit 0.03–0.05 m outside the pad centre if the shoulders (±0.19) are narrower than the pads (±0.275): let the upper arms angle out 5–10° (shoulder.plane 70–80) rather than sliding the elbows off the pads' inner edges. Upper arm against the post? Posts at x ±0.40, z −0.32: clear.

**Variants.**

| slug | Differs from base | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `captains-chair-knee-raise` | Knee raise: end hip 100–120, knee 90–120 | 0 total | `hypertrophyTempo("toEnd")` | — | No instructions; use its weighted twin's (identical but the weight). 2 photos: power tower, thighs about horizontal at the top |
| `captains-chair-straight-leg-raise` | Straight legs: start knee 0–5, end hip 80–110, knee 5–25 | 0 total | same | — | 2 photos |
| `captains-chair-weighted-knee-raise` | Knee raise + `prop-dumbbell` vertical between the feet ("firmly grip it between the inner parts of your feet"), feet 0.05 m apart | 5 total | same | — | No photos. Belt is the catalog's first option |
| `captains-chair-weighted-straight-leg-raise` | Straight legs + `prop-medicine-ball` between the feet | 4 total | same | — | No instructions and no photos: use `captains-chair-straight-leg-raise`'s text and the weighted knee raise's setup ("hold a medicine ball ... between your feet"). Catalog options: belt, ankle weights, ball |

### Family C: Dead hangs (3 exercises; nearest: `hanging-knee-raise.ts` start pose)

**Movement.** Static hang. Overhand, hands ±0.22, elbows straight, knees bent just enough to keep the feet up (photos: knees about 30–60°, feet just above the floor on a lower bar). Shoulders passively elevated (no instruction to depress them).

| Key | dead-hang | regressed (feet on step) | single-arm |
|---|---|---|---|
| root.y | ≈1.16 | ≈1.20 (soles on the step top 0.15, heels up) | ≈1.12 (one arm reaches further down by the shoulder drop) |
| hip.flex | 0–10 | 10–25 | 0–15 |
| knee.flex | 20–60 (photos), or 0 (feet 0.21 m up anyway) | 10–25 (derived) | 40–70 (photo) |
| ankle.dorsi | −20 | −20..−30 (on the balls of the feet), toes.ext 30–50 | −20 |
| shoulder.elev | 168–175 | 165–175 | working 172–178, free 5–15 at the side |
| clavicle.elev | 22–30 (shrugged) | 15–25 | working 28–35, free 0–5 |
| elbow.flex | 0–5 | 0–5 | working 0–5, free 5–15 |
| forearm.pron | +80 | +80 | working +80 |

**Engine notes.** `isometric: true`, phase labels Hold. Dead hang and single-arm: `support: {kind: "hanging"}`. Regressed: the catalog splits bodyweight between hands and feet ("adjust how much of your bodyweight you are supporting"), so `support: { kind: "planted", contacts: [footContact on balls/toes only ("ballIn","ballOut","forefoot","toe"), both sides, on the step top normal +Y] }` and the hands as `hold` grasps; required contacts `forefoot_L/R` at surfaceY 0.15 with the step placed as in Equipment; heels ≥2 cm above the step. Balance decides the split; nothing asserts it. Single-arm: the body hangs from one hand, so the centre of mass goes under that hand (x ≈ grip x), the trunk rolls toward the working side by 5–15° (derived), and the free arm hangs. No mirroring. `hanging`'s default contacts are both hands, so list `contacts: [{ kind: "hold", anchors: ["grip_L"] }]`. Turn the hand so the palm faces forward; a single overhand grip on a fixed bar lets the body twist toward the arm side by 10–30° in reality; allow root.yaw −30..30 rather than forcing 0.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Grip | Overhand, 1.0–1.6× shoulder-joint width (two-hand versions) | Catalog |
| Elbows | ≤ 8° every frame | Catalog: "With your elbows straight" |
| Feet off | Soles ≥ 3 cm above the floor (dead hang, single arm) | Catalog: "lift your feet up off the ground by bending your knees" |
| Regressed feet | balls of feet and toes on the step, heels ≥ 2 cm up, knees bent ≥ 10° | Catalog: "bend your knees to lift your heels up off the ground while keeping the balls of your feet and your toes in contact" |
| Still | Every joint moves ≤ 1° (isometric) | Catalog: "simply hang on the bar ... not moving your body" |
| Single arm | Only the working hand on the bar; the other ≥ 0.5 m below it | Catalog: "reach up overhead with one arm" |

**Muscles.** Catalog primary forearms (finger flexors, intrinsic hand muscles); no secondary. The engine has no finger muscles: grip comes out as forearm load. Expect lats and shoulder depressors to read too (as the knee raise's hang does); a `muscle-mismatch` warning is likely and real (a passive hang loads the shoulder capsule, which the engine represents with muscle). No EMG study of the dead hang found.

**Clipping and realism risks.** Same as Family A at the hang (hips between the dip handles). The regressed step must not reach the posts (turn it along Z). Single arm: the free arm hanging at the side passes the dip handle at y 1.22 if the body rolls toward it: the free hand at x ≈ ±0.25, y ≈ 1.2–1.3, z ≈ 0.27 sits right on the dip handle tip (x ±0.275, z ≤ 0.31). Hang the free hand in front of the thigh (shoulder.plane 60–90, elev 10–20) or across the belly to clear it.

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `dead-hang` | Base | 0 total | isometric 3 s | — | 2 photos (functional-trainer bar, knees ≈45°) |
| `regressed-dead-hang-feet-on-floor` | Feet on the aerobic step (turned along Z, centred under the bar), heels up, knees 10–25° | 0 total | isometric | — | 2 photos show feet on the floor under a lower bar. On this 2.26 m bar the step stands in for "floor"; say so in the spec. Title says "Feet On Floor": open question for the owner whether a step is acceptable |
| `single-arm-dead-hang` | Left hand only at x ≈ +0.05..+0.10 (over the body's centre line), the body's centre of mass under it, free right arm hanging in front of the thigh | 0 total | isometric | Left works, right hangs; mirror for the other side is the same clip flipped | 2 photos: working hand near the midline, knees bent ≈60° |

### Family D: Scapular pull-ups (2 exercises; nearest: none; the hang of `hanging-knee-raise.ts`)

**Movement.** From a passive hang with elbows straight, depress the shoulder blades ("pull your shoulder blades downward"), lifting the body a few centimetres, then let them rise back to a shrug. Low amplitude. Arms stay straight.

| | Start (shrugged) | End (depressed) |
|---|---|---|
| clavicle.elev | 26–32 | 0–8 |
| clavicle.prot | −5..0 | −10..−5 |
| root.y | ≈1.16 | +0.04..+0.08 (derived: ≈25° of clavicle elevation over a 0.15–0.20 m clavicle) |
| shoulder.elev | 170–175 | 165–172 |
| elbow.flex | 0–5 | 0–5 |
| thoracic.flex | 0 | −5..0 (slight chest up) |
| knee.flex | 40–70 (photos) | same |
| forearm.pron | +80 | +80 |

**Engine notes.** Two-key rep driven entirely by `clavicle.elev`; `progress` on `root.y` or sternum height. Full: `support: {kind: "hanging"}`. Regressed: as the regressed dead hang (balls of the feet on the aerobic step, `planted` with hand holds); the photo shows exactly this (aerobic step, heels up, knees slightly bent). Tempo: 1 s up (depress), 0.4 s hold, 1.5 s down; the catalog asks for a "controlled manner" on the way up to the shrug. Watch the elbows: least effort may bend them to lift the body; lock elbow.flex ≤ 5.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Elbows straight | ≤ 5° every frame | Catalog: "While keeping your elbows straight" / "Continue to keep your elbows straight" |
| Depression | clavicle.elev drops ≥ 15° from start to end | Catalog: "pull your shoulder blades downward through your available range of motion" |
| Body lifts a little | sternum rises 3–10 cm | Catalog: "the rest of your body, except for your arms, lifts upward to a small extent" |
| Shrug at the bottom | clavicle.elev ≥ 22° at the start | Catalog: "akin to when you shrug your shoulders upward" |
| Regressed feet | balls of the feet on the step, heels up | Catalog |
| Grip | Overhand, 1.0–1.6× shoulder-joint width | Catalog (underhand or neutral allowed; use overhand) |

**Muscles.** Catalog: primary none listed (detail: latissimus dorsi, pectoralis minor, lower trapezius); secondary forearms, lats, upper back. Measured: the lower trapezius and pectoralis start a pull-up [Youdas 2010]; no study of the scapular pull-up itself.

**Clipping and realism risks.** The figure barely moves; the risk is the shoulder rig: at clavicle.elev 30 with shoulder.elev 175 check that the deltoid mesh doesn't fold into the ear/neck (render a close-up of the head). Hips between the dip handles as in Family A.

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `scapular-pull-up` | Base, knees bent 40–70 | 0 total | 1 / 0.4 / 1.5 / 0.3 s | — | 2 photos |
| `regressed-scapular-pull-up-feet-on-floor` | Balls of the feet on the aerobic step, knees 10–25°, `planted` | 0 total | same | — | 2 photos: aerobic step, as recommended |

### Family E: Parallel-bar dips (12 exercises; nearest: `seated-plate-loaded-machine-triceps-dip.ts` for the arm path, none for the support)

**Movement.** Hands on the dip handles, neutral, under the heel of the palm, wrists near straight. Start locked out, shoulders packed (not shrugged, not rolled forward), torso leaning by variant, knees bent, legs still relative to the hips. Lower by bending the elbows until the upper arms are about parallel to the floor (triceps: elbows ≥90°), press back to lockout. Grip width is fixed at 0.55 m centre to centre (1.45× the shoulder joints, ≈1.4× biacromial): right for the chest dip ("mildly outside shoulder-width") and the dip ("slightly outside"), wider than the triceps dip's "near shoulder width" (V-bars not modelled).

| Key | Start (lockout) | End (bottom) |
|---|---|---|
| Hands | dip handle, z 0.20–0.28 (toward the front of the rubber, see clipping) | same |
| root.y (hip) | ≈ 1.30–1.35 (shoulders ≈1.80, derived) | 0.25–0.32 lower |
| Torso lean off vertical (root.pitch + lumbar + thoracic) | chest dip 20–35; dip 10–20; triceps 0–12 | same ±5 ("maintain this ... lean throughout") |
| hip.flex | chest 15–35 ("tucking their legs forward helps"); dip 5–20; triceps 0–10 ("thighs close to vertical") | same |
| knee.flex | 60–80 (see clipping) | same |
| shoulder.elev / plane | 5–20 / any (arm nearly hanging) | chest 70–90 / −45..−60; dip 65–85 / −60..−75; triceps 60–78 / −70..−78 |
| clavicle.elev | −5..8 | ≤ 10 |
| clavicle.prot | −15..−5 (retracted, "proud chest") | −10..0 |
| elbow.flex | 0–8 | chest/dip 90–110; triceps 90–115 |
| forearm.pron | 0 | 0 |
| wrist.flex | −10..5 | −15..5 |

The engine allows shoulder.elev 60° at plane −90, 78° at −75, 97° at −60, 115° at −45. A bar dip peaks at 78 ± 10° of extension [McKenzie 2022], so keep the triceps dip's plane at −70..−78 (elbows over the wrists already puts it there with the 0.55 m bars: elbow x ≈ ±0.275 vs shoulder ±0.19, 0.25 m behind → plane ≈ −71, derived).

**Engine notes.** `support: { kind: "hanging" }`: its default contacts are `hold` contacts at `grip_L/R` (`contactsOf` in `src/biomech.ts`), and a hold can push as well as pull, so it carries a lifter pressing down on the handles. Grasps `machine.grasp(side, "dip_L"/"dip_R")`, `style: "neutral"`, `at` toward the front (+0.05..+0.10 along the handle from its centre). The centre of mass must sit over the hands front to back (z within ±2 cm of the grip z) every frame; that is what makes the lean real: a forward lean with the chest ahead of the hands needs the hips and legs behind. Loads: bodyweight none; weighted see Missing 3. Two-key rep: start lockout → end bottom; the lift is toward the start, so `hypertrophyTempo("toStart")` (2 s down, 0.3 s at the bottom, 1.5 s up, 0.4 s top). Pause variants: bottom 2.0 s ("approximately two seconds"). Phase labels Lower / Bottom / Press / Top.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Grip | forearm.pron −15..15; grip under the palm heel: `palmHeel` within 2 cm of the handle top | Catalog: "palms facing each other ... directly under the bases of your palms" |
| Wrists | wrist.flex −15..10 | Catalog: "mostly straight wrists" |
| Lockout | elbow.flex ≤ 8 at the start | Catalog: "until you have fully straightened your elbows" |
| No shrug | clavicle.elev ≤ 10 every frame | Catalog: "prevent your shoulders from ... shrugging up" |
| No roll forward | clavicle.prot ≤ 0 every frame | Catalog: "prevent your shoulders from rolling forward" |
| Lean, chest dip | torso 20–40° forward every frame; chest (sternum z) ahead of the hips | Catalog: "near 30 degrees from vertical ... chest clearly being in front of your hips ... closer to vertical than horizontal" |
| Lean, dip | torso 8–22°, sternum slightly ahead of the hips | Catalog: "mildly lean your torso forward ... chest being slightly in front of your hips" |
| Lean, triceps | torso ≤ 15° | Catalog: "keep your torso mostly upright" |
| Lean held | torso angle range ≤ 8° over the rep | Catalog: "maintain this mild lean throughout your set" |
| Depth, chest/dip | elbow at or below shoulder height at the bottom (elbow.y − shoulder.y ≤ +0.02) | Catalog: "upper arms are at least parallel to the ground"; [McKenzie 2022] 78° extension |
| Depth, triceps | elbow.flex ≥ 90 at the bottom | Catalog: "elbows are bent by at least 90 degrees" |
| Flare, chest dip | flare (plane + 90) 15–45° at the bottom | Catalog: "Aiming to flare your elbows less than 45 degrees ... intentionally flaring your elbows out to a degree" |
| Flare, dip | flare ≤ 30° | Catalog: "predominantly pointing backward ... can allow them to flare mildly" |
| Elbows over wrists, triceps | elbow x within 3 cm of grip x seen from behind every frame | Catalog: "your elbows should remain stacked over your wrists and the bars" |
| Triceps finish | upper arm ≤ 15° off vertical at lockout | Catalog: "finish with your elbows close to your sides and your arms directed down" |
| Legs still | hip and knee angles move ≤ 5° | Catalog: "keep your legs stationary relative to your hips" |
| Pause | ≥ 1.8 s still at the bottom (pause variants) | Catalog: "pause ... for a brief period of time (e.g., approximately two seconds)" |
| Tempo | lowering 1.5–3 s, no faster than the press | Catalog: "slow and controlled tempo as you approach the bottom"; `_tempo.ts` |

**Muscles.** Catalog: chest dip primary chest, secondary triceps, front delts; dip primary chest (lists triceps lateral and medial heads among the details), secondary triceps, front delts; triceps dip primary triceps, secondary chest, front delts. Measured: the triceps leads every dip, 1.04 mV peak on bars [McKenzie 2022]; triceps activity varies with bottom elbow angle while pectoralis doesn't [Kinesiologia Slovenica 2021]. No study varies the trunk lean in dips; the chest-versus-triceps split by lean is coaching consensus (the catalog). Expect a `muscle-mismatch` warning on the chest dip if the triceps out-reads the pectoralis; per McKenzie that is the literature, not a pose fault.

**Clipping and realism risks.**
- **Feet into the tower.** The tower is behind the lifter. Catalog photos (freestanding bars) show knees ≈90° with the feet well behind. Here, derived: with the hands at z 0.20 and a 30° lean, the hips sit at z ≈ −0.05 at the bottom; knees bent 90° with the thighs 20° forward put the feet at z ≈ −0.35, at y ≈ 0.30–0.45 at the bottom and 0.60–0.75 at the top, through the crossbeam (y 0.47–0.53, z −0.35..−0.29, full width). Keep knee.flex 60–75 with hip.flex 15–30 so the shins slant back ≤ 45° and the toes stay at z ≥ −0.22; then the feet pass in front of the crossbeam and between the steps (steps at \|x\| 0.21–0.39, feet at \|x\| ≤ 0.10). With straight legs the feet touch the floor at the bottom (derived: hips ≈0.95–1.05), so the knees must bend at least 45°.
- **Buttocks into the back pad.** Pad face at z −0.215, y 0.90–1.40. Chest-dip hips at z ≈ −0.05 put the buttocks at ≈ −0.17: 4–5 cm. Hands toward the front of the handle (z 0.24–0.28) buy 4–8 cm more.
- **Hips between the handles at the top**: pelvis ±0.18 vs inner edges ±0.255, 7 cm.
- **Elbows and ribs**: triceps-dip elbows tucked brush the ribcage; the grip width keeps them about 0.08 m out from the shoulder line, so expect clearance, check the close-up.
- **Weighted**: the plate (r 0.225 for a 20 kg plate) between the knees passes the steps (y 0.40) and the crossbeam if it swings back; keep it centred under the pelvis front and in contact with the thighs.

**Variants.**

| slug | Differs from base | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `bodyweight-chest-dip` | Chest: lean 20–35 (target 30), hip.flex 15–35, flare 15–45, bottom shoulder.elev 70–90 | 0 total | `hypertrophyTempo("toStart")` | — | 3 photos: lean ≈35° at the bottom, knees ≈90°, feet behind (see clipping) |
| `dip` | Dip: lean 10–20, hip.flex 5–20, flare ≤ 30 | 0 total | same | — | 3 photos |
| `triceps-dip` | Triceps: lean 0–12, thighs near vertical, elbows over wrists, plane −70..−78 | 0 total | same | — | 2 photos. Catalog wants near-shoulder-width bars; the station's are 0.55 m. Open: accept, or add a narrower handle state |
| `pause-chest-dip` | Chest + 2 s bottom pause | 0 total | {lower 2, bottom 2, raise 1.5, top 0.4} | — | 3 photos |
| `pause-dip` | Dip + pause | 0 total | same | — | 3 photos |
| `pause-triceps-dip` | Triceps + pause | 0 total | same | — | 3 photos |
| `weighted-chest-dip` | Chest + load | 20 total | `hypertrophyTempo("toStart")` | — | Photos: belt, chain, plate between the legs. Group file prop: dumbbell. Build on the belt when it exists; dumbbell between the feet now |
| `weighted-dip` | Dip + load | 20 total | same | — | Same |
| `weighted-triceps-dip` | Triceps + load | 20 total | same | — | Same. Catalog's resistance label says "Dumbbells" (plural) as the fallback; one dumbbell between the feet |
| `pause-weighted-chest-dip` | Chest + load + pause | 15 total | pause tempo | — | Same |
| `pause-weighted-dip` | Dip + load + pause | 15 total | pause tempo | — | Same |
| `pause-weighted-triceps-dip` | Triceps + load + pause | 15 total | pause tempo | — | Same |

### Family F: Pull-ups and chin-ups on the straight bar (14 exercises; nearest: `overhand-grip-cable-lat-pulldown.ts` and `underhand-grip-cable-lat-pulldown.ts` for the arm path, `hanging-knee-raise.ts` for the hang)

**Movement.** Hang with straight elbows. Depress the shoulder blades and lift the chest slightly ("proud chest"), then pull the chest toward the bar by driving the elbows down and to the sides until the upper arms are near the torso and the forearms meet the biceps; lower under control to straight elbows. Legs straight down or knees moderately up, not swinging.

| | Start (hang) | End (top) |
|---|---|---|
| root.y | ≈1.16 | ≈1.62–1.70 (derived: chin above the bar, the shoulder joints ≈0.10–0.15 below it) |
| root.z | under the bar (centre of mass within ±1 cm of bar z) | same; the trunk leans back 10–25° so the face clears the bar |
| clavicle.elev | 8–15 (depressed from the passive 26: "pull your shoulder blades down") | −5..5 |
| clavicle.prot | −5..0 | −15..−8 (retracted) |
| thoracic.flex | −5..−10 ("mildly arch") | −5..−15 |
| shoulder.elev | 165–175 | overhand 30–50; chin 20–40; wide 45–65; close chin 15–35 |
| shoulder.plane | 15–30 | overhand 10–30 (elbows out-front); chin 50–80 (elbows forward); wide 0–15 |
| elbow.flex | 0–8 | overhand 115–135; chin 125–145 ("forearms contact the biceps"); wide 95–115 |
| forearm.pron | overhand +80..+85; underhand −80..−85 | same |
| hip.flex / knee.flex | 0–30 / 30–70 (photos: knees ≈60°, feet behind; or thighs vertical) | same ±5 (no swing) |

Grip widths, hand centres on the bar, as half-widths (rubber at \|x\| 0.08–0.37 and 0.43–0.60; nothing at 0.375–0.425):

| Grip | Catalog | Half-width (m) | × shoulder joints |
|---|---|---|---|
| Close chin | "clearly closer than ... shoulder width" | 0.12 | 0.63 |
| Chin, sternum, weighted chin, negative chin | "about shoulder-width" | 0.20 | 1.05 |
| Overhand (pull-up, dead hang, weighted, negatives, L-sit) | "shoulder-width or slightly wider" | 0.24 | 1.26 |
| Wide chin | "outside shoulder width ... Y-shape", not uncomfortably wide | 0.30 | 1.58 |
| Wide pull-up, wide weighted | "approximately 50% wider than shoulder width" | 0.33 | 1.74 (1.5–1.7× biacromial [Andersen 2014]) |

Measured elbow range in a pull-up 93 ± 15° and chin-up 101 ± 15° [Youdas 2010]; that is from a slightly bent start, and the catalog asks for full range, so use the larger end angles above.

**Engine notes.** `support: { kind: "hanging" }`, `support.bars: [["grip_L","grip_R"]]` so a wide grip can push the hands apart along the bar (AUTHORING: "Without it a wide grip loads the shoulders as if each hand hung from its own rope"). Grasps `machine.grasp(side, "pullup")`, `holdGrasp(..., { at, style: "overhand" | "underhand" })`. The centre of mass stays under the bar every frame (as the knee raise). Two-key rep, start hang → end top; lift `toEnd`: `hypertrophyTempo("toEnd")` gives 1.5 s up, 0.4 s top, 2 s down, 0.3 s hang; the pulls family found a 1.5 s pull is the fastest that avoids `too-fast` (`docs/form/pulls.md`). Phase labels Pull / Top / Lower / Hang. Weighted: Missing 3. Negatives: the up-phase is the catalog's "hop up" from a step, and the step isn't needed in a looping clip: depict the rise as a quick 1.0 s pull (the hop's result) and a 3 s lowering; set `phaseLabels` Hop / Top / Lower / Hang. Note `checkControlledLowering` caps the lowering at 3 s, so use exactly 3 s or write a negative-specific check (≥ 3 s, at least twice the rise).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Grip width | as the table, ±0.03 m | Catalog per variant |
| Grip | overhand forearm.pron ≥ 70; underhand ≤ −70 | Catalog: "palms facing forward" / "palms facing backward" |
| Hang | elbow.flex ≤ 8 at the start | Catalog: "returned to the starting position with your arms positioned overhead and your elbows fully straightened" |
| Shoulders set | clavicle.elev ≤ 15 at the start (≥ 8° below a passive hang) | Catalog: "simultaneously pull your shoulder blades down" |
| Proud chest | thoracic.flex ≤ 0 every frame | Catalog: "mildly arch your middle and upper back ... which you should maintain throughout your set" |
| Top | chin (mouth anchor) ≥ 1 cm above the bar's top; chest within 10 cm of the bar | Catalog: "Pull your chest up toward the bar"; [CrossFit standards] chin over bar |
| Elbows to sides | elbow at the top ≤ 0.12 m in front of and below the shoulder line, ≥ 0.15 m below the shoulder joint | Catalog: "upper arms ... close to the sides of the torso" |
| Elbow bend at top | chin ≥ 125, overhand ≥ 115, wide ≥ 95 | Catalog: "forearms contact the biceps" |
| No swing | hip and knee angles move ≤ 8°; centre of mass ≤ 1 cm off the bar line | Catalog: "avoid swinging your legs during the rep" |
| Controlled lowering | 1.5–3 s and ≥ the pull | Catalog: "actively control the entire descent rather than simply dropping down" |
| Dead-hang pause | ≥ 1.8 s still at the hang with elbows ≤ 5° | Catalog: "hanging from the bar with your body stationary for a brief period of time (i.e., about two seconds)" |
| Negative | lowering ≥ 3 s | Catalog: "In a controlled manner, lower your chest away from the bar" (negatives) |
| Sternum | sternum anchor within 5 cm of the bar at the top; upper torso ≥ 45° back off vertical at the top; elbows tucked (elbow x within 0.06 m of the shoulder x) | Catalog: "pull your breastbone (sternum) up toward the bar ... upper torso will move into a progressively more horizontal position ... elbows should be tucked close to your sides" |
| L-sit | hip.flex 80–100 and knee ≤ 10 every frame | Catalog: "continuing to keep your legs lifted parallel to the ground" |

**Muscles.** Catalog: primary biceps, lats; secondary forearms, rear delts, upper back (wide grips drop rear delts; sternum chin adds rear delts and upper back as primary; L-sit adds abs, hip flexors). Measured: lats 117–130% MVIC lead, lower trapezius 45–56%; chin-up works the pectoralis major and biceps harder, pull-up the lower trapezius [Youdas 2010]. Shoulder-arm activity alike across grips [Dickie 2017]. Wide and reverse grips change scapular kinematics toward impingement-risk patterns [Prinold 2016]; no hard number for a check. Add the pull-up and chin-up to `src/measured.ts` from Youdas.

**Clipping and realism risks.**
- **Face and bar.** The chin has to pass over a 32 mm bar that hangs 0.02 m in front of the hang line. Real lifters lean back 10–25° and tilt the head slightly back so the bar passes 3–6 cm in front of the nose and chin. Hold the head behind the bar plane (nose z < bar z − 0.03) on the way up.
- **Chest and bar at the top**: chest within 10 cm but not through it (the bar's collider vs the chest collider).
- **Bracket boxes**: hands must not land at \|x\| 0.375–0.425; a 0.40 m "wide" half-width would grip the bracket.
- **Legs and dip handles**: during the pull the body rises 0.5 m, so the shins and feet pass y 1.22. Feet behind with knees bent: feet z ≈ 0.27 − 0.3 = −0.03, x ≈ ±0.08: clear of the dip handles (inner edge 0.255). Keep the knees together (hip.abd ≤ 10).
- **Wide grip and the arms' Y**: forearms should stay roughly in the hands' vertical line seen from the front at the top (the pulldown's `forearms-under-bar` lesson, `docs/form/pulls.md`).
- **Sternum chin**: the trunk goes 45–70° back, the legs swing forward under the bar to keep the centre of mass under it, and the feet rise to y ≈ 1.2–1.5 at z ≈ 0.6–0.9: clear of the station.
- **L-sit pull-up**: the legs horizontal at hip height (y ≈ 1.2 at the hang, 1.7 at the top) point forward from z 0.3 to 1.2: clear. The centre of mass moves forward 0.15–0.20 m with the legs up (derived), so the hips go back under the bar and the trunk leans back ≈ 15°.

**Variants.**

| slug | Differs from base (exact settings) | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `overhand-grip-pull-up` | Base: overhand, ±0.24 | 0 total | `hypertrophyTempo("toEnd")` | — | 2 photos (top: chin over bar, knees ≈60°) |
| `overhand-grip-dead-hang-pull-up` | Base + a 2 s still hang each rep. The hang is passive (clavicle.elev 20–26); the shoulders set during the first part of the pull. Drop the base's "shoulders set at the start" check and keep it at the top | 0 total | {lower 1.5, bottom 0.4, raise 2, top 2.0} (`top` is the hang here) | — | 2 photos |
| `overhand-grip-weighted-pull-up` | Base + belt (or dumbbell between the feet), knees ≈60–90 | 15 total | base | — | Photos: belt and plate |
| `overhand-grip-negative-pull-up` | Base, overhand ±0.24 ("slightly outside shoulder-width") | 0 total | {lower (rise) 1.0, bottom (top) 0.5, raise (lowering) 3.0, top (hang) 0.5} | — | No photos. Catalog's step and hop left out of the loop (say so in the spec) |
| `overhand-grip-weighted-negative-pull-up` | Negative + load | 20 total | as negative | — | No photos |
| `wide-grip-pull-up` | Overhand ±0.33, end shoulder.elev 45–65, plane 0–15, elbow 95–115 | 0 total | base | — | 2 photos. Secondary muscles omit rear delts |
| `wide-grip-weighted-pull-up` | Wide + load | 10 total | base | — | No photos |
| `chin-up` | Underhand ±0.20, end shoulder plane 50–80, elbow 125–145 | 0 total | base | — | 2 photos |
| `close-grip-chin-up` | Underhand ±0.12, end shoulder.elev 15–35, plane 60–85 | 0 total | base | — | No photos |
| `wide-grip-chin-up` | Underhand ±0.30, end shoulder.elev 40–55, plane 20–40, elbow 105–125 | 0 total | base | — | 2 photos. Underhand at 1.6× shoulder width loads the forearm's supination near its −85 limit with the shoulder abducted: watch `forearm.pron` at the limit |
| `weighted-chin-up` | Chin + load | 15 total | base | — | Photos: belt and plate |
| `negative-chin-up` | Chin grip ±0.20, negative tempo | 0 total | as negative | — | No photos |
| `sternum-chin-up` | Underhand ±0.20. Start: thoracic −10..−15, torso 10–20° back. End: torso 50–70° back (root.pitch −50..−70), thoracic −15..−20, lumbar −10..−20, shoulder.elev 20–40 at plane −20..−60 (elbows back beside the ribs, upper arm extended behind the torso ≤ 50°: inside the engine's 60° at plane −90), elbow 110–130, sternum to the bar; knees 40–70 | 0 total | base | — | 2 photos (top: torso ≈45–50° back). The catalog lists rear delts and upper back as primary |
| `l-sit-pull-up` | Overhand ±0.24; hip.flex 85–95 and knee 0–10 held all rep; torso ≈ 10–20° back at the top | 0 total | base | — | No photos. Secondary adds abs, hip flexors |

### Family G: Pull-ups on parallel handles (5 exercises; nearest: the same as Family F)

**Movement.** As Family F with a neutral grip (palms facing each other), forearm.pron 0, on parallel handles. End: shoulder.elev 20–40, plane 30–60, elbow 120–140 (between chin-up and pull-up, derived). Wide neutral (0.80 m handles): end shoulder.elev 45–65, plane 0–20, elbow 95–115.

**Engine notes.** Grasps on `neutral_L/R` (exists, 0.80 m apart, y 2.195, z −0.015) or the new `neutralMid_L/R` / `neutralClose_L/R` (Missing 1). `holdGrasp(..., { style: "neutral" })`; the handles' own `grip` is `"hang"`. No `support.bars` (two separate handles; each hand on its own). Hanging from the existing pair the body is at z ≈ −0.03. At the hang the hips (y ≈ 1.16) are level with the back pad (y 0.90–1.40), the buttocks at z ≈ −0.15 against its face at −0.215: 6 cm. At the top the hips are at ≈1.65, above the pad. Check the hang frame's clearance.

**Form points.** As Family F, with forearm.pron −15..15, and "select the pair that positions your hands close to shoulder-width apart" (handle spacing 0.8–1.3× shoulder joints for the standard grip, < 0.8× for close, > 1.6× for wide).

**Muscles.** As Family F (wide neutral omits rear delts). Neutral grip shoulder–arm EMG alike to pronated and supinated [Dickie 2017].

**Clipping and realism risks.** Back pad and buttocks (above). Existing wide handles at x ±0.40 sit right above the posts: the forearms pass close to the cantilever arms (y 2.23–2.26, x ±0.40) at the top; the head between them is clear. If the new handles go in front of the bar (z ≈ 0.58), the lifter hangs there, and his knees and feet pass the dip-handle tips (z 0.31) 0.13 m behind his back: clear.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `neutral-wide-grip-pull-up` | Existing `neutral_L/R` (0.80 m, 2.1× shoulder joints) | 0 total | `hypertrophyTempo("toEnd")` | — | No photos. Buildable today |
| `neutral-grip-pull-up` | `neutralMid_L/R` (0.42 m) | 0 total | base | — | 2 photos (functional-trainer handles at about shoulder width). **Needs Missing 1** |
| `neutral-grip-weighted-pull-up` | Mid + load | 15 total | base | — | 2 photos. Needs Missing 1 and (for the belt) Missing 3 |
| `neutral-close-grip-pull-up` | `neutralClose_L/R` (0.20 m) | 0 total | base | — | No photos. Needs Missing 1. Catalog itself suggests the standard neutral pull-up when close handles are missing |
| `negative-neutral-grip-pull-up` | Mid, negative tempo | 0 total | as Family F negative | — | No photos. Needs Missing 1. Catalog primary muscles "none" (details list biceps, lats): data gap, use the family's |

### Family H: Swinging pulls (2 exercises; nearest: none)

See "Not feasible as a two-pose rep" for the depiction. Grip: overhand, kipping ±0.24 ("slightly outside shoulder width"); muscle-up ±0.22–0.24 (CrossFit-style bar muscle-up). Catalog muscles: kipping as Family F plus hip flexion as a secondary action; muscle-up primary lats, secondary triceps, forearms, biceps, chest, front and rear delts, upper back. Measured: kipping reaches ≈49° maximum hip angle and a larger hip range than strict [Kipping abstract].

| slug | Differs | Default load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `kipping-pull-up` | Waypoint cycle (below) | 0 total | ≈ 2.1 s cycle | — | No photos |
| `muscle-up` | Waypoint cycle (below) | 0 total | ≈ 3.5 s cycle | — | No instructions, no photos: sources [CrossFit standards], [Muscle-up coaching] |

### Family I: Cable belt squat (1 exercise; nearest: `_squat.ts` and `standing-cable-leg-curl.ts` for the cable)

Misfiled: the catalog's support label "Dip/pull-up/belt squat belt" maps to `dip-pullup-station` in `equipment-map.ts`, but the exercise uses a belt and a low cable, not the station. Recommend moving it to a cable or belt-squat group and fixing the map so the belt label resolves to `prop-belt`.

**Movement.** ExRx: stand on a platform between low pulleys with the belt clipped to the cable; squat with an upright torso [Cable belt squat]. With the library's `single-cable-tower` (outlet at z −0.31, lowest at y 0.28) the lifter can't straddle the cable. Recommended depiction: stand on the floor facing the column, pelvis ≈ 0.40 m in front of the outlet (z ≈ 0.10), feet shoulder width, toes out 15–30°, pulley at its lowest (0.28). The cable then runs from the belt's front ring down and back at 35–50° off vertical, pulling the hips toward the column; the lifter sits back against it with the torso upright.

| | Start | End |
|---|---|---|
| hip.flex | 0–5 | 90–110 |
| knee.flex | 0–5 | 100–120 |
| ankle.dorsi | 0–5 | 25–35 |
| torso lean | 0–10 | 10–25 (upright: the load is at the hips) |
| arms | free: hands on the column's frame or crossed at the chest (unsourced; ExRx shows hands holding the machine) | same |

**Engine notes.** `support: {kind: "standing"}`, cable load `{ anchor: "pelvisFront", share: 1, pulley: <outlet> }` through `cableTether` from the outlet to the belt's front ring; `single-cable-tower` stack lifts with cable payout. Needs `prop-dip-belt` (Missing 3) for the cable's end. The group file lists `prop-d-handle`: a D-handle isn't held here; use it only as the carabiner on the belt chain if the belt prop lacks an eye. Default load: 50 total on the stack (unsourced estimate). Tempo `hypertrophyTempo("toStart")` (start standing, end bottom).

**Form points.**

| Point | Form | Source |
|---|---|---|
| Depth | hip crease at or below the knee: hip.flex ≥ 90 | [Cable belt squat] (ExRx squat depth), unsourced as a number |
| Torso | ≤ 25° lean every frame | [Cable belt squat] "upright torso" |
| Feet | flat, shoulder width, toes out 15–30 | [Cable belt squat] |
| Cable taut | belt tether ≥ rest length every frame | engine |

**Muscles.** Catalog primary quads; secondary glutes, adductors. No EMG of the cable version found.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `cable-belt-squat` | As above | 50 total (stack) | `hypertrophyTempo("toStart")` | — | No instructions, no photos. Wrong group. Needs `prop-dip-belt`. Real setup straddles a floor-level cable on a platform, which no library machine gives |

## Not feasible as a two-pose rep

- **`kipping-pull-up`** (ballistic swing). Waypoints, `loopMode: "cycle"`, all on the bar ±0.24 overhand:
  1. Arch: shoulders 0.05–0.10 m ahead of the bar line, hips extended (hip.flex −10..−15), lumbar −10..−20, legs behind the bar, shoulder.elev 175–180, elbows 0–5. (0.5 s from 4)
  2. Hollow: shoulders 0.10 m behind the bar line, shoulder.elev 145–155 (arms pushed down like a straight-arm pulldown), hip.flex 25–40, lumbar 10–20, legs together in front of the bar, elbows 0–5. (0.5 s)
  3. Top: chin over the bar, elbow 110–130, hip.flex 35–50 (the measured ≈49° peak), knees 10–40. (0.5 s, hold 0.1)
  4. Push away and drop back into the arch through a hang with straight elbows. (0.6 s)
  The engine holds a hanging body's centre of mass under the bar; this swing needs it ±0.1–0.2 m fore and aft. If the static balance can't be relaxed for a spec, a quasi-static depiction will read huge shoulder torques (and `overload`) at 1 and 2. Recommendation: build only once the engine can mark a spec as dynamic (balance off, contact forces not read); otherwise leave it out and say why.
- **`muscle-up`** (bar muscle-up). Waypoints, `cycle`:
  1. Hang/arch as kipping 1 (0.5 s).
  2. Hollow as kipping 2 (0.5 s).
  3. Pull to the hips: the bar at the lower chest/upper belly, elbows 90–110, shoulder.elev 10–30, hips flexed 30–50, trunk leaning back 30–45° (0.5 s).
  4. Transition: shoulders roll forward over the bar, chest over the bar, elbows 120–140 deep behind the body, shoulder extension ≈ 80–100° (bottom of a dip on the bar), wrists rolled on top of the bar (0.4 s).
  5. Press out: straight-arm support on the bar, bar at the hip crease, elbows 0–5, torso 10–20° forward (0.6 s, hold 0.3).
  6. Lower back through the transition to the hang (1.0 s).
  Blockers: (a) the hands roll ≈ 90–120° around the bar from hanging to supporting, and a grasp's orientation on a fixed handle may not allow it (check `holdGrasp`'s `align`); (b) the shoulder extension at 4 exceeds the engine's limit at plane −90 (60°) unless the elbows flare to plane ≤ −60; (c) the same dynamic-balance problem as kipping; (d) support changes from hanging to pushing on the bar mid-rep. Recommendation: leave out for now.
- **Negatives** (`negative-chin-up`, `overhand-grip-negative-pull-up`, `overhand-grip-weighted-negative-pull-up`, `negative-neutral-grip-pull-up`): the real exercise steps off a box at the top and back onto it at the bottom (support changes). Recommended: a two-key rep with an asymmetric tempo (1 s rise, 3 s lowering), no box. Feasible.

## Coverage check

| # | slug | Family |
|---|---|---|
| 1 | `captains-chair-knee-raise` | B Captain's chair raises |
| 2 | `captains-chair-straight-leg-raise` | B |
| 3 | `captains-chair-weighted-knee-raise` | B |
| 4 | `captains-chair-weighted-straight-leg-raise` | B |
| 5 | `hanging-l-sit-hold` | A Hanging leg and knee raises |
| 6 | `hanging-straight-leg-raise` | A |
| 7 | `hanging-weighted-knee-raise` | A |
| 8 | `hanging-weighted-straight-leg-raise` | A |
| 9 | `toes-to-bar` | A |
| 10 | `dead-hang` | C Dead hangs |
| 11 | `regressed-dead-hang-feet-on-floor` | C |
| 12 | `single-arm-dead-hang` | C |
| 13 | `bodyweight-chest-dip` | E Parallel-bar dips |
| 14 | `dip` | E |
| 15 | `pause-chest-dip` | E |
| 16 | `pause-dip` | E |
| 17 | `pause-triceps-dip` | E |
| 18 | `pause-weighted-chest-dip` | E |
| 19 | `pause-weighted-dip` | E |
| 20 | `pause-weighted-triceps-dip` | E |
| 21 | `triceps-dip` | E |
| 22 | `weighted-chest-dip` | E |
| 23 | `weighted-dip` | E |
| 24 | `weighted-triceps-dip` | E |
| 25 | `regressed-scapular-pull-up-feet-on-floor` | D Scapular pull-ups |
| 26 | `scapular-pull-up` | D |
| 27 | `cable-belt-squat` | I Cable belt squat |
| 28 | `chin-up` | F Straight-bar pull-ups and chin-ups |
| 29 | `close-grip-chin-up` | F |
| 30 | `kipping-pull-up` | H Swinging pulls |
| 31 | `l-sit-pull-up` | F |
| 32 | `muscle-up` | H |
| 33 | `negative-chin-up` | F |
| 34 | `negative-neutral-grip-pull-up` | G Parallel-handle pull-ups |
| 35 | `neutral-close-grip-pull-up` | G |
| 36 | `neutral-grip-pull-up` | G |
| 37 | `neutral-grip-weighted-pull-up` | G |
| 38 | `neutral-wide-grip-pull-up` | G |
| 39 | `overhand-grip-dead-hang-pull-up` | F |
| 40 | `overhand-grip-negative-pull-up` | F |
| 41 | `overhand-grip-pull-up` | F |
| 42 | `overhand-grip-weighted-negative-pull-up` | F |
| 43 | `overhand-grip-weighted-pull-up` | F |
| 44 | `sternum-chin-up` | F |
| 45 | `weighted-chin-up` | F |
| 46 | `wide-grip-chin-up` | F |
| 47 | `wide-grip-pull-up` | F |
| 48 | `wide-grip-weighted-pull-up` | F |

Totals: A 5, B 4, C 3, D 2, E 12, F 14, G 5, H 2, I 1 = 48.
