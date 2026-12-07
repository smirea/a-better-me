# Free barbell: deadlifts and hinges, Olympic lift variations, Jefferson curls, glute bridges

41 exercises on one free Olympic barbell (`prop-barbell` + `platesFor` plates), sorted into 9 families: conventional floor and block pulls (10), sumo floor and block pulls (6), the behind-the-back deadlift (1), Romanian and stiff-leg hinges (8), Jefferson curls (3), floor glute bridges (2), high pulls (4), cleans and snatches (6) and the split jerk (1). The nearest shipped spec for 30 of them is `src/exercises/barbell-romanian-deadlift.ts`; nothing in the library yet starts a bar on the floor, carries it to a front rack or overhead, or lies under it. No canonical machine is missing (the group file lists `missing: []`): deadlift blocks are the `aerobic-step` cluster, and a plate under the feet or under the bar's plates is a `prop-plate-20`/`-25` lying flat. What is hard: (1) **floor starts reach the rig's limits.** With the 1.78 m figure's 0.683 m shoulder-to-grip reach, a bar at 0.225 m over the midfoot needs about 125–130° of hip flexion against `hip.flex`'s 125° stop, and the deficit, snatch-grip and stiff-leg starts need more (or the spinal rounding the stiff-leg catalog text allows); (2) **the bar resting on the floor or blocks** at the dead stop has no support in the load model, so the hands keep carrying the full weight there; (3) **the Olympic lifts are ballistic, multi-stage and move the feet**: they need `waypoints` (built but used by no spec yet), phase-dependent foot contacts (heels up at the extension, feet re-planted in the split jerk) and a turnover from a hanging grip to a front rack or overhead with the grasp held throughout; (4) **reset deadlifts release the bar**, and a grasp cannot be released; (5) **iron plates under 20 kg are smaller than 450 mm**, so any floor lift below 60 kg total starts the bar lower than the catalog's 23 cm (no bumper plates).

All rig numbers below were computed on the engine's body (`src/body.ts`, 1.78 m, 80 kg): hip joints ±0.088 m at 0.9475 m standing, knee joint 0.511 m, ankle joint 0.074 m, shoulder joints ±0.19 m at about 1.437 m, shoulder joint to `grip` anchor 0.683 m (upper arm 0.331 + forearm 0.26 + grip offset 0.092), hip joint to shoulder joint about 0.49 m, standing grip height with straight arms about 0.75–0.77 m, mid-shin 0.29 m. Plates: 20 and 25 kg are 0.225 m in radius (bar centre 0.225 m off the floor), 15 kg 0.20 m, 10 kg 0.16 m (`src/equipment.ts` `PLATES`). Shaft between collars ±0.655 m. Numbers marked **rig** are geometry on this figure, not from a source; numbers marked **unsourced** are coaching convention I could not tie to a citation.

## Sources

Web access: search only (no page fetch), so every figure below is from a search abstract or snippet; where a full text holds the number I needed and I could not read it, I say so.

- **[Escamilla 2000]** Escamilla RF, Francisco AC, Fleisig GS, et al. A three-dimensional biomechanical analysis of sumo and conventional style deadlifts. *Med Sci Sports Exerc* 32(7):1265–75. https://pubmed.ncbi.nlm.nih.gov/10912892/ — 12 sumo and 12 conventional competition lifters. Stance 70 ± 11 cm (sumo) vs 32 ± 8 cm, feet turned out 42 ± 8° vs 14 ± 6°; sumo trunk and thighs 5–10° more vertical at lift-off; at knee passing the sumo thigh is 11–16° more horizontal and the conventional knees and hips extend about 12° more. Hip moments alike, ankle and knee moments differ.
- **[Escamilla 2002]** Escamilla RF, Francisco AC, Kayes AV, Speer KP, Moorman CT. An electromyographic analysis of sumo and conventional style deadlifts. *Med Sci Sports Exerc* 34(4):682–8. https://pubmed.ncbi.nlm.nih.gov/11932579/ — 13 football players: vastus medialis, vastus lateralis and tibialis anterior higher in the sumo, medial gastrocnemius higher in the conventional.
- **[Frontiers 2025]** Biomechanical analysis of conventional and sumo deadlift. *Front Bioeng Biotechnol* (2025) 13:1597209. https://www.frontiersin.org/journals/bioengineering-and-biotechnology/articles/10.3389/fbioe.2025.1597209/full (PMC12148905) — 30 trained men at 85% 1RM: the conventional pull had more hip flexion and ankle dorsiflexion, higher hip extension moments, and more biceps femoris activity in both phases; the sumo had larger frontal and transverse hip and knee moments. Joint-angle table not read.
- **[Lee 2018]** Lee S, et al. Comparison of conventional and Romanian deadlifts: EMG, kinetics and kinematics. *J Exerc Sci Fit* (2018). https://pmc.ncbi.nlm.nih.gov/articles/PMC6323186/ — conventional deadlift knee flexion 85° against 34° in the RDL; RDL hip flexion 80 ± 16°. Gluteus maximus and rectus femoris EMG greater in the conventional; biceps femoris alike. Already the basis of `docs/form/hinges.md`.
- **[Swinton 2011]** Swinton PA, Stewart A, Agouris I, Keogh JW, Lloyd R. A biomechanical analysis of straight and hexagonal barbell deadlifts using submaximal loads. *J Strength Cond Res* 25(7):2000–9. https://pubmed.ncbi.nlm.nih.gov/21659894/ — a bar centred on the body (hex bar) lowered peak lumbar, hip and ankle moments and raised the knee moment. Used here only as the direction of the behind-the-back deadlift's shift toward the quads.
- **[WKU block/deficit]** Floor, 4-inch block and 4-inch deficit deadlifts at 70% 1RM, joint kinematics and EMG. *Int J Exerc Sci Conf Proc* 14(4):68. https://digitalcommons.wku.edu/ijesab/vol14/iss4/68 — the one study that sets block, floor and deficit side by side; results not read (abstract only).
- **[Rogue DC]** Rogue DC Blocks product page and guide. https://www.roguefitness.com/dc-blocks and https://support.roguefitness.com/hc/en-us/articles/47614855416212-Product-Guide-DC-Blocks-The-Original — stackable deadlift blocks 19 × 15.5 × 2 in (0.483 × 0.394 × 0.051 m), 5 kg each; 12 blocks (two stacks of six, 0.305 m) put the bar at knee height for an average man. On the rig: 0.305 + 0.225 = 0.53 m against a 0.51 m knee joint, which agrees.
- **[Rogue pulling blocks]** Rogue Metal Pulling Blocks. https://roguefitness.com/rogue-metal-pulling-blocks — 12/14/16/18 in, footprint 38.5 × 26.5 in. Rogue Wood Jerk Blocks guide, https://support.roguefitness.com/hc/en-us/articles/47614573068436-Product-Guide-Rogue-Wood-Jerk-Blocks — 15, 12, 6 and 2.25 in blocks, also sold for block pulls.
- **[Kennedy 2022]** Electromyographic differences of the gluteus maximus, gluteus medius, biceps femoris and vastus lateralis between the barbell hip thrust and barbell glute bridge. https://pubmed.ncbi.nlm.nih.gov/35586943/ — the floor glute bridge drew greater upper and lower gluteus maximus peak and mean activity than the hip thrust; the hip thrust more vastus lateralis.
- **[Contreras 2015]** Contreras B, Vigotsky AD, Schoenfeld BJ, Beardsley C, Cronin J. A comparison of gluteus maximus, biceps femoris, and vastus lateralis EMG activity in the back squat and barbell hip thrust exercises. *J Appl Biomech* 31(6):452–8. https://pubmed.ncbi.nlm.nih.gov/26214739/ — barbell over the hip crease, hip-extension pattern; gluteus maximus leads.
- **[IJSPT Jefferson]** Surface EMG characterization of the Jefferson curl at a submaximal load matched to the Romanian deadlift: a cross-sectional study in resistance-trained adults. *Int J Sports Phys Ther*. https://ijspt.scholasticahq.com/article/172559-surface-emg-characterization-of-the-jefferson-curl-at-a-submaximal-load-matched-to-the-romanian-deadlift-a-cross-sectional-study-in-resistance-traine — the only EMG study of the exercise: erector spinae at an RPE-16 load against an RDL at the same absolute load. Results not read.
- **[Mo 2023]** Effects of loading positions on the activation of trunk and hip muscles during flywheel and dumbbell single-leg Romanian deadlift exercises. *Front Physiol* (2023) 14:1264604. https://www.frontiersin.org/articles/10.3389/fphys.2023.1264604/full — 12 trained men: superior gluteus maximus 105–169% MVIC, biceps femoris 70–122% MVIC; a load on the side opposite the stance leg raised gluteus medius and inferior gluteus maximus.
- **[McCurdy 2018]** McCurdy K, et al. Gluteus maximus and hamstring activation during selected weight-bearing resistance exercises. *J Strength Cond Res*. https://pubmed.ncbi.nlm.nih.gov/29076958/ — in the stiff-leg deadlift gluteus maximus 40.5% against hamstrings 29.9% MVIC (18 women).
- **[Vigotsky 2015]** Effects of load on good morning kinematics and EMG activity. *PeerJ* 3:e708. https://peerj.com/articles/708 — as in `hinges.md`: under heavier loads the knees bend more while hip and lumbar angles hold.
- **[NSCA Coach 2.1]** Clarifying weightlifting exercises and terminology. *NSCA Coach* 2.1. https://dxpprod.nsca.com/contentassets/3ced54a73f4d4f019cfd3c72b6bf683e/caoch2.1-clarifying_weightlifting_exercises_and_terminology.pdf — "hang" starts from the power position, mid-thigh or above the knee; "power" lifts are received with hips and knees unlocked and slightly flexed (above a parallel squat); a plain "clean" or "snatch" is received in a full front or overhead squat.
- **[NSCA power clean]** NSCA Kinetic Select: Power Clean, https://www.nsca.com/education/articles/kinetic-select/power-clean/ ; Power Clean From Hang, https://www.nsca.com/education/articles/kinetic-select/power-clean-from-hang ; Human Kinetics (NSCA) excerpt, https://us.humankinetics.com/blogs/excerpt/power-exercises-power-clean-and-hang-power-clean-variation — four phases (first pull, transition, second pull, catch); in the rack the upper arms come up parallel to the floor and the bar rests across the clavicles and anterior deltoids.
- **[NSCA power snatch]** NSCA Kinetic Select: Power Snatch. https://www.nsca.com/education/articles/kinetic-select/power-snatch — received in about a quarter squat with the elbows fully extended.
- **[Snatch barbell kinematics]** Linear kinematics of the barbell in snatch lifts (table). https://pmc.ncbi.nlm.nih.gov/articles/PMC3737845/ — bar about 0.50 m high at the end of the first pull and 0.89 m at the end of the second pull, peak 1.16–1.17 m (competitive lifters); the same paper's knee angle at the end of the first pull is about 147° included (33° of flexion) in men. Which lift the angle table covers was not visible.
- **[Kipp power clean]** Kipp K, Redden J, Sabick MB, Harris C. Kinematic and kinetic synergies of the lower extremities during the pull in Olympic weightlifting / power clean at 85% 1RM. https://works.bepress.com/michelle_sabick/27 — heavier lifts used less hip extension in the first pull and more knee extensor moment in the second.
- **[Suchomel 2014]** Suchomel TJ, DeWeese BH, Beckham GK, Serrano AJ, French SM. The hang high pull: a progressive exercise into weightlifting derivatives. *Strength Cond J* 36(6). https://dc.etsu.edu/etsu-works/15826 ; slides https://sprinz.aut.ac.nz/__data/assets/pdf_file/0020/230690/SPRINZ-Weightlifting-Derivatives_Technique-Variations-and-Practical-Application-Tim-Suchomel.pdf — start with the bar near the upper thigh and hip crease, torso upright, shoulders back, elbows rotated out and locked, wrists slightly flexed to keep the bar close.
- **[Everett, elbows]** Everett G. Elbows up & out: is it dead or just misunderstood? Catalyst Athletics. https://catalystathletics.com/article/2047/Elbows-Up-Out-Is-It-Dead-or-Just-Misunderstood/ — in the high pull the elbows end behind the bar, roughly level with the shoulders. Coaching, not research.
- **[Everett, split jerk]** The effects of knee position in the split jerk. https://catalystathletics.com/article/2050/The-Effects-of-Knee-Position-in-the-Split-Jerk/ — a stable split has the back knee behind the hips and the front shin near vertical. Coaching.
- **[Life 2024]** Lunge-style vs squat-style jerk kinematics. *Life* 14(9):1086. https://mdpi.com/2075-1729/14/9/1086 — the split (lunge) jerk shows a much larger sagittal stability angle at the end of the support phase (about 47° vs 14°).
- **[Snatch grip]** Catalyst Athletics, Find your snatch grip width, https://www.catalystathletics.com/video/1413/ ; Weightlifting.org, Hand spacing for the snatch, https://weightlifting.org/hand-spacing-for-the-snatch/ — standing with straight arms, the snatch grip puts the bar in the crease of the hips; fist-to-opposite-shoulder or elbow-to-elbow measures are only starting points.
- **[Schoenfeld 2015]** Effect of repetition duration during resistance training on muscle hypertrophy. *Sports Med* 45(4):577–85. https://pubmed.ncbi.nlm.nih.gov/25601394/ — 0.5–8 s reps alike; the basis of `hypertrophyTempo`.
- **[hinges.md]** `exercise-motion/docs/form/hinges.md` — the barbell RDL's measured window on this rig: hips 92–95°, torso 72–74°, bar 12–16 cm below the knee is where the hamstrings reach the model's passive end range; deeper raised `overstretch`.

