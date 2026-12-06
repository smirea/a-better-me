# New props and out-of-scope: specialty bars, sleds/ropes/sliders/bosu, rings, wrist roller, bench boards, weighted vest, ankle weights, cardio, pool

This group collects 63 exercises whose shared feature is equipment the library doesn't have yet, not a movement. They fall into 22 families. Most are well-known lifts on a new implement: eight bench presses on specialty bars or boards, three specialty-bar squats, two good mornings, a seal row, a log press, and a T-bell deadlift. Each mostly needs a new bar mesh and can reuse an existing builder. Ten use gymnastic rings or a suspension trainer. These need one engine feature the library lacks: a hand on a **strap**, which can only pull toward its anchor and swings freely. The other families are bodyweight or vest work: lunges, squats, split squats, slider curls, push-ups on a Bosu or handles, ankle-weight core work, and six wrist-roller variants. The wrist roller is a cyclic alternating motion, not a two-pose rep. Twenty-one exercises are **locomotion or cardio**: sled pushes and drags, carries, walking, running, jump rope, battle ropes, eight cardio machines, swimming and "other sport training". Of those, the sled work, carries, walking and battle ropes can be shown as one in-place gait or wave cycle. The machine cardio, swimming, running, jump rope and "other sport" should stay out. The hard parts are:
- the strap contact: rings and suspension trainers carry force only along the strap, so they need a new support kind.
- foot contacts that change during the rep: lunges with a step, sleds, carries and walking.
- a sliding heel contact with no friction: slider leg curls.
- props that are part of the rep itself: the wrist roller's rope that coils and the bench board that rides on the bar.

All joint angles use the engine's conventions (`src/body.ts`, AUTHORING.md): the figure faces +Z with its left at +X. Shoulder `elev` is the arm's angle from hanging (0 to 180). `plane` is 0 to the side, 90 forward and −90 back. `forearm.pron` is +80 overhand, 0 neutral and −80 underhand. "Biacromial" is the 40.5 cm `BIACROMIAL` constant in `_form.ts`. A number marked *(unsourced)* or *(geometry)* is my estimate or a calculation on the 1.78 m rig, not a measurement.

## Sources

- **[2025]** Exercise catalog briefs, `bun exercise-motion/scripts/exercise-brief.ts --concise <slug>`. These give the instructions, muscles and equipment options. 42 exercises have catalog instructions and 21 don't. The 21 are the 13 cardio entries, both battle-rope waves, the Ukrainian deadlift, the inverted ring row, the Bosu push-up, the Buffalo bar squat, the yoke walk and the strict log press. Reference photos exist only for the six wrist-roller exercises (15 frames).
- **[2020]** Krzysztofik M, Golas A, Wilk M, et al. *Can the cambered bar enhance acute performance in the bench press exercise?* Front Physiol 11:577400. https://pmc.ncbi.nlm.nih.gov/articles/PMC7606977/. Cambered bar range of motion was 52.7 cm against 44.9 cm for a straight bar (+7.8 cm), with greater velocity at 50% 1RM. The authors advise a controlled lowering.
- **[2020]** Krzysztofik M, et al. Cambered vs standard bar EMG at 90% 1RM. Front Physiol 11:875. https://www.frontiersin.org/articles/10.3389/fphys.2020.00875/pdf. The cambered bar raised anterior deltoid activity. The straight bar gave higher pectoralis major and triceps long-head activity.
- **[2005]** Lehman GJ. *The influence of grip width and forearm pronation/supination on upper-body myoelectric activity during the flat bench press.* JSCR 19(3). https://pubmed.ncbi.nlm.nih.gov/16095407/. Narrowing the grip raises triceps activity whatever the forearm's rotation. This is the closest evidence for the neutral-grip Swiss bar.
- **[2023]** Neutral vs prone grip in the seated chest press. https://pmc.ncbi.nlm.nih.gov/articles/PMC10203828/. The neutral grip raised clavicular pectoralis activity. Used as support for the Swiss bar.
- **[2024]** Tsoukos A, et al. Range of motion and bench press force, power and sEMG. https://pmc.ncbi.nlm.nih.gov/articles/PMC11057621/. Partial-range bench work changes where the load and activity sit; the upper half of the range loads the triceps most. Used as support for the board presses.
- **[Rogue]** Rogue Board Press. https://www.roguefitness.com/rogue-board-press. One board is 1.5 in (3.8 cm), two is 3 in, three is 4.5 in. Thinner boards target weakness just off the chest. EliteFTS one-board press: https://elitefts.com/education/exercise-index/1-board-press (a 2×6 per board).
- **[Rogue]** CB-4 38 mm camber bar: 4.4 in (11.2 cm) drop between centre and sleeves, 38 mm shaft, 95 in long, 27 kg. https://www.roguefitness.com/rogue-cb-4-38mm-camber-bar. CB-1 camber bar: 52 in (1.32 m) between the vertical drops, 88 in long, 39 kg. https://www.roguefitness.com/cb-1-rogue-camber-bar
- **[Rogue]** Kabuki Duffalo (Buffalo-type) bar: 96 in, 32 mm, a "multiple radius bend", 25 kg. https://www.roguefitness.com/kabuki-strength-duffalo-bar. Garage Gym Reviews: https://www.garagegymreviews.com/kabuki-strength-duffalo-bar-in-depth-review. Typical Buffalo-bar camber is "pretty minimal"; no number is published.
- **[Rogue/Valor]** Swiss (multi-grip) bars. Rogue MG-1 2.0: 82 in, 18 kg, a 10 in (25 cm) frame, six parallel handles, the narrowest pair 5.5 in apart. https://www.roguefitness.com/rogue-mg-1-multi-grip-bar-2-0. MG-2: angled 1.25 in handles at 6.5, 14.5 and 22.5 in spacing. https://www.roguefitness.com/rogue-mg-2-multi-grip-bars. Valor: 73 in, 30 mm grips, 49 in between sleeves. https://valorfitness.com/collections/all-bars/products/ob-multi-grip-bar
- **[Titan/Rogue]** Marrs Bar: a low-bar safety squat bar with a 45° camber, a padded harness that sits lower and wider on the traps than an SSB's, 43 mm rubber front handles, 29 kg. https://titan.fitness/products/marrs-bar, https://www.roguefitness.com/marrs-bar, https://www.garagegymreviews.com/marrs-bar-safety-squat-bar-review
- **[2019]** Hecker KA, Carlson LA, Lawrence MA. *Effects of the safety squat bar on trunk and lower-body mechanics during a back squat.* JSCR 33 suppl. 1. Summarised by Stronger by Science, https://www.strongerbyscience.com/safety-bar-squats/. The SSB gave a more upright torso and more lower-trap EMG. The barbell gave a heavier 3RM (123 against 109.8 kg, 0.89×) and more vastus lateralis, hamstring and abdominal EMG.
- **[2024]** Traditional bar vs safety squat bar at 85% 1RM. JSCR 38(5). https://www.pubmed.gov/38595263/. The barbell gave more hip flexion (129 ± 12° against 122 ± 12°); the SSB gave more knee flexion.
- **[Rogue]** LB-3 12 in log: 61 kg empty, neutral handles 24 in (0.61 m) apart centre to centre, 1.25 in handles, 80.75 in long. LB-1 10 in log: handles 26 in apart, 1.66 in. https://www.roguefitness.com/lb-3-rogue-12-log-bar, https://www.roguefitness.com/log-bar
- **[2015]** Winwood PW, Cronin JB, Brown SR, Keogh JWL. *A biomechanical analysis of the strongman log lift and comparison with weightlifting's clean and jerk.* Int J Sports Sci Coach. https://pure.bond.edu.au/ws/files/9659720/A_Biomechanical_Analysis_of_the_Strongman_Log_Lift_and_Comparison_with_Weightlifting_s_Clean_and_Jerk.pdf. The log's diameter keeps it further from the body than a bar.
- **[Rogue]** Farmer's walk handles: 60 in (1.52 m) long, 9.75 kg each, a 1.5 in shaft, a raised 1.32 in handle, 12 in sleeves. https://www.roguefitness.com/rogue-farmers-walk-handles
- **[Rogue]** Y-1 yoke: 72 in (1.83 m) tall, a 50 × 48 in footprint, a 3 in crossbar, 84 kg. https://www.roguefitness.com/rogue-yoke
- **[2009]** McGill SM, McDermott A, Fenwick CM. *Comparison of different strongman events: trunk muscle activation and lumbar spine motion, load, and stiffness.* JSCR 23(4):1148–61. https://pubmed.ncbi.nlm.nih.gov/19528856/. The super yoke gave the highest spine loads. Farmer's walk abdominals and rectus femoris peak in stance. Torso co-contraction buttresses weak hip abduction.
- **[EliteFTS/Sideaita]** T-bell: 14 in tall, 12 in wide, a plate post with a T handle, 2.7 kg. https://www.elitefts.com/t-bell.html. Sideaita 9011: 200 × 150 × 380 mm. https://www.sideaita.it/en/?p=239077
- **[Mirafit]** *What is a Ukrainian deadlift?* https://mirafit.co.uk/blog/what-is-a-ukrainian-deadlift/. Two plyo boxes for depth, with a loading pin hanging between them. StrongFirst thread (kettlebell version, a straddle between two benches): https://www.strongfirst.com/community/threads/ukrainian-deadlift-anybody.15949/
- **[Rogue/Titan]** Wrist roller: 2 in (51 mm) handles, 6 in (15 cm) long, 15.5 in (39 cm) overall, a 58.5 in (1.49 m) strap. https://www.roguefitness.com/rogue-wrist-roller. Wikipedia notes that rope length sets the duration and bar thickness the grip demand: https://en.wikipedia.org/wiki/Wrist_roller
- **[FIG]** Gymnastic rings: 18 cm inner diameter, 2.8 cm profile, attachment points 50 cm apart. https://en.wikipedia.org/wiki/Rings_(gymnastics). Rogue wood rings, straps 16 ft: https://roguefitness.com/rogue-wood-rings
- **[2022]** McKenzie A, Dornan T, et al. *Bench, Bar, and Ring Dips: Do Kinematics and Muscle Activity Differ?* IJERPH 19(20):13211. https://pmc.ncbi.nlm.nih.gov/articles/PMC9603242/. Peak shoulder extension was 88 ± 9° on the bench, 78 ± 10° on the bar and **62 ± 14° on the rings**. Ring and bar dips had the same peak triceps activity (1.05 against 1.04 mV); three muscles were higher on rings.
- **[2010]** Youdas JW, et al. *Surface EMG activation patterns and elbow joint motion during a pull-up, chin-up, or Perfect-Pullup rotational exercise.* JSCR 24(12):3404–14. https://pubmed.ncbi.nlm.nih.gov/21068680/. Latissimus dorsi 117–130% MVIC, biceps 78–96%. Biceps higher in the chin-up, lower trapezius higher in the pull-up.
- **[2013]** Snarr RL, Esco MR. *Electromyographic comparison of traditional and suspension push-ups / inverted rows.* JEPonline 16(6). https://www.asep.org/asep/asep/JEPonlineDecember2013_Snarr_Esco.pdf. Latissimus, middle trapezius and posterior deltoid were the same with or without a suspension trainer. Biceps was higher on the fixed bar.
- **[2016]** Youdas JW, et al. Inverted rows on a portable pull-up device. https://pubmed.ncbi.nlm.nih.gov/26422610/. Latissimus, upper, middle and lower trapezius and biceps were all at strengthening levels.
- **[2006]** Lehman GJ, MacMillan B, MacIntyre I, et al. *Shoulder muscle EMG activity during push-up variations on and off a Swiss ball.* Dyn Med 5:7. https://pmc.ncbi.nlm.nih.gov/articles/PMC1508143/. With the hands unstable, pectoralis was unchanged and triceps and rectus abdominis rose.
- **[2022]** Systematic review of push-up EMG. https://pmc.ncbi.nlm.nih.gov/articles/PMC9121296/. Triceps and pectoralis are highest in unstable, suspension and standard push-ups.
- **[2015]** Tsaklis P, et al. *Muscle and intensity based hamstring exercise classification.* https://pmc.ncbi.nlm.nih.gov/articles/PMC4492645/. The slide leg curl is a "high intensity" hamstring exercise. Knee-dominant curls favour the medial hamstrings (cited with https://pmc.ncbi.nlm.nih.gov/articles/PMC7385688).
- **[2001]** Anders M (ACE), Francis P (SDSU Biomechanics Lab). *New study puts the crunch on ineffective ab exercises.* https://www.acefitness.org/getfit/studies/BestWorstAbExercises.pdf. The bicycle maneuver ranked 1st for rectus abdominis and 2nd for obliques (after the captain's chair), against a crunch.
- **[2019]** Hip-flexor fine-wire EMG in the supine straight leg raise. Prog Rehabil Med 4:20190007. https://www.jstage.jst.go.jp/article/prm/4/0/4_20190007/_article. Psoas and iliacus were greater at 60° than at 30–45° of hip flexion. 2024 systematic review: https://pmc.ncbi.nlm.nih.gov/articles/PMC11546833/ (iliopsoas over 60% MVIC near 60°, 40–60% near 45°).
- **[2015/2012]** Forward vs reverse lunge joint moments. https://pubmed.ncbi.nlm.nih.gov/18591759/. Hip moments were greater in the forward lunge than the reverse; knee moments didn't differ. Step length and EMG: https://pubmed.ncbi.nlm.nih.gov/23584319/ (forward lunge at 60% of body height loads the hip extensors most). Schellenberg 2015 and Helme 2020: see `docs/form/squats.md`.
- **[Practitioner]** Weighted vest loading: ACSM, *Are weighted vests worth the hype?* https://acsm.org/hot-topic-are-weighted-vests-worth-the-hype/. Start near 5% of body mass, rarely past 10–20%. Wearable resistance research uses 2–12% of body mass: https://pubmed.ncbi.nlm.nih.gov/28792857/
- **[StrengthShop/Rogue]** Push/pull sled: rear push handles 95 cm high, front low handles 30 and 50 cm, about 1 × 1 m, 32 kg. https://www.strengthshop.co.uk/collections/conditioning/products/elite-push-pull-sled-prowler. Rogue Dog Sled: a 40 × 24 in footprint, 39.5 in tall, low bar 8.4 in and high bar 17.4 in to the centre line. https://www.roguefitness.com/dog-sled. PRx Prowler: 36 in handles, 40 × 24 in, 36 kg. https://prxperformance.com/products/prx-prowler-gym-sled
- **[2017]** Bentley I, et al. Sled towing: harness attachment height and trunk kinematics. https://clok.uclan.ac.uk/13603/1/Bentley_Impact%20of%20harness.pdf. A waist harness changes trunk lean less than a shoulder harness.
- **[2015/2019]** Battle ropes. Marín et al., double vs alternating arm waves: https://pmc.ncbi.nlm.nih.gov/articles/PMC5601236. Double waves raised VMO, VL, rectus abdominis and multifidus activity; alternating waves raised gastrocnemius. Salzgeber & Porcari, UW-La Crosse (ACE): https://www.acefitness.org/continuing-education/certified/research/7470/muscle-activation-during-battle-rope-exercises/. Every muscle except VM and RA was above 40% MVIC in the double alternating wave.
- **[Gait]** University of Missouri PM&R, *Normal Gait*. https://medicine.missouri.edu/sites/default/files/pm-r/Normal_Gait.pdf. Hip about 30° flexion to 10° extension, knee 60° in swing, cadence 80–110 steps/min, 1.25 m/s. Running: Novacheck 1998, Gait Posture 7:77–95, https://pubmed.ncbi.nlm.nih.gov/16005396/; Physiopedia, https://www.physio-pedia.com/Running_Biomechanics.
- **[Concept2]** Rowing technique: legs, body, arms on the drive and the reverse on the recovery. https://www.concept2.com/training/rowing-technique. SkiErg: hinge, hands from above the eyes to beside the thighs, arms bent, a 1:2 drive-to-recovery ratio. https://www.concept2.com/training/skierg-technique
- **[2022]** Bike fit review: 25–35° static knee flexion at bottom dead centre. https://pmc.ncbi.nlm.nih.gov/articles/PMC9219349
- **[Manufacturers]** Rogue Seal Row Bench: pad top 44.5 in (1.13 m), pad 47 × 12 × 2.5 in, a 53 × 60 in footprint. https://roguefitness.com/rogue-seal-row-bench. Titan single-leg squat roller: roller 12–25 in high, 4 in diameter, 16 in long. https://www.titan.fitness/strength/specialty-machines/lower-body/single-leg-squat-roller/401479.html. BOSU Pro: 65 cm diameter, 10 in (25 cm) dome. https://support.roguefitness.com/hc/en-us/articles/47779312570900-Product-Guide-BOSU-NexGen-Pro-Balance-Trainer. Jacobs Ladder: 40° climb angle, 76 × 31 × 65.5 in. https://shop.corehandf.com/products/jacobs-ladder-x. VersaClimber: 7 ft 10 in tall, a 42 × 45 in footprint, 1–20 in stroke. https://roguefitness.com/versa-climber-sm-model. Assault AirBike: about 51 × 23 × 50 in. https://www.assaultfitness.com/pages/airbikes-airbike-comparison

## Equipment

### Existing equipment and the state each family needs