## Equipment

**No canonical machine is missing.** Every exercise is `prop-barbell` loaded with `loadedBarbell("bar", kg)`. The catalog's support labels for this group are "Deadlift blocks | Bumper plates | Aerobic steps" (block pulls), "Weight plate(s) | Deadlift block" (the two deficits), and nothing for the rest; `docs/machine-catalog.md` folds deadlift blocks into `aerobic-step`. What each family needs from the library, and what it lacks:

### The bar and its plates

| Item | State in the library | What this group needs |
|---|---|---|
| `prop-barbell` | 20 kg, 2.2 m, shaft radius 14.5 mm, one `grip` handle along X, 1.31 m long (collars at ±0.655 m) | Grips from ±0.19 m (sumo, shoulder width inside the knees) to ±0.55 m (snatch grip). Fits. |
| Plates (`platesFor`) | Iron sizes: 25/20 kg r 0.225 m, 15 kg r 0.20, 10 kg r 0.16, 5 kg r 0.115 | Every floor start assumes "full-diameter plates (20 kg or bumper)" so the bar's centre sits at 0.225 m (catalog: "about 9in (23cm)"). **Any floor lift below 60 kg total starts lower** (50 kg loads 20 + 15 + 15 → bar at 0.20 m, a 2.5 cm deficit). Keep every floor-start default at ≥ 60 kg, or add a `bumper` option to `loadedBar` (every plate 0.225 m radius; real bumpers are 450 mm across at every weight, 1–3.5 in thick per the catalog). The Olympic lifts are the only ones where a light floor load is natural; their defaults below are ≥ 60 kg for that reason. |
| Plate lying flat as a platform | `prop-plate-20` (r 0.225, 0.038 m thick) and `prop-plate-25` (0.045 m) exist as GLBs with no colliders | Deficit stand (feet on it), and stacked under the bar's plates for the low block pulls. Needs a static prop turned 90° about Z (disc axis vertical) and a collider for the feet (`required` with `surfaceY` = its top). See gaps. |

### Deadlift blocks: what the catalog asks for and what to draw it with

Bar centre heights are **rig** values (bar centre = 0.225 m + block height with 20/25 kg plates).

| Exercise | Catalog height | Bar centre target on the rig | Build it today from | Bar centre then |
|---|---|---|---|---|
| `sumo-low-block-pull` | "about 1-2in (2.5-5cm)" | 0.25–0.28 m | one `prop-plate-20` flat under each bar plate | 0.263 m |
| `conventional-low-block-pull` | "near the middle of your shins … no greater than a few inches" | 0.29–0.31 m (mid-shin 0.29) | two flat `prop-plate-20` per side | 0.301 m |
| `sumo-below-the-knee-block-pull` | "below the knee and at least mid-shin"; "approximately 4in (10cm) deadlift blocks, aerobic steps without risers" | 0.33–0.40 m | one `aerobic-step` per side | 0.375 m |
| `conventional-below-the-knee-block-pull` | "close to slightly below your knees"; "6-8in (15-20cm) blocks" | 0.42–0.47 m (knee joint 0.51) | one `aerobic-step` + two flat 20 kg plates per side | 0.451 m |
| `above-the-knee-block-pull` | "slightly above your knees … the bar is touching your lower thighs"; "10in (25cm) blocks" | 0.54–0.58 m (kneecap top about 0.55, **rig**) | two stacked `aerobic-step`s + one flat 25 kg plate per side | 0.570 m |

- **Placement:** each stack centred under one set of plates: plates' centre at x = ±(0.655 + 0.02 + half the plate stack), about ±0.70 m for 100–140 kg; turn each `aerobic-step` (0.92 × 0.15 × 0.38 m) 90° (`yawDeg: 90`) so its long side runs front to back under the plate and its 0.38 m width spans x ≈ 0.51–0.89, clear of a sumo lifter's toes (≤ 0.60 m out). The bar at rest sits over the midfoot, so the stack is centred at the bar's z.
- **Recommended instead (one new prop, optional):** a stackable pulling block `prop-pull-block`, 0.483 × 0.394 × 0.051 m (Rogue DC block), stacked n high per side: n = 1 (sumo low, 0.276), 2 (conventional low, 0.327 — or 1 + a plate), 3 (sumo below-knee, 0.378), 4 (conventional below-knee, 0.429), 6 (above-knee, 0.53; 7 gives 0.582). [Rogue DC] says 12 blocks in two stacks of six bring the bar to the knee for an average man, which matches the rig. This replaces the step-plus-plate stacks with one honest object and also serves both deficits (one block under the feet is a 5 cm deficit).
- **Open question:** whether `composeExercise` accepts the same canonical machine twice (two or four `aerobic-step` instances at different `pos`). Every shipped spec composes one instance per id; if it can't, the block pulls need the new prop.

### Deficit platforms

- `deficit-conventional-deadlift` and `barbell-deficit-romanian-deadlift`: catalog "a large diameter (e.g., 45lb (20kg)) cast iron weight plate with the flat surface facing up … near 1.5in (3.8cm) thick", deficits "under 4in (10cm)" to start. The reference photos show one plate under both feet with a narrow stance. **Rig:** a 0.45 m disc takes both feet only with the heels at about ±0.09 m (foot corners reach 0.19 m from the centre); at the catalog's hip width (heels ±0.12–0.14) the corners overhang it, and the catalog's fix is "two plates directly next to each other" (centres ±0.225, so heels about ±0.20). Recommend the single plate and heels ±0.09–0.10, toes 5–10° out, as photographed; top of the plate at y = 0.038 (`required` soles at `surfaceY: 0.038`, `plantBothFeet` raised by 0.038).
- Real 20 kg iron plates are 450 mm across and 30–40 mm thick, so the existing `prop-plate-20` is the right object.

### Gaps (equipment and engine) for this group

1. **A plate or block as a standing or resting surface.** Plates have `colliders: []`; a flat plate needs a collider and a contact surface so `required` contacts and the GLB contact check hold the soles to its top, not just `surfaceY`. Same for plates stacked under the bar's plates (no body contact there, so only a visual and prop-on-prop overlap issue).
2. **A bar resting on the floor or blocks.** At the dead stop the bar sits on its plates; the load model has no "prop rests on a surface" support, so the hands still carry the full weight in the floor frames (and the pre-tensioned lift-off frame is correct, the 0.5–1.5 s hold on the floor is not). Recommended: a support entry that hands a prop's load to the floor while its lowest point is within a few mm of a surface, fading over 2–3 frames as it lifts. Until then, keep the floor hold short (≤ 1 s) so the muscles' plateau there is brief.
3. **Releasing a grasp.** Reset deadlifts stand up without the bar between reps; grasps are fixed for the whole rep. Depict as a long dead stop instead (see the families).
4. **Phase-dependent foot contacts.** The Olympic lifts rise onto the balls of the feet at the extension and the split jerk steps both feet. `required` contacts and `plantBothFeet` hold every frame. Heel rise is workable today (require only `forefoot`/`toe` and plant the heels with per-waypoint goals); stepping is not.
5. **Waypoints with `effort: true`.** `src/exercise.ts` solves each waypoint with `solveKey` (effort-posed) but the frames between with the spec's `goals` only; no shipped spec uses `waypoints`, so the pause pulls and every Olympic lift would be the first. Expect to tune.
6. **Ballistic loads.** The muscle solve is quasi-static with accelerations low-passed near 1 Hz; the 1.5–2 m/s bar of a clean or snatch and the impulse of the catch cannot read true. A slowed Olympic lift loads the back and hamstrings longer than the real one.
7. **Hip flexion stop at 125°.** The conventional, deficit and snatch-grip floor starts need about 125–135° on this figure (see each family). Packing the shoulders down (`clavicle.elev` −10 to −5) and 10–15° of hip abduction and outward rotation buy a few degrees; a deficit does not fit without lumbar flexion or a higher hip limit.

### Existing equipment states

- No family needs a rack, bench or pulley. All are on the open floor: camera hints only need to keep the near plate from covering the hands (the RDL's front three-quarter view, azimuth −55°, is the template).

## Families

Shared conventions for every standing family below: the figure faces +Z, the bar runs along X, `loadedBarbell("bar", kg)` carried by `carryProp` from two `graspProp` grasps on `propHandles("prop-barbell").grip`, held with `holdGrasp(..., { at: ±GRIP, style: "overhand" })` (palms facing back, `forearm.pron` ≈ 80). Loads: `{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }`; support `standing` with `bars: [["grip_L", "grip_R"]]` and the thigh `leans` at the top (`within` 0.16 as the RDL, verify per grip). "Torso" = `torsoAngle` (hip-joint-to-shoulder-joint line forward of vertical, `_smith.ts`). Elbows held at 3–8° every frame, as the RDL, so they never sit on the stop. Soles planted with all four sole anchors in `required` unless a family says otherwise. Phase labels for floor pulls: `["Lift", "Lockout", "Lower", "Floor"]`.

### Family: Conventional floor and block pulls (10 exercises; nearest builder or spec: `barbell-romanian-deadlift.ts` for the bar, grasps, loads, leans and checks; none starts on the floor)

**Movement.** Hip-width stance, bar over the midfoot, double-overhand grip just outside the legs. Start (start key) = the bar resting on the floor or blocks, shins against it, hips above the knees and below the shoulders, shoulders over or just ahead of the bar, back flat, shoulders packed down. Lift: legs push first with the torso angle held until the bar passes mid-shin (catalog: "your torso should remain in a similar position when initiating the pull rather than inclining further toward horizontal"), then the hips drive forward to lockout (end key): standing tall, shoulders, hips and midfoot stacked, glutes squeezed, no lean back. The bar travels straight up over the midfoot, within about 1–2 cm of the shins and then the thighs. Lowering reverses it: hips back with shins vertical until the bar clears the knees, then knees forward to set the plates down. A dead stop on the floor ("for a moment … no momentum transferred between reps").

Start (floor, bar centre 0.225 m) on the rig: with the bar over the midfoot (z ≈ ankle + 0.075 m) and touching the shins, the shin can lean only about 5° forward; arms hang straight down from shoulders over the bar.

| Joint / measure | Start, floor (rig) | End, lockout | Source |
|---|---|---|---|
| `knee.flex` | 65–85 (rig solves ~70) | 3–8 | Lee 2018 (85° conventional knee range); rig |
| `hip.flex` | 120–125 (rig needs ~125–130 with a neutral spine: **at the stop**) | 0–8 | rig; Frontiers 2025 (conventional = more hip flexion than sumo) |
| torso | 55–65° (rig ~64°) | 0–5 | rig; Escamilla 2000 (sumo 5–10° more upright) |
| `ankle.dorsi` | 5–10 (shin ~5° forward) | 0–4 | rig |
| `hip.abd` / `hip.rot` | 8–14 / 8–15 (toes 10–15° out, knees in line with toes) | 4–6 / 6–10 | Escamilla 2000 (14 ± 6° toe-out) |
| `lumbar.flex` / `thoracic.flex` | −4…+4 / −4…+4 (flat back held) | −4…0 / −4…0 | catalog |
| `clavicle.elev` | −10…−4 (packed) | −8…0 | catalog ("shoulders packed down") |
| `shoulder.elev` / `shoulder.plane` / `shoulder.twist` | 55–70 / 80–90 / 5–15 (arm vertical with trunk at 60°) | 10–18 / 70–80 / 5–15 | rig (RDL top hint 16/75/10) |
| `elbow.flex` | 3–8 | 3–8 | catalog ("elbows fully straightened") |
| `forearm.pron` / `wrist.flex` | 80 / −5…+5 | 80 / 0 | RDL spec |
| `neck.flex` | 0–15 (eyes a little ahead on the floor) | 0 | catalog ("neck near a neutral position") |
| Bar centre height | 0.225 m (floor); blocks: see the table above | 0.75–0.78 m (against the thighs) | rig |
| Grip (half width) | 0.22–0.25 m (hands just outside the shins; shoulder joints ±0.19) | same | catalog ("approximately shoulder-width"), rig (shin outer surface ≈ ±0.18 at the bar) |
| Stance (heel centres) | ±0.11–0.14 m (hips ±0.088; ankle-to-ankle 32 ± 8 cm in Escamilla 2000) | same | catalog, Escamilla 2000 |

Block-start keys (rig, to seed the solve): low block (bar 0.30): knee 50–60, hip 110–118, torso 58–62. Below-knee (bar 0.45): knee 20–30, hip 90–100, torso 55–60, shins vertical. Above-knee (bar 0.57): knee 10–20, hip 70–80, torso 45–50, shins vertical, bar against the lower thighs. Snatch grip (hands ±0.50–0.55): the wide grip shortens the reach by about 0.08 m (0.683·(1 − cos 29°)), so the start needs about 10° more knee and 5° more hip than the conventional pull: knee 80–95, hip 125–130 (past the stop: see engine notes). Deficit (feet 0.038 m up): about 6–8° more hip and knee than the floor start: past the stop.

**Engine notes.**
- `support: { kind: "standing", bars: [["grip_L","grip_R"]], leans: SIDES.map(side => ({ anchor: `grip_${side}`, on: `hip_${side}`, within: 0.16 })) }`. Required: the eight sole anchors at `surfaceY: 0` (deficit: 0.038).
- Keys: start = bar on its support (`within(barCentre.y, h, h + 0.004)` with h = 0.225 + block), end = lockout (`stack` hip ≤ 3 cm off the shoulder-to-midfoot line, shoulders ≤ 1 cm behind the hips, as the RDL's start key). `progress` = bar centre height. `effort: true`.
- Goals every frame: bar over the midfoot (`|barCentre.z − midfoot.z|` ≤ 0.03); bar-to-leg gap 0.002–0.025 m (the RDL's `barGap`, but the floor start needs the gap measured to the shin's capsule, which narrows toward the ankle); `angleWithin` elbows 3–8; clavicle elevation −10…0; `lockAngle` lumbar/thoracic at −2 (weight ~22/20 as the RDL), neck 0–10; `mirrored(body, 40)`.
- "Torso stays in a similar position" until mid-shin: either `steady` on the torso angle for the first third of the lift (not expressible: `steady` holds over the whole rep) or a goal tying the torso angle to the bar height (`within(torso − torsoAt(barY), −5, 5)` while bar < 0.32 m). Recommend the second; it is what keeps least effort from shooting the hips up, which is cheaper for the knees.
- **Hip stop.** Seed the floor key with `clavicle.elev` −8, `hip.abd` 12, `hip.rot` 12, `lumbar.flex` +2 and check `--explain` for hip at its limit. If the hip pins at 125°: allow `lumbar.flex` up to +6 at the start only (the catalog's "keep your lower back flat" check allows a change ≤ 8°), or raise the hip limit to 130 (anatomical passive hip flexion with the knee bent is 120–135°), rather than lifting the bar off its plates.
- **Deficit and snatch-grip starts** are worse (about 130–135° on this rig). Recommend implementing `deficit-conventional-deadlift`, `snatch-grip-deadlift` and `pause-snatch-grip-deadlift` only after the floor conventional pull is green, and treat a pinned hip as an engine finding, not something to hide by shrinking the deficit.
- Tempo (start key = floor): `{ lower: 1.5, bottom: 0.4, raise: 2.0, top: 0.8 }` (`lower` is start→end, i.e. the lift; `top` is the hold on the floor). `checkControlledLowering(cue, "toEnd")`.
- **Pause variants are three-stage reps** → `waypoints`: W0 floor (hold 0.8), W1 bar at mid-shin 0.29 m (duration 0.9 s, hold 1.5 s; "pause … (e.g., 1-2 seconds)"), W2 lockout (duration 1.1 s, hold 0.4), and the cycle back to W0 (duration 2.0 s). W1's key goal: bar centre 0.28–0.31 m and torso within 5° of W0's.
- **Reset variant**: the catalog's "release the bar and stand upright to reset between reps" can't be drawn (no grasp release). Depict as the conventional rep with a 1.5 s floor hold and note the conflict in the spec's comment.
- **Touch-and-go**: floor hold 0.0–0.1 s; the lowering stays controlled (2.0 s); `top` (floor) hold → 0.05, `bottom` (lockout) 0.6 ("breathe in the fully upright position").
- **Block pulls**: same builder with the support height; block geometry from the Equipment table; the rep starts from the blocks (dead stop on the blocks).
- Camera: front three-quarter, azimuth −50 to −60, elevation 10 (the RDL's), zoom 1.0; for block pulls raise `target` 0.1 m.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Stance | "approximately hip-width stance": heel centres ±0.10–0.15 m; toes 0–20° out | catalog; Escamilla 2000 (32 ± 8 cm, 14 ± 6°) |
| Bar over midfoot | "the middle of your feet under the bar": bar centre within 3 cm (z) of `midfoot` at the start and every frame | catalog |
| Bar near shins | "situates the bar about one inch (2.5cm) away from the shins" standing; at the floor key the shaft is 0–1.5 cm off the shin surface; "the bar close to your legs" every frame ≤ 2.5 cm | catalog |
| Grip | "approximately shoulder-width overhand grip": half width 0.21–0.26 m; "arms … approximately 90-degree angles with the bar": arm-to-bar 80–100° | catalog (pause/T&G/deficit text) |
| Elbows | "elbows fully straightened": ≤ 12° every frame | catalog |
| Shoulders | "shoulders packed down (opposite to if you shrugged your shoulders up)": `clavicle.elev` ≤ 0 every frame | catalog |
| Hips vs knees at the start | "More motion should come from hinging at your hips than bending your knees": hip.flex > knee.flex at the start | catalog |
| Torso held off the floor | "torso should remain in a similar position when initiating the pull": torso angle at the frame the bar passes mid-shin (0.29 m) within 6° of the start (floor starts only) | catalog |
| Back | "Keep your lower back flat and chest up": `checkFlatBack` (≤ 8° change) | catalog |
| Neck | "keep your neck near a neutral position": `checkNeutralNeck` | catalog |
| Lockout | "draw a straight line from your legs through your hips to your shoulders": hip ≤ 5 cm off the shoulder-to-midfoot line, shoulders ≤ 1 cm behind the hips (the RDL's `stacked-top`) | catalog |
| No lean back | "avoid leaning your torso back through excessive lower back arching": `lumbar.flex` ≥ −8 at lockout | catalog |
| Lowering knees | "keeping your shins vertical … until the bar has cleared your knees": shin ≤ 8° off vertical while the bar is above the knee joint on the way down | catalog |
| Dead stop | "Allow the weight to come to a dead stop on the ground for a moment": floor hold 0.5–1.2 s, bar still (≤ 2 mm) during it | catalog |
| Soles | "start pressing the middle of your feet into the ground": soles ≤ 12 mm off their surface every frame | catalog |
| Pause (pause variants) | "pause in that position for a brief period of time (e.g., 1-2 seconds)" with the bar "near the middle of your shins": hold 1.0–2.0 s, bar 0.27–0.32 m, bar travel ≤ 1 cm during the hold | catalog |
| Touch-and-go | "Immediately after the plates touch the ground … fluidly initiate your next rep": floor hold ≤ 0.15 s, lowering ≥ 1.5 s ("in a controlled manner") | catalog |
| Block height | low: bar "near the middle of your shins"; below-knee: "close to slightly below your knees"; above-knee: "slightly above your knees", bar "touching your lower thighs" at setup: bar centre vs knee joint at the start: low −0.24…−0.19 m, below-knee −0.09…−0.03 m, above-knee +0.03…+0.07 m | catalog |
| Block pull hip drive | below-knee: "Immediately after the bar begins lifting up, focus on thrusting your hips forward": knee extension ≤ 15° of the rep's hip extension span | catalog |
| Snatch grip | "A true snatch grip results in the bar being level with the crease of your hip when holding the bar in a fully upright position", approximated by "each arm forms close to a 45-degree angle with your torso": half width 0.50–0.56 m (arms 26–33° off the trunk on this rig) | catalog; rig (see conflict) |
| Deficit | "a low deficit height (under 4in (10cm))", "soles of your feet should be fully in contact with the plate": platform 0.038 m, all sole anchors on it | catalog |

**Muscles.** Catalog primary: hamstrings, glutes, adductors (adductor magnus); secondary forearms, lower back, quads, upper back (the above-knee block pull lists glutes, lower back, upper traps, upper back, forearms as secondary and no primary group, with gluteus maximus named; the below-knee block pull drops quads). Measured: in the conventional deadlift gluteus maximus and rectus femoris read higher than in the RDL with biceps femoris alike (Lee 2018); biceps femoris higher than in the sumo (Frontiers 2025); vastus medialis/lateralis lower and medial gastrocnemius higher than in the sumo (Escamilla 2002). Expected model ranking: glutes and adductor magnus lead, hamstrings and erectors clearly work (erectors isometric), quads work early in the floor pull and fade above the knee, upper traps and forearms hold the bar. In the block pulls the quads should fall off with height (above-knee: near idle).

**Clipping and realism risks.**
- Bar against the shins at the floor and over the kneecaps: the shaft passes 0–1.5 cm from the shin and must not enter the patella's bulge (kneeFront anchor sits 6 cm in front of the knee joint). Real lifters let the knees drift back as the bar rises; least effort may keep them forward and drive the bar around them (bar drifting forward breaks "over the midfoot").
- Hands and forearms against the outside of the knees at the floor (grip ±0.22–0.25 vs knee outer surface ±0.18–0.21 with 10° of hip abduction). Keep the knees in line with the toes and the grip at ≥ 0.23.
- Plates against the floor: the plate rim must touch, not sink (bar centre ≥ 0.225); with blocks, plates must sit on the stack's top face, not intersect it.
- Snatch grip: hands near the collars (±0.55 + 0.045 half hand < 0.655): fine; forearms close to the thighs at lockout pass outside the hips.
- Lockout: bar rests on the thighs (the `leans`), not floating in front of them; shoulders not behind the hips.

**Variants.**

| Slug | What differs from the base (exact settings) | Default load (80 kg trained, ~10 reps) | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| `conventional-deadlift` | Base. Floor, grip ±0.23, heels ±0.12, toes 12° out | 120 kg total | Lift 1.5 s, lockout 0.4, lower 2.0, floor dead stop 0.8 | — | Hip at the 125° stop on this rig (engine note) |
| `pause-conventional-deadlift` | Base + W1 pause at mid-shin (bar 0.28–0.31 m) | 100 kg total | W0 hold 0.8 → 0.9 s → W1 hold 1.5 → 1.1 s → lockout 0.4 → 2.0 s down | — | Needs `waypoints` (first spec to use them) |
| `reset-conventional-deadlift` | Base, floor hold 1.5 s | 115 kg total | Floor hold 1.5 | — | Catalog releases the bar and stands up between reps; grasps can't release. Depicted as a long dead stop |
| `touch-and-go-conventional-deadlift` | Base, no dead stop | 110 kg total | Lift 1.5, lockout 0.6, lower 2.0, floor 0.05 | — | Muscle model will not show the rebound; fine |
| `deficit-conventional-deadlift` | Feet on one flat `prop-plate-20` (top 0.038 m), heels ±0.09–0.10, plate centred at midfoot | 100 kg total | As base | — | Start needs ~130–135° hip on the rig. Catalog stance "approximately hip-width" vs a 0.45 m plate: narrow stance (as photographed) or two plates side by side (heels ±0.20) |
| `conventional-low-block-pull` | Plates rest on two flat 20 kg plates per side (bar 0.301 m, mid-shin) | 125 kg total | As base, dead stop on the blocks | — | No 2–3 in block in the library (plates or new `prop-pull-block`) |
| `conventional-below-the-knee-block-pull` | Bar 0.42–0.47 m (step + two plates per side = 0.451) | 130 kg total | As base; lift 1.2 s | — | Multi-instance `aerobic-step` (open question) |
| `above-the-knee-block-pull` | Bar 0.54–0.58 m (two steps + one 25 kg plate = 0.570); shins vertical; knees 10–20 at the start | 140 kg total | Lift 1.0 s, lockout 0.4, lower 1.5, rest on blocks 0.8 | — | Group file says support "Bumper plates" (catalog also lists blocks and steps); catalog names no primary group |
| `snatch-grip-deadlift` | Grip ±0.52 (±0.50–0.56), stance heels ±0.13–0.15, start knee 80–95 | 100 kg total | As base | — | Catalog's "45-degree angle with your torso" on this rig puts the hands at ±0.66 (on the collars); the hip-crease definition puts them at ±0.60. Use ±0.52 and check width, not the 45°. Start hip past 125° |
| `pause-snatch-grip-deadlift` | Snatch grip + W1 pause at mid-shin | 90 kg total | As `pause-conventional-deadlift` | — | As above |

### Family: Sumo floor and block pulls (6 exercises; nearest builder or spec: the conventional pull builder above with a `stance: "sumo"` option; `barbell-back-squat.ts` for wide-stance hip abduction and rotation hints)

**Movement.** Wide stance "clearly outside shoulder width" with the feet "closer together than the plates", toes 30–45° out, knees pushed out over the heels, shins near vertical, the bar directly in front of the shins over the midfoot. Grip shoulder width, arms hanging straight down inside the knees. Start = bar on the floor or blocks, hips higher than the knees, shoulders stacked over the bar, torso more upright than the conventional pull. Lift: push the floor away with the knees driven out, hips and chest rising together; "after the bar reaches near your knees, focus on thrusting your hips forward" to lockout. Lowering: hips back, knees out, shins vertical, then knees and hips bend to set the bar down. Dead stop between reps (except touch-and-go).

| Joint / measure | Start, floor (rig) | End, lockout | Source |
|---|---|---|---|
| Stance (ankle centres) | ±0.33–0.37 m (70 ± 11 cm ankle to ankle) | same | Escamilla 2000; catalog |
| Toe-out | 35–45° (`hip.rot` outward as `barbell-back-squat.ts`'s positive values) | same | Escamilla 2000 (42 ± 8°); catalog (30–45°) |
| `knee.flex` | 80–95 (rig) | 3–8 | rig |
| `hip.flex` | 95–110 | 0–8 | rig |
| `hip.abd` | 30–40 | 14–18 (legs spread) | rig |
| `hip.rot` | 25–40 out | 25–35 out | rig, toe-out |
| torso | 40–55° (5–10° more upright than conventional) | 0–5 | Escamilla 2000 |
| `ankle.dorsi` | 0–8 (shins vertical) | 0–4 | catalog ("keep your shins vertical") |
| Knee over heel | knee joint within ±4 cm (x) of the heel line at the start | — | catalog |
| Hips vs knees | hip joints 3–10 cm above the knee joints at the start | — | catalog ("hips to be higher than your knees") |
| Shoulders vs bar | shoulder joint z within ±4 cm of the bar | — | catalog ("shoulders … stacked vertically above the bar") |
| Grip (half) | 0.19–0.23 m, arms vertical, inside the knees (knee inner surface ≈ ±0.29 m at the start) | same | catalog |
| Bar centre | 0.225 m (floor); blocks per Equipment | about 0.71–0.74 m (spread legs lower the hips by ~4 cm, **rig**) | rig |
| Spine, neck, clavicle | as the conventional family | as conventional | catalog |

**Engine notes.** As the conventional family, plus:
- Feet: `plantBothFeet(body, STANCE_X ≈ 0.35, HEEL_Z, toeOut ≈ 0.70 rad (40°), …)`; `within` goals holding each knee joint over its heel in x (±0.04) and each shin within 8° of vertical every frame (sagittal and frontal).
- Knees out without valgus: `kneeOffFootLine` (as `_squat.ts`) within ±2.5 cm every frame.
- Hip abduction near 35–40° at the floor and the outward rotation that comes with it are close to `hip.abd` 45 and `hip.rot` 45 limits; seed from the back squat's end hints (`hip.abd` 28, `hip.rot` 20) and widen.
- The arms hang between the thighs: add `keepApart` for upper arm/forearm vs thigh capsules (the inner thigh passes within 5–8 cm of the forearms at the start).
- The bar at lift-off sits in front of the shins rather than against them only when the feet are turned out: measure the bar gap to the shin capsules, as the conventional builder does.
- Pause sumo: W1 is "just after the plates lift off the floor": bar 0.24–0.27 m (1.5–4.5 cm up), hold 1.0–2.0 s.
- Camera: front three-quarter, azimuth −35 to −45, elevation 12 (the wide knees and the arms inside them read from the front).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Stance width | "a wide stance that is clearly outside shoulder width"; "wider apart than your shoulders but closer together than the plates": ankle centres beyond ±0.24 m and toes inside ±0.60 m | catalog |
| Toe flare | "toes pointing about 30-45 degrees out": foot axis 30–45° off +Z | catalog; Escamilla 2000 |
| Knees over heels | "push your knees far enough out to the sides that they are vertically stacked over your heels": knee joint x within 4 cm of the heel's x at the start and while the bar is below the knee | catalog |
| Shins vertical | "Strive to keep your shins vertical as your knees essentially do not track forward": shin ≤ 8° off vertical in the sagittal plane every frame | catalog |
| Hips above knees | "your hips to be higher than your knees at the bottom": hip joint ≥ 3 cm above the knee joint at the start | catalog |
| Shoulders over bar | "allow your shoulders to be stacked vertically above the bar": shoulder joint within 4 cm of the bar (z) at the start | catalog |
| Grip | "approximately shoulder-width overhand grip": half width 0.18–0.24 m; "arms … approximately 90-degree angles with the bar" | catalog |
| Hips and chest rise together | "As your hips and chest rise at the same rate, your torso should remain in a similar position when initiating the pull": torso within 6° of the start until the bar reaches 0.30 m | catalog |
| Bar path | "keeping … the bar close to your legs": ≤ 2.5 cm off the shins/thighs; over the midfoot ≤ 3 cm | catalog |
| Soles | "Keep your soles fully in contact with the ground throughout your set" | catalog |
| Lockout | "draw a straight line from your legs through your hips to your shoulders" (as conventional) | catalog |
| Pause | "Just after the plates lift off the floor, pause … (e.g., 1-2 seconds)": W1 bar 1.5–4.5 cm above its start, hold 1.0–2.0 s, travel ≤ 1 cm | catalog |
| Block heights | low: "about 1-2in (2.5-5cm)" above the floor height; below-knee: "below the knee and at least mid-shin height": bar centre 0.29–0.47 m | catalog |

**Muscles.** Catalog primary: glutes, adductors (adductor magnus); secondary hamstrings, forearms, lower back, quads, upper back; stretched adductors (magnus, brevis, longus) at the bottom. Primary joint actions knee and hip extension. Measured: more vastus medialis, vastus lateralis and tibialis anterior than the conventional (Escamilla 2002), less biceps femoris (Frontiers 2025), hip moments alike (Escamilla 2000). The model should show quads higher and hamstrings lower than the conventional pull of the same load, glutes and adductors leading.

**Clipping and realism risks.** Forearms and hands against the inner thighs and knees (the arms hang inside the legs); toes under the plates (keep toes inside ±0.60 m, plate inner face at ±0.66); plates near the feet when the bar settles; knees caving in as least effort cuts the hip abductors' cost; the bar catching on the shins (feet turned out bring the shin's front face toward the bar).

**Variants.**

| Slug | What differs (exact settings) | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| `sumo-deadlift` | Base. Floor, ankles ±0.35, toes 40° out, grip ±0.21 | 120 kg total | Lift 1.5, lockout 0.4, lower 2.0, floor 0.8 | — | — |
| `pause-sumo-deadlift` | W1 pause just off the floor (bar +1.5–4.5 cm) | 100 kg total | W0 0.8 → 0.5 s → W1 hold 1.5 → 1.4 s → lockout 0.4 → 2.0 s down | — | `waypoints` |
| `reset-sumo-deadlift` | Base, floor hold 1.5 s | 115 kg total | Floor 1.5 | — | Catalog releases the bar between reps (no grasp release) |
| `touch-and-go-sumo-deadlift` | Floor hold 0.05 s | 110 kg total | Lift 1.5, lockout 0.6, lower 2.0, floor 0.05 | — | — |
| `sumo-low-block-pull` | One flat 20 kg plate under each bar plate: bar 0.263 m | 125 kg total | As base, dead stop on the plates | — | Catalog says aerobic steps are too tall for it; the flat plate is the honest stand-in |
| `sumo-below-the-knee-block-pull` | One `aerobic-step` per side (yaw 90°): bar 0.375 m | 130 kg total | Lift 1.2 s | — | Multi-instance `aerobic-step` (open question) |

### Family: Behind-the-back deadlift (1 exercise; nearest builder or spec: the conventional pull builder with `barSide: "behind"`; nothing shipped holds a bar behind the body)

**Movement.** Hip-width stance with "the center of the bar just behind you", toes forward or slightly out. Squat down with the knees bending more and travelling further forward than in a conventional pull and the hips not sitting as far back; reach the arms straight down behind the calves and take a shoulder-width overhand grip (palms facing back, i.e. pronated as in the front pull). Drive up through the legs with the torso angle held; once the bar is near the knees, thrust the hips forward, the bar dragging up the backs of the thighs, to stand tall. Lower by bending knees and hips. Dead stop. The catalog allows "a mild degree of back rounding … distributed throughout the entirety of your lower, middle, and upper back" or a flat back: build it flat-backed.

| Joint / measure | Start, floor (rig) | End, lockout | Source |
|---|---|---|---|
| Bar centre | 0.225 m, z ≈ ankle + 0.00…0.03 (behind the calves, over the rear half of the foot) | 0.75–0.80 m against the back of the thighs below the glutes | rig, catalog |
| `knee.flex` | 95–115 | 3–8 | rig; catalog ("bend your knees to a greater degree") |
| `hip.flex` | 80–100 | 0–5 | rig |
| `ankle.dorsi` | 25–33 (shins 25–35° forward) | 0–4 | rig; near the 35° stop |
| torso | 30–45° | 0–3 | rig (shoulders over the bar) |
| `shoulder.elev` / `plane` | 15–35 / 60–90 (arms vertical behind the knees with the trunk leaning forward) | 10–20 / −90…−70 (arms just behind vertical) | rig |
| Grip (half) | 0.21–0.25 m | same | catalog ("approximately shoulder-width") |

**Engine notes.** Bar carried by the hands (`carryProp`), all loads as the base. `leans`: the bar rests against the backs of the thighs at lockout: `on: hip_L/R` with `within` measured from the thigh axis to the grip when the shaft touches `thighBack` (≈ 0.10–0.16, verify). Goals: bar-to-leg gap measured against the calf and hamstring capsules from behind, 0–2.5 cm every frame (the catalog calls dragging normal); bar over the rear half of the foot (`midfoot.z − 0.08 … midfoot.z`). Torso held within 6° of the start while the bar is below the knee. Required: all sole anchors (deep ankle dorsiflexion may lift the heels: `--explain` for `ankle.dorsi` at its stop). Tempo as the conventional base. Camera: rear three-quarter, azimuth −140, elevation 12 (from the front the legs hide the bar).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Bar behind | "stand in an approximately hip-width stance with the center of the bar just behind you": bar centre behind the ankle's z +0.04 at the start | catalog |
| Knees forward | "you can bend your knees to a greater degree and let them track further forward while not sitting your hips as far back": start knee.flex > hip.flex | catalog |
| Grip | "approximately shoulder-width overhand grip such that your palms are facing backward": half width 0.19–0.26, `forearm.pron` ≥ 60 | catalog |
| Elbows | "With your elbows fully straightened": ≤ 12° | catalog |
| Torso held | "your torso should remain in a similar position when initiating the lift": within 6° until the bar passes 0.35 m | catalog |
| Bar on the legs | "It is normal for the bar to drag up your hamstrings": gap ≤ 2.5 cm to the back of the legs from the knee up | catalog |
| Lockout | "draw a straight line from your legs through your hips to your shoulders": as the conventional `stacked-top` | catalog |
| Back | flat-back option: `checkFlatBack` (≤ 8°); "avoid an excessive degree of lower back rounding regardless" | catalog |
| Dead stop | as the conventional pull | catalog |

**Muscles.** Catalog primary: quads (vastus medialis, lateralis, intermedius); secondary forearms, glutes, lower back, adductors, upper back. No study of this exercise was found. Inference: with the load behind the knees the knee moment rises and the hip moment falls, as with a centred hex bar (Swinton 2011). The model should rank quads first, glutes second.

**Clipping and realism risks.** Shaft against the calves and hamstrings (it should touch, not sink: allow a 2 cm soft-tissue press on `shank` and `thigh` from behind, no more); hands against the glutes at lockout (the grip sits at the gluteal fold, ≈ 0.80 m); heels lifting at 30°+ of dorsiflexion; the plates passing beside the heels.

**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| `behind-the-back-deadlift` | Base above | 70 kg total (≥ 60 keeps full plates) | Lift 1.5, lockout 0.4, lower 2.0, floor 0.8 | — | No reference photos or study; the start is near `ankle.dorsi`'s 35° stop |

### Family: Romanian and stiff-leg hinges (8 exercises; nearest builder or spec: `src/exercises/barbell-romanian-deadlift.ts`, to be turned into a `_barbell-hinge.ts` builder)

**Movement.** As the shipped barbell RDL: stand tall with the bar against the thighs (start key), hinge at the hips with mildly bent knees and vertical shins, the bar sliding down the thighs over the midfoot, to the hamstrings' end range (end key), and drive the hips forward back to standing. Only the setting changes: grip width (snatch), stance (sumo, B-stance, single leg), a plate under the feet (deficit), knee bend and arm line (straight-leg: knees straight but unlocked, arms vertical so the bar leaves the legs), a pause at the bottom, and the stiff-leg deadlift, which starts on the floor with a mildly rounded back.

Base angles (`docs/form/hinges.md`, shipped RDL):

| Joint / measure | Start (top) | End (bottom) | Source |
|---|---|---|---|
| `hip.flex` | 0–12 | 92–95 (≥ 85) | hinges.md; Lee 2018 (80 ± 16 with the pelvis free) |
| `knee.flex` | 9–20 | 9–20 | catalog ("bend mildly"); hinges.md |
| torso | 0–5 | 72–74 (≥ 65) | hinges.md |
| Bar | against the thighs, ≈ 0.75 m | 12–16 cm below the knee joint (≈ 0.35–0.39 m) | hinges.md |
| Shins | vertical ±3 cm (knee over ankle) | same | catalog |
| `lumbar.flex` / `thoracic.flex` / `neck.flex` | −2 / −2 / 2 (locked) | same | catalog |
| Grip / stance | ±0.21 / heels ±0.13 | — | shipped spec |

Per-variant changes in the table at the end; the ones that need new geometry:

- **Snatch grip** (hands ±0.50–0.56): the wide grip raises the bar about 8–9 cm for the same hips (**rig**: 0.683·(1 − cos 29°)), so at hips 92–95° the bar ends only 3–8 cm below the knee. Keep the end key on hip ≥ 85° and torso ≥ 65°, and the catalog's "at least below their knees" check (still met). At the top the bar sits higher on the thighs (≈ 0.84–0.86 m, near but below the hip crease on this rig).
- **Sumo RDL** (ankles ±0.30–0.35, toes 30–45° out, hip.abd 14–20, hip.rot 25–35 out, knees over the heels): "Most of the motion should come from your hips, and your shins should remain in a vertical position". Hips flex less before the adductors and hamstrings stop them in a wide stance: expect hips 80–90°, torso 60–70°. Bar between the legs, grip ±0.19–0.21.
- **Straight-leg deadlift**: "keeping your knees straightened but not fully locked out": knee 3–8° every frame (not 9–20), "essentially all of the motion comes from your hips, while your knees do not move" (knee span ≤ 3°); "Keep your arms directed straight down toward the ground, which will result in the bar moving farther in front of your legs": the grip stays plumb under the shoulder joints (±3 cm in z) instead of on the thighs, so drop the RDL's `barGap` goal and `bar-over-midfoot` check. With straighter knees the hamstrings stop the hips earlier: expect hips 75–85°, torso 65–72°, the bar ending about at the knee or just below. Taps the floor only "if you have abnormally high hamstring flexibility": not on this rig.
- **Deficit RDL**: feet on one flat `prop-plate-20` (top 0.038 m, heels ±0.09–0.10, as photographed). On this rig the bar never reaches the floor (its end range is 0.35 m up), so the rep looks like the RDL 3.8 cm higher; that is faithful to the catalog ("Pick a height that keeps your lower back flat and shins vertical at the bottom") and the depth checks are the RDL's.
- **Pause RDL**: "pause in the bottom position for a brief period of time (e.g., about two seconds)": tempo `{ lower: 2.0, bottom: 2.0, raise: 1.5, top: 0.4 }` (start key = top), bar travel ≤ 1 cm through the hold.
- **B-stance RDL**: lead foot (left) flat at heel ±0.10–0.13; rear foot (right) "take a small step backward … so that its toes are just slightly behind your lead foot's heel while keeping your feet hip-width apart": rear toe tip 0–5 cm behind the lead heel, rear foot on "the balls and toes … with midfoot and heel off the ground" (`plantFootOnToeBreak`, heel 6–10 cm up, `toes.ext` 40–60). "bearing at least 90% of your weight through your front leg": lead-foot share 0.90–1.0 (`support.contacts` with `footContact("L")` and the right forefoot; the front foot's share written as a `within` range). `support.stance: "staggered"`, `mirrored(body, w, { legs: false })`. Rear knee 15–30°, rear hip 0–15° extended relative to the lead. Bar centred on the lifter's midline, i.e. about 6–10 cm medial of the lead foot's midline: the lead foot carries it.
- **Single-leg RDL**: stand on the left foot (`support.feet: ["L"]`); the right foot leaves the floor and "swing[s] backward as it moves with your torso in a see-saw-like manner": right hip extension so the free leg stays in line with the trunk (right `hip.flex` −5…+10 relative to the pelvis through the rep; at the bottom the free leg is near horizontal), right knee 5–20. "keep the tops of your hip bones level": pelvis roll (left vs right ASIS height) within ±2 cm every frame, i.e. hold `lumbar.twist` 0 and the stance hip's rotation, which least effort will otherwise open toward the free leg. Stance knee 10–20, stance shin vertical. The stance foot sits under the body's centre: heel at x ≈ +0.03…+0.06 (not ±0.13), so the bar, centred on the midline, hangs over it. Depth to the same hamstring end range: hip 85–95 on the stance side, torso 70–85.
- **Stiff-leg deadlift from the floor**: starts with the bar on the floor (0.225 m) and the knees only mildly bent. On this rig the reach does not close: with knees 10–20° and shins vertical the hips sit at about 0.93 m, and a flat back at the hamstrings' end range (hip ≈ 95°) leaves the grip about 0.33 m up, 10 cm short of the bar. The catalog expects exactly this: "most individuals will have to experience a mild degree of back rounding to reach the bar. Strive to have this modest rounding distributed throughout the entirety of your lower, middle, and upper back", and "your back should straighten toward a neutral position" on the way up. So the floor key needs about 25–35° of combined spinal flexion (`lumbar.flex` 10–18, `thoracic.flex` 12–18) or 20–25° of knee bend; recommend lumbar 12 + thoracic 15 + knee 15–20, and expect the hamstrings at or past the model's passive range (`overstretch`). Start key = floor, end = standing; the catalog's flat-back check does **not** apply (replace with "spine flexion ≤ 35° combined, distributed: thoracic ≥ 40% of it" and "spine returns to within 4° of neutral by lockout").

**Engine notes.** Builder options: `grip` (half width), `stance` (`"hip" | "sumo" | "b-stance" | "single"`), `platform` (0 or 0.038), `knees` (`"soft"` 9–20 or `"straight"` 3–8), `arms` (`"on-legs"` | `"plumb"`), `pauseBottom` (s), `fromFloor` (stiff-leg). Single-leg and B-stance drop `mirrored` for the legs; single-leg sets `support.feet: ["L"]` and its `required` lists only the left sole anchors (plus the right foot's absence: lowest right sole point ≥ 3 cm above the floor every frame). B-stance `required`: the left sole anchors plus `forefoot_R`/`toe_R`. Camera: the RDL's front three-quarter (−55°, 10° up); single-leg and B-stance from the side of the free/rear leg (azimuth −90…−100) so both legs read; sumo from the front three-quarter (−35°).

**Form points.** The RDL's checks (`elbows-straight`, `close-to-legs`, `shins-vertical`, `soft-knees`, `below-knees`, `to-end-range`, `bar-over-midfoot`, `soles-planted`, `stacked-top`, `hip-hinge`, `arms-square`, `controlled-lowering`, `checkNeutralNeck`, `checkFlatBack`), quoting each variant's own catalog sentence, plus:

| Point | Form (measurable) | Source |
|---|---|---|
| Snatch grip width | "spread your arms apart until each arm forms close to a 45-degree angle with your torso": half width 0.50–0.56 (see conflict) | catalog |
| Sumo stance | as the sumo deadlift: ankle centres beyond ±0.24, toes 30–45° out | catalog (setup = sumo deadlift) |
| Straight legs | "keeping your knees straightened but not fully locked out": knee 3–8° every frame; "your knees do not move": knee span ≤ 3° | catalog |
| Plumb arms | "Keep your arms directed straight down toward the ground": grip within 3 cm (z) of the shoulder joints every frame | catalog |
| Pause | "pause in the bottom position … about two seconds": bottom hold 1.6–2.5 s, bar still ≤ 1 cm | catalog |
| B-stance feet | "its toes are just slightly behind your lead foot's heel while keeping your feet hip-width apart": rear toe 0–6 cm behind the lead heel (z), feet 0.18–0.30 m apart (x) | catalog |
| B-stance rear foot | "Place the balls and toes of your rear foot on the ground while keeping its midfoot and heel off the ground": rear heel ≥ 3 cm up every frame | catalog |
| B-stance weight | "the scale under your lead foot should … show … at least 90% of your weight": lead-foot share ≥ 0.9 every frame | catalog |
| Single-leg pelvis | "keep the tops of your hip bones level with each other": ASIS heights within 2 cm every frame | catalog |
| Single-leg free leg | "Allow your free leg to swing backward as it moves with your torso": free thigh within 15° of the trunk line at the bottom | catalog |
| Stiff-leg knees | "Your knees should only bend by a mild degree": knee ≤ 25° every frame | catalog |
| Stiff-leg bar path | "keep it over the middle of your feet throughout the set to move the bar in a straight line": bar within 3 cm of midfoot every frame | catalog |
| Stiff-leg spine | "mild degree of back rounding … distributed throughout the entirety of your lower, middle, and upper back": lumbar + thoracic flexion ≤ 35° at the floor, thoracic share ≥ 40%; "your back should straighten toward a neutral position": within 4° of neutral at lockout | catalog |
| Deficit | "With your feet fully planted on the sturdy elevated surface": soles at 0.038 ± 0.012 m | catalog |

**Muscles.** Catalog primary: hamstrings, glutes, adductors (magnus); secondary forearms, lower back, upper back; stretched hamstrings, glutes, adductor magnus. Single-leg adds hip abduction as a secondary joint action. Measured: RDL biceps femoris alike to the conventional deadlift, rectus femoris less than half (Lee 2018); single-leg RDL superior gluteus maximus 105–169% MVIC and biceps femoris 70–122% MVIC, gluteus medius up when the load sits opposite the stance leg (Mo 2023: the barbell is centred, so expect stance-side glute medius working to hold the pelvis level); stiff-leg deadlift gluteus maximus 40.5% vs hamstrings 29.9% MVIC (McCurdy 2018). Expected: hamstrings and glutes lead, erectors work isometrically (the stiff-leg's spinal extension makes them clearly work), quads quiet. The shipped barbell RDL already warns that the upper traps work hardest at the top (hinges.md); the same warning will appear here.

**Clipping and realism risks.** As the shipped RDL (bar sliding on the thighs, through the kneecaps' bulge, hamstrings overstretched past 12–16 cm below the knee). Sumo: arms and bar between the thighs. Single-leg: the free leg's heel rising into the bar's plates' arc (no: plates are ±0.66 out) and, more likely, the free foot sweeping through the stance leg's calf at the start (keep the free foot 10–15 cm behind and 5 cm outside the stance heel when it leaves the floor). B-stance: rear knee against the lead calf. Stiff-leg: a rounded back is exactly where QA's spine-at-limit warning sits: stay 8° inside `lumbar.flex`'s 50° and `thoracic.flex`'s 35° stops.

**Variants.**

| Slug | What differs (exact settings) | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| `pause-barbell-romanian-deadlift` | Base RDL + 2.0 s bottom pause | 60 kg total (as the shipped RDL) | Down 2.0, hold 2.0, up 1.5, top 0.4 | — | — |
| `snatch-grip-romanian-deadlift` | Grip ±0.52 | 55 kg total | Base | — | "45-degree angle with your torso" = hands at ±0.66 on this rig (on the collars); use ±0.52 |
| `sumo-romanian-deadlift` | Ankles ±0.33, toes 40° out, grip ±0.20; end key hip ≥ 80, torso ≥ 60 | 70 kg total | Base | — | Depth window will be shallower than the RDL's; set the end key by the model's end range |
| `barbell-deficit-romanian-deadlift` | Feet on a flat 20 kg plate (top 0.038), heels ±0.09 | 60 kg total | Base | — | The deficit only matters for lifters who reach the floor; on this rig it changes nothing but the platform |
| `barbell-straight-leg-deadlift` | Knees 3–8 locked-still; arms plumb; no bar-on-legs goal; end key hip ≥ 75, torso ≥ 62 | 50 kg total | Base | — | Catalog setup lifts the bar from the floor first (not animated, like every setup) |
| `stiff-leg-deadlift-from-floor` | Start key = floor (bar 0.225), knees 15–20, lumbar 12 + thoracic 15 at the floor, end = standing; flat-back check replaced (see above) | 60 kg total (≥ 60 for full plates) | Lift 1.5, top 0.4, lower 2.0, floor dead stop 0.8 | — | Hamstrings will sit at or past the model's passive range; the reach gap may need 20–25° of knee bend, the catalog's "mild" upper end |
| `b-stance-barbell-romanian-deadlift` | Left lead flat; right toes 0–5 cm behind the left heel at x −0.10…−0.13, on the ball of the foot; lead share ≥ 0.9 | 50 kg total | Base | Left leg works; right foot balances on its toes (repsPerSide: animate the left, mirror for the right) | Group file laterality "asymmetrical" |
| `single-leg-barbell-romanian-deadlift` | Stand on the left foot under the midline; right leg swings back in line with the trunk; pelvis level | 40 kg total | Down 2.0, bottom 0.3, up 1.5, top 0.4 | Left leg works; right leg is the counterweight, off the floor all rep | Catalog allows touching the free foot down between reps ("could place your free leg's foot back onto the ground"); don't animate it |

### Family: Jefferson curls (3 exercises; nearest builder or spec: `barbell-romanian-deadlift.ts` for the hanging bar; nothing shipped flexes the spine on purpose)

**Movement.** Stand tall holding the bar (empty is the catalog's recommendation; the reference photos use an empty bar on a platform) with straight arms. Tuck the chin and roll down one segment at a time (neck, upper back, lower back, then hips) "while keeping your knees and elbows straight", arms hanging straight down, until the bar is near the feet; uncoil back to standing, lower back first and head last ("At the end of the ascent, untuck your chin"). The **fixed-hip** variant first hinges to the RDL's end range with a flat back (not animated: the rep loops from there), then rounds and uncoils the spine "without moving your lower body". Snatch-grip variant: hands wide.

| Joint / measure | Start (standing) | Bottom | Source |
|---|---|---|---|
| `neck.flex` | 0 | 35–45 (chin to chest) | catalog |
| `thoracic.flex` | −2 | 26–31 (stop at 35; stay ≥ 4° inside) | catalog; rig limit |
| `lumbar.flex` | −2 | 36–44 (stop at 50; stay ≥ 6° inside) | catalog; rig limit |
| `hip.flex` | 0–5 | 60–80 (whatever the hamstrings allow with straight knees) | catalog ("stretching sensation in your hamstrings") |
| `knee.flex` | 2–6 (straight, off the stop) | 2–6 | catalog ("keeping your knees … straight") |
| `elbow.flex` | 3–8 | 3–8 | catalog |
| Arms | hang plumb from the shoulders | plumb ("Your arms should be directed down toward the ground throughout") | catalog |
| Bar | against the thighs, ≈ 0.75 m | in front of the shins or ankles, 0.10–0.30 m (photos: at the shins); never resting on the floor | catalog, photos |

Fixed-hip variant: start = hip 85–95, knee 9–20, torso 70–75, spine neutral (−2), arms plumb; end = same hip and knee (each within 3°), `lumbar.flex` 30–40, `thoracic.flex` 22–30, `neck.flex` 10–25 (the catalog doesn't ask for the chin tuck here). The catalog's cue "bringing the bottom of your ribs toward the top of your hip bones" and "most of the motion will occur at the lower half of your back": lumbar ≥ thoracic.

**Engine notes.**
- Hand-carried bar (`carryProp`), loads as the base, `leans` on the thighs only at the top (the standard JC); the fixed-hip variant has none (the bar hangs plumb, clear of the legs: "without keeping the weight as close to your legs").
- **Segmental order** needs `waypoints`, `loopMode: "pingpong"`: W0 standing; W1 chin tucked and upper back rounded (neck 35, thoracic 25, lumbar 8, hip 10); W2 bottom. Pingpong runs W2 → W1 → W0 on the way up, which uncoils the lower back first and the head last, as the catalog says. Durations: W0→W1 1.5 s, W1→W2 2.0 s, holds 0.3 / 0.6, same back up ("slow and controlled"). A two-key rep would flex every segment at once.
- Fixed-hip: two keys are enough (the lower body is still); `steady` on hip and knee angles, plus `angleWithin` hip span ≤ 3° (key goals at both ends equal).
- The standard `checkFlatBack` is the opposite of this exercise: replace it with a "rounds through the whole spine" check (lumbar ≥ 30 and thoracic ≥ 20 at the bottom) and keep `checkNeutralNeck` off (the chin tuck is the instruction).
- QA warns when a joint sits at its limit for most of the rep: the bottom holds are short and stay inside the stops, so it should not fire; if it does, the end-range spine is the point of the exercise — say so rather than reduce the range below the catalog's.
- The trunk's own weight and an empty bar on a fully flexed spine is where real erectors go quiet (flexion-relaxation; **unsourced** here, a well-known phenomenon) and passive tissue carries the load; the model has no passive spinal tissue, so it will show erectors working at the bottom. Leave it, and note it.
- Camera: side, azimuth −90 (bar plates don't block an empty bar; with plates, use −70), elevation 5.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Chin tuck | "Tuck your chin to your chest": `neck.flex` ≥ 30 at the bottom (standard and snatch grip) | catalog |
| Whole-spine rounding | "bending over and rounding your whole back"; "rounding forward each segment of your spine successively": lumbar ≥ 30 and thoracic ≥ 20 at the bottom; thoracic and neck reach half their bottom flexion before lumbar does (waypoint order) | catalog |
| Knees straight | "keeping your knees and elbows straight": knee ≤ 8°, elbow ≤ 12° every frame | catalog |
| Arms down | "Your arms should be directed down toward the ground throughout the exercise": grip within 4 cm (z) of plumb under the shoulder joints every frame | catalog |
| Bar off the floor | "only move through a range that is painless": bar never below the plates' or sleeves' floor contact | catalog |
| Untuck last | "At the end of the ascent, untuck your chin and look straight ahead": neck returns to ≤ 10 only in the last segment | catalog |
| Fixed hips | "without moving your lower body"; "avoid dropping your hips by bending your knees": hip and knee spans ≤ 3° | catalog |
| Fixed-hip start | "hinge at your hips through the full range … without rounding your back": start hip ≥ 85, spine within 4° of neutral | catalog |
| Fixed-hip finish | "finish this step once your back is straight or when your lower back is mildly arched": top `lumbar.flex` −8…0 | catalog |
| Snatch grip | "each arm forms close to a 45-degree angle with your torso": half width 0.50–0.56 | catalog |
| Tempo | "in a slow and controlled manner": each way ≥ 3 s | catalog |

**Muscles.** Catalog primary: lower back (erector spinae, multifidus, rotatores, interspinales); standard and snatch-grip add hamstrings, glutes and adductors as secondary (fixed-hip: none); erectors listed as stretched. Measured: only [IJSPT Jefferson], erector activity against a load-matched RDL; results not read. Expected in the model: erectors lead throughout (they are the only extensors of a flexing spine), hamstrings and glutes work in the standard version as the hips flex, little else.

**Clipping and realism risks.** Head into the thighs or knees at the bottom (chin tucked, trunk folded: keep 3–5 cm between the forehead and the thighs; least effort folds the head into the legs to shorten the moment arm); bar into the shins or toes at the bottom (it should hang in front of them); forearms against the thighs; heels lifting as the weight moves forward (soles planted). With plates loaded, the plates hit the floor first: keep the default load an empty bar.

**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| `barbell-jefferson-curl` | Base: grip ±0.21, heels ±0.12, waypoints W0–W2 pingpong | 20 kg total (empty bar) | 1.5 + 2.0 s down, 0.6 s bottom, 2.0 + 1.5 s up | — | Catalog: "you may be able to descend until the weight contacts the floor"; the rig's hamstrings and spine stops decide the depth |
| `snatch-grip-jefferson-curl` | Grip ±0.52 | 20 kg total | As base | — | 45° rule vs rig (see the snatch grip note) |
| `barbell-fixed-hip-jefferson-curl` | Start at the RDL bottom (hip 85–95, knee 9–20, spine neutral), spine only; arms plumb, no leans; two keys | 20 kg total | Round 3 s, bottom 0.5, uncoil 3 s, top 0.5 | — | The hinge into position is setup (not animated); "Optionally set up a thick bumper plate … if you wish to extend" not needed on this rig |

### Family: Floor barbell glute bridges (2 exercises; nearest builder or spec: `push-up.ts` for a `planted` support with listed contacts; `barbell-back-squat.ts` for a body-carried bar held through `ctx.live`)

**Movement.** Lie on the floor (head, upper back and soles on it), bar across the crease of the hips, hands on the bar wider than the hips only to keep it in place. Start (bottom) = buttocks lightly touching the floor, plates resting on or just off the floor. Drive through the heels and squeeze the glutes to lift the hips until knee, hip and shoulder line up; lower under control to a dead stop. Single-leg: one foot planted, the other leg held off the floor with the knee straight.

Rig layout (supine `root.pitch` −88, head toward −Z, feet toward +Z):

| Joint / measure | Bottom (start) | Top (end) | Source |
|---|---|---|---|
| Heel placement | heels 0.30–0.35 m in front of the hip joint (z), heel centres ±0.17–0.20 m (shoulder width) | same (feet fixed) | catalog ("shoulder-width apart"); rig |
| `hip.flex` | 55–65 | −5…+5 (thigh in line with the trunk) | rig; catalog (straight line) |
| `knee.flex` | 130–140 | 100–115, shins within 10° of vertical | rig |
| `ankle.dorsi` | 15–25 | 0–10 | rig |
| Hip joint height | 0.10–0.12 m (buttocks touching) | 0.30–0.35 m | rig |
| Bar centre | 0.235–0.25 m (20 kg plates 1–2.5 cm off the floor) | 0.43–0.47 m | rig |
| Trunk | flat on the floor | shoulders on the floor, trunk 25–30° up from horizontal | rig |
| `lumbar.flex` / `thoracic.flex` | −2…+2 | −5…+3 (no arch: "ribs … pointing down") | catalog |
| `neck.flex` | 10–20 (chin slightly tucked, back of the head down) | 10–20 | catalog |
| Hands | on the bar at ±0.28–0.34 m, overhand ("palms facing down") | same | catalog ("hands are wider apart than your hips") |

**Engine notes.**
- `support: { kind: "planted", contacts: [footContact("L"), footContact("R"), { kind: "rest", anchors: ["upperBack", "traps", "occiput"] }, { kind: "rest", anchors: ["sacrum", "pelvisBottom"] }] }`; the pelvis contact carries at the bottom and stops carrying as it lifts. `passive: ["neck"]` (the head rests on the floor).
- Bar: body-carried. `propState` places it from `pelvisFront` pushed out along the pelvis's front normal by the shaft radius plus 5–10 mm of soft tissue (no pad: the catalog's pad is optional); hands `holdGrasp(..., { at: ±0.31, style: "overhand" })` through `ctx.live`. Load: `{ anchor: "pelvisFront", share: 1, grip: "rest" }` — not on the hands: "Avoid trying to lift the bar up or push it down with your hands".
- Keys: start = bottom (pelvis contact gap ≤ 1 cm), end = top (hip.flex −5…+5 and the knee-hip-shoulder line within 3 cm). `progress` = hip joint height. `effort: true`; `mirrored` for the bilateral one. Tempo `hypertrophyTempo("toEnd", 0.6)` with the bottom (start) hold 0.6–0.8 s for the dead stop.
- Required: soles at `surfaceY: 0` (all four anchors), `upperBack` and `occiput` at 0 (the floor). The plates touching the floor at the bottom are fine; the plate must not sink (bar centre ≥ 0.226).
- Single-leg: `mirrored` off; right leg straight (knee 0–8) with its hip flex `steady` (one value for the rep, about the left thigh's angle at the top so the legs line up there); left foot only in `required` and contacts; pelvis roll held level (left vs right hip joint height within 1.5 cm every frame).
- Camera: from the feet, high three-quarter, azimuth −35, elevation 25 (from the side the near plate covers the hips).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Bar on the hip crease | "Keep the bar balanced on the crease of your hips the entire set": bar centre within 3 cm of `pelvisFront` (along the body) every frame | catalog |
| Centred | "The middle of the bar should be aligned with the midline of your body": bar centre x within 2 cm | catalog |
| Grip | "So long as your hands are wider apart than your hips": half width ≥ 0.22 (hips' outer surface ≈ ±0.18) | catalog |
| Shins | "your shins are in an approximately vertical position": shin within 10° of vertical at the top (see conflict) | catalog |
| Top line | "draw a straight line from your knee through your hip to your shoulder when viewed from the side": hip joint within 3 cm of the knee–shoulder line at the top | catalog |
| No arch | "avoid excessively arching your lower back … the bottom of your ribs should remain pointing down": `lumbar.flex` ≥ −6 at the top | catalog |
| Contacts | "The soles of your feet and your upper back should remain firmly in contact with the ground": soles ≤ 12 mm, upper back ≤ 15 mm every frame | catalog |
| Head | "resting the back of your head on the ground throughout": occiput ≤ 15 mm | catalog |
| Bottom | "until you are able to lightly contact the ground with your buttocks": pelvis gap ≤ 1 cm at the start | catalog |
| Dead stop | "The bar should come to a dead stop on the ground after each rep": bottom hold 0.5–1.0 s | catalog |
| Lowering | "avoid simply letting gravity pull the bar down abruptly": lowering ≥ 1.5 s and ≥ the lift | catalog |
| Single leg | "Keep one foot off the ground throughout the set": free sole ≥ 5 cm up every frame; "lift your other foot … by straightening your knee": free knee ≤ 10° | catalog |

**Muscles.** Catalog primary: glutes (upper and lower gluteus maximus); no secondary listed (the description adds hamstrings and adductor magnus, single-leg adds piriformis). Measured: the floor bridge drew more upper and lower gluteus maximus than the barbell hip thrust, and less vastus lateralis (Kennedy 2022); hip thrusts are glute-dominant (Contreras 2015). Expected: glutes lead, adductor magnus and hamstrings clearly work (short at 100–140° of knee flexion, so modest), quads low, erectors isometric. Single-leg: stance-side gluteus medius works to keep the pelvis level.

**Clipping and realism risks.** Bar into the belly or groin (catalog: too high is the abdomen, too low the groin: hold it on `pelvisFront`); plates sinking through the floor at the bottom (bar centre ≥ 0.226 with 20 kg plates: if the pelvis puts the bar lower, the plates rest on the floor and the buttocks stay 1–2 cm up, which the catalog accepts for the single-leg version, "buttocks or the plates"); forearms into the thighs; heels sliding (feet fixed by `plantBothFeet`); the free leg's foot sweeping the floor in the single-leg version.

**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| `barbell-glute-bridge` | Base | 100 kg total | Lift 1.5, top squeeze 0.6, lower 2.0, floor 0.6 | — | Catalog sets the shins vertical at setup (lying); on this rig vertical shins at the bottom put the heels 0.18 m from the hip joint and the knee at ~155°, past its 150° stop. Use vertical shins at the top instead |
| `single-leg-barbell-glute-bridge` | Left foot only; right knee 0–8, right thigh held at the left thigh's top angle; pelvis level | 40 kg total (10 kg plates float clear: buttocks touch first) | As base | Left glute works; right leg held straight in the air | No reference photos; the free leg's hip angle is unspecified (common practice: thighs parallel) |

### Olympic lifts: what the catalog gives

All 11 Olympic exercises have **no catalog instructions and no reference photos** (`hasInstructions: false`, `images: 0`). Their definitions below come from NSCA Coach 2.1 (terminology), the NSCA Kinetic Select pages (power clean, power clean from the hang, power snatch), the Human Kinetics/NSCA power clean excerpt, Suchomel 2014 (hang high pull), and Everett (high pull elbows, split jerk); the bar heights from [Snatch barbell kinematics]. Terms: **hang** = the lift starts from standing, lowering the bar to just above the knees or mid-thigh first (NSCA Coach 2.1); **power** = received with hips and knees "unlocked and slightly flexed", thighs above parallel (NSCA Coach 2.1; NSCA power snatch: "about a quarter squat"); plain **clean / snatch** = received in a full front or overhead squat. Grips: clean grip just outside the shoulders (±0.22–0.25 m); snatch grip such that the bar sits in the hip crease standing (Snatch grip sources), ±0.50–0.56 m on this rig.

### Family: High pulls (4 exercises; nearest builder or spec: the conventional pull builder for the floor start and grasps; nothing shipped pulls a bar to the chest)

**Movement.** From the floor (clean-grip and snatch-grip high pull) or from the hang (hang clean and hang snatch high pull): extend hips, knees and ankles explosively with straight arms (the "second pull": up on the balls of the feet, shoulders shrugged), then keep pulling with the arms, elbows travelling up and out, the bar rising close to the body to the chest, elbows ending level with the shoulders and above the bar (Everett: "approximately in line with the shoulders", behind the bar). No catch. Lower the bar back to the thighs and to the start under control.

| Joint / measure | Floor start | Hang start | Extension | Finish (high pull) | Source |
|---|---|---|---|---|---|
| Bar centre | 0.225 m | 0.60–0.68 m (above knee to mid-thigh; snatch grip 0.66–0.72) | clean grip 0.80–0.86 (upper thigh); snatch grip 0.86–0.92 (hip crease) | clean grip 1.20–1.28 (lower sternum); snatch grip 1.10–1.18 (lower chest) | rig; [Snatch barbell kinematics] (0.89 m at the end of the second pull, elite snatch) |
| `knee.flex` | 70–90 (clean grip), 80–95 (snatch grip) | 15–25 | 5–15 | 3–10 | NSCA; rig |
| `hip.flex` | 115–125 | 45–65 | −5…+5 | −5…+5 | rig |
| torso | 55–65 | 30–40 | −5…+5 (vertical or a touch back) | −5…+5 | NSCA, Suchomel 2014 ("upright torso") |
| `ankle.dorsi` / heels | 5–12 / down | 0–8 / down | −20…−30 / heels 5–8 cm up (`toes.ext` 25–35) | same as extension | **unsourced** (coaching "rise onto the balls of the feet") |
| `clavicle.elev` | −8…−4 | −8…−4 | +15…+25 (shrug) | +15…+30 | catalog actions ("shoulder girdle elevation") |
| `elbow.flex` | 3–8 | 3–8 | 3–8 | clean grip 110–135, snatch grip 80–105 | rig (elbows level with shoulders) |
| `shoulder.elev` / `plane` / `twist` | 55–70 / 85 / 10 | 25–40 / 85 / 10 | 5–15 / 60–80 / 15 | 80–95 / 0–20 (out to the side) / +30…+60 (internal: elbows above the wrists) | Everett; rig |
| `wrist.flex` | 0…+10 | +5…+15 (Suchomel: "slightly flex wrists to keep bar close") | +5…+15 | +10…+30 (knuckles down) | Suchomel 2014 |

**Engine notes.**
- `waypoints`, `loopMode: "cycle"`. Floor versions: W0 floor (hold 0.6) → W1 extension (duration 0.9) → W2 high pull (duration 0.5, hold 0.3) → back to W0 (duration 2.2; the bar comes down the body and the lifter re-hinges). Hang versions: W0 standing tall, bar on the thighs (hold 0.4) → W1 hang (duration 1.2, hold 0.2) → W2 extension (0.4) → W3 high pull (0.4, hold 0.3) → back to W0 (1.5). Real second pulls take 0.2–0.3 s; at that speed the frame-to-frame velocity and jerk validators will likely fire and the low-passed muscle model reads nothing of the impulse: start at about twice real time and tune.
- Heels up only at the extension and the finish: `required` lists `forefoot_L/R` and `toe_L/R` (and `ballIn/ballOut`); heels planted by `plantBothFeet` in the W0/W1 waypoint goals and freed with `plantBothToes` in W2/W3's (gap 4 in Equipment).
- Bar close to the body on the way up: goal (every frame) shaft 0.5–4 cm off the trunk and thigh capsules once the bar is above the knees; `keepApart` the bar's collider from the face and chin (the bar passes 5–10 cm in front of the chin at the finish).
- Loads as the base; no `leans` except at W0 (standing) for the hang versions.
- Muscles at the finish come from holding the bar at the chest with the elbows up: a quasi-static read of the top is what QA will judge, which is what the catalog lists (side delts, upper traps).
- Camera: front three-quarter, azimuth −40, elevation 8.

**Form points.** (No catalog text: points below are from the cited coaching sources; quote them as the cue.)

| Point | Form (measurable) | Source |
|---|---|---|
| Start (floor) | as the conventional pull: bar over midfoot, shoulders over or slightly ahead of the bar, back flat | NSCA power clean |
| Hang position | "above knee" or "mid-thigh": bar 0.55–0.72 m at W1, torso 25–45°, knees 15–30 | NSCA Coach 2.1 |
| Arms straight in the pull | elbows ≤ 12° until the extension | NSCA power clean ("keep the elbows fully extended") |
| Triple extension | at W2: hip ≥ −5…+5 (extended), knee ≤ 15, heels ≥ 3 cm up | NSCA power clean; Suchomel 2014 |
| Shrug | `clavicle.elev` ≥ +12 at the extension | NSCA; catalog joint actions |
| Bar close | ≤ 4 cm from the thighs and trunk above the knee | Suchomel 2014 ("keep bar close") |
| Elbows high and out | at the finish elbows within ±5 cm of shoulder height and above the bar; upper arm 0–30° in front of the frontal plane | Everett |
| Bar height | clean grip: lower sternum (1.20–1.28 m on the rig); snatch grip: lower chest (1.10–1.18 m) | **rig/unsourced** |

**Muscles.** Catalog primary: side delts, upper traps (with gluteus maximus named); secondary forearms, glutes; joint actions listed as secondary span elbow flexion, shoulder girdle elevation, scapular upward rotation, shoulder abduction and triple extension. Measured: higher power output in the hang high pull than the hang power clean (Suchomel, cited in [Suchomel 2014] slides); trapezius, gluteus maximus and vastus lateralis activity in pulls alike to the full lifts above 70% 1RM (JSSM 2023, https://jssm.org/jssm-22-778.xml-Fulltext). Expected in the model: at the finish upper traps and side delts lead, biceps/brachialis clearly work, glutes and quads active only through the extension.

**Clipping and realism risks.** Bar through the chin or chest at the finish; forearms into the chest; elbows too far back (behind the trunk); the bar swinging out in front at the extension (least effort is fine with a loop out); knees hitting the bar on the way up from the floor; heels sinking through the floor on landing back flat.

**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| `clean-grip-high-pull` | Floor start, grip ±0.24 | 70 kg total (≥ 60 for full plates) | W0 0.6 hold → 0.9 → 0.5 (+0.3) → 2.2 back | — | No catalog text or photos; floor vs hang unspecified by name (read as from the floor) |
| `hang-clean-high-pull` | Hang start (bar 0.60–0.65), grip ±0.24 | 60 kg total | Hang loop (above) | — | No catalog text |
| `snatch-grip-high-pull` | Floor start, grip ±0.52 | 60 kg total | As the clean-grip | — | Wide-grip floor start pins the hip (as the snatch-grip deadlift) |
| `hang-snatch-high-pull` | Hang start (bar 0.66–0.72), grip ±0.52 | 50 kg total | Hang loop | — | No catalog text |

### Family: Cleans and snatches (6 exercises; nearest builder or spec: the high pull waypoints up to the extension; `barbell-back-squat.ts` for a squat bottom; nothing shipped holds a front rack or an overhead bar)

**Movement.** The high pull's first and second pull, then the lifter pulls himself under the bar and receives it: in the **front rack** (clean: bar across the clavicles and front delts, elbows forward, upper arms toward parallel with the floor; NSCA/Human Kinetics) or **overhead** on locked arms (snatch: bar over the midfoot, behind the ears), in a **quarter to above-parallel squat** (power) or a **full squat** (clean, snatch); then stands up and returns the bar to the start. The feet in real lifting move from the pulling stance (heels ±0.12–0.15) to the receiving stance (±0.17–0.22, toes out 15–30°; **unsourced**, coaching convention) during the turnover.

| Waypoint | Clean / power clean | Snatch / power snatch | Source |
|---|---|---|---|
| W0 start | Floor (conventional start, grip ±0.24, hips a little lower than the deadlift) or, hang: standing tall | Floor (grip ±0.52, hips lower: knee 80–95) or standing tall | NSCA |
| W1 (hang only) | Bar above knee to mid-thigh 0.60–0.68, torso 30–40, knee 15–25 | Bar 0.66–0.72 | NSCA Coach 2.1 |
| W1/W2 first pull end (floor only) | Bar just above the knees 0.50–0.55, torso unchanged from W0 (±5°), knee 25–35 (≈ 147° included), shins near vertical | same | [Snatch barbell kinematics] (0.50 m, knee 147° men) |
| Extension | Bar 0.80–0.86 (upper thigh), hips extended, knees 5–15, heels up 5–8 cm, shrug, arms straight | Bar 0.86–0.92 (hip crease) | NSCA; [Snatch barbell kinematics] (0.89 m) |
| Catch (power) | Front rack; knee 55–90, hip 55–90, hip joint ≥ 5 cm above the knee joint (above parallel), torso 10–25, heels down | Overhead, elbows 3–8; knee 45–75 ("about a quarter squat"), hip 40–70, torso 5–20, bar over midfoot ±3 cm | NSCA Coach 2.1; NSCA power snatch |
| Catch (full) | Front squat: hip at or below the knee; knee 120–140, hip 110–125, ankle 28–34, torso 15–30 | Overhead squat at parallel: knee 115–135, hip 100–120, ankle 28–34, torso 10–25 | NSCA Coach 2.1; rig limits |
| Stand | Front rack standing, knees 3–8 | Overhead standing, knees 3–8 | — |
| Return | Rack → thighs (arms unbend, 1.0 s) → floor (1.8 s) or → hang start | Overhead → in front of the face → thighs (1.2 s) → floor or standing | — |

Arm angles. Front rack: `shoulder.elev` 70–95, `shoulder.plane` 85–100 (forward), `elbow.flex` 140–150 (stop 150), `forearm.pron` 60–85, `wrist.flex` −60…−70 (extended; the rig's −70 stop, the figure's wrist goes to 85 per the decisions doc), bar resting on `frontRack_L/R` (shaft centre 1.5–2 cm off the anchors). Overhead (snatch grip): `shoulder.elev` 160–175, `shoulder.plane` 20–45, `elbow.flex` 3–8, `wrist.flex` −30…−50, `clavicle.elev` +15…+25 (the rig adds scapulohumeral elevation above 90° on its own).

**Engine notes.**
- **Not a two-pose rep:** 5–7 `waypoints`, `loopMode: "cycle"`, each with its own hints and key goals; the frames between are solved from the spec's `goals` without effort (gap 5). Durations, in about 2× slow motion: W0 hold 0.6 → first pull 0.9 → extension 0.4 → catch 0.5 (hold 0.4) → stand 1.0 (hold 0.5) → return 1.0 + 1.8. Real pulls run 0.8–1.2 s floor to catch; expect velocity/jerk QA to flag the real speed.
- **Grasp held throughout.** The turnover from hanging below the bar to the rack or overhead is done with the hands fixed on the shaft. Real lifters loosen the fingers in the rack (often only fingertips under the bar); the rig's closed hand cannot, so with a full grip the elbows will not reach parallel: expect upper arms 30–60° below horizontal unless `wrist.flex` gets past −70. Record this as a depiction limit, not a form failure.
- **Bar on the body in the rack.** In the rack the bar rests on the shoulders: put a `rest` load on `frontRack_L/R` (half each) for the catch, stand and return-to-thighs frames, and the hand `hang` load elsewhere — loads are fixed for the rep today, so pick the rack load for the whole clean (the hands then "carry" nothing below the rack, which misreads the pull). This is an engine gap: **phase-dependent loads**. Snatch: the overhead bar is held by the hands throughout (`grip: "press"` above the head, `hang` below): the same gap.
- **Feet.** Keep one stance for the whole rep (heels ±0.15–0.16, toes 15° out): the jump to the receiving stance needs swing feet (gap 4). Heels lift only at the extension (as the high pulls).
- **Turnover path.** Between the extension and the catch the bar must rise past the face without passing through it: a `keepApart` between the bar's collider and the head and trunk capsules every frame, and a mid waypoint (bar at sternum height, elbows high, as the high pull's finish) to stop the interpolation cutting through the chest.
- Full catches near three stops at once (hip 125, knee 150, ankle 35): catch at parallel, not rock bottom, and check `--explain`.
- Camera: front three-quarter, azimuth −40, elevation 10; snatches zoom out to keep the overhead bar in frame.

**Form points.** (No catalog text.)

| Point | Form (measurable) | Source |
|---|---|---|
| First pull | torso within 5° of the start until the bar passes the knee | NSCA power clean; Kipp (less hip extension in the first pull in heavier lifts) |
| Bar close | ≤ 4 cm from the legs and trunk from the knee up | NSCA |
| Extension | hips −5…+5, knees ≤ 15, heels ≥ 3 cm up, shrug ≥ +12 at the extension waypoint | NSCA |
| Rack | bar on the front delts/clavicles (shaft ≤ 3 cm from `frontRack`), elbows in front of the bar | Human Kinetics/NSCA |
| Power catch depth | hip joint ≥ 5 cm above the knee joint at the catch | NSCA Coach 2.1 |
| Full catch depth | hip joint at or below the knee joint (rig: within +3 cm) | NSCA Coach 2.1 |
| Overhead | elbows ≤ 8°, bar within 3 cm of the midfoot (z), at the catch and standing | NSCA power snatch |
| Torso in the catch | clean ≤ 30°, snatch ≤ 25° off vertical | rig; **unsourced** |
| Feet flat in the catch | heels down (≤ 12 mm) from the catch on | NSCA |

**Muscles.** Catalog primary: clean and snatch: glutes, quads, adductors; power and hang power clean/snatch: glutes (adductor magnus named); secondary: hamstrings, forearms, lower back, upper traps, calves, upper back (snatches add side and front delts and serratus). Measured: the pulls and the full lifts load trapezius, gluteus maximus and vastus lateralis alike above 70% 1RM (JSSM 2023, https://jssm.org/jssm-22-778.xml-Fulltext); a search abstract reported higher ankle and knee torques in the catch than in the pull at 30–90% 1RM, but I could not tie it to a citation, so treat it as unsourced. Expected in the model: quads and glutes lead in the catch and stand, hamstrings and erectors in the first pull, traps at the extension, delts/triceps/serratus overhead. Quasi-static: the explosive extension reads like a slow pull.

**Clipping and realism risks.** Bar through the face or chin on the turnover; elbows into the thighs in a full front squat; the overhead bar behind the head into the occiput; wrists bent past their stop in the rack; knees into the bar in the first pull; arms into the knees in the snatch's wide-grip first pull; the overhead bar's plates sweeping past the head on the way down (bring the bar down in front of the face, elbows bending, not behind).

**Variants.**

| Slug | What differs | Default load (sets of 3–5) | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| `power-clean` | Floor start, front rack, power catch | 75 kg total | As engine notes | — | No catalog text; feet don't jump |
| `hang-power-clean` | Standing → hang (above knee) → power catch | 65 kg total | Hang loop, slow-motion pulls | — | No catalog text |
| `clean` | Floor start, full front-squat catch (at parallel) | 80 kg total | As power clean, stand-up 1.4 s | — | Full depth limited by rig stops |
| `power-snatch` | Floor start, snatch grip ±0.52, overhead quarter-squat catch | 60 kg total (≥ 60 for full plates) | As power clean | — | Wide-grip floor start pins the hip |
| `hang-power-snatch` | Standing → hang (bar 0.66–0.72) → overhead quarter squat | 50 kg total | Hang loop | — | No catalog text |
| `snatch` | Floor start, snatch grip, overhead squat at parallel | 60 kg total | As power snatch, stand-up 1.4 s | — | Overhead squat at the rig's hip/ankle stops |

### Family: Split jerk (1 exercise; nearest builder or spec: none)

**Movement.** Bar in the front rack, grip ±0.23–0.27, feet hip width. Dip (knees bend 15–25°, torso vertical, bar over the midfoot), drive (hips and knees extend, heels rise, the bar leaves the shoulders), then split: front foot steps forward and the rear foot back as the arms lock the bar overhead; front shin near vertical, front knee bent, rear knee slightly bent and behind the hips on the ball of the foot (Everett), torso vertical, bar over the middle of the split. Recover: front foot back a third, rear foot forward, feet together; lower the bar to the rack.

| Measure | Rack | Dip | Split catch | Source |
|---|---|---|---|---|
| Front foot | heel ±0.12 | same | 0.30–0.45 m forward of its start (**unsourced**) | Everett (front shin near vertical) |
| Rear foot | heel ±0.12 | same | 0.35–0.50 m back, heel up (ball of the foot) | Everett ("back knee behind the hips") |
| Front `knee.flex` | 3–8 | 15–25 | 50–80 | **unsourced**; Life 2024 (lunge jerk stability) |
| Rear `knee.flex` | 3–8 | 15–25 | 15–35 | Everett |
| torso | 0–5 | 0–5 | 0–5 | coaching |
| Arms | front rack | front rack | overhead, elbows 3–8, `shoulder.elev` 165–175, `plane` 60–80 (narrow grip, arms more forward) | — |

**Engine notes.** Not buildable today: both feet leave the floor and land elsewhere (swing feet, phase-dependent `required` contacts and balance base: gap 4), and the bar changes from resting on the shoulders to pressed in the hands (phase-dependent loads). If it is built later: waypoints W0 rack (hold 0.5) → W1 dip (0.6) → W2 drive (0.3, heels up) → W3 split catch (0.4, hold 0.6) → W4 front foot back (0.5) → W5 rear foot forward, feet together, bar overhead (0.5, hold 0.4) → W6 bar to the rack (1.0) → cycle; `support.stance: "staggered"` in W3–W4; each foot's `required` contact active only while it is planted. Muscles: catalog lists triceps, front delts (primary, by name) with side delts, glutes, quads, upper traps, upper back, serratus secondary.

**Form points.** Front shin within 10° of vertical in the split; rear knee behind the hip joint (Everett); bar within 3 cm of the midpoint between the feet (z); elbows ≤ 8° overhead; feet back together (≤ 5 cm z offset) before the bar comes down. All coaching, none from the catalog.

**Clipping and realism risks.** Bar through the face on the drive (the head moves back as the bar passes); rear knee into the floor; front knee past the toes into the bar's plane.

**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| `split-jerk` | Base | 80 kg total (from the rack, set of 3) | As engine notes | Left foot forward (either is valid; mirror not needed) | No catalog text or photos; group file laterality "asymmetrical"; recommended to leave out until the engine can step |

## Not feasible as a two-pose rep

| Exercise(s) | Why | Recommended depiction |
|---|---|---|
| `split-jerk` | Both feet step during the rep (swing feet, phase-dependent contacts and balance base) and the load moves from the shoulders to the hands | **Leave out** until the engine supports stepping and phase-dependent contacts and loads. Waypoint plan in its family, for later |
| `clean`, `power-clean`, `hang-power-clean`, `snatch`, `power-snatch`, `hang-power-snatch` | Ballistic, 5–7 stages, a turnover from hanging to rack/overhead, feet jump to a wider stance, bar resting on the shoulders in the rack | `waypoints` (cycle), feet kept at one stance (heels ±0.15–0.16), heels up only at the extension, about 2× slow motion. Build last, after the pause pulls prove waypoints with effort posing; accept that the muscles read a slow lift and that the full-grip rack holds the elbows lower than a lifter's |
| `clean-grip-high-pull`, `snatch-grip-high-pull`, `hang-clean-high-pull`, `hang-snatch-high-pull` | Three stages (start, extension, arm pull) that happen in sequence; heels up mid-rep | `waypoints`: floor (or standing → hang) → extension → high pull → back. A two-key version would blend the leg drive and the arm pull into one simultaneous motion; acceptable as a fallback |
| `pause-conventional-deadlift`, `pause-sumo-deadlift`, `pause-snatch-grip-deadlift` | A hold in the middle of the lift | `waypoints`: floor → pause height (hold 1.5 s) → lockout → floor. The simplest first user of waypoints in the library |
| `reset-conventional-deadlift`, `reset-sumo-deadlift` | The catalog releases the bar and stands up between reps; a grasp can't be released | Depict as the dead-stop rep with a 1.5 s floor hold; note the conflict |
| `barbell-jefferson-curl`, `snatch-grip-jefferson-curl` | Segment-by-segment rolling (head first down, head last up) | `waypoints` W0–W2 with `loopMode: "pingpong"`; a two-key fallback flexes every segment at once |

Everything else (block pulls, floor pulls, RDL family, fixed-hip Jefferson curl, glute bridges, behind-the-back) is a two-key rep with a hold at one or both ends.

## Coverage check

| # | Slug | Family |
|---|---|---|
| 1 | `barbell-glute-bridge` | Floor barbell glute bridges |
| 2 | `single-leg-barbell-glute-bridge` | Floor barbell glute bridges |
| 3 | `above-the-knee-block-pull` | Conventional floor and block pulls |
| 4 | `b-stance-barbell-romanian-deadlift` | Romanian and stiff-leg hinges |
| 5 | `barbell-deficit-romanian-deadlift` | Romanian and stiff-leg hinges |
| 6 | `barbell-straight-leg-deadlift` | Romanian and stiff-leg hinges |
| 7 | `behind-the-back-deadlift` | Behind-the-back deadlift |
| 8 | `conventional-below-the-knee-block-pull` | Conventional floor and block pulls |
| 9 | `conventional-deadlift` | Conventional floor and block pulls |
| 10 | `conventional-low-block-pull` | Conventional floor and block pulls |
| 11 | `deficit-conventional-deadlift` | Conventional floor and block pulls |
| 12 | `pause-barbell-romanian-deadlift` | Romanian and stiff-leg hinges |
| 13 | `pause-conventional-deadlift` | Conventional floor and block pulls |
| 14 | `pause-snatch-grip-deadlift` | Conventional floor and block pulls |
| 15 | `pause-sumo-deadlift` | Sumo floor and block pulls |
| 16 | `reset-conventional-deadlift` | Conventional floor and block pulls |
| 17 | `reset-sumo-deadlift` | Sumo floor and block pulls |
| 18 | `single-leg-barbell-romanian-deadlift` | Romanian and stiff-leg hinges |
| 19 | `snatch-grip-deadlift` | Conventional floor and block pulls |
| 20 | `snatch-grip-romanian-deadlift` | Romanian and stiff-leg hinges |
| 21 | `stiff-leg-deadlift-from-floor` | Romanian and stiff-leg hinges |
| 22 | `sumo-below-the-knee-block-pull` | Sumo floor and block pulls |
| 23 | `sumo-deadlift` | Sumo floor and block pulls |
| 24 | `sumo-low-block-pull` | Sumo floor and block pulls |
| 25 | `sumo-romanian-deadlift` | Romanian and stiff-leg hinges |
| 26 | `touch-and-go-conventional-deadlift` | Conventional floor and block pulls |
| 27 | `touch-and-go-sumo-deadlift` | Sumo floor and block pulls |
| 28 | `barbell-fixed-hip-jefferson-curl` | Jefferson curls |
| 29 | `barbell-jefferson-curl` | Jefferson curls |
| 30 | `snatch-grip-jefferson-curl` | Jefferson curls |
| 31 | `clean` | Cleans and snatches |
| 32 | `clean-grip-high-pull` | High pulls |
| 33 | `hang-clean-high-pull` | High pulls |
| 34 | `hang-power-clean` | Cleans and snatches |
| 35 | `hang-power-snatch` | Cleans and snatches |
| 36 | `hang-snatch-high-pull` | High pulls |
| 37 | `power-clean` | Cleans and snatches |
| 38 | `power-snatch` | Cleans and snatches |
| 39 | `snatch` | Cleans and snatches |
| 40 | `snatch-grip-high-pull` | High pulls |
| 41 | `split-jerk` | Split jerk |

Families: conventional floor and block pulls 10, sumo floor and block pulls 6, behind-the-back 1, Romanian and stiff-leg hinges 8, Jefferson curls 3, glute bridges 2, high pulls 4, cleans and snatches 6, split jerk 1 = 41.