| Machine or prop | Families | State |
|---|---|---|
| `power-rack` | Specialty bench, board press, specialty squats, good mornings | Bench: as `barbell-bench-press.ts` (`RACK_Z = -0.2575`, turned with the J-hooks at the head end). Hooks about 5 cm under the locked-out bar and safeties just under the lowest bar point, both from `rackHeightsFor(standingUnderside, bottomUnderside)`. The cambered bench bar's bottom is about 8 cm lower than a straight bar's, so its safeties drop by the same amount. That is the catalog's "safety pins can be lower when using a cambered bar". Squats and good mornings: as `barbell-back-squat.ts` and `smith-machine-good-morning.ts`. The catalog puts the J-hooks at mid-chest for the cambered bar and at **lower chest** for the Marrs bar. Safeties just under the bottom of the bar's path. The Marrs bar's support label is "None", but its instructions use a rack: **follow the instructions and use the rack**. |
| `adjustable-bench` | Specialty bench, board press, seal row (fallback), vest BSS (option) | Flat: backrest 0°, seat 0°. Seal row fallback: flat, standing on two `plyo-box` instances on their 0.61 m face, one under each end. That puts the pad top at about 0.45 + 0.61 = 1.06 m, close to a real seal row bench's 1.13 m. |
| `plyo-box` | Ukrainian deadlift, seal row fallback | Ukrainian deadlift: **two** boxes on their 0.51 m face, side by side along X with a 0.30–0.35 m gap between their inner edges for the T-bell to pass through. The lifter stands with one foot on each box. |
| `smith-machine` | Weighted inverted row | Carriage locked (no extra) with the bar at about hip height. The catalog says "approximately to the height of your hips while standing": bar centre ≈ 0.95 m. Safeties below it. |
| `dip-pullup-station` / `power-rack.pullup_bar` | Every ring and suspension exercise | The anchor for the straps. The power rack's `pullup` handle sits at y 2.21 m and the station's at 2.26 m. Hang ring straps from the bar at x = ±0.25 m (FIG's 0.50 m between attachment points) for dips, pull-ups and chin-ups. A suspension trainer hangs from one point at x = 0. |
| `aerobic-step` | Vest Bulgarian split squat | Rear-foot support, as `dumbbell-bulgarian-split-squat.ts` uses it (see `docs/form/squats.md` for why a 45 cm bench doesn't work on this rig). |
| `prop-safety-squat-bar` | Marrs-bar squat and good morning, as a stand-in | Front handles at ±0.16 m, 0.31 m forward of and 0.095 m below the bar's centre, axis tilted 11° down. The Marrs bar has the same yoke-and-front-handles layout but a 45° camber that hangs the sleeves lower and further back. **Use it only if a Marrs GLB isn't built**, and note it in the spec. |
| `prop-dumbbell` (hex) | Neutral-grip deficit push-up | The catalog allows "push-up bars or hex dumbbells". Two dumbbells lying on their hex heads put the handle axis 0.0935 m above the floor (the prop's half-height). Handles parallel along Z, mildly outside shoulder width. **Buildable today.** |
| `prop-plate-*`, `loadedBar` | Specialty bars | Plates for every specialty bar come from `platesFor` / `loadedBar`. A new bar needs a `BAR_STYLES` entry and handle anchors. |

### Missing equipment

#### `prop-specialty-bar`: nine distinct meshes

One catalog id stands for visibly different implements. The rule in `equipment-map.ts:175` also catches "End-loaded baseball bat", "Hammer" and "Wrist bar", none of which are in this group. Each implement below is its own GLB with its own handles. All take Olympic plates on 50 mm sleeves, loaded through `loadedBar` with a new `BarGlb`.

| Mesh id (proposed) | What it is | Dimensions | Handles (prop frame, X along the bar) | Exercises |
|---|---|---|---|---|
| `prop-cambered-squat-bar` | A straight 32–38 mm shaft across the traps. Vertical drops at each end hang the sleeves below the shaft, and the plates swing as a pendulum. | Rogue CB-1: 1.32 m between the drops, 2.24 m long, 39 kg. Drop depth isn't published: about 0.33 m on CB-1-style bars *(unsourced)*. CB-4: 11.2 cm drop, 27 kg. **Use 0.30 m** so the plates hang at about mid-back height and clearly read as cambered. | `grip`: the straight shaft, axis X, r 0.016, length 1.28 m. Optional `post_L/R`: the vertical drops at x ±0.66, axis Y, r 0.016. The catalog lets the lifter hold the posts. | cambered-bar-squat, cambered-bar-good-morning |
| `prop-cambered-bench-bar` | A straight bar with a U-shaped centre section that dips toward the chest. Held on the straight outer shaft. | Bench camber about 7–8 cm *(unsourced; consistent with Krzysztofik 2020's +7.8 cm range of motion)*. The U is about 0.40 m wide between the bends *(unsourced)*, so the hands go outside it: the minimum grip is about 0.50 m. The catalog's "minimum grip width ... dictated by the design". About 2.2 m long, 25–30 kg. | `grip_L/R`: straight shaft segments outside the bends, axis X. | cambered-bar-bench-press, cambered-bar-seal-row (the catalog lists "Cambered bench press bar" for the seal row too, camber turned down) |
| `prop-buffalo-bar` | A bar with a gentle continuous bow, its centre about 4–6 cm *(unsourced)* above the line through the sleeves. On the back it wraps the shoulders; on the bench the bow faces up. | Kabuki Duffalo: 2.44 m, 32 mm, 25 kg, a multi-radius bend. | `grip`: the bowed shaft. Model it as two `grip_L/R` handle segments tangent to the bow at ±0.31 m, since `HandleSpec` is straight. | buffalo-bar-bench-press, buffalo-bar-squat |
| `prop-swiss-bar` | A rectangular frame about 0.25 m deep (front to back) with 3 pairs of parallel handles across it, perpendicular to the bar. | Rogue MG-1: 2.08 m long, 18 kg, a 0.25 m frame. Valor: 1.24 m between sleeves, 30 mm grips. Handle pairs at about 0.34, 0.50 and 0.62 m centre to centre *(unsourced; MG-2's 6.5/14.5/22.5 in spacings are between adjacent handles)*. | `neutral{1,2,3}_L/R`: axis Z (along the frame's depth), r 0.015, length 0.15 m. | swiss-bar-bench-press |
| `prop-marrs-bar` | A safety-squat yoke with a padded harness sitting low and wide on the traps, front handles angled down, and a 45° camber that puts the sleeves low and behind. | About 29 kg, 43 mm rubber grips. Shape like `prop-safety-squat-bar` (2.25 m long, 0.35 m forward reach), but the harness 3–5 cm lower on the back and the sleeves dropped about 0.20 m along a 45° bend *(unsourced geometry from photos)*. | `grip_L/R`: angled down and forward like the SSB's, palms in. | marrs-bar-squat, marrs-bar-good-morning |
| `prop-log` | A 10–12 in steel tube with two neutral handles in pockets cut into the tube. | Rogue LB-1 10 in: handles 0.66 m apart centre to centre, 42 mm. LB-3 12 in: 0.61 m apart, 32 mm, 61 kg empty, 2.05 m long. **Use a 10 in (0.254 m) log, handles 0.61 m apart, about 40 kg empty *(unsourced)*.** | `grip_L/R`: axis Z (front to back), at x ±0.305, set into the tube so the handle axis is on the tube's axis. | strict-log-press |
| `prop-farmer-handle` | A 1.52 m pipe with a raised handle in the middle and a plate sleeve at each end. One per hand. | Rogue: 60 in long, 9.75 kg each, a 38 mm shaft, a 33.5 mm handle, 0.30 m sleeves. The handle is raised about 0.10 m above the shaft *(unsourced)*. Lying on 45 cm plates, the handle sits about 0.33 m off the floor. | `grip`: axis along the handle, r 0.0168, length 0.15 m. | farmers-handles-farmers-carry |
| `prop-yoke` | A free-standing frame of two uprights joined at the top by a crossbar that rests on the traps, with plate horns low on each upright. | Rogue Y-1: 1.83 m tall, a 1.27 × 1.22 m footprint, a 76 mm crossbar, 84 kg. The crossbar height is adjustable; set it at the back-squat bar height minus 5–8 cm so the lifter unracks from a quarter squat. | Crossbar: body-carried like a back-squat bar. Hands on the uprights at about shoulder height, or on the crossbar outside the shoulders. | yoke-walk |
| `prop-t-bell` | A vertical plate-loading post (50 mm) with a T handle on top, hung between the feet. | EliteFTS: 0.36 m tall, 0.30 m wide, 2.7 kg. Sideaita: 0.38 m tall, a 0.20 m T. The T handle is about 0.20 m long. | `grip`: the T bar, axis X, r 0.016, length 0.20 m. Both hands side by side, overhand. | ukranian-deadlift |

#### `prop-bench-board`

A stack of 2×6 boards (each 38 mm thick, 140 mm wide, about 0.40 m long *(unsourced; boards are cut 30–45 cm)*), screwed together. The catalog gives the stacks: ½-board 1.9 cm (0.75 in), 1 board 3.8 cm, 2 boards 7.6 cm, 3 boards 11.4 cm, 4 boards 15.2 cm. The catalog offers either a partner holding the board on the chest or a **board-press attachment fixed to the bar's centre**, which needs no partner. **Model the attachment:** a block of the given thickness, 0.14 m (X) by 0.10 m (Z), hung under the bar's centre. It rides with the bar as part of the bar's prop state, and the rep's bottom is the block's underside touching the chest. That fits the catalog's "tap the board attachment to your chest" and needs no partner figure. One parametric mesh with five thicknesses, or five static meshes.

#### `prop-rings`: two distinct models

| Model | What | Dimensions | Moving parts | Exercises |
|---|---|---|---|---|
| `prop-gym-ring` | A wood or plastic ring on a strap with a buckle | 0.18 m inner diameter, 28 mm profile. Straps hang from the rack's pull-up bar at x = ±0.25 m. | Each ring hangs on its strap like a pendulum from its anchor, and the strap's length is fixed per exercise. The ring's plane turns with the hand: rings rotate freely about the strap, which is how the hand can go from pronated to neutral in a pull-up. Draw the strap as a tether from the anchor to the ring's top. | ring-pull-up, ring-chin-up, bodyweight-ring-dip, pause-ring-dip, weighted-ring-dip, ring-fly, inverted-ring-row |
| `prop-suspension-trainer` | Two straps from **one** anchor, each ending in a foam-sleeved handle | A handle about 0.13 m long, 32 mm *(unsourced)*. A single anchor at x = 0 on the pull-up bar. | Two tethers from one anchor point. The handle hangs below the strap's end and turns with the hand. | suspension-trainer-inverted-row |

Where the lifter is: under or between the straps, facing +Z, with the anchor straight above the hands at the rep's still point. The surfaces touched are the rings or handles (hands) and the floor (feet or heels). **The physics the engine lacks:** a strap pulls the hand only toward its anchor and only in tension. A hand on a ring can't take a sideways or forward push. That is what makes ring work harder than bar work, and it is what holds the body's lean in a ring row or fly. See the engine notes in each ring family.

#### `prop-wrist-roller`

A 51 mm tube with two 0.15 m handles, 0.39 m long overall, a 1.49 m nylon strap fixed at its middle, a plate pin or carabiner at the strap's end, and a 5–10 kg plate. The parts that move: the tube turns about its own axis X with the hands. The strap winds on or off at 2π × 0.0255 m ≈ 0.16 m of strap per turn, and the plate's height follows. A model needs the roller as a prop whose roll angle follows the working hand's wrist, plus a strap tether from the roller's surface to the plate, with the tangent on the near side for curls and the far side for extensions.

#### `prop-weighted-vest`

A vest on the trunk, front and back panels about 0.30 × 0.25 m and 3–4 cm thick, carrying 5–20 kg split about evenly front and back. Most vests carry their load in pockets over the chest and upper back. It doesn't move relative to the trunk: draw it as a body-carried prop placed from `chestFront` / `upperBack` each frame. Load: two weights, half at `chestFront` and half at `upperBack`, or one weight at the trunk's centre between `sternum` and `upperBack`.

#### `prop-ankle-weight`

A strap-on sand cuff, 0.25–0.30 m around, about 0.06 m tall, 0.5–5 kg. Placed from `ankleCuff_L/R`. Its load is a weight at `ankleCuff_L/R`. The existing `prop-ankle-cuff` (the cable cuff) could stand in for the mesh, scaled up.

#### `prop-small-tools`: six distinct props in this group

| Prop | Dimensions | Moving parts | Exercises |
|---|---|---|---|
| Sled (push/pull) | Footprint about 1.0 × 0.6–1.0 m. Two vertical posts at the rear about 0.95–1.0 m tall (StrengthShop rear push handles 95 cm; Rogue Dog Sled 1.0 m), posts about 0.50–0.60 m apart. A plate horn in the centre. Low handles 0.21–0.50 m. 30–36 kg empty. | The whole sled translates along Z on the floor. Plates on the horn. A strap attachment eye at the base of the front or rear. | backward-sled-drag-with-belt, backward-sled-drag-with-handles, bent-arm-sled-push, straight-arm-sled-push |
| Sled strap and belt | A belt around the pelvis at the upper hip bones, with a 2–3 m strap to the sled's base. Or two straps with handles (TRX-like). | Tethers. | backward drags |
| Battle rope | 38–50 mm thick, 9–15 m long, doubled around an anchor about 0.30 m off the floor, so each end is 4.5–7.5 m long. About 9–18 kg. | The rope is a moving wave. Needs a parametric tether: a travelling sine from hand to anchor, amplitude 0.2–0.4 m at the hand, decaying toward the anchor. | battle-rope-alternating-wave, battle-rope-double-arm-wave |
| Jump rope | A 2.7–3.0 m cable with 0.15 m handles | A swinging loop | jump-rope |
| Furniture sliders | 0.18 m discs, about 5 mm thick | They slide with the heels along Z. Frictionless contact. | slider-leg-curl, single-leg-slider-leg-curl |
| BOSU | A 0.65 m flat platform on a 0.25 m-high dome | Static as depicted. In life it rocks; that isn't modelled. | bosu-ball-push-up |
| Push-up handles | Optional. Hex dumbbells are an allowed substitute and are already built. | None | neutral-grip-deficit-push-up |

#### `seal-row-bench`

A tall flat pad on a frame with bar cradles under its head end. Rogue: pad top 1.13 m, pad 1.19 × 0.30 m, 6 cm thick. Footprint 1.35 × 1.52 m. Bar cradles about 0.35–0.45 m below the pad *(unsourced)*. The lifter lies prone along the pad, facing down. In engine terms: root pitch +85–90°, head toward the cradle end, the neck over the bar. Some models have a separate knee pad. **The catalog's fallback is buildable today:** a flat `adjustable-bench` on two 0.61 m `plyo-box`es (pad top about 1.06 m).

#### `split-squat-stand`

A padded roller, 0.10 m diameter and 0.40 m long, on an upright that adjusts from 0.30 to 0.64 m (Titan), on a small base. Static. The rear foot's laces and the front of the ankle rest across the roller at about knee height (0.45–0.50 m). **Not needed** for the vest Bulgarian split squat: the catalog lists flat bench, plyo box and aerobic step too, and the dumbbell version already uses the aerobic step.

#### `cardio` (machines) and `pool`

Air bike, upright bike, elliptical, Jacob's ladder, rowing ergometer, SkiErg, stair climber, VersaClimber and treadmill: nine machines, each with articulated parts (cranks, flywheels, handles on linkages, rungs on a belt, foot pedals on rails). The pool would need water. **Recommend leaving all of these out** (Tier 3); reasons are in "Not feasible as a two-pose rep". If any are built later, these dimensions are a start: Assault AirBike 1.30 × 0.58 × 1.27 m; Jacob's ladder at a 40° climb, 1.93 × 0.79 × 1.66 m; VersaClimber 2.39 m tall with a 1–20 in stroke; Concept2 rower and SkiErg in the Sources.

## Families

### Family: Specialty-bar bench press (3 exercises; nearest existing builder or spec: `src/exercises/barbell-bench-press.ts`, reference `docs/form/presses.md`)

**Movement.** Flat bench inside the power rack, set up exactly as the barbell bench press: feet flat about shoulder width (heels 0.20 m either side of the midline, `STANCE_X = 0.2`, `HEEL_Z = 0.5`), five points of contact, shoulder blades retracted, a natural lumbar arch. The rep starts at lockout over the shoulders and lowers to the bottom and back. Only the shoulders and elbows move; the shoulder blades stay pinned (`support.passive`). Hand path: from over the shoulders at lockout to the lower chest at the bottom, about 4–8 cm toward the feet ("the bar will track slightly forward toward your abdomen"), and back up and over the face on the press (Madsen & McLaughlin 1984 via presses.md).

| Joint | Lockout (start key) | Bottom (end key) |
|---|---|---|
| root.pitch | −85 to −88 (supine on the pad, as the barbell spec) | same |
| shoulder.elev | 85–92 | Straight and Buffalo bars: 55–70. Cambered: 55–70. Swiss: 35–50 (elbows tucked) |
| shoulder.plane | 75–85 (arms near vertical, a little abducted) | Straight and Buffalo: −15 to −30. Cambered: −30 to −45. Swiss: −40 to −60 |
| elbow.flex | 5–14 (as `barbell-bench-press.ts`) | Straight and Buffalo: 85–100. Cambered: 100–115 *(geometry: +7.8 cm of extra bar travel)*. Swiss: 90–105 |
| forearm.pron | +80 overhand (Swiss: 0, neutral) | same |
| wrist.flex | −10 to −25 (bar in the heel of the hand, ≤ 27° extension as the barbell check) | same |
| clavicle.prot / elev | −15 to −25 retracted / −5 to 5 | same (held) |
| hip.flex / knee.flex / ankle.dorsi | 5–15 / 70–90 / 5–15 (feet flat, shins near vertical) | same |

**Engine notes.** Support: `lying` on the bench pad, `passive` for the clavicles and scapulae, `bars: [["grip_L","grip_R"]]` (one rigid bar). Grasps: `graspProp` on the new bar's grip segment(s). Swiss: on the chosen `neutral*_L/R` pair, `style: "neutral"`. Cambered and Buffalo: two straight grip segments, so each hand has its own handle on the same prop, with `keepGraspSpan`. Loads: the bar's total weight split over `press_L/R` (share 0.5 each, plus the bar balance), as the barbell spec does. Two-key rep. Tempo: `checkControlledLowering`, about 2 s down and 1.5 s up. The cambered bar gets a slower descent near the bottom, as the catalog asks. Rack heights from `rackHeightsFor` on the solved bar underside. **Gap:** `loadedBar` only knows `BAR_STYLES` with one straight `grip` handle. The cambered bar needs two grip segments and a mesh whose centre drops below the hand line. The Buffalo bar needs a bow. The Swiss bar needs perpendicular handles. Add each as a `BarGlb` with its own handle anchors.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Grip, cambered | "Firmly grasp the straight sides of the bar's shaft ... hands mildly to moderately outside shoulder width": 1.3–1.6 biacromial (0.53–0.65 m between hand centres), and always on the straight shaft outside the U | Catalog; presses.md grip study |
| Grip, Buffalo | "hands mildly to moderately outside shoulder width": 1.3–1.6 biacromial | Catalog |
| Grip, Swiss | "With your palms facing each other, firmly grasp the handles that are near shoulder width apart or mildly wider": 1.0–1.3 biacromial (0.40–0.53 m), `forearm.pron` −10 to +10 | Catalog; Lehman 2005 |
| Depth, cambered | "descending through the full range of motion that your shoulder mobility comfortably permits": the hand line 4–8 cm below the height it has when a straight bar touches the lower chest, forearms within 15° of vertical | Catalog; Krzysztofik 2020 (+7.8 cm) |
| Depth, Swiss | "Lower it until you are able to tap your lower chest lightly with the bar": the frame's lowest point 0–1 cm off the lower chest band (`LOWER_CHEST` in the barbell spec) | Catalog |
| Depth, Buffalo | Full shoulder range, touching the chest allowed: hand line 0–4 cm below the straight-bar touch height | Catalog ("some lifters can lower the bar fully to touch the chest") |
| Elbow flare | Cambered and Buffalo: "upper arms forming approximately 45-75-degree angles with your torso" at the bottom. Swiss: "close to 30-45-degree angles" | Catalog |
| Forearms | "keep your elbows stacked underneath your wrists as your forearms remain close to vertical": forearm within 15° of vertical in the side view, every frame | Catalog |
| Lockout | "finish with your elbows fully straightened and the bar situated above your shoulders": hand line within 5 cm of over the shoulder joints in Z; elbows at their straightest of the rep (5–14°) | Catalog |
| Five points | "feet firmly dug into the ground, buttocks, upper back, and head firmly planted on the bench": `checkFeetPlanted`, pelvis-on-seat gap ≤ 1 cm, head on the pad | Catalog |
| Shoulder blades | "tightly pulling your shoulder blades back together ... throughout": `clavicle.prot` ≤ −10 every frame | Catalog |
| Wrists | "reasonably straight wrists": extension ≤ 27° | Catalog; barbell spec |
| Tempo | Controlled lowering at least as slow as the lift | presses.md; Schoenfeld 2015 |

**Muscles.** Catalog: chest primary, triceps and front delts secondary, for all three. The Swiss bar lists elbow extension and shoulder flexion as its *primary* joint actions and says it "can likely preferentially train the triceps to a greater degree". Measured: cambered at 90% 1RM gives higher anterior deltoid and lower pectoralis and triceps long-head than a straight bar (Krzysztofik 2020, Front Physiol 11:875). Narrow and neutral grips raise triceps and clavicular pectoralis activity (Lehman 2005; PMC10203828). So expect chest to lead, triceps clearly working (leading on the Swiss bar is acceptable), front delts clearly working and higher on the cambered bar, lats and biceps quiet.

**Clipping and realism risks.** Cambered: the U's centre passes 7–8 cm below the hand line, so at the bottom it sits below the chest's top surface. The U (about 0.40 m wide) must straddle the ribcage (about 0.32 m wide at the nipple line) and stay clear of the upper arms. Check bar against `chestFront`, the arms and the chin, and keep the chest's highest point inside the U. Swiss: the frame's front rail is about 12 cm toward the head from the handles; at the bottom over the lower chest it must clear the chin and neck. Check the rail against `mouth` and `occiput` every frame. Buffalo: at lockout the bowed centre is about 5 cm above the hand line; nothing near it. Every bar: plates against the rack's uprights (keep the barbell spec's `RACK_Z` placement); wrists cocking back under the heavier bar.

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| buffalo-bar-bench-press | `prop-buffalo-bar`, bow up. Grip 0.60 m (1.48 biacromial). Bottom: hand line 0–3 cm below straight-bar touch, bar touching the lower chest | 60 kg total | 2 s down, 1.5 s up | — | The bow's size is unpublished ("pretty minimal"): use 4–6 cm. The catalog says "grip ... when using the cambered bar" in the Buffalo text, a copy-over. |
| cambered-bar-bench-press | `prop-cambered-bench-bar`, U down toward the chest. Grip 0.62 m, outside the U's bends. Bottom: hand line 6–8 cm below straight-bar touch, elbow 100–115° | 55 kg total *(unsourced; the deeper range costs strength)* | 2.5 s down (slow near the bottom, catalog), 1.5 s up | — | Camber depth of bench bars is unpublished: 7–8 cm matches Krzysztofik's range of motion. The deeper bottom may hit the shoulder's horizontal-extension limit on the rig; if so, stop at the limit and report it. |
| swiss-bar-bench-press | `prop-swiss-bar`, middle handle pair (0.50 m centres). `forearm.pron` 0. Elbow flare 30–45°. Touch the lower chest | 55 kg total *(unsourced)* | 2 s down, light touch (no bounce), 1.5 s up | — | Handle spacing varies by bar (three pairs); the catalog lets the lifter pick. If the handles are angled (MG-2), the catalog wants their foot ends wider; use parallel handles. |

### Family: Board press (5 exercises; nearest existing builder or spec: `src/exercises/barbell-bench-press.ts`)

**Movement.** The barbell bench press, stopped short by a board on the chest. Straight 20 kg bar, overhand grip about 1.5 biacromial, five points of contact, retracted shoulder blades. The bar lowers until the board taps the chest, then presses back to lockout over the shoulders. Each board raises the bottom by its thickness, so the elbows bend less and the touch point moves up the chest. Lockout is as in the barbell bench (table above, start key).

| Board (thickness) | Touch point (catalog) | elbow.flex at the bottom *(geometry: about 9° less per 3.8 cm from the full bench's 90–100°)* | shoulder.plane at the bottom |
|---|---|---|---|
| ½-board (1.9 cm) | lower-to-middle chest | 85–95 | −10 to −25 |
| 1-board (3.8 cm) | lower-to-middle chest | 80–90 | −5 to −20 |
| 2-board (7.6 cm) | middle chest | 70–82 | 0 to −15 |
| 3-board (11.4 cm) | middle chest | 60–72 | +5 to −10 |
| 4-board (15.2 cm) | middle-to-upper chest | 50–62 | +10 to −5 |

shoulder.elev at the bottom is 55–70 for all (flare 45–75°); the forearms stay near vertical.

**Engine notes.** As the specialty bench family, with `loadedBarbell`. **New prop:** the board block hangs from the bar's centre and is placed from the bar's state each frame (board top at the bar's underside, board 0.14 m wide along X and 0.10 m along Z, thickness per variant). The bottom key is the board's underside touching the chest. Write that as a contact goal: board bottom-centre to the chest surface (the `LOWER_CHEST` band, extended toward the sternum for the 2–4 board touch points) at 0–1 cm, along the chest's normal. The board is a collider moving with the bar. Allow it a pad-like 1–2 cm of soft tissue against `chestFront` but no more. Loads: the bar's weight. The board adds nothing (it weighs 0.5–2 kg and rides on the bar). Two-key rep with a light controlled tap and no bounce: a dwell of 0.2–0.3 s at the bottom. **Partner option** (the catalog's wooden board held on the chest by a partner) isn't depicted. Say so in the spec.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Grip | "A moderate grip width for the bench press is commonly considered to be around 1.5 times your shoulder width": 1.4–1.6 biacromial | Catalog; Green & Comfort 2007 via presses.md |
| Board thickness | ½-board 1.9 cm, 1-board 3.8 cm, 2-board 7.6 cm, 3-board 11.4 cm, 4-board 15.2 cm (catalog). Rogue's boards measure 1.5, 3 and 4.5 in | Catalog; Rogue Board Press |
| Touch | "Continue lowering the bar until you are able to ... tap the board attachment to your chest": board-to-chest gap 0–1 cm at the bottom, and the board's centre in the variant's chest band (table above) | Catalog |
| No bounce | "You should be in full control of your light tap, since you will not be bouncing out of the bottom position": bar speed under 0.05 m/s for at least 0.2 s at the bottom | Catalog |
| Bar path | "the bar will track slightly forward toward your abdomen" on the way down and "arc slightly back toward your face" on the press: lockout over the shoulders, touch 4–10 cm toward the feet | Catalog |
| Flare and forearms | "upper arms forming approximately 45-75-degree angles with your torso" (½ and 1 board); forearms "close to vertical" | Catalog |
| Five points, blades, wrists | As the specialty bench family | Catalog |

**Muscles.** Catalog: ½, 1, 2 and 3 board have chest primary, triceps and front delts secondary. **Four-board: triceps primary, chest and front delts secondary.** Measured: partial ranges shift activity, and the upper-half range gives the highest triceps activity (Tsoukos 2024). So the deeper boards should read triceps rising toward chest, and the 4-board triceps-led.

**Clipping and realism risks.** The board block against the chest (a sink of more than 1–2 cm is a failure) and against the chin on the 3–4 board touch points, which sit higher on the chest. The bar's plates against the rack's uprights. The 4-board bottom has very little elbow bend, so the triceps' torque crosses near zero close to lockout. Keep the lockout at 5–14° so the elbow's stop doesn't flicker the triceps.

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| half-board-press | Board 1.9 cm; touch lower-to-middle chest | 62.5 kg total *(unsourced: about 4% over the 60 kg full bench)* | 2 s down, 0.2 s tap, 1.5 s up | — | The catalog's support label is only "Bench press board/block" (no bench or rack); the instructions use the rack, so follow them. |
| one-board-press | Board 3.8 cm | 65 kg total *(unsourced)* | same | — | — |
| two-board-press | Board 7.6 cm; touch middle chest | 67.5 kg total *(unsourced)* | same | — | — |
| three-board-press | Board 11.4 cm; touch middle chest | 72.5 kg total *(unsourced)* | same | — | — |
| four-board-press | Board 15.2 cm; touch middle-to-upper chest | 77.5 kg total *(unsourced)* | same | — | Triceps primary (catalog); check that the rep reads triceps-led. |

### Family: Specialty-bar back squat (3 exercises; nearest existing builder or spec: `src/exercises/barbell-back-squat.ts`, `_squat.ts`, reference `docs/form/squats.md`)

**Movement.** A back squat in the power rack (unracking isn't animated). The bar rests on the traps shelf above the scapular spine. Stance near shoulder width, toes out about 20–30°, whole sole planted, knees over the 2nd–3rd toe. The rep goes from standing to as deep as mobility allows (thighs near parallel) and back. The bar stays over the midfoot every frame.

| Joint | Standing (start key) | Bottom (end key) |
|---|---|---|
| hip.flex | 0–5 | Cambered and Buffalo: 110–124 (high-bar spec reaches 124 against the rig's 125 limit). Marrs: 112–124 |
| knee.flex | 0–5 | 105–120 |
| ankle.dorsi | 0–5 | 22–30 |
| trunk lean (hip line to shoulder tops, off vertical) | 0–5 | Cambered and Buffalo: 34–50 (high-bar spec 35–50; Fry 1993 44 ± 5). Marrs: 38–55 (a lower load, "closely mimicking a low-bar squat") |
| lumbar.flex / thoracic.flex | −5 to 5 / 0–10 | change ≤ 5° through the rep (braced) |
| hip.abd / hip.rot | 5–10 / 10–20 out | 10–20 / 15–25 out (knees track the toes) |
| Cambered and Buffalo arms | Hands on the shaft at 1.2–1.5 biacromial, `forearm.pron` +80, shoulder.elev 60–80, shoulder.plane −20 to −40, elbow 70–100 | same |
| Marrs arms | Hands on the front handles, palms in (`forearm.pron` 0 to +20), elbows bent 90–120, upper arms down and slightly forward (shoulder.elev 20–40, plane 60–90) | same |

**Engine notes.** Support `standing`. Feet `plantBothFeet` with the high-bar spec's stance (heels 0.48 m apart, toes out 30° in the current rep) and `checkFeetPlanted`. The bar is **body-carried**: placed from `traps` / `upperBack` in `propState`. Cambered and Buffalo hands hold it with `holdGrasp(..., { at: ±halfWidth, style: "overhand" })`. Marrs hands hold the front `grip_L/R` with `style: "neutral"`. Load: the bar plus plates as weight at the traps. For the cambered bar, put the load's centre of mass where the hanging plates are, **below** the shaft (about 0.30 m lower) and slightly forward. That lowers the system's centre of mass and moves the balance point. The pendulum swing ("let the bar settle") isn't modelled: say so, and keep the plates rigid. Two-key rep. Rack heights from the solved bar heights: J-hooks at mid-chest (cambered) or lower chest (Marrs), safeties just under the bottom. **Gap:** a load hanging below the bar (cambered) is a weight at a point off the body. Today's loads sit at body anchors, so the spec needs a load at a prop point, or an anchor offset. The safety squat bar spec, if one exists in a draft, is the nearest example.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Stance | "position your feet near shoulder-width apart, with your toes pointing slightly out to the sides": heel spacing 0.9–1.3 biacromial; toes out 10–30° | Catalog; Lorenzetti 2018 (squats.md) |
| Bar seat | "resting on the muscular shelf formed by your traps above your rear delts": bar's underside 2–6 cm below `traps`, behind the cervical spine (Marrs: "the base of the bar resting on your back", "should not be applying pressure to the base of your neck") | Catalog |
| Depth | "descend at least until their thighs are fairly close to being parallel": hip-joint height within 5 cm of knee height at the bottom | Catalog |
| Trunk | "Let your torso naturally lean forward ... avoid letting your lower back round": lean 34–50° (Marrs 38–55°) at the bottom, `checkFlatBack` (lumbar change ≤ 8°) | Catalog; Fry 1993 |
| Feet | "Keep the entire sole of each foot ... firmly planted": `checkFeetPlanted` (heels and balls) | Catalog |
| Knees | "keep each knee aligned with the second toe ... or the third toe": knee within 4 cm of the foot's line (squats.md: 3.1 cm on the Bulgarian split squat) | Catalog |
| Hips don't shoot back | "Avoid letting your hips shoot back excessively": trunk lean on the way up never more than 5° past the bottom's lean | Catalog |
| Tempo | Cambered: "descend a bit slower than you typically do": 2.2 s down, 1.5 s up | Catalog |

**Muscles.** Catalog: glutes, quads and adductors primary, lower back secondary (all three). Measured: the SSB (the closest studied relative of the Marrs) gives a more upright torso, more lower-trap activity, and less vastus lateralis, hamstring and abdominal activity than a barbell at its own heavier load (Hecker 2019). It also gives more knee flexion and less hip flexion (JSCR 2024, 38595263). No EMG study of cambered or Buffalo squats was found. Expect quads and glutes to lead, adductors and lower back clearly working, upper back working isometrically, arms quiet. squats.md notes the engine already over-reads the quads (91% at 60 kg).

**Clipping and realism risks.** The cambered bar's drops and hanging plates at about 0.30 m below the shaft pass close to the elbows and hips at the bottom (plates at x ±0.75–0.95 m are outside the body, but the drops at ±0.66 m are near the elbows when the hands hold the shaft wide). Check drops against `elbowTip` and the upper arms. The Marrs bar's front handles sit in front of the chest: forearms against the ribs and the handles against the chest when the torso leans. The Buffalo bow wraps the shoulders; the bow against the head and neck. The bar against the J-hooks: keep the uprights out of the camera's line (squats.md's camera 25° round, 15° up).

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| buffalo-bar-squat | `prop-buffalo-bar` on the traps; hands at 1.3–1.5 biacromial; trunk lean 34–50 | 60 kg total | 2 s down, 0.3 s bottom, 1.5 s up | — | **No catalog instructions.** Follow the cambered-bar squat's text and the barbell back squat (the Buffalo bar's purpose is easing shoulder strain from the hand position, not a different squat). |
| cambered-bar-squat | `prop-cambered-squat-bar`; hands on the shaft (catalog option) at 1.3 biacromial; load's centre of mass 0.30 m below the shaft | 60 kg total | 2.2 s down, 1.5 s up | — | The catalog allows holding the vertical posts. Use the shaft so the builder shares the straight-bar grip. |
| marrs-bar-squat | `prop-marrs-bar` (or the SSB stand-in) on the traps; hands on the front handles, palms in; lean 38–55 | 55 kg total (SSB 3RM 0.89× the barbell's, Hecker 2019) | 2 s down, 1.5 s up | — | Support label "None", but the setup uses a rack: use the rack. |

### Family: Specialty-bar good morning (2 exercises; nearest existing builder or spec: `src/exercises/smith-machine-good-morning.ts`, `barbell-romanian-deadlift.ts`, reference `docs/form/hinges.md`)

**Movement.** A free bar on the upper back. Feet hip to shoulder width, toes straight or slightly out. Hinge at the hips with soft knees and vertical shins, the spine neutral, to the hamstrings' end range, then thrust the hips forward to stand. Unlike the Smith version, the free bar has no rail, so it can go further: the hinge keeps the bar over the midfoot by pushing the hips back.

| Joint | Standing (start key) | Bottom (end key) |
|---|---|---|
| hip.flex | 0–5 | 88–100 (hinges.md: hamstring passive range reached hip 92–95° in the RDL) |
| knee.flex | 3–8 | 10–25 (hinges.md: 4–28, increasing as the hips go back; Vigotsky 2015) |
| ankle.dorsi | 0–3 | 0–8 (shins vertical) |
| torso angle (hip joint to shoulder joint, off vertical) | 0–5 | 60–80 ("closer to horizontal", NSCA Coach 11.4) |
| lumbar / thoracic / neck | neutral, held (change ≤ 8°) | same |
| arms | as the squat family (cambered: shaft, overhand; Marrs: front handles, palms in) | same |

**Engine notes.** As the squat family for the bar and hands, `support: standing`, no rail. The balance rule (centre of pressure over the midfoot) is what moves the hips back: don't set `leanOnRails`. Steady: the shins (vertical) and the spine. Two-key rep with `hypertrophyTempo` (2 s down, 1.5 s up, 0.4 s pause standing). The cambered bar's low hanging plates move the load's centre of mass forward of the shaft as the torso tips (a pendulum). As the torso tips, the plates hang **straight down** from the drops, not along the back. So the load point must be computed from the drops' positions each frame (a pendulum hanging from the sleeves' pivot), or approximated as a weight at the drop tips. **Gap:** a hanging pendulum load.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Stance | "approximately a hip-width to shoulder-width stance with the soles of your feet fully contacting the floor": heel spacing 0.7–1.1 biacromial; `checkFeetPlanted` | Catalog |
| Knees | "do not keep your knees fully straight ... mildly ... shins should remain vertical": knee 5–28° every frame, shin within 10° of vertical | Catalog; hinges.md |
| Hinge | "Most of the motion should come from your hips": hip travel ≥ 3× knee travel | Catalog |
| Depth | "Continue hinging at your hips through the full range of motion in which you can comfortably move": torso ≥ 60° off vertical, hip ≥ 85°, without lumbar flexion | Catalog; NSCA Coach 11.4 |
| Spine | "keep your lower back flat and chest up": `checkFlatBack`, `checkNeutralNeck` | Catalog |
| Lockout | "draw a straight line from your shoulders through your hips to the middle of your feet": shoulder and hip joints within 4 cm of the midfoot in Z | Catalog |
| Bar over midfoot | Bar (or the load's centre of mass) within 5 cm of the midfoot in Z every frame | Balance; hinges.md |
| Tempo | "you should clearly be in control of the entire descent": controlled lowering | Catalog |

**Muscles.** Catalog: hamstrings, glutes and adductors primary; lower back and upper back secondary. Measured: hamstring and erector EMG rise with load; knee flexion rises with load (Vigotsky 2015, hinges.md). Expect hamstrings and glutes to lead, erectors clearly working isometrically, quads quiet.

**Clipping and realism risks.** The cambered bar's hanging plates swing ahead of the shins as the torso tips; at 60–80° of torso lean they hang near the thighs and knees. Check plates against the thighs. The Marrs bar's front handles go toward the thighs at the bottom; check forearms against the thighs. The head and neck: keep neutral, don't look up.

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| cambered-bar-good-morning | `prop-cambered-squat-bar`; hands on the shaft at 1.3 biacromial (or the posts); plates hang as a pendulum | 40 kg total *(as the Smith good morning)* | 2 s down, 1.5 s up, 0.4 s top pause | — | — |
| marrs-bar-good-morning | `prop-marrs-bar` (or the SSB stand-in); hands on the front handles, palms in | 35 kg total *(unsourced)* | same | — | Support "None", but the setup uses a rack's J-hooks at lower-chest height: use the rack. |

### Family: T-bell (Ukrainian) deadlift (1 exercise; nearest existing builder or spec: `src/exercises/dumbbell-romanian-deadlift.ts` for the hinge; none for the stance)

**Movement.** No catalog instructions. From the sources (Mirafit; StrongFirst) and the catalog's muscles (glutes and adductors primary; hamstrings, quads, lower back secondary; knee extension a secondary action): the lifter stands with **one foot on each of two plyo boxes** (0.51 m face up), feet wider than shoulders, toes out 20–30°. The T-bell hangs between the boxes from both hands, arms straight. The rep is a wide-stance deficit deadlift: hips back and knees bending moderately over the toes until the plates sink below the box tops (that is the extra range the boxes give), then stand tall.

| Joint | Standing (start key) | Bottom (end key) |
|---|---|---|
| hip.flex | 0–5 | 95–115 |
| hip.abd / hip.rot | 15–25 / 15–25 out | 20–30 / 20–30 out |
| knee.flex | 0–5 | 45–75 |
| ankle.dorsi | 0–3 | 10–20 |
| torso (off vertical) | 0–5 | 45–60 |
| lumbar / thoracic | neutral | change ≤ 8° (neutral; the kettlebell variant's "rounded upper back" isn't adopted) |
| shoulder.elev / plane | 5–15 / 90 (arms hanging) | 60–80 / 90 (arms vertical under the shoulders) |
| elbow.flex | 0–5 | 0–5 |
| forearm.pron | +80 (overhand on the T handle, hands side by side) | same |

Grip at the bottom: the T handle about 0–15 cm below the box tops; the plates 0.30–0.45 m below the box tops.

**Engine notes.** Two `plyo-box` instances at x = ±(0.16 + 0.38) m centres (inner edges 0.32 m apart). Feet `plantFootFlat` on each box's top surface, heels about 0.55–0.65 m apart. Hand-carried `prop-t-bell` with both hands on its one `grip` (two grasps on one handle 0.20 m long: hands touching, `keepGraspSpan` 0.09–0.10 m). Load: T-bell plus plates at the grips (`hang`). `support.leans` isn't needed (the T-bell hangs between the thighs). Two-key rep, `hypertrophyTempo`. The bar path is vertical, under the shoulders, between the feet.

**Form points.** (Sourced from standard deadlift form; the catalog has no text.)

| Point | Form (measurable) | Source |
|---|---|---|
| Stance | Wide stance on two boxes, heels 1.3–1.6 biacromial apart, toes out 20–30° | Mirafit; StrongFirst |
| Load path | T-bell vertical and centred between the feet: grip within 5 cm of the midline (X) and within 5 cm of the midfoot (Z) every frame | Deadlift balance |
| Depth | Plates below the box tops: grip at or below the box-top height at the bottom | Mirafit ("two plyo boxes for extra depth") |
| Knees | Over the toes, not caving: knee within 4 cm of the foot's line | Squats.md rule, same stance |
| Spine | Neutral: `checkFlatBack`, `checkNeutralNeck` | NSCA hinge practice; hinges.md |
| Arms | Straight: elbow ≤ 8° every frame | Deadlift practice |
| Lockout | Hips and knees fully extended, shoulders over the hips | Deadlift practice |

**Muscles.** Catalog: glutes and adductors primary; hamstrings, forearms, lower back, quads, upper back secondary. No study of this exact lift. The wide stance and knee bend make the adductors and glutes the leaders; quads clearly work; hamstrings work.

**Clipping and realism risks.** The plates (if 0.45 m bumpers) pass between the boxes: the 0.32 m gap fits plates up to about 0.30 m diameter. **Use 10–15 kg plates (0.32 m) or smaller, or widen the gap to 0.45 m.** The T-bell passes between the thighs: check against `thighInner`. Hands against the T-bell's plate collar.

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| ukranian-deadlift | As above (the only member) | 40 kg total (T-bell plus plates) *(unsourced)* | 2 s down, 1.5 s up | — | **No catalog instructions**; the exercise is little documented (the slug misspells "Ukrainian"). Support allows aerobic steps instead of boxes; the boxes give the depth. Confirm the intended movement with the owner if possible. |

### Family: Cambered-bar seal row (1 exercise; nearest existing builder or spec: `src/exercises/_rows.ts`, `chest-supported-overhand-grip-t-bar-row.ts`, `chest-supported-dumbbell-row-elbows-out.ts`)

**Movement.** Prone on a tall flat pad, chest and thighs on it, head over the bar end. The bar hangs below from straight arms, overhand, hands slightly outside shoulder width. Pull it to the upper abdomen or lower chest, elbows back and up past the torso, finishing "slightly above shoulder height". Then lower with control until the elbows are straight and the shoulder blades spread. The torso stays on the pad.

| Joint | Arms hanging (start key) | Top (end key) |
|---|---|---|
| root.pitch | +85 to +90 (prone, as `pronePlank`'s sign) | same |
| shoulder.elev | 85–95 (arms vertical = 90° of flexion off the trunk) | 50–70 |
| shoulder.plane | 85–95 | −40 to −70 (moderate flare: "naturally flare out ... to a degree that feels comfortable") |
| elbow.flex | 0–10 | 95–115 |
| clavicle.prot | +10 to +20 (blades spread) | −15 to −25 (retracted) |
| forearm.pron | +80 | +70 to +80 |
| neck.flex | −5 to 10 (chin tucked, face off the pad) | same |
| hip / knee | seal row bench: 0–10 / 0–20 (legs along the pad). Fallback bench: 0–5 / 0–90 | same |

**Engine notes.** Support `lying` (prone) on the pad, `passive` for the lumbar and thoracic spine (the pad holds the trunk). Equipment: either a new `seal-row-bench` (pad top 1.13 m) or the buildable fallback, a flat `adjustable-bench` on two `plyo-box`es (pad top 1.06 m). Bar: `prop-cambered-bench-bar` **turned camber down**, so the U drops below the hands and the bar can rise to the pad's underside without the shaft hitting it. Hands `graspProp` on the straight grips (1.2 biacromial). Load: bar plus plates at the grips (`hang`), `support.bars` (one rigid bar). Two-key rep, `PULL_TEMPO` from `_rows.ts`. The bottom hangs from the pad: check that the plates clear the floor. Pad 1.06 m, shoulder about 0.12 m under the pad top, arm 0.63 m: hands at about 0.31 m, so 45 cm plates (0.225 m radius) **touch the floor**. Use 15 kg (0.20 m radius) or smaller plates, or the 1.13 m seal row bench (hands at about 0.38 m). The catalog itself says to "load the bar with weight plates that will not touch the ground".

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Grip | "slightly outside shoulder-width overhand grip": 1.1–1.35 biacromial, `forearm.pron` ≥ +60 | Catalog |
| Torso on the pad | "keep your chest and the rest of your torso in contact with the bench throughout": chest-to-pad gap ≤ 1 cm every frame; lumbar change ≤ 5° | Catalog |
| Top | "elbows finishing slightly above shoulder height": elbow tip above the shoulder joint's height by 0–8 cm at the top (the cambered bar allows it) | Catalog |
| Bar touch | "toward your upper abdomen/lower chest": bar at the pad's underside or within 3 cm of it, under the lower chest | Catalog |
| Bottom | "lower the bar until your elbows have fully straightened ... Allow the weight to pull your shoulder blades apart": elbow ≤ 10°, clavicle protraction ≥ +5 | Catalog |
| Blades at the top | "squeezing your shoulder blades together at the top": clavicle.prot ≤ −10 | Catalog |
| Tempo | Controlled lowering | Catalog; `_rows.ts` |

**Muscles.** Catalog: lats, rear delts and upper back primary; forearms, biceps, upper traps secondary. Chest-supported rows are already measured in `src/measured.ts` for the T-bar row; use the same tiers.

**Clipping and realism risks.** The bar shaft against the pad's underside at the top: the camber's purpose is to let the hands come up past the pad edge. The U hangs under the chest; it must not pass through the pad. The plates against the floor (above). Elbows against the pad's sides at the top: with a 0.30 m pad and elbows flaring, they pass beside it. The face against the pad and the bar: the head hangs over the pad's end.

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| cambered-bar-seal-row | As above (the only member) | 50 kg total *(unsourced)* | 1.2 s up, 0.3 s squeeze, 2 s down | — | The catalog's resistance is "Cambered bench press bar", so the bar is shared with the cambered bench. A seal row bench is preferred; the flat bench on boxes is the catalog's alternative and is buildable today. |

### Family: Strict log press (1 exercise; nearest existing builder or spec: `src/exercises/smith-machine-overhead-press.ts`, `seated-dumbbell-overhead-press.ts`)

**Movement.** No catalog instructions. Standard strongman technique (Winwood 2015; Rogue log specs): the lifter stands with feet about hip width and knees locked (strict: no leg drive). The log rests in the front rack on the upper chest and the front of the shoulders, hands in the neutral handles 0.61 m apart, elbows forward and below the log. The press is straight up. The head moves back to let the log's tube pass the face, then forward under the log at lockout. The lockout is overhead with straight elbows, the log over the shoulder joints and midfoot. The log then lowers back to the chest under control.

| Joint | Rack (start key) | Lockout (end key) |
|---|---|---|
| shoulder.elev | 55–75 | 160–175 |
| shoulder.plane | 50–75 (elbows in front, a little out) | 20–45 (hands 0.61 m apart is about 1.5 biacromial, so the arms are abducted) |
| elbow.flex | 120–140 | 0–8 |
| forearm.pron | 0 (neutral handles) | 0 |
| wrist.flex | −20 to −40 (extended under the handle) | −5 to −15 |
| neck.flex | −10 to −20 as the log passes the face (mid-rep), 0–10 at the rack | 0–10 (head "through") |
| lumbar.flex | −5 to 5 | −10 to 0 (a little layback, no more than 10°) |
| hip / knee | 0–5 / 0–5 (strict) | same |
| clavicle.elev | 0–10 | 15–30 (shrug into lockout) |

**Engine notes.** Support `standing`. Feet `plantBothFeet`, heels 0.25–0.30 m apart. Log `prop-log`, hand-carried on its two `grip_L/R` (axis Z) with `keepGraspSpan` 0.61 m and `style: "neutral"`. Load: log plus plates at the grips. `support.bars`: the log is one rigid body. The rack pose: the log tube rests on the upper chest; add `support.leans` with the log against `chestFront` at the start key, so the shoulders don't hold it in the rack. The press path passes the face, so the neck has to move. Write it as a waypoint (the log's tube clears `mouth` and `forehead` by ≥ 1 cm, with the neck extended) or let the collision goals move the head. A two-key rep with a mid-rep head clearance is bistable; **use 3 waypoints: rack, mid (log at forehead height, head back), lockout.** The "clean" from the floor isn't animated (setup, like unracking).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Strict | No leg drive: knee ≤ 5° every frame | "Strict" in the name |
| Grip | Neutral handles: `forearm.pron` −10 to +10 | Rogue log specs ("neutral (parallel) grip") |
| Rack | Log resting on the upper chest: tube-to-chest gap ≤ 1 cm at the start | Strongman practice; Winwood 2015 |
| Path | Log's centre within 8 cm of a vertical line through the midfoot every frame | Balance |
| Lockout | Elbows ≤ 8°, log over the shoulder joints (±5 cm in Z) | Overhead press practice |
| Layback | Lumbar extension ≤ 10° from standing | Overhead press safety; NSCA Coach (log press) |
| Tempo | 1.5 s up, 2 s down | `hypertrophyTempo` |

**Muscles.** Catalog: front delts primary; side delts, triceps, upper traps, upper back, serratus secondary. No EMG study of a strict log press was found. The neutral grip and the log's distance from the body (Winwood 2015) load the front delts more than a barbell press.

**Clipping and realism risks.** The log's tube (0.254 m diameter) against the face and chin on the way up; the head must move back. The tube against the chest in the rack (sink ≤ 2 cm). Hands are inside the tube's cut-outs; the forearms against the tube's edges. At lockout the tube over the head: check against `headTop` (≥ 5 cm).

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| strict-log-press | As above (the only member) | 45 kg total (a 10 in log about 40 kg plus small plates) *(unsourced)* | 1.5 s up, 2 s down | — | **No catalog instructions**; standard strongman form used. A 12 in Rogue log is 61 kg empty, heavier than a trained 80 kg lifter's strict 10-rep max. Draw a 10 in log. |

### Family: Wrist roller (6 exercises; nearest existing builder or spec: none. `_standing-curl.ts` for a standing arm pose with props in both hands)

**Movement.** Standing upright, feet hip width (heels 0.20–0.25 m apart in the photos), knees straight, trunk still. Both hands hold the roller's handles overhand, about 0.25–0.30 m apart centre to centre (the 0.39 m roller's two 0.15 m handles). The arms are held in one of three positions for the whole set (photos, 15 frames). The work is alternating: one wrist turns the roller (curling toward you for the flexion variants, pointing the palm down for the extension variants) while the other loosens and resets in the opposite direction. Then they swap. Each stroke winds about 4–5 cm of strap (roller radius 25.5 mm × 100–110° of wrist travel), so a full lift of about 1 m takes about 6 turns and 24 strokes. **That isn't a two-pose rep.** Recommended depiction: an 8-waypoint loop of four coiling strokes (L, R, L, R, one roller turn, plate +0.16 m) and four uncoiling strokes back down. That is catalog steps 1–3 compressed, and the loop is seamless.

| Arm position | Roller in the photos | shoulder.elev / plane | elbow.flex | forearm.pron |
|---|---|---|---|---|
| Arms directed down | Just in front of the upper thighs, about 0.75–0.80 m off the floor | 8–18 / 85–100 (arms a little forward of the thighs, converging) | 0–8 | +75 to +85 (palms toward the body) |
| Arms raised | At shoulder height, about 1.40 m, arms straight forward | 85–95 / 90–100 | 0–8 | +75 to +85 (palms down) |
| Bent elbows | In front of the lower ribs or navel, about 1.0–1.05 m, 0.30–0.35 m in front of the body | 5–20 / 60–90 (upper arms by the sides) | 85–95 | +75 to +85 (palms down) |

Wrists in each stroke (all variants): the working wrist goes from the opposite end of its range to the near end; the resetting wrist goes the other way.

| | Working hand: start → end | Resetting hand: start → end |
|---|---|---|
| Curl (flexion) | wrist.flex −40 → +60 | +60 → −40 |
| Extension | wrist.flex +60 → −50 | −50 → +60 |

**Engine notes.** Support `standing`, feet `plantBothFeet`. The roller is a hand-carried prop with two grasps, `graspProp` on `handle_L/R` and `keepGraspSpan`. Its roll angle about X follows the working hand: the roller turns with the hand that grips firmly, and the other hand slides around it. **Engine gaps:**
1. A prop that spins in the hands. A grasp is fixed to its handle, so a hand sliding around the handle (the loose hand's reset) isn't representable. **Workaround:** two key poses per stroke, with the loose hand's grasp offset (roll) re-seated at each stroke boundary. Or treat the roller's roll as driven by the working hand only and let the loose hand's grasp twist within tolerance.
2. The strap: a tether from the roller's surface (the near side for curls, the far side for extensions) to a plate pin, its free length shortening by r·Δθ. That needs a tether whose length changes with a prop's roll; a cable-like tether to a hanging plate prop placed by `propState` will do.
3. The load: the plate's weight acts at the strap's tangent point, offset 25.5 mm from the roller's axis. That gives a torque about the roller's axis that only the gripping hand resists. Model as a weight at a prop point (the tangent point) with `support.bars` making the roller one rigid body. The "firm vs loose hand" split isn't something balance can choose; accept that both hands share it.
4. Effort solve: the wrist torque is tiny (5 kg × 9.81 × 0.0255 m ≈ 1.25 N·m), so the shoulder holding the arms out (arms raised) or the elbows (bent) dominate. That matches the catalog's secondary muscles (front delts for arms raised, biceps for bent elbows).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Overhand grip | "firmly grasp the roller's handles with your palms facing toward you (i.e., an overhand grip)": `forearm.pron` ≥ +60 both hands | Catalog |
| Arm position held | Down: "elbows are straight, and your hands are slightly in front of your thighs"; raised: "raise your arms out in front of you with straight elbows until your arms are approximately parallel to the ground. You will maintain this arm position"; bent: "bend your elbows by approximately 90 degrees while keeping your upper arms tucked by your sides". As angle bands: down elbow ≤ 10, shoulder.elev ≤ 20; raised elbow ≤ 10, shoulder.elev 80–100; bent elbow 80–100, shoulder.elev ≤ 20, every frame | Catalog |
| Alternating | "bend one wrist ... as you extend your other wrist in the opposite direction": L and R wrist.flex differ in sign mid-stroke, and the working wrist travels ≥ 80° per stroke | Catalog |
| Strap side | Curls: "the uncoiled part of the rope on the side of the roller that is closer to you"; extensions: "farther away from you" | Catalog |
| Lowering | "Lower the weight in a controlled manner by reversing the same motions ... until the weight lightly taps the ground or is just about to do so" | Catalog |
| Body still | Trunk lean change ≤ 3°, knees 0–8° | Photos |

**Muscles.** Curls: forearms (wrist flexors) primary. Arms raised adds front delts; bent elbows adds biceps. Extensions: forearms (wrist extensors) primary, with the same secondaries per arm position (arms directed down has none). No EMG study of the wrist roller was found. Expect the wrist group to lead in "down", and the front delts to read as high as or higher than the forearms in "raised". That is physically right (the arms are held out) and not a mismatch, since the catalog lists them.

**Clipping and realism risks.** Hands are only 0.25–0.30 m apart, so the forearms converge and the thumbs nearly meet: check the hands against each other. The strap and plate hang in front of the thighs in "down" and "bent": the strap is 2.5 cm in front of or behind the roller's axis, so check the plate against the shins and thighs. The plate hangs about 0.6–1.2 m below the roller, swinging if the trunk moves. In "raised" the plate hangs well in front of the knees.

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| wrist-roller-wrist-curl-with-arms-directed-down | Arms down; curl strokes; strap on the near side | 7.5 kg total | 0.6–0.8 s per stroke, coil 4 / uncoil 4 | Alternating: both hands work in turn; the resetting hand grips loosely | Catalog metric is "repsPerSide"; a loop shows both sides. |
| wrist-roller-wrist-curl-with-arms-raised | Arms raised to horizontal; curl strokes | 5 kg total *(arms held out limits the load)* | same | same | — |
| wrist-roller-wrist-curl-with-bent-elbows | Elbows 90°, upper arms tucked; curl strokes | 7.5 kg total | same | same | — |
| wrist-roller-wrist-extension-with-arms-directed-down | Arms down; extension strokes; strap on the far side | 5 kg total | same | same | — |
| wrist-roller-wrist-extension-with-arms-raised | Arms raised; extension strokes | 2.5 kg total | same | same | — |
| wrist-roller-wrist-extension-with-bent-elbows | Elbows 90°; extension strokes | 5 kg total | same | same | — |

### Family: Ring dips (3 exercises; nearest existing builder or spec: none. `seated-plate-loaded-machine-triceps-dip.ts` for the dip's arm action, `hanging-knee-raise.ts` for a body hung from the hands)

**Movement.** The lifter supports himself on two rings slightly outside shoulder width, palms facing each other, arms straight, shoulders back and down, torso leaning mildly forward (chest a little in front of the hips), legs straight or slightly bent and still. He bends the elbows to lower until the upper arms are at least parallel to the floor, elbows pointing back, then pushes back up to straight elbows.

| Joint | Top (start key) | Bottom (end key) |
|---|---|---|
| root.pitch (trunk lean) | +10 to +20 | +15 to +30 |
| shoulder.elev | 10–25 | 55–75 (McKenzie 2022 ring dip peak shoulder extension 62 ± 14°) |
| shoulder.plane | −80 to −100 (arms slightly behind) | −70 to −95 (elbows back, mild flare allowed) |
| elbow.flex | 0–8 | 85–105 |
| forearm.pron | −10 to +10 (palms facing in) | same (optionally turned out to −20 at the top) |
| clavicle.elev | −10 to 0 (depressed) | ≤ 10 (no shrug) |
| clavicle.prot | −10 to 0 | ≤ +5 (shoulders not rolling forward) |
| hip.flex / knee.flex | 0–20 / 10–40 | same (legs still) |

Rings: centres 0.45–0.50 m apart (x = ±0.24), hanging vertically from the pull-up bar. Ring height: the catalog says the centres at about the standing elbow height (1.10–1.12 m on the rig) with a step behind. With hands at 1.10 m the feet touch the floor at the bottom unless the knees bend about 90°. **Recommend rings at 1.30–1.35 m** (inside the catalog's "the ideal ring height can vary"), so the feet clear the floor with knees 20–40°.

**Engine notes.** Support `hanging` (the hands carry everything) and no feet. Grasps: `graspProp` on each ring's lower arc with `style: "neutral"`, axis along Z (the ring's plane is the sagittal plane at the top). **Engine gap (shared by every ring family): the strap.** A ring carries force only along its strap, toward the anchor, in tension. Today `hanging` lets a hand push in any direction, as on a fixed bar. Needed: a contact kind `strap` with the anchor point, whose force is constrained to `k·(anchor − hand)`, k ≥ 0, and the ring's position a free pendulum on a sphere of the strap's length about the anchor. With both straps vertical, balance then puts the centre of mass over the midpoint of the hands every frame, which is the real constraint that sets the lean. **Without it, the ring dip is a bar dip on rings.** Draw the straps as tethers from (±0.25, 2.21, z) on the rack's pull-up bar to each ring's top. Loads: bodyweight only; the weighted variant adds a plate on a dip belt (a weight hanging from the belt at `pelvisFront`, between the thighs) or a vest. Two-key rep; pause variant with a 2 s dwell at the bottom.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Ring width | "slightly outside shoulder width apart": 1.1–1.3 biacromial between ring centres | Catalog |
| Grip | "palms facing each other": `forearm.pron` −15 to +15; "Hold the rings directly under the bases of your palms ... mostly straight wrists": wrist extension ≤ 25° | Catalog |
| Lockout | "push ... until you have fully straightened your elbows": elbow ≤ 8° at the top | Catalog |
| Depth | "upper arms are at least parallel to the ground": the upper arm's elbow end at or below the shoulder joint's height (shoulder extension ≥ 55°) | Catalog; McKenzie 2022 |
| Lean | "chest being slightly in front of hips": trunk lean 10–30° every frame | Catalog |
| Elbows | "predominantly pointing backward rather than out to your sides": flare ≤ 30° (shoulder.plane −60 to −100 at the bottom) | Catalog |
| Shoulders | "avoid letting your shoulders roll forward or shrug up": clavicle.elev ≤ 10 and clavicle.prot ≤ +5 every frame | Catalog |
| Legs still | "keep your legs stationary relative to your hips": hip and knee change ≤ 5° | Catalog |
| Pause (pause variant) | "pause in that bottom position ... approximately two seconds": joint speeds < 5°/s for ≥ 1.8 s | Catalog |

**Muscles.** Catalog: chest primary (the brief lists triceps lateral and medial heads and both pectoralis heads among them); triceps and front delts secondary. Weighted: triceps and chest primary, front delts secondary. Measured: triceps peak activity the same on rings and bars; ring dips raise three other muscles; less shoulder extension on rings (McKenzie 2022). Expect triceps and chest to lead and front delts to clearly work.

**Clipping and realism risks.** The rings and straps against the arms and shoulders: the straps hang from 0.50 m apart and the shoulders are about 0.40 m wide, so at the bottom, as the shoulders drop between the straps, the straps pass about 5 cm outside the deltoids. Check the strap tethers against the upper arms (`cable-clip`). The forearms against the rings' upper arc. The dip belt plate against the thighs.

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| bodyweight-ring-dip | As above | 0 kg (bodyweight) | 2 s down, 1.5 s up | — | Ring height (see above). |
| pause-ring-dip | 2 s pause at the bottom | 0 kg | 2 s down, 2 s pause, 1.5 s up | — | — |
| weighted-ring-dip | Plus a load. The catalog's first option is a dip belt with a plate or kettlebell hanging between or in front of the thighs, "thighs in a close to vertical position" | 10 kg total (a plate on a dip belt) | 2 s down, 1.5 s up | — | The group maps the resistance to `prop-weighted-vest`, but the instructions describe a dip belt first and the vest as an alternative. **Draw the vest** (matches the cluster) or add a dip-belt prop; either needs a new prop. |

### Family: Ring vertical pull (2 exercises; nearest existing builder or spec: `hanging-knee-raise.ts` for hanging; `_pulldown.ts` for the pull's arm path)

**Movement.** Rings about shoulder width, hung so the hands are near standing overhead reach. The lifter hangs from straight arms with the knees bent just enough to clear the floor (or straight, if a step is behind). He pulls the shoulder blades down and arches the upper back slightly, then pulls the chest toward the rings, elbows down to the sides. The hands rotate: pronated to neutral in the pull-up, neutral to supinated in the chin-up. At the top the forearms reach the biceps. He lowers under control to a dead hang.

| Joint | Hang (start key) | Top (end key) |
|---|---|---|
| shoulder.elev | 165–178 | 20–40 |
| shoulder.plane | 10–40 (nearly overhead; ill-defined near 180) | −20 to −60 (elbows by the sides, slightly behind) |
| elbow.flex | 0–8 | 120–145 |
| forearm.pron | pull-up +70 to +85; chin-up −10 to +10 | pull-up −10 to +20; chin-up −60 to −80 |
| clavicle.elev | 10–25 at the very start, then depressed: −5 to 10 for the rest of the hang | −10 to 0 |
| thoracic.flex | −5 to −15 (mild extension, "proud chest") | −5 to −15 |
| hip.flex / knee.flex | 0–30 / 45–90 (feet clear the floor) | same (no swing) |

Ring position: centres 0.45 m apart, hanging so that the ring's bottom is about 2.20–2.25 m off the floor (the catalog's "close to the height of your palms when standing upright with your arms raised"). At the top the rings come level with the upper chest: the ring's bottom 0–10 cm below the clavicles.

**Engine notes.** Support `hanging`, with the strap gap from the ring-dip family. The straps are vertical, so the centre of mass stays under the rings. Rings: anchored at x = ±0.25 m on the rack's or station's pull-up bar. Strap length so the rings hang at 2.20 m with the body hanging. Grasps on the ring's lower arc. The ring rotates with the hand: **the forearm's rotation must change through the rep, and the ring's orientation follows the grasp**. That is natural for a carried prop on a pendulum strap, so model the ring as a prop placed from the hand each frame (`carryProp`), with its strap a tether to the anchor. The strap-length constraint becomes a goal that keeps the ring's top on a sphere about the anchor. Loads: bodyweight only. Two-key rep; `PULL_TEMPO`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Ring width | "fairly close to shoulder width apart": 1.0–1.25 biacromial | Catalog |
| Grip | Pull-up: "palms facing forward (i.e., an overhand grip)" at the hang (`forearm.pron` ≥ +60); chin-up: "palms facing in toward each other (i.e., a neutral grip)" at the hang (−15 to +15) | Catalog |
| Rotation | Pull-up: "progressively turning their palms toward each other ... at the top" (pron ≤ +30 at the top, optional); chin-up: "turning their palms backward until they are facing fully backward at the top" (pron ≤ −45, optional) | Catalog |
| Dead hang | "hanging on the rings with straight elbows": elbow ≤ 8° at the start | Catalog |
| Scapulae | "pull your shoulder blades down and mildly arch your middle and upper back": clavicle.elev ≤ 10 from the first frame of the pull; thoracic.flex ≤ −3 | Catalog |
| Top | "upper arms near the sides of the torso and elbows bent enough that the forearms contact the biceps": elbow ≥ 120°, upper arm within 35° of the trunk | Catalog |
| No swing | "avoid swinging your legs during the rep": hip and knee change ≤ 5° | Catalog |
| Tempo | "actively control the entire descent": controlled lowering | Catalog |

**Muscles.** Catalog (both): biceps and lats primary; forearms, rear delts, upper back secondary. Measured (bar, Youdas 2010): latissimus 117–130% MVIC, biceps 78–96%; biceps higher in the chin-up, lower trapezius higher in the pull-up. Pull-ups and chin-ups are likely already tiered in `src/measured.ts` for the pulldown family; reuse them.

**Clipping and realism risks.** The head between the straps at the top: the straps are 0.50 m apart and the head is about 0.16 m wide, so it fits, but the chin must not hit the rings. Check `mouth` and `forehead` against the rings. The forearms against the straps as the hands rotate. The knees against the rack's uprights if bent and swung.

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| ring-pull-up | Pronated at the hang, turning toward neutral at the top | 0 kg (bodyweight) | 1.5 s up, 2 s down | — | — |
| ring-chin-up | Neutral at the hang, turning toward supinated at the top | 0 kg (bodyweight) | 1.5 s up, 2 s down | — | Named "chin-up" but starts neutral, by the catalog's instructions. |

### Family: Inverted rows on straps or a bar (3 exercises; nearest existing builder or spec: `_rows.ts`; `push-up.ts` for a planted straight body)

**Movement.** A reverse plank under handles at about hip height (rings or suspension handles about 0.95–1.0 m, the Smith bar's centre about 0.95 m). Heels on the floor, knees straight, glutes squeezed so knees, hips and shoulders are in one line. The rep starts hanging from straight arms and pulls the chest to the handles, elbows down and back, shoulder blades together, the body pivoting as one piece about the heels. It returns under control.

| Joint | Arms straight (start key) | Top (end key) |
|---|---|---|
| root.pitch | −70 to −75 *(geometry: body 15–20° above horizontal with hands at 0.95–1.0 m and the 0.63 m arm vertical)* | −50 to −60 (body 30–40° above horizontal, chest at the handles) |
| hip.flex / knee.flex | −5 to 5 / 0–5 (a straight line) | same |
| ankle.dorsi | −20 to −30 (heels on the floor, toes up) | −10 to −25 |
| shoulder.elev | 70–90 (arms perpendicular to the floor, near perpendicular to the trunk) | 30–55 |
| shoulder.plane | 80–95 | Suspension (neutral, tucked): −70 to −90. Rings: −55 to −80. Smith bar, overhand ("naturally flare"): −30 to −55 |
| elbow.flex | 0–10 | 95–120 |
| clavicle.prot | +10 to +20 (blades spread) | −15 to −25 |
| forearm.pron | Suspension: 0 (neutral). Rings: 0 to +30 (the catalog doesn't say; neutral is natural). Smith: +80 | Suspension: 0. Rings: 0 to −20 (rings turn with the hands). Smith: +75 |

**Engine notes.** Support `planted` with contacts `heel_L/R` on the floor (a new heel contact; `footContact` is the sole) plus the hands. Hands on rings or straps need the strap contact (above); the straps should hang near vertical at the start ("aim to have the straps directed vertically"). For the suspension trainer both straps meet at one anchor at x = 0, so they converge upward about 8–12° from vertical. On the Smith bar the bar is fixed (carriage locked), so the hands are on a fixed bar: use `machine.grasp` or a static handle with `support.bars`. Vest load at the trunk (weighted inverted row). The body pivots about the heels: the heels' contact must allow rolling (the heel rounds over the floor) but not sliding. Two-key rep, `PULL_TEMPO`. **Gap:** heel-only floor contact for a body in a reverse plank; the existing `footContact` assumes the sole.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Straight body | "draw a straight line from your knees through your hips to your shoulders ... throughout the set": hip.flex −5 to +8 every frame; lumbar change ≤ 5° | Catalog |
| Heels | "The back of your heels should be on the ground": heel gap ≤ 1 cm every frame | Catalog |
| Bar or handles height | Smith: "approximately to the height of your hips while standing" (bar centre 0.90–1.00 m); suspension: "handles approximately at the level of your waist" (0.95–1.05 m) | Catalog |
| Grip | Smith: "slightly outside of shoulder-width overhand grip" (1.1–1.35 biacromial); suspension: "neutral grip ... palms facing in" (pron −15 to +15) | Catalog |
| Top | Smith: "aiming for your chest to reach the bar" (chest-to-bar gap ≤ 3 cm); suspension: "front of your chest to reach near the level of the handles ... elbows ... aligned with your torso or a little behind" (elbow tip at or below the trunk's back plane) | Catalog |
| Elbows | Suspension: "keeping them tucked close to your sides" (flare ≤ 30°); Smith: "naturally ... flare out ... comfortable" (30–60°) | Catalog |
| Bottom | "Fully return to the starting position with your arms outstretched": elbow ≤ 10° | Catalog |
| Tempo | "actively resist the descent" | Catalog |

**Muscles.** Catalog (all three): lats, rear delts, upper back primary; forearms, biceps, upper traps secondary. Measured: suspension and fixed-bar inverted rows give the same latissimus, middle trapezius and posterior deltoid activity; biceps higher on the fixed bar (Snarr & Esco 2013). All the back muscles are at strengthening levels (Youdas 2016). Expect upper back and rear delts to lead with lats clearly working.

**Clipping and realism risks.** The face against the Smith bar at the top: the chest reaches the bar, so the chin passes 5–10 cm from it. Check `mouth` and `forehead` against the bar. The straps against the forearms and face (rings and suspension). The heels sinking into the floor as the body pivots. The vest against the Smith bar at the top: the bar touches the vest, not the chest. Allow a contact, not a clip.

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| inverted-ring-row | Gymnastic rings (x = ±0.24) at about 0.95 m; grip neutral turning slightly out | 0 kg (bodyweight) | 1.2 s up, 2 s down | — | **No catalog instructions**: follow the suspension trainer row's text (same movement). |
| suspension-trainer-inverted-row | One anchor at x = 0; handles at waist height (1.0 m); neutral grip; elbows tucked | 0 kg | same | — | — |
| weighted-inverted-row | Smith bar locked at 0.95 m; overhand grip 1.2 biacromial; vest | 10 kg total (vest) | same | — | The catalog's alternative is a weight plate held on the chest. A 10–20 kg plate is an existing prop, so that variant is **buildable today** as a prop resting on `chestFront`. The catalog prefers the vest ("the ideal option"). Smith or "barbell and power rack". |

### Family: Ring fly (1 exercise; nearest existing builder or spec: `horizontal-cable-fly.ts` for the arm arc; `push-up.ts` for the plank)

**Movement.** Rings near shoulder width with their bottoms at about standing hand height (0.75–0.85 m). The lifter grips them (palms facing), arms straight, and walks the feet back, leaning as a straight plank until the arms are about 90° to the trunk. He spreads the arms apart under control: elbows bend mildly, shoulder blades come together, and the body leans further forward as one piece, until the elbows are about level with the shoulders in the side view. Then he squeezes the arms back together to shoulder width.

| Joint | Arms together (start key) | Arms spread (end key) |
|---|---|---|
| root.pitch (lean from upright) | +35 to +50 | +55 to +70 |
| shoulder.elev | 85–95 (arms 90° to the trunk) | 85–95 (held) |
| shoulder.plane | 80–90 | −5 to +20 (arms out to the sides, elbows level with the shoulders from the side) |
| elbow.flex | 3–10 | 15–30 |
| clavicle.prot | +5 to +15 | −15 to −25 |
| forearm.pron | −10 to +10 (palms facing) | same, or turning to +30 (palms down) as the arms spread |
| hip / knee | −5 to 5 / 0–5 (straight plank) | same |
| ankle.dorsi / toes.ext | 10–25 / 40–60 (on the balls of the feet) | 0–15 / 40–60 |

**Engine notes.** Support `planted` with `footContact` on the forefeet (toe-break, `plantBothToes`) and both hands on rings (the strap contact). This exercise *depends* on the strap physics: with straps diverging from anchors 0.50 m apart, the strap force points up and outward. That is the only thing holding the arms in, so least effort will drop the chest straight down unless the straps are tension-only along the strap line. Without the strap contact, depict as a fly with hands on two free points and accept that the muscle read won't be right. Two-key rep, slow eccentric.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Ring setup | "near shoulder width apart with the bottom of the rings at hand height" | Catalog |
| Plank | "draw a straight line from your knees through your hips to your shoulder": hip −5 to +8, lumbar change ≤ 5°, knees ≤ 5° | Catalog |
| Arm–trunk angle | "Maintain the approximately 90-degree angles between your arms and torso": shoulder.elev 80–100 every frame | Catalog |
| Depth | "elbows are at least level with their shoulders when viewed from the side": the elbow's position along the trunk's front-back axis within 5 cm of the shoulder joint's | Catalog |
| Elbows | "your elbows mildly bend": elbow 5–30° every frame | Catalog |
| Finish | "finish this lifting phase once the rings are shoulder width apart": hand spacing 0.9–1.2 biacromial at the start | Catalog |
| Tempo | "slow and controlled tempo as you approach the bottom": 2.5 s down, 1.5 s up | Catalog |

**Muscles.** Catalog: chest primary, front delts secondary (coracobrachialis named in the description). No ring-fly EMG found. Suspension push-up work shows higher pectoralis and triceps than the floor (Calatayud-type data in PMC9121296); a fly with straight arms should leave the triceps near idle.

**Clipping and realism risks.** The straps against the head and shoulders as the trunk leans forward between them. The chest against the strap lines at the bottom. The hands spread past the shoulders, so check the wrists' deviation and the shoulder's horizontal-abduction limit on the rig. The feet sliding: forefoot friction 0.8 holds them.

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| ring-fly | As above (intermediate: rings at hand height, arms diagonally forward and down) | 0 kg (bodyweight) | 2.5 s down, 1.5 s up | — | The catalog lets the lifter pick the body angle; use the intermediate setup it describes. |

### Family: Push-up variants (2 exercises; nearest existing builder or spec: `src/exercises/push-up.ts`)

**Movement.** A tall plank on the balls of the feet, feet hip width, body straight from shoulders to heels, the hands raised on something. Lower the chest until it reaches below or to the hands' level, elbows flaring 30–60°, shoulder blades coming together. Push back up to straight elbows with the shoulder blades spreading to neutral.

| Joint | Top (start key) | Bottom (end key) |
|---|---|---|
| root.pitch | Bosu: +68 to +76 (hands about 0.25 m up). Handles: +80 to +84 | Bosu: +72 to +80. Handles: +84 to +90 |
| shoulder.elev | 70–85 | Bosu: 40–60. Deficit: 30–50 |
| shoulder.plane | 80–90 | Bosu: −30 to −60. Deficit: −50 to −80 (deeper, and the neutral grip tucks the elbows) |
| elbow.flex | 0–8 | Bosu: 90–110. Deficit: 110–130 |
| clavicle.prot | +5 to +15 | −15 to −25 |
| forearm.pron | Bosu: +80 (palms on the platform's rim). Deficit: 0 (neutral) | same |
| hip / lumbar | −5 to 5 / held | same |

**Engine notes.** As `push-up.ts`: `support: planted` with `footContact` (toe-break) and hand contacts. Bosu: palms flat on the platform's rim (`braceHandOnSurface` on the new BOSU platform, top at y = 0.25 m, hands about 0.55 m apart near the rim) with `grips: "flat-floor"`, or gripping the rim's edge. The catalog's alternative name "Ball Side Down" settles the orientation: dome down, flat side up. The BOSU's rocking isn't modelled. Neutral-grip deficit: two `prop-dumbbell` lying on their hex heads, handles along Z, centres 0.45–0.50 m apart; `graspProp` with `style: "neutral"`. Bodyweight only; two-key rep.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Hand placement (deficit) | "mildly outside shoulder-width apart, with their handles parallel"; "elbows should be underneath the outer aspect of your shoulders": hand centres 1.1–1.3 biacromial, hands under the shoulders (±5 cm in Z) at the top | Catalog |
| Plank | "draw a straight line from your knees through your hips to your shoulders": hip −5 to +8, lumbar change ≤ 5° every frame | Catalog |
| Depth (deficit) | "your chest is at least slightly lower than your hands": the sternum's front surface below the handle axis's height by ≥ 1 cm at the bottom | Catalog |
| Depth (Bosu) | No catalog text: chest within 3 cm of the platform at the bottom (standard push-up depth) | push-up.ts convention |
| Flare | "upper arms forming approximately 30-60-degree angles with the torso (when viewed from above)" | Catalog |
| Blades | Down: "allow your shoulder blades to pull back together"; up: "spread apart ... near their neutral position": clavicle.prot ≤ −10 at the bottom, ≥ 0 at the top | Catalog |
| Feet | "hip-width apart, with your heels facing backward" | Catalog |
| Lockout | "Finish with your elbows fully straightened": elbow ≤ 8° | Catalog |

**Muscles.** Catalog: chest primary; triceps, front delts and serratus secondary. Measured: hands on an unstable surface leave pectoralis unchanged and raise triceps and rectus abdominis (Lehman 2006; review PMC9121296). The push-up is likely tiered in `src/measured.ts`; reuse it.

**Clipping and realism risks.** Bosu: the chest against the platform's top and the hands' fingers over its rim; the face against the platform at the bottom (the platform is 0.65 m across, so the face hangs past its far edge only if the hands are on the rim nearer the feet; put the hands on the rim's left and right ends, at the chest's Z). Deficit: the chest passes between the dumbbells' heads; check the dumbbells against the ribs and upper arms. The heads are 0.33 m long and the handles 0.45–0.50 m apart, so the inner heads come within about 0.15 m of the midline. The chest is about 0.32 m wide, so the inner heads pass about 1–2 cm outside it. **Tight: widen to 0.50 m if they clip.**

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| bosu-ball-push-up | Hands on the BOSU's flat side (dome down), platform top 0.25 m, hands at the rim about 0.55 m apart, palms down | 0 kg (bodyweight) | 2 s down, 1.5 s up | — | **No catalog instructions**; "Ball Side Down" alternative name used. The BOSU is a new prop. |
| neutral-grip-deficit-push-up | Hands on two hex dumbbells (handle axis 0.094 m up), neutral grip, chest below the hands | 0 kg | 2 s down, 1.5 s up | — | Catalog allows push-up bars or hex dumbbells. **Buildable today with `prop-dumbbell`.** |

### Family: Slider leg curl (2 exercises; nearest existing builder or spec: `standing-cable-leg-curl.ts` for the knee action; `push-up.ts` for planted floor contacts)

**Movement.** Supine on the floor, heels on furniture sliders hip width apart, arms on the floor by the sides. The rep starts in a glute bridge with the knees fully bent and the sliders under the knees. The knees then extend, sliding the heels forward until the legs are almost straight, the hips staying extended (a straight line from knees through hips to shoulders) so the hips lower toward the floor. The heels are then pulled back toward the buttocks, raising the hips again.

| Joint | Knees bent, bridged (start key) | Legs extended (end key) |
|---|---|---|
| root.pitch (trunk) | −50 to −62 (shoulders on the floor, hips 0.30–0.35 m up) *(geometry)* | −78 to −86 (hips 0.08–0.15 m up, "just barely above the ground") |
| hip.flex | −5 to +10 | −5 to +10 (held: "Without bending your hips") |
| knee.flex | 110–130 *(geometry: shin near vertical under the knee)* | 5–20 ("almost fully straightened") |
| ankle.dorsi | 0–15 | −15 to 0 |
| lumbar.flex | −5 to 5 | −5 to 5 |
| shoulder.elev / plane | 10–30 / 90 (arms on the floor beside the trunk) | same |
| Single leg: free leg | hip 80–100, knee 80–100, held | same |

Heel travel along Z: about 0.45–0.55 m.

**Engine notes.** Support `planted` with contacts: `upperBack` on the floor (the shoulders and shoulder blades), both palms or forearms on the floor (light), and the heel(s) on the slider(s). **Gap: a frictionless contact.** The slider transmits only the floor's normal force (sliding friction on carpet or wood about 0.1, so treat as 0). Today's `footContact` grips at 0.8, which would let the heel push the body along instead of the hamstrings pulling the heel. Needed: a contact with `normal: [0,1,0]` and no tangential force (the leg press sled's "plate on rails" contact with `normal` is the nearest form). The sliders are props placed under the heels (`heel_L/R`) each frame. Loads: bodyweight only. Two-key rep. The single-leg variant keeps the pelvis level (`root.roll` and `lumbar.bend` within ±5°).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Bridge line | "draw a straight line from your knees through your hips to your shoulders ... still able to draw a straight line": hip.flex −5 to +10 every frame | Catalog |
| Extended | "until they are almost fully straightened ... your buttocks should just barely be above the ground": knee ≤ 20°, pelvis-bottom 2–8 cm above the floor at the end key | Catalog |
| Bent | "finish with your knees close to being fully bent as the sliders are vertically under your knees": heel within 8 cm of under the knee in Z; knee ≥ 110° | Catalog |
| Heels down | "pressure concentrated through your heels": heel gap ≤ 1 cm every frame | Catalog |
| Lower back | "avoid arching your lower back excessively": lumbar extension ≤ 8° | Catalog |
| Pelvis level (single) | "keep your hip bones level with each other": pelvic roll ≤ 5° | Catalog |
| Tempo | "avoid letting your feet abruptly slide forward in an uncontrolled fashion": lowering (extension) ≥ 2 s | Catalog |

**Muscles.** Catalog: hamstrings primary (with sartorius and gracilis named), calves secondary; glutes worked isometrically (description). Measured: the slide leg curl is a high-intensity hamstring exercise (Tsaklis 2015). Knee-dominant curls favour the medial hamstrings (semitendinosus) over the biceps femoris (PMC7385688). Expect hamstrings to lead, glutes and calves clearly working.

**Clipping and realism risks.** The heels sinking into the sliders or floor; the calves against the floor at full extension (the calves sit 3–5 cm above the floor when the heels are on 5 mm discs). Check the calves against the floor plane. The hands against the hips. In the single-leg version the free foot against the working knee.

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| slider-leg-curl | Both heels on sliders, hip width (0.18–0.22 m) | 0 kg (bodyweight) | 2.5 s out, 1.5 s in | — | — |
| single-leg-slider-leg-curl | One heel on one slider; the other leg marched up (hip and knee 80–100°) and held | 0 kg | same | The left leg works (R held up); per-side metric | Pelvis level check. |

### Family: Ankle-weight straight-leg raise (1 exercise; nearest existing builder or spec: none. `hanging-knee-raise.ts` for hip flexion)

**Movement.** Supine on the floor, legs straight, feet hip width, ankle weights on both ankles. One leg lifts with a straight knee through the hip's available range (limited by the hamstrings), then lowers until the heel lightly touches the floor. The rest of the body is stationary. The other leg may stay straight on the floor or rest bent with its foot flat (catalog option).

| Joint | Heel down (start key) | Leg up (end key) |
|---|---|---|
| root.pitch | −88 to −90 (supine) | same |
| working hip.flex | 0–3 | 60–75 (hamstring limited; iliopsoas activity peaks near 60°) |
| working knee.flex | 0–5 | 0–5 |
| working ankle.dorsi | 0–10 | 0–10 |
| other leg | hip 0, knee 0 (straight on the floor) | same |
| lumbar.flex / pelvis | held (change ≤ 5°) | same |

**Engine notes.** Support `lying` on the floor (`supineFloor`), `passive` for the trunk. Contacts: the trunk on the floor and the resting leg's heel. Load: the ankle weight at `ankleCuff_<working>` (and the idle one at the resting ankle, which the floor carries). Two-key rep, 2 s up, 2 s down. Unilateral: the right leg works.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Start | "lie down on your back with straight legs as your feet are hip-width apart": heels 0.18–0.24 m apart | Catalog |
| Straight knee | "Keep your knee straight": knee ≤ 8° every frame | Catalog |
| Range | "through your hip's available range of motion": hip ≥ 55° at the top | Catalog; Prog Rehabil Med 2019 |
| Body still | "the rest of your body stationary": lumbar and pelvis change ≤ 5°; resting leg change ≤ 5° | Catalog |
| Bottom | "until the back of its heel lightly contacts the ground": heel gap 0–1 cm | Catalog |

**Muscles.** Catalog: hip flexors primary (sartorius, TFL, pectineus, psoas, iliacus, rectus femoris, adductor longus). Measured: psoas and iliacus greater at 60° than at 30–45° hip flexion (Prog Rehabil Med 2019); iliopsoas above 60% MVIC near 60° (review PMC11546833). The rectus femoris and adductor longus start firing together with the iliacus. Abdominals stabilise the pelvis.

**Clipping and realism risks.** The ankle weight against the other ankle at the bottom (heels 0.20 m apart, so fine). The heel sinking into the floor. The lumbar arching as the leg lowers.

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| ankle-weight-hip-flexion-straight-leg-raise | As above | 2.5 kg perSide | 2 s up, 2 s down | Right leg works; the left lies straight on the floor | The catalog allows the resting knee bent with its foot flat; use straight (the default). |

### Family: Weighted bicycle crunch (1 exercise; nearest existing builder or spec: none. `kneeling-cable-crunch.ts` for trunk flexion)

**Movement.** Supine, ankle weights on both ankles, fingertips touching the sides of the back of the head with elbows out, lower back pressed flat into the floor, head and shoulder blades curled up off the floor. One knee marches toward the chest while the other leg extends straight just off the floor, and the chest rotates toward the marching knee (left elbow toward right knee). The legs then swap reciprocally as the chest rotates the other way. **This is a two-key rep whose keys are mirror images** (twisted right ↔ twisted left), so a loop is seamless.

| Joint | Key A (right knee in, chest turned right) | Key B (mirror) |
|---|---|---|
| root.pitch | −80 to −88 (supine, upper back curled up) | same |
| lumbar.flex | +5 to +15 (flattened against the floor) | same |
| lumbar.twist | +5 to +10 toward the right *(sign per `body.ts`)* | mirror |
| thoracic.flex | +20 to +35 (shoulder blades just off the floor) | same |
| thoracic.twist | +20 to +35 toward the right | mirror |
| neck.flex | +15 to +25 (chin tucked) | same |
| right hip.flex / knee.flex | 90–115 / 100–125 | 15–30 / 0–10 |
| left hip.flex / knee.flex | 15–30 / 0–10 (straight leg a few centimetres off the floor) | 90–115 / 100–125 |
| shoulder.elev / plane | 100–130 / −10 to +10 (elbows out to the sides) | same |
| elbow.flex | 120–140 (fingertips on the head) | same |

**Engine notes.** Support `lying` with the pelvis and lower back on the floor. The lumbar and sacrum contacts carry the load; the upper back is lifted. Hands: free hands placed on `headSide_L/R`. There's no grasp, so `grips: "relaxed"`, and a goal keeps the fingertips on the head (not pulling). Loads: ankle weights at both `ankleCuff`. Two keys mirrored; the frames between pass through both knees at about 60° and the chest facing up. Tempo about 1.2 s per side.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Lower back flat | "Keep your lower back flattened against the ground throughout": sacrum and lumbar gap to the floor ≤ 1 cm every frame | Catalog |
| Blades up | "curl your upper back to lift your shoulder blades slightly up off the ground": `upperBack` 3–10 cm off the floor every frame | Catalog |
| Rotation | "rotate your chest to the right ... laser beam out to the right": thoracic plus lumbar twist ≥ 20° each way | Catalog |
| Reciprocal | "finish lowering your left leg at the same time you have finished marching your right leg and turning your chest": the knees' and the twist's extremes in the same frame | Catalog |
| Extended leg | "lift your right leg slightly off the ground": the heel 3–15 cm off the floor at the extended key, knee ≤ 10° | Catalog |
| Arms passive | "Your elbows should only move because you are twisting your torso": shoulder and elbow change ≤ 8° relative to the trunk | Catalog |
| Hands | "fingertips of each hand lightly in contact with the sides of the back of your head": hand-to-head gap ≤ 2 cm | Catalog |

**Muscles.** Catalog: abs and hip flexors primary, obliques secondary. Measured: the bicycle maneuver was the most effective of 13 exercises for rectus abdominis and second for obliques, against a crunch (ACE 2001).

**Clipping and realism risks.** The elbow against the knee at the end (allowed to touch, not required). The ankle weights against each other as the legs cross; the extended heel against the floor. The hands sinking into the head.

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| weighted-bicycle-crunch | As above | 2 kg perSide (ankle weights) | 1.2 s each way | Both sides alternate within the loop | Catalog laterality "asymmetrical", metric repsPerSide; the mirrored loop covers both. |

### Family: Weighted-vest squat (1 exercise; nearest existing builder or spec: `barbell-back-squat.ts` / `_squat.ts`)

**Movement.** Vest on, feet near shoulder width, toes somewhat out, arms raised straight in front to about parallel with the floor (a counterbalance). Sit the hips back and bend the knees to squat as deep as mobility allows (thighs near parallel), knees over the toes, back flat, heels down. Stand back up.

| Joint | Standing (start key) | Bottom (end key) |
|---|---|---|
| hip.flex | 0–5 | 105–122 |
| knee.flex | 0–5 | 110–125 |
| ankle.dorsi | 0–5 | 25–33 |
| trunk lean | 0–5 | 25–40 (less than the back squat: the arms counterbalance, as the catalog says) |
| shoulder.elev / plane | 85–95 / 85–95 (arms forward, horizontal) | same |
| elbow.flex | 0–10 | 0–10 |
| hip.abd / rot | 5–10 / 10–20 out | 10–20 / 15–25 out |

**Engine notes.** Support `standing`, `plantBothFeet` (heels 0.40–0.48 m apart, toes out 20–30°). Vest as a body-carried prop; load half at `chestFront` and half at `upperBack`, or the total at the trunk's centre. Two-key rep. The arms' position is a cue, held as a band (`angleWithin` on shoulder.elev 80–100), not left to effort.

**Form points.** As the specialty-bar squat family (stance, depth, flat back, feet planted, knees over the 2nd–3rd toe, controlled), plus:

| Point | Form (measurable) | Source |
|---|---|---|
| Arms | "Raise your arms out in front of you until they are approximately parallel to the ground ... keeping your arms outstretched throughout the set": shoulder.elev 80–100, elbow ≤ 10, every frame | Catalog |
| Stance | "feet near shoulder-width apart, as your toes are pointing somewhat out": heels 0.9–1.3 biacromial; toes out 10–30° | Catalog |

**Muscles.** Catalog: glutes, quads, adductors primary; no secondary. Front delts will read clearly working from the raised arms (not listed; they hold the arms against gravity). That is physically right; expect a `muscle-mismatch` warning to review, not to silence.

**Clipping and realism risks.** The vest against the thighs at the bottom (a 3–4 cm vest on the belly with the trunk leaning 30–40° and the hips at 120° brings the lower vest edge near the thighs). Check the vest collider against `thighFront`. The arms against the knees: no.

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| weight-vest-squat | As above | 15 kg total (vest) | 2 s down, 0.3 s bottom, 1.5 s up | — | — |

### Family: Weighted-vest lunges and split squat (4 exercises; nearest existing builder or spec: `dumbbell-bulgarian-split-squat.ts`, `smith-machine-split-squat.ts`, reference `docs/form/squats.md`)

**Movement.** Vest on, arms in a preferred still position (by the sides, on the hips or in front of the chest). From a hip-width stance, the lunges step (forward, backward or walking forward) about 70–85% of leg length (0.65–0.80 m heel to heel on the rig) in a straight line. Both knees bend until the rear kneecap gently taps the floor and the front thigh is near parallel, torso upright, front foot flat, rear foot on its forefoot. Then back to standing (forward and reverse) or step through to the next lunge (walking). The Bulgarian split squat keeps the rear foot's laces on a raised support and goes down and up in place.

| Joint (bottom) | Front leg | Rear leg |
|---|---|---|
| hip.flex | 80–95 | −5 to −15 (extended) |
| knee.flex | 85–100 | 85–100 (BSS: 95–115) |
| ankle.dorsi | 15–25 | lunges: −20 to −30 with toes.ext 45–60 (on the forefoot); BSS: plantar-flexed 30–45, laces on the step |
| trunk lean | 0–15 (BSS: 5–20, "fairly upright") | |
| hip.abd | 0–5 | 0–5 (feet hip width: 0.18–0.22 m apart in X) |
| rear kneecap | 0.5–3 cm above the floor (lunges); 1–5 cm (BSS) | |

Standing (lunges' start key): both feet planted hip width, all joints 0–5°. BSS top: front knee 5–15° ("finish the ascent with a slight bend"), rear as at the bottom with knee 40–60.

**Engine notes.** BSS: identical to `dumbbell-bulgarian-split-squat.ts` with the dumbbells removed and the vest's load at the trunk. Use the `aerobic-step` as that spec does (the 45 cm bench can't let the rig's rear knee reach the floor; squats.md). Front-foot share 70–85% of the vertical force (Helme 2020). `support.stance: "staggered"`. Lunges: **contacts change during the rep** (a foot lifts, swings and replants), which today's two-key rep doesn't support. Recommended depiction:
- **Forward and reverse lunge:** a 4-waypoint loop on one side. (1) Standing, feet together. (2) Mid-step: the stepping foot in the air at half the step length, 5–10 cm up, the standing leg slightly bent. (3) Bottom of the lunge. (4) Mid-step back. The stepping foot is a required contact only at waypoints 1 and 3 and between them where it's on the floor. Needs a per-frame contact schedule. Fallback until then: depict the bottom-to-top portion only, as a split squat from the split stance, which is the loaded part of the rep. Say so in the spec.
- **Walking lunge:** a 4-waypoint loop over one stride pair: lunge-left bottom → rise and step through → lunge-right bottom → rise and step through. The root advances 2 step lengths (1.3–1.6 m) per loop. Re-centre the whole scene at the loop's wrap; the white floor has no texture, so the jump is invisible.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Stance | "approximately a hip-width stance": heels 0.16–0.24 m apart in X | Catalog |
| Straight-line step | "step ... in a straight line rather than stepping closer in toward the midline": the feet's lateral spacing at the bottom 0.14–0.26 m | Catalog |
| Depth | "tap the ground gently with the kneecap of your rear leg" (rear knee 0.5–3 cm off the floor, never under); "front leg's thigh should be close to parallel" (front hip within 8 cm of front-knee height) | Catalog |
| Gentle tap | "tapping it will not cause the scale to read more than about two pounds (one kilogram)": rear-knee vertical speed < 0.05 m/s at the bottom | Catalog |
| Torso | "Keep your torso in an upright position": lean ≤ 15° (BSS ≤ 20°) | Catalog |
| Hips level | "the top of your hip bones level": pelvic roll ≤ 5° | Catalog |
| Front foot | "entirety (heel, inside of forefoot, and outside of forefoot) of your front foot in contact": `checkFeetPlanted` on the front foot | Catalog |
| Knees | "Keep your knees aligned with your feet": knee within 4 cm of the foot's line | Catalog |
| Rear forefoot | "the forefoot of your rear leg will be in contact with the ground ... rest of the foot's sole off": rear heel ≥ 5 cm up, forefoot gap ≤ 1 cm | Catalog |
| BSS weight | "Keep most of your weight shifted onto your front foot": front share ≥ 70% | Catalog; Helme 2020 |
| BSS foot placement | "front foot now being about two 'foot lengths' in front of where you started": front heel 0.50–0.65 m ahead of the support's edge | Catalog |

**Muscles.** Catalog (all four): glutes, quads, adductors primary; no secondary (BSS description adds gluteus medius and minimus working statically). Measured: forward lunges load the hip more than reverse; knee moments are the same (PubMed 18591759). Longer steps raise quadriceps, hamstring, gluteal and adductor activity (PubMed 23584319). Rear foot elevated: front foot about 84% of the vertical force (Helme 2020).

**Clipping and realism risks.** The rear knee against the floor (the commonest failure: the kneecap must stop short). The vest's lower edge against the front thigh at the bottom with an upright torso (small risk). The swinging foot against the standing ankle mid-step (keep 0.18 m lateral spacing). BSS: the rear foot's laces against the step's edge.

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| weight-vest-forward-lunge | Steps forward and returns. Heel strike then flat foot on landing ("contact the ground with your front foot's heel prior to lowering the entirety of your sole") | 10 kg total (vest) | about 1 s step and lower, 0.3 s tap, 1.2 s push back | Alternates sides in the set; the loop shows the left leg stepping | Needs a contact schedule (above). |
| weight-vest-reverse-lunge | Steps backward onto the forefoot and returns. The front foot stays flat the whole rep | 10 kg total | same | same | Same. |
| weight-vest-walking-lunge | Steps through to the next lunge; the body advances | 10 kg total | about 2.5 s per lunge | both legs in the loop | Locomotion: see "Not feasible as a two-pose rep". |
| weight-vest-bulgarian-split-squat | Rear foot's laces on the aerobic step (0.15 m), front heel 0.55–0.65 m ahead of it, in-place two-key rep | 10 kg total | 2 s down, 1.5 s up | Left leg forward works; per-side metric | The catalog's first choice is a knee-height roller (`split-squat-stand`) and it also lists a flat bench and plyo box; the aerobic step matches the existing dumbbell BSS and lets the rear knee near the floor. |

### Family: Sled push and drag (4 exercises; nearest existing builder or spec: none)

**Movement.** All four are locomotion: the lifter walks the sled across the floor with reciprocal steps; nothing is a two-pose rep.

*Pushes* (bent-arm, straight-arm): stand behind the sled, hands on the vertical posts a little below hip height (0.80–0.95 m), lean about 45°, the front knee moderately bent and the rear knee mildly bent. Each step, the rear leg drives until the line from the rear foot through the hip to the shoulder is straight, toes and ball on the floor and heel up. Then that leg marches forward, knee driving, while the other leg pushes. The arms only transmit force.

| Joint (mid-push, right leg back) | Front (left) leg | Rear (right) leg at push-off |
|---|---|---|
| hip.flex | 95–115 (trunk 45° plus thigh forward) | 0–10 relative to the trunk (a straight leg-to-shoulder line) |
| knee.flex | 55–80 | 0–15 |
| ankle.dorsi | 20–30 | −20 to −35, toes.ext 45–60 |
| trunk lean | 40–50 off vertical | |
| shoulder.elev / plane | Bent-arm: 60–80 / 70–90. Straight-arm: 70–90 / 85–95 (the arms on the trunk's 45° line to the handles) | |
| elbow.flex | Bent-arm: 100–130 ("forearms reasonably close to being parallel to the ground"). Straight-arm: 0–10 | |
| forearm.pron | Vertical posts: 0 (palms in); horizontal handles (straight-arm): +80 | |

*Backward drags* (handles, belt): face the sled, walk backward. With handles: arms straight, aligned with the straps down to the sled's base (shoulder.elev 30–50, plane 90), or on the posts at about waist height with the arms horizontal. With a belt around the upper hip bones and a strap to the sled's base, the arms swing naturally. The torso stays upright (lean 0–10°). Each step, one knee straightens from about 60° (the catalog's "about 60 degrees of knee bend") to 0–5° while the other foot reaches back and plants as the first knee finishes.

| Joint | Driving leg: start → end of its step | Reaching leg |
|---|---|---|
| knee.flex | 55–70 → 0–5 | swing 20–60, plants with knee 40–60 |
| hip.flex | 40–60 → 0–10 | swing −10 to +40 |
| ankle.dorsi | 15–25 → 0–5 | plants forefoot then heel |

Step length: pushes 0.45–0.65 m, drags 0.30–0.45 m *(unsourced)*.

**Engine notes.** Recommended depiction: **one gait cycle (two steps) as a 4-waypoint loop**: (1) left foot planted forward, right pushing off; (2) right foot mid-swing; (3) right foot planted forward, left pushing off; (4) left foot mid-swing. The root and the sled advance together by one stride (two steps) per loop, and the whole scene re-centres at the loop wrap (the floor is featureless, so the jump doesn't show). Needs a per-frame contact schedule (each foot's planted window) and a prop (the sled) translated by the root's progress.

Loads: the sled resists with kinetic friction, **μ × (sled + plates) × g**, along the floor; no number is published for the catalog's "surface" (turf, rubber). Use μ ≈ 0.35 *(unsourced)* and say so. In engine terms: pushes are a fixed-direction push at the hands, −Z (away from the lifter, so the hands feel a force toward the lifter) with share μ. Drags with handles: a cable load at each hand toward the sled's eye, share μ/2 each. Drag with a belt: a cable load at the pelvis (`sacrum`/`pelvisFront`, at the upper hip bones) toward the sled's eye with share μ. The logged weight is sled plus plates.

**Gaps:** contact schedule; a loop that progresses through space (re-centring); a cable load whose "pulley" is a moving prop (the sled's eye). The existing tether machinery may already support a moving end via `propState`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Push stance | "hip-width stance with your toes pointing straight ahead": feet 0.16–0.24 m apart in X | Catalog |
| Push lean | "lean your torso forward by about 45 degrees": trunk 35–55° off vertical every frame | Catalog |
| Push rear leg | "push through your rear leg until you can draw a straight line from that leg through your hip to your shoulder": hip.flex −5 to +15 relative to the trunk at push-off; the rear heel off the floor ≥ 3 cm, forefoot planted | Catalog |
| Push back | "Keep your back flat and chest up the whole time while you maintain the same degree of forward torso lean": `checkFlatBack`, lean change ≤ 5° | Catalog |
| Bent-arm | "elbows to bend greater than 90 degrees, with your forearms reasonably close to being parallel to the ground"; "elbows should be stacked behind your wrists": elbow 95–135; elbow within 4 cm of behind the wrist in X | Catalog |
| Straight-arm | "Keep your elbows straight": elbow ≤ 10 | Catalog |
| Handles height | "gripping the handles a little below hip height": hands 0.75–0.95 m | Catalog |
| Drag torso | "keeping your torso upright": lean ≤ 10° | Catalog |
| Drag knee range | "reach at least a moderate degree (i.e., about 60 degrees) of knee bend": the driving knee ≥ 55° at the start of each step | Catalog |
| Drag arms (handles) | "keep your elbows straight during this exercise", arms "aligned with the straps": elbow ≤ 10; the arm within 10° of the strap's line | Catalog |
| Drag belt | "belt resting on the back of your upper hip bones"; arms "move naturally" | Catalog |
| Plant timing | "At the moment you finish fully straightening your one knee, plant your other foot" | Catalog |

**Muscles.** Pushes (catalog): glutes primary; quads, adductors, calves secondary. Drags: quads primary; nothing secondary. Measured: no peer-reviewed EMG of sled pushing found. Sled towing: a waist harness changes trunk kinematics less than a shoulder harness (Bentley). Higher handles reduce trunk lean *(unsourced; general pushing-task ergonomics)*.

**Clipping and realism risks.** The front knee against the sled's frame and posts in the push: with a 45° lean the knees drive forward under the hands, so keep the hands 0.40–0.55 m ahead of the hips. The straps against the thighs in the drag (the straps run down to the sled's base in front of the shins). The belt strap against the legs as they step back. The feet against the sled's skids.

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| backward-sled-drag-with-belt | Walk backward, belt at the upper hip bones, a strap to the sled's base, arms swinging | 40 kg plates (plus about 35 kg sled) total | about 0.8 s per step | Reciprocal | Logged weight: the catalog says "Sled and weight plates". Log plates only, or sled plus plates? Ask the owner. |
| backward-sled-drag-with-handles | Walk backward, two strap handles to the sled's base, arms straight along the straps (or the posts at waist height, arms horizontal) | 40 kg plates | about 0.8 s per step | Reciprocal | Straps (TRX-like) or posts: use the posts version (no new strap prop). |
| bent-arm-sled-push | Push forward, hands on the vertical posts, palms in, elbows 95–135 | 60 kg plates | about 0.7 s per step | Reciprocal | — |
| straight-arm-sled-push | Push forward, hands on the posts or horizontal handles, elbows straight | 60 kg plates | about 0.7 s per step | Reciprocal | Horizontal handles (palms down, shoulder width) per the catalog's alternative. |

### Family: Loaded carries (2 exercises; nearest existing builder or spec: none. `standing-dumbbell-calf-raise.ts` for a weight hanging at the sides)

**Movement.** Walking forward holding a load. Farmer's: a loaded handle in each hand at the sides, arms straight, palms in, shoulders level, upright trunk, pelvis level, no arm swing, shorter-than-normal strides. Yoke: the crossbar across the traps like a back-squat bar, hands on the uprights or the crossbar, the frame lifted 3–8 cm off the floor, short quick steps, trunk braced.

Gait angles (normal walking, Missouri PM&R): hip about 30° flexion to 10° extension; knee 0–20° in stance and about 60° in swing; ankle from 10° dorsiflexion to 10–20° plantar flexion. Loaded: shorter strides (farmer's 0.50–0.65 m step; yoke 0.30–0.45 m *(unsourced)*), knee swing 40–55°.

| Joint | Farmer's | Yoke |
|---|---|---|
| shoulder.elev / plane | 0–10 / 90 (arms hanging) | hands on the uprights at shoulder height: elev 60–80, plane −10 to +30, elbow 90–120 |
| elbow.flex | 0–5 | above |
| forearm.pron | 0 (handles along Z) | 0–20 (uprights vertical; hands palms in) |
| clavicle.elev | 0–10 (depressed against the load's pull) | same |
| trunk lean | 0–5; lateral bend ≤ 3° | 0–8 forward |
| pelvic drop | ≤ 5° each step | ≤ 5° |

**Engine notes.** Locomotion, as the sled family: one gait cycle (two steps) as a 4-waypoint loop with a contact schedule, the root progressing one stride per loop and the scene re-centred at the wrap. Farmer's handles are hand-carried props (`graspProp` on the handle, `carryProp`), loads at each `grip` (`hang`). The yoke is body-carried (placed from `traps`), with its full weight at the traps. Its uprights are 1.2 m apart at the feet, so the legs walk inside the frame. Its low plate horns swing about 0.10 m off the floor. Support `standing` with the per-frame contacts.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Upright | "maintaining an upright posture with your shoulders approximately level": trunk lean ≤ 5°, shoulder-top heights within 2 cm | Catalog (farmer's) |
| Pelvis level | "keep the tops of your hip bones approximately level ... rather than letting them drop down to one side when taking each step": pelvic roll ≤ 5° | Catalog |
| No arm swing | "you will not swing your arms": shoulder change ≤ 5° | Catalog |
| Grip | "grasp the center of each handle with your palms facing in toward each other": `forearm.pron` −15 to +15; hand at the handle's middle (±3 cm) | Catalog |
| Strides | "it is natural to take shorter strides": step 0.50–0.65 m | Catalog |
| Yoke | No catalog text. Crossbar on the traps as a back squat; trunk braced (McGill 2009: the highest spine loads, with hip-abduction buttressing by torso co-contraction) | McGill 2009 |

**Muscles.** Farmer's (catalog): forearms (grip) primary; upper traps, upper back secondary; hip abduction a secondary action. Yoke (catalog): gluteus minimus and medius primary (listed under "none"); abductors, glutes, lower back, upper back secondary. Measured: in a farmer's walk the abdominals and rectus femoris peak in the stance phase. The super yoke gave the highest spine loads and heavy torso co-contraction (McGill 2009).

**Clipping and realism risks.** Farmer's handles (1.52 m long) against the legs as they swing: the handles hang 0.20–0.25 m out from the midline along Z, beside the thighs, so the plate ends at ±0.6 m along Z pass close to the swinging foot. Keep the handles' long axis along Z and check the plates against the shins. The yoke's uprights against the arms and legs, and its crossbar against the neck.

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| farmers-handles-farmers-carry | Two farmer's handles at the sides | 50 kg perSide (handle 10 kg plus 40 kg) *(unsourced)* | 100–110 steps/min | Reciprocal gait | — |
| yoke-walk | A yoke on the traps, hands on the uprights | 120 kg total *(unsourced)* | 110–130 short steps/min *(unsourced)* | Reciprocal gait | **No catalog instructions.** Laterality "asymmetrical" in the catalog. |

### Family: Battle-rope waves (2 exercises; nearest existing builder or spec: none)

**Movement.** No catalog instructions. Athletic quarter-to-half squat (hip 40–60°, knee 40–60°, trunk 20–35° forward), feet shoulder width, one rope end in each hand with a neutral grip, hands about hip height and a little in front, elbows slightly bent (10–30°). The arms whip up and down from the shoulders: shoulder flexion swings between about 20° and 70° (elev 20 ↔ 70, plane 90) at 2–3 cycles per second *(unsourced)*. Double: both arms together. Alternating: out of phase.

**Engine notes.** A two-key rep, legs held still. Double: key A arms up, key B arms down. Alternating: key A left up and right down, key B mirrored, so the loop is seamless. The rope is a **travelling wave** from each hand to an anchor 4.5–7.5 m in front: a parametric tether whose shape is a decaying sine (amplitude 0.25–0.40 m at the hand, about 1.5–2 m wavelength), phase-locked to the arm. Loads: the rope's inertial and tension pull at the hands is unknown, so leave the hands unloaded, or use a small cable load toward the anchor (10–20 N *(unsourced)*). Speed: 2–3 Hz is far faster than a lifting rep; the muscle solve's 1 Hz low-pass will smooth it away. The rep is better shown at 1 Hz and labelled.

**Form points.** (From standard technique; no catalog text.)

| Point | Form (measurable) | Source |
|---|---|---|
| Stance | Feet shoulder width, hips and knees 40–60°, trunk 20–35° forward, held (change ≤ 5°) | Coaching standard; Salzgeber 2019 setup |
| Arms | Shoulder flexion swing 40–60° per cycle, elbows 10–30° | Salzgeber 2019 |
| Phase | Double: L and R in phase (±10°); alternating: 180° out of phase | Exercise definition |
| Grip | Neutral (`forearm.pron` −15 to +15) | Standard |

**Muscles.** Catalog: front delts primary; forearms, upper traps secondary. Measured: in the double alternating wave every muscle tested except VM and RA exceeded 40% MVIC (Salzgeber & Porcari). Double-arm waves raised VMO, VL, RA and multifidus over alternating, and alternating raised gastrocnemius (Marín 2015).

**Clipping and realism risks.** The rope tethers against the thighs and knees as the arms swing down (the rope leaves the hand forward, so keep the hands 0.20–0.30 m in front of the thighs). The hands against each other in the double wave (hands 0.30–0.40 m apart).

**Variants.**

| slug | Differs from the base | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| battle-rope-alternating-wave | Arms out of phase | 0 kg logged (rope about 12 kg, not lifted) | 1 cycle/s shown (2–3 real) | Alternating | **No catalog instructions.** |
| battle-rope-double-arm-wave | Arms in phase | 0 kg | same | — | **No catalog instructions.** Catalog laterality "asymmetrical" is odd for a symmetric wave. |

### Family: Cardio and sport (13 exercises; nearest existing builder or spec: none)

No catalog instructions or muscles (primary "none", body-weight fraction 0) for any of the 13. Each is a continuous cycle on a machine (8), in water (1), a gait (2), a jump (1) or undefined (1). They aren't two-pose reps; see the next section for each one's recommended depiction or exclusion. The cycle data below is for a future implementer.

| slug | Cycle | Key numbers | Source |
|---|---|---|---|
| walking | Gait cycle, two steps | Hip +30 to −10, knee 0–20 stance / about 60 swing, ankle +10 to −15; 1.25 m/s; 100–110 steps/min; step about 0.70 m | Missouri PM&R *Normal Gait* |
| running | Gait cycle with a flight phase | Hip about 50 flexion at contact, −10 at toe-off, 55 late swing; knee 40 at contact, 60 loading, 90–125 mid-swing; no double support | Novacheck 1998; Physiopedia |
| cycling | Crank cycle on an upright bike | Knee 25–35° at bottom dead centre (static), 30–40 dynamic; crank 170–175 mm; 80–100 rpm | Bike-fit review PMC9219349 |
| air-biking | Cycling plus reciprocal push-pull handles | As cycling; handles swing about ±25° about a low pivot *(unsourced)* | Assault spec |
| elliptical-training | Feet on pedals moving in an ellipse, handles reciprocating | Stride about 0.50 m, upright trunk *(unsourced)* | — |
| rowing | Catch, drive (legs, body, arms), finish, recovery (arms, body, legs) | Catch: shins vertical, arms straight, trunk about 20–30° forward; finish: legs straight, trunk about 20–30° back, handle at the lower ribs; drive to recovery 1:2; 24–30 strokes/min | Concept2 |
| skierg-training | Double-pole pull: a hinge with arms bent | Hands from just above the eyes to beside the thighs; hinge at the hips before the knees; finish knees soft, arms not locked; drive to recovery 1:2 | Concept2 SkiErg |
| stair-climbing | Stepping on a revolving staircase or pedals | Step about 0.20 m; hip 0–50, knee 0–65 *(unsourced)* | — |
| versaclimber-training | Vertical climb, opposite arm and leg | Stroke 1–20 in, a 7 ft 10 in machine | VersaClimber spec |
| jacobs-ladder-training | Climbing a moving ladder at 40° | 40° incline, rungs moving down | Jacobs Ladder spec |
| jump-rope | Two-footed hops at 2–2.5 Hz, ankles dominant, rope over the head | Hop height 3–5 cm, knees 10–25° *(unsourced)* | — |
| swimming | Pool | — | — |
| other-sport-training | Undefined | — | — |

## Not feasible as a two-pose rep

Grouped by why. "Build" means a recommended depiction, and "leave out" means no animation, keeping the catalog entry with a static icon.

**Locomotion: the feet change contacts and the body travels.** All of these need the same two engine features: a per-frame contact schedule (each foot's planted window) and a loop that progresses through space. The root advances by one stride per loop, and the whole scene re-centres at the wrap, which doesn't show on the featureless white floor.

| slug | Recommendation | Waypoints |
|---|---|---|
| bent-arm-sled-push, straight-arm-sled-push | Build: one gait cycle | (1) L forward, R driving back to the straight leg-to-shoulder line; (2) R mid-swing, knee driving up; (3) R forward, L driving; (4) L mid-swing. Sled translates with the root. |
| backward-sled-drag-with-handles, backward-sled-drag-with-belt | Build: one backward gait cycle | (1) L knee 60 planted in front, R reaching back; (2) L knee straight, R plants; (3) R knee 60, L reaching back; (4) R straight, L plants. Root moves −Z (away from the sled, which faces the lifter). |
| farmers-handles-farmers-carry, yoke-walk | Build: one gait cycle | Standard four gait waypoints (L heel strike, L midstance, R heel strike, R midstance) with the loaded arms or yoke held still. |
| walking | Build (optional): one gait cycle | As the carries, unloaded, with the arms swinging opposite the legs (from shoulder.plane 90 with elev 20 forward to plane −90 with elev 15 back). Low value in a strength app. |
| weight-vest-walking-lunge | Build: one stride pair | (1) L lunge bottom; (2) rising, R stepping through, mid-swing; (3) R lunge bottom; (4) rising, L stepping through. |
| weight-vest-forward-lunge, weight-vest-reverse-lunge | Build: stepping loop on one side; fallback split squat | (1) Standing, feet hip width; (2) stepping foot mid-air at half step length; (3) lunge bottom; (4) foot mid-air on the way back. Until contact schedules exist, ship the bottom-to-top portion from the split stance and say so in the spec. |

**Cyclic: a continuous rolling or swinging motion, not a rep between two postures.**

| slug | Recommendation |
|---|---|
| wrist-roller (all six) | Build: an 8-waypoint loop, 4 wrist turns coiling then 4 uncoiling (see the family). Needs a prop that turns in the hands and a tether whose length follows the roll. Fallback: a two-key loop of one wrist turn per hand with the weight on a fixed-length cord, labelled "one turn". |
| battle-rope-alternating-wave, battle-rope-double-arm-wave | Build: a two-key loop (arms up/down or mirrored), shown at about 1 Hz. The rope needs a parametric wave tether; fallback a straight rope from hand to anchor, which looks wrong. Recommend building only once the wave tether exists. |
| weighted-bicycle-crunch | Build: two mirrored keys (see the family). It's feasible as a two-key loop because the keys are mirror images. |

**Ballistic or with a flight phase.**

| slug | Recommendation |
|---|---|
| jump-rope | Leave out. The body leaves the floor 2–2.5 times a second; the solver plants contacts, and a fast spinning rope needs a new swept prop. Low value for a muscle-activation view (calves only). |
| running | Leave out. A flight phase with no foot contact breaks the support model; the gait itself is better shown by walking. |

**Machine cardio, pool and undefined.**

| slug | Recommendation |
|---|---|
| air-biking, cycling, elliptical-training, jacobs-ladder-training, rowing, skierg-training, stair-climbing, versaclimber-training | Leave out. Each needs its own machine model with moving linkage (cranks, flywheel, sliding seat, ladder belt, revolving stairs) for one exercise, and the catalog lists no muscles for any (primary "none", body-weight fraction 0), so the muscle view would be empty. If built later, the most valuable are rowing and SkiErg (strength-like full-body pulls; cycle data in the cardio family). |
| swimming | Leave out. No pool, the body is horizontal in water with no contacts, and buoyancy and drag aren't modelled. |
| other-sport-training | Leave out. Undefined movement; nothing to depict. |

## Coverage check

All 63 slugs in the group file, each in exactly one of 22 families.

| # | slug | Family |
|---|---|---|
| 1 | buffalo-bar-bench-press | Specialty-bar bench press |
| 2 | cambered-bar-bench-press | Specialty-bar bench press |
| 3 | swiss-bar-bench-press | Specialty-bar bench press |
| 4 | half-board-press | Board press |
| 5 | one-board-press | Board press |
| 6 | two-board-press | Board press |
| 7 | three-board-press | Board press |
| 8 | four-board-press | Board press |
| 9 | buffalo-bar-squat | Specialty-bar back squat |
| 10 | cambered-bar-squat | Specialty-bar back squat |
| 11 | marrs-bar-squat | Specialty-bar back squat |
| 12 | cambered-bar-good-morning | Specialty-bar good morning |
| 13 | marrs-bar-good-morning | Specialty-bar good morning |
| 14 | ukranian-deadlift | T-bell (Ukrainian) deadlift |
| 15 | cambered-bar-seal-row | Cambered-bar seal row |
| 16 | strict-log-press | Strict log press |
| 17 | wrist-roller-wrist-curl-with-arms-directed-down | Wrist roller |
| 18 | wrist-roller-wrist-curl-with-arms-raised | Wrist roller |
| 19 | wrist-roller-wrist-curl-with-bent-elbows | Wrist roller |
| 20 | wrist-roller-wrist-extension-with-arms-directed-down | Wrist roller |
| 21 | wrist-roller-wrist-extension-with-arms-raised | Wrist roller |
| 22 | wrist-roller-wrist-extension-with-bent-elbows | Wrist roller |
| 23 | bodyweight-ring-dip | Ring dips |
| 24 | pause-ring-dip | Ring dips |
| 25 | weighted-ring-dip | Ring dips |
| 26 | ring-pull-up | Ring vertical pull |
| 27 | ring-chin-up | Ring vertical pull |
| 28 | inverted-ring-row | Inverted rows on straps or a bar |
| 29 | suspension-trainer-inverted-row | Inverted rows on straps or a bar |
| 30 | weighted-inverted-row | Inverted rows on straps or a bar |
| 31 | ring-fly | Ring fly |
| 32 | bosu-ball-push-up | Push-up variants |
| 33 | neutral-grip-deficit-push-up | Push-up variants |
| 34 | slider-leg-curl | Slider leg curl |
| 35 | single-leg-slider-leg-curl | Slider leg curl |
| 36 | ankle-weight-hip-flexion-straight-leg-raise | Ankle-weight straight-leg raise |
| 37 | weighted-bicycle-crunch | Weighted bicycle crunch |
| 38 | weight-vest-squat | Weighted-vest squat |
| 39 | weight-vest-forward-lunge | Weighted-vest lunges and split squat |
| 40 | weight-vest-reverse-lunge | Weighted-vest lunges and split squat |
| 41 | weight-vest-walking-lunge | Weighted-vest lunges and split squat |
| 42 | weight-vest-bulgarian-split-squat | Weighted-vest lunges and split squat |
| 43 | bent-arm-sled-push | Sled push and drag |
| 44 | straight-arm-sled-push | Sled push and drag |
| 45 | backward-sled-drag-with-handles | Sled push and drag |
| 46 | backward-sled-drag-with-belt | Sled push and drag |
| 47 | farmers-handles-farmers-carry | Loaded carries |
| 48 | yoke-walk | Loaded carries |
| 49 | battle-rope-alternating-wave | Battle-rope waves |
| 50 | battle-rope-double-arm-wave | Battle-rope waves |
| 51 | air-biking | Cardio and sport |
| 52 | cycling | Cardio and sport |
| 53 | elliptical-training | Cardio and sport |
| 54 | jacobs-ladder-training | Cardio and sport |
| 55 | jump-rope | Cardio and sport |
| 56 | other-sport-training | Cardio and sport |
| 57 | rowing | Cardio and sport |
| 58 | running | Cardio and sport |
| 59 | skierg-training | Cardio and sport |
| 60 | stair-climbing | Cardio and sport |
| 61 | swimming | Cardio and sport |
| 62 | versaclimber-training | Cardio and sport |
| 63 | walking | Cardio and sport |

Per family: Specialty-bar bench press 3; Board press 5; Specialty-bar back squat 3; Specialty-bar good morning 2; T-bell (Ukrainian) deadlift 1; Cambered-bar seal row 1; Strict log press 1; Wrist roller 6; Ring dips 3; Ring vertical pull 2; Inverted rows on straps or a bar 3; Ring fly 1; Push-up variants 2; Slider leg curl 2; Ankle-weight straight-leg raise 1; Weighted bicycle crunch 1; Weighted-vest squat 1; Weighted-vest lunges and split squat 4; Sled push and drag 4; Loaded carries 2; Battle-rope waves 2; Cardio and sport 13. Total 63.
