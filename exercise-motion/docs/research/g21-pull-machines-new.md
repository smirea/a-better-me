# New pull machines: assisted dip/chin, lever rows, pin-loaded rows, standing T-bar row, seal row bench

38 exercises on four canonical machines that are all still missing: `assisted-dip-chin` (14: 8 dips, 6 pull-ups/chin-ups), `lever-row` (10 plate-loaded rows: bent-over, low, D.Y., high), `pin-row-machine` (9 selectorized rows and a Kelso shrug) and `standing-t-bar-row` (5 unsupported T-bar rows). None of the 38 uses the `seal-row-bench` named in the group title. They fall into 11 families. Most of the rows reuse what the library already does well: the chest-supported row pose of `neutral-grip-plate-loaded-machine-row.ts`, the checks in `_rows.ts`, and `PULL_TEMPO`. Three things are new and hard. (1) The assisted machine pushes the lifter **up** through a knee pad on a lever, and its logged weight is *assistance*: more weight makes the rep easier. The pad rides a driven node and carries a share of the logged weight upward, and the pull-ups are a body moving under fixed handles, not a bar moving. (2) `lever-row` is not one machine. The catalog label covers four shapes with different pivots and handle paths (bent-over standing, low row, D.Y. row, high row), so it needs four models or one factory with four presets. (3) The unsupported standing rows (T-bar and bent-over lever) hold a hip hinge under load with nothing touching the trunk. That is the RDL balance problem plus a lever load pulling down and forward. Six exercises have reference photos (three dips, two assisted pull-ups, the neutral pin-loaded row, the Kelso shrug); the rest rely on the catalog text and the sources below. Numbers marked *(derived)* come from the 1.78 m lifter's segment lengths in `src/body.ts` (upper arm 0.331 m, forearm 0.26 m, wrist to grip 0.092 m, so 0.68 m from shoulder joint to grip with a straight arm; thigh 0.436 m, shank 0.438 m; shoulder joints ±0.19 m), not from a source. Numbers marked *unsourced* are my estimate.

## Sources

- **[Fenwick 2009]** Fenwick CMJ, Brown SHM, McGill SM. Comparison of different rowing exercises: trunk muscle activation and lumbar spine motion, load, and stiffness. *J Strength Cond Res* 23(2):350–8. https://pubmed.ncbi.nlm.nih.gov/19197209/ — the standing bent-over row works the back muscles symmetrically and loads the lumbar spine the most of the rows tested. This is why the unsupported T-bar and bent-over machine rows must hold a still, flat back, and why the catalog lists lower back and hip/trunk extension for them.
- **[Lehman 2004]** Lehman GJ, Buchan DD, Lundy A, Myers N, Nalborczyk A. Variations in muscle activation levels during traditional latissimus dorsi weight training exercises. *Dyn Med* 3:4. https://pmc.ncbi.nlm.nih.gov/articles/PMC449729/ — the seated row works the middle traps and rhomboids hardest, and deliberate retraction does not raise them further.
- **[Padovan 2025]** Padovan et al. High-density surface EMG of prime movers in the narrow vs. wide grip seated row. *J Hum Kinet*. https://johk.pl/?p=9499 — a narrow, tucked row favours the lats; a wide, flared row favours the traps and the rear and side delts.
- **[Gill, SBS]** Gill C. Does your rowing grip actually affect back development? Stronger By Science. https://www.strongerbyscience.com/rowing/ — 0–30° of flare is mostly shoulder extension (lats, teres major), 60–90° mostly horizontal extension (rear delts, upper back), about 45° a balance. End the eccentric protracted and the concentric fully retracted.
- **[Lusk 2010]** Lusk SJ, Hale BD, Russell DM. Grip width and forearm orientation effects on muscle activity during the lat pull-down. *J Strength Cond Res* 24(7):1895–900. https://pubmed.ncbi.nlm.nih.gov/20543740/ — the lats work slightly more with a pronated grip than a supinated one; width makes little difference.
- **[Andersen 2014]** Andersen V et al. Effects of grip width on muscle strength and activation in the lat pull-down. *J Strength Cond Res* 28(4):1135–42. https://pubmed.ncbi.nlm.nih.gov/24662157/ — grips at 1, 1.5 and 2× biacromial width give similar lat activity.
- **[Youdas 2010]** Youdas JW et al. Surface electromyographic activation patterns and elbow joint motion during a pull-up, chin-up, or Perfect-Pullup rotational exercise. *J Strength Cond Res* 24(12):3404–14. https://pubmed.ncbi.nlm.nih.gov/21068680/ — the chin-up works the pectoralis major and biceps more and the pull-up the lower trapezius more. Elbow range is 93 ± 15° (pull-up) and 101 ± 15° (chin-up).
- **[Dickie 2017]** Dickie JA et al. Electromyographic analysis of muscle activation during pull-up variations. *J Electromyogr Kinesiol* 32:30–6. https://pubmed.ncbi.nlm.nih.gov/28011412/ — across pull-up grips the lifting phase works the biceps, brachioradialis and pectoralis major significantly harder than lowering.
- **[Snarr 2017]** Snarr RL et al. Electromyographical comparison of a traditional, suspension device, and towel pull-up. *J Hum Kinet* 58:5–13. https://pmc.ncbi.nlm.nih.gov/articles/PMC5548150 — a standard pull-up grip of 1.5× biacromial width. Lats, biceps and posterior deltoid do not differ between the variations.
- **[Prinold & Bull 2016]** Prinold JAI, Bull AMJ. Scapula kinematics of pull-up techniques: avoiding impingement risk with training changes. *J Sci Med Sport* 19(8):629–35. https://pubmed.ncbi.nlm.nih.gov/26383875/ — front (overhand), wide and reverse (underhand) pull-ups move the humerus, scapula and glenohumeral joint differently. The scapula rotates downward and tilts as the body rises.
- **[Doma 2013]** Doma K, Deakin GB, Ness KF. Kinematic and electromyographic comparisons between chin-ups and lat-pull down exercises. *Sports Biomech* 12(3):302–13. https://pubmed.ncbi.nlm.nih.gov/24245055/ — moving the body under a fixed bar is not the same motion as pulling a bar down: the shoulder and elbow paths differ. So the assisted pull-up should be authored as a body rising under fixed handles, not as a pulldown with the camera flipped.
- **[McKenzie 2022]** McKenzie A, Crowley-McHattan Z, Meir R, Whitting J, Volschenk W. Bench, bar, and ring dips: do kinematics and muscle activity differ? *IJERPH* 19(20):13211. https://pmc.ncbi.nlm.nih.gov/articles/PMC9603242/ — peak shoulder extension at the bottom is 88 ± 9° (bench), 78 ± 10° (bar) and 62 ± 14° (rings). The bench dip has the least forward thoracic lean (12.6 ± 6.5°), and the bar dip more. The triceps lead every dip, and the depth is set by shoulder mobility.
- **[Signorile 2002]** Signorile JF, Zink AJ, Szwed SP. A comparative electromyographical investigation of muscle utilization patterns using various hand positions during the lat pull-down. *J Strength Cond Res* 16(4):539–46. https://pubmed.ncbi.nlm.nih.gov/12423182/ — the wide front pulldown works the lats hardest; the nearest measured pattern for the high rows.
- **[Schoenfeld 2015]** Schoenfeld BJ, Ogborn DI, Krieger JW. Effect of repetition duration during resistance training on muscle hypertrophy. *Sports Med* 45(4):577–85. https://pubmed.ncbi.nlm.nih.gov/25601394/ — reps of 0.5–8 s grow muscle alike.
- **[ACSM 2009]** ACSM position stand: progression models in resistance training. *Med Sci Sports Exerc* 41(3):687–708. https://pubmed.ncbi.nlm.nih.gov/19204579/ — moderate 1–2 s lifting and lowering for hypertrophy.
- **[LF Low Row]** Life Fitness / Hammer Strength Plate-Loaded Iso-Lateral Low Row. https://www.lifefitness.com/en-hk/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-low-row and https://shop.lifefitness.com/products/hammer-strength-plate-loaded-iso-lateral-low-row-outlet — 127 × 122 × 168 cm (L × W × H), 152 kg; separate horns per arm; a fixed stabilising handle for one-arm work.
- **[LF High Row]** Life Fitness / Hammer Strength Plate-Loaded Iso-Lateral High Row. https://lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-high-row — 163 × 145 × 201 cm, 150 kg. Also the pin-loaded MTS Iso-Lateral High Row, with a separate stack per arm: https://www.lifefitness.com.au/commercial/iso-lateral-high-row-mthr
- **[LF DY Row]** Life Fitness / Hammer Strength Plate-Loaded Iso-Lateral D.Y. Row. https://lifefitness.com/en-be/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-d-y-row — 142 × 155 × 203 cm, 163 kg. "Underhand grip, overhead pivot, and a natural arc of motion around the shoulder joint, inspired by Dorian Yates"; up to five 20 kg plates per horn.
- **[LF Iso-Lateral T-bar]** Hammer Strength Iso-Lateral T-Bar Row. https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/iso-lateral-t-bar-row — standing and chest-supported, two independent arms, 10 kg starting resistance per arm: the nearest iso-lateral standing row, but supported.
- **[LF Insignia Row]** Life Fitness Insignia Series Row (selectorized, chest-supported). https://www.lifefitness.com/en-us/catalog/strength-training/selectorized/insignia-series-row — 124 × 141 × 148 cm, 152 kg stack.
- **[LF Insignia ADC]** Life Fitness Insignia Series Assist Dip Chin. https://www.lifefitness.com/en-us/catalog/strength-training/selectorized/insignia-series-assist-dip-chin — 162 × 147 × 221 cm (63.8 × 58 × 87 in), 85 kg stack, 136 kg maximum user. **[HS Select ADC]** Hammer Strength Select Assist Dip Chin: https://lifefitness.com/en-nl/catalog/strength-training/selectorized/hammer-strength-select-assist-dip-chin — fold-away knee pad, multi-position handles.
- **[Titan ADC]** Titan Fitness Plate-Loaded Assisted Pull-Up and Dip Machine. https://titan.fitness/strength/specialty-machines/upper-body/plate-loaded-assisted-pull-up-and-dip-machine/401482.html — 229 cm high × 126 cm wide × 152 cm deep. Knee pad 42.5 × 25.4 × 6.4 cm, fold-up. Pull-up grips 30 mm in diameter, outer pair 75 cm centre to centre, inner neutral pair 33 cm. Dip handles 33 cm long, 30 mm. Plate sleeve 24 cm long, 50 mm.
- **[Titan T-bar]** Titan Fitness Plate-Loaded Standing T-Bar Row. https://titan.fitness/products/scratch-and-dent-plate-loaded-standing-t-bar-row-machine — 100 cm wide × 216 cm deep. Footplates 40 × 22 cm each. 25 mm handles, both vertical (neutral) and horizontal. Sleeve 32 cm, 49 mm.
- **[Body-Solid STBR500]** Body-Solid Pro Clubline T-Bar Row. https://bodysolid.com/content/STBR500_PDS.pdf — 201 × 108 × 48 cm, 74 kg. The pivot ("rotation point") is at the back of the machine; oversized diamond-plate footplate.
- **[Rogue T-bar]** Rogue T-Bar Row product guide. https://support.roguefitness.com/hc/en-us/articles/47963513668372-Product-Guide-Rogue-T-Bar-Row — 193 × 101 cm footprint (76 × 39.75 in, per https://www.garagegymreviews.com/equipment/rogue-t-bar-row-machine).
- **[Atlantis D132]** Atlantis Incline Row (D-132 / "Precision Incline Row"). https://atlantisstrength.com/gym-equipment/d132 and https://www.beyondthebasicsfitness.com/product/atlantis-precision-incline-row/ — selectorized, 141 kg stack; "user rows with feet braced against upper footplates"; neutral and pronated handgrips. No pad angle published.
- **[Precor RSL0310]** Precor Resolute Diverging Seated Row. https://www.topfitness.com/products/precor-resolute-series-diverging-seated-row-rsl0310 — angled triple-grip handles on diverging arms. **[Matrix Ultra]** Matrix Ultra Diverging Seated Row spec sheet: https://cdn.shopify.com/s/files/1/0549/5000/2877/files/Ultra_Diverging_Seated_Row.pdf — dual foot positions.
- **[Kelso, coaching]** Chest-supported shrug / Kelso shrug descriptions: https://elitefts.com/education/exercise-index/chest-supported-shrugs-45-degree and https://www.boxrox.com/?p=256378 — retraction only, elbows straight, no rowing; coaching material, not peer-reviewed.
- **[T-bar coaching]** BarBend, T-bar row: https://barbend.com/t-bar-row/ — torso hinged to about 45°, hip-width feet, soft knees. Coaching consensus; no study tests the angle.
- **[Form refs]** This repo's `exercise-motion/docs/form/pulls.md` (rows, `PULL_TEMPO`, flare and blade measures) and `exercise-motion/docs/form/machines.md` (the seated dip, `hypertrophyTempo`, lever loads).

No study measures an assisted (counterweight) pull-up or dip machine directly; the pull-up and dip studies above are the nearest. No study measures a T-bar row, a lever row or a Kelso shrug by name.

## Equipment

All four canonicals are missing. The conventions below are the library's: metres, +Y up, floor at 0, lifter at the primary station facing +Z, his left at +X (`docs/machine-catalog.md`). "Fit" heights are for the 1.78 m lifter, as the existing machines are fitted.

### `assisted-dip-chin` (14 exercises): counterweighted knee-pad dip/chin station

**What it is.** It covers the labels `Pin-loaded assisted pull-up/dip` (9 exercises: a weight stack) and `Plate-loaded assisted pull-up/dip` (5 exercises: one plate horn). The lifter kneels on a pad at the end of a lever arm, and the counterweight pushes the pad, and so the lifter, upward. The logged weight is **assistance**: the more weight, the easier the rep (catalog: "the difficulty of this exercise decreases as you select heavier loads"). Pin- and plate-loaded differ only in the tower: a stack (85 kg on [LF Insignia ADC]) or a 50 mm sleeve [Titan ADC]. One GLB with a `loading: "stack" | "horn"` variant node (or two GLBs that share every lifter-facing anchor) covers all 14. The reference photos (the dips `26b5…`, `2945…`, `1a05…` and the pull-ups `1ec5…`, `1a15…f011`) all show the same selectorized model.

**Layout, from the photos.** A tower with the stack at the front (+Z). The lifter faces the tower: his face is toward the stack in every side view, and the stack shows between the uprights behind him from the rear camera. Two front uprights lean back over the lifter's head toward the tower top and carry the pull-up handles at their upper ends. On each upright, at hip height, a dip handle points back toward the lifter. A single central knee pad sits on a lever arm that pivots low at the tower base and reaches back under the lifter. Steps (foot plates) sit either side at two heights, so the lifter can climb on. A foot-bar version (standing straight-legged on a bar) is mentioned by the catalog. **Recommendation: model the knee pad only**, which is what the photos show.

**Dimensions.** Footprint about 1.50 m deep × 1.30 m wide × 2.25 m high ([Titan ADC] 152 × 126 × 229 cm; [LF Insignia ADC] 162 × 147 × 221 cm).

| Part | Value | Source |
|---|---|---|
| Pull-up handles, outer pair (overhand/wide) | Horizontal, along X, 30 mm in diameter; the grip zones' centres at ±0.375 m (75 cm centre to centre); each about 0.29 m long, so hands from ±0.23 to ±0.52 | [Titan ADC] |
| Pull-up handles, inner pair (neutral) | Along Z (palms facing in), 30 mm; centres at ±0.165 m (33 cm centre to centre), 0.30 m long. In the photos they angle 20–30° nose-down toward the lifter. | [Titan ADC]; photos `1ec5…` |
| Pull-up handle height | 2.20–2.30 m (photos: just under the top of the 2.25–2.29 m frame). Use 2.25 m, as the dip station's bar (2.26 m). | [Titan ADC] height; photos |
| Underhand (chin) grip | On the horizontal outer bars' inner ends, ±0.20–0.23 m ("near shoulder-width") | catalog |
| Dip handles | Along Z (neutral), 30 mm in diameter, 0.33 m long, at ±0.25–0.28 m (the closer of two settings) or ±0.30–0.33 m (wide; the catalog's chest dip "position them outward"). Height 1.20 m. Reuse `dip-pullup-station`'s `dip_L/R` (1.22 m, ±0.275, radius 0.0198, length 0.29). | [Titan ADC]; existing anchors |
| Knee pad | 0.425 m wide (X) × 0.254 m deep (Z) × 0.064 m thick, level, its top at about 0.55 m in the lowest position | [Titan ADC] size; height *(derived)* |
| Knee-pad lever | Pivot at about (0, 0.25, +0.45) m, i.e. low in the tower, 0.45 m in front of the lifter's knees. Arm about 0.95 m to the pad centre. It swings from about −20° (pad down, about 0.55 m) to +25° (pad up, about 1.25 m) about X. A parallelogram link keeps the pad level; the photos show the pad staying horizontal. | *unsourced*; travel *(derived)* below |
| Foot plates (steps) | Two each side, at about 0.30 m and 0.55 m, 0.25 × 0.15 m | photos; *unsourced* |
| Stack / horn | Stack in the tower in front of the lifter (85 kg [LF Insignia ADC]); plate version: one horn on the tower's front-left, 50 mm × 0.24 m [Titan ADC] | |

**Travel the knee pad needs** *(derived)*. Pull-up, bottom: grip 2.25 m, straight arms at 170° put the shoulder joints 0.67 m lower (1.58 m), the hips 0.50 m below that (1.08 m) and the knees, kneeling with the thighs plumb, 0.44 m lower again: pad top ≈ 0.62 m. Top: the shoulders end about 0.15 m below the grips (chin at the handles), so everything rises about 0.52 m: pad ≈ 1.14 m. Dip, lockout: grips at 1.20 m with straight arms put the shoulders about 0.62 m higher (1.82 m) and the pad ≈ 0.86 m. Bottom: the shoulders drop 0.30–0.35 m (upper arm about parallel), pad ≈ 0.53 m. **The pad must travel 0.53–1.15 m**, which the −20 to +25° swing of a 0.95 m arm gives. On a real machine the pull-up and dip use the same arm.

**Lever and load.** Selectorized assist machines are built close to 1:1, so the pad pushes up with about the selected weight. Model the pad as a contact on the driven node with `normal: [0, 1, 0]` and `share: 1` (the sled's semantics: "fraction of the logged weight the surface presses with along its normal"), or as a known load at the knees in `direction: [0, 1, 0]`, which `LoadAttachment`'s own doc comment names "for assistance". Either way the body weight goes down, the pad pushes up by the logged weight, and the hands take the rest. The pad angle follows the lifter, like the pulldown's stack: drive the lever from the knee anchors' height (`handOnLever`-style) rather than adding an extra.

**Articulated nodes.** `knee_lever` (rotX about its pivot, −20..+25°, the pad kept level by a counter-rotating `knee_pad` child or a parallelogram), `stack` (lifts with the lever at the lever's ratio), `dip_L/R` (optional: rotate 0/180° about a vertical axis for close/wide; most machines have one fixed setting).

**Where the lifter is.** Kneeling on the pad, centred at x = 0, facing +Z (toward the tower), shins pointing back (−Z) over the pad's rear edge, feet hanging behind it (photos). Every surface he touches: both knees on the pad (the front of the knee and the top of the shin), and both hands on the dip handles or the pull-up handles. The feet touch nothing during the set.

### `lever-row` (10 exercises): plate-loaded rows, four different shapes

`equipment-map.ts` sends every plate-loaded "row" except the chest-supported one (`row-machine`) and the chest-supported T-bar (`t-bar-row`) here. The labels are `Bent-over plate-loaded row` (2), `Plate-loaded low row` (4), `Plate-loaded D.Y. row` (2) and `Plate-loaded high row` (2). **They are four distinct machines** with different pivots and handle paths. Build one factory, `leverRowMachine({ model: "bent-over" | "low" | "dy" | "high" })`, with four presets, or four GLBs; one geometry cannot serve them all. Every model is iso-lateral: two independent arms, `pullDegL/R`, each with its own plate horn, like `row-machine`. Each also has a fixed centre handle for one-arm work [LF Low Row], which the unilateral variants hold with the free hand.

| Model | Exercises | Footprint L × W × H | Lifter | Pivot (per arm) | Handle path | Source |
|---|---|---|---|---|---|---|
| `low` | 4 low-to-high low rows | 1.27 × 1.22 × 1.68 m | Seated facing +Z, chest on an upright pad, feet on the floor or on footplates | High in front: about 1.45 m up, 0.55 m ahead of the shoulders | Handles start low and in front (about 0.15–0.25 m below the shoulders at full reach) and swing back **and up** about 15–25° above horizontal (catalog: "handles move at an upward angle") | [LF Low Row]; pivot and angle *unsourced* |
| `dy` | 2 D.Y. rows | 1.42 × 1.55 × 2.03 m | Seated facing +Z, chest on a pad whose top sits at mid-chest (catalog: upper chest "slightly above the top of the chest pad") | Overhead, roughly over the shoulder joint and a little ahead, so the arc is "around the shoulder joint" | Handles start forward at about shoulder height, palms up, and arc back and slightly down to beside the lower ribs and hips | [LF DY Row] |
| `high` | 2 plate-loaded high rows (+ the pin-loaded high row on the same shape) | 1.63 × 1.45 × 2.01 m | Seated facing +Z, thighs under a pad, chest or torso against an upright pad | In front, near the floor: about 0.45 m up, 0.75 m ahead of the hips | Handles start overhead and in front (arms raised about 140–155°) and come down and back to beside the shoulders (catalog: "drive your elbows down and back") | [LF High Row]; pivot *unsourced* |
| `bent-over` | 2 bent-over plate-loaded rows | about 2.0 × 1.2 × 1.0 m *unsourced* | **Standing** facing +Z on a platform, hinged forward, unsupported (the catalog lists lower back, hip extension and trunk extension for both) | Low in front of the feet | Handles hang below the shoulders and rise toward the lower chest | No spec sheet found; see the conflicts |

**Handle sets per model.**
- `low`: angled-down neutral handles ("a pair of fixed handles angled downward that you can grasp with your palms facing in toward each other") and horizontal handles for the underhand variants ("most have two pairs of handles, which include horizontal handles that you can grasp with an underhand grip"). Neutral grips at ±0.18 m, axis pitched 30–40° nose-down. Horizontal grips 0.14 m long, centred at ±0.20 m. *unsourced*
- `dy`: one handle per arm with the palm angled up. Model it as a grip whose axis runs along X, rolled 30–45° toward neutral (semi-supinated), centred at ±0.20 m. *unsourced*
- `high`: one handle per arm, angled about 45° (between neutral and overhand), centred at ±0.25 m at the top of the arc. *unsourced*
- `bent-over`: neutral grips (the "Bent-Over Neutral Grip Linear Machine Row" alias) and horizontal overhand grips, at ±0.18 m and ±0.25 m. *unsourced*

**Seats and pads.** `low`, `dy`: seat 0.43–0.53 m, adjustable (`seat` slideY like `row-machine`); chest pad upright, tilted 8–10° back like `row-machine`'s. `high`: seat 0.45–0.55 m, thigh pad over the thighs 0.12–0.18 m above the seat top and adjustable (catalog: "adjust the thigh pad or seat to a height that lets you position your thighs snugly against the thigh pad while sitting with your feet flat on the floor"); torso pad upright. `bent-over`: a standing platform at about 0.10 m. Whether there is a chest pad is unclear: neither catalog page has instructions, and the muscle list says unsupported.

**Load.** Plates on horns: `hornLoad` (`src/lever-force.ts`), whose moment turns with the arm. The library's two plate-loaded rows still use a fixed-direction share (`LEVERAGE` 0.48 in `neutral-grip-plate-loaded-machine-row.ts`), from before `hornLoad` existed. New specs should use `lever: { pivot, axis, horn }`, which is closer to the truth, especially for the `high` arc's 90° or more of swing.

**Nodes.** `lever_L/R` (rotX about each pivot, with each model's range), `seat` (slideY), `thigh_pad` (slideY, `high` only), `centre_handle` (fixed).

### `pin-row-machine` (9 exercises): selectorized rows

Labels: `Chest-supported pin-loaded row` (5: neutral, overhand, underhand, wide, Kelso shrug), `Pin-loaded incline row` (2), `Pin-loaded high row` (1) and `Pin-loaded row (no chest support)` (1). Again **several shapes**:

1. **Chest-supported seated row** (5 exercises). The photos (`1a15…30c3`, `2925…`) show a seat with no backrest, a small upright chest pad on a post adjustable fore-aft, two independent handle levers pivoting low in front (about 0.45 m up, below and ahead of the chest pad), a footplate angled on the base in front, and the stack tower ahead of the levers. Each lever has a vertical neutral grip at its top and a horizontal grip running inward; levers and stack are linked by a rod and cam. **This is `row-machine` with a stack instead of horns.** Reuse its geometry (pivots ±0.40, 0.45 m up, 0.36 m ahead; chest pad surface at (0, 0.80, −0.10) tilted 8° back; seat 0.48 m, ±0.1 m; neutral grips at ±0.22 / 1.10 m; overhand grips at ±0.21 / 1.29 m), and add:
   - a stack tower in front (about 1.48 m tall, [LF Insignia Row] 124 × 141 × 148 cm overall), whose `stack` node lifts at a fixed rate per radian of lever (`leverLoad`, not `hornLoad`);
   - `chest_pad` depth adjustment: slideZ 0 to −0.12 m (catalog: "Adjust the chest pad to a position that allows you to grasp the parallel handles when your arms are fully outstretched … far enough back that you have to push your shoulder blades forward and apart");
   - longer horizontal grips for the wide variant: 0.30 m long, outer ends at ±0.45 m, so the wide grip's hands sit at ±0.34–0.38 m (one hand-width outside the standard overhand grip; the catalog: "place your index fingers … where you would otherwise place your little fingers");
   - an underhand-capable horizontal grip (the same horizontal bar, gripped from below). The catalog notes "only some machine models have handles that are comfortable to grasp with an underhand grip", and the seat goes higher for it.
2. **High row** (1 exercise). The same shape as `lever-row` `high` with a stack (or one stack per arm: [LF High Row] MTS has "separate weight stacks"), plus an optional foot bar. Build it as the `high` preset with `loading: "stack"`.
3. **Incline row** (2 exercises, no catalog instructions; alias "Atlantis Incline Row"). [Atlantis D132]: selectorized, feet braced against **upper** footplates, neutral and pronated grips. No pad angle or photo is published that I could reach. This is an open question for the owner (see the incline-row family).
4. **Diverging row without chest support** (1 exercise). The lifter sits on a low seat with his feet on footplates, knees mildly bent, torso upright and unsupported. The handles sit on two machine arms driven by cables ("aligned with the cables"; "keep your forearms aligned with the machine's arms connected to the handles") that diverge outward as they come back [Precor RSL0310; Matrix Ultra]. It is closest to the existing `seated-cable-row` station: seat about 0.40 m, footplates about 0.55 m ahead, handles about 0.75 m up.

Nodes for shape 1: `lever_L/R` (rotX −10..60°), `seat` (slideY −0.08..+0.10), `chest_pad` (slideZ), `stack`.

### `standing-t-bar-row` (5 exercises): unsupported standing T-bar row

**What it is.** Label `Standing T-bar row (without chest support)`. A long floor lever pivots at the **back** of the machine, behind the lifter's heels ([Body-Solid STBR500]: "rotation point at the back"). It runs forward between the lifter's feet, carries a handle yoke just ahead of the feet, and ends in a plate sleeve at the front. The lifter straddles the lever on raised footplates, facing the plates (+Z). The existing `t-bar-row` is the chest-supported model (the lever pivots at the front upright, with a chest pad); this one has no pad and the pivot is reversed.

| Part | Value | Source |
|---|---|---|
| Footprint | 1.93–2.16 m long × 1.00–1.08 m wide, about 0.48 m tall at rest | [Rogue T-bar], [Titan T-bar], [Body-Solid STBR500] |
| Footplates | Two, 0.40 × 0.22 m each (or one plate about 0.60 × 0.45 m) | [Titan T-bar] |
| Footplate height | Raised about 0.12–0.20 m, so the bar can go "below their feet" at full extension. Use 0.15 m. | Bodykore (https://bodykore.com/product/signature-series-t-bar-row-g273); height *unsourced* |
| Stance | Close to hip width (catalog; the wide variant says "close to shoulder-width"): heel centres ±0.12–0.15 m, either side of the lever | catalog |
| Pivot | At the rear, about 0.08 m up, 0.35 m behind the heels | *unsourced* |
| Handles | Yoke at about 1.10–1.20 m from the pivot along the lever, about 0.15–0.25 m in front of the toes (catalog: "places the machine's handles just in front of you"). Grip sets: neutral (along Z, ±0.08–0.10 m), semi-neutral (angled 30–45° out and back, ±0.15–0.20 m), horizontal overhand/underhand (along X, centred at ±0.22–0.26 m, 0.14–0.16 m long), wide (outer horizontal ends, hands at ±0.32–0.36 m). 25 mm in diameter. | [Titan T-bar] diameter and grip types; spacings *unsourced* but within the catalog's "slightly outside shoulder width", "near shoulder-width", "clearly outside shoulder width" |
| Plate sleeve | At about 1.40–1.50 m from the pivot, 49 mm × 0.32 m | [Titan T-bar] |
| Lever travel | Rests on a stop with the handles about 0.30 m above the floor. The setup deadlift ("drive through your legs to lift the bar slightly up … just high enough that you can experience resistance … with elbows fully straight") brings the handles to the straight-arm hang, about 0.55–0.62 m. The row lifts them to about 0.88–0.95 m. With the handles 1.15–1.25 m from a pivot 0.08 m up (grips 0.05 m above the lever's axis), that is about 20–24° at the start of each rep and 38–42° at the top. The handles rise about 0.32 m and come about 0.18–0.20 m back toward the lifter (r · (cos 22° − cos 40°)): the catalog's "upward and back toward your torso". The stop allows 0–45°. | *(derived)*: body geometry in the family below |

**Load.** The plates sit beyond the handles, so the hands together carry about r_plate/r_handle ≈ 1.2–1.3× the plate weight, plus the bar's own weight acting at about its middle (a commercial lever is about 15–20 kg, *unsourced*). Use `hornLoad`-style lever physics: the moment is weight × horizontal distance from the pivot, which falls from cos 22° = 0.93 to cos 40° = 0.77 over the rep, so the top is about 17% lighter than the bottom. A fixed share of about 0.6 per hand straight down approximates it if the lever load is not used.

**Nodes.** `lever` (rotX about the rear pivot, 0–35°). No other moving part.

### Existing machines

Nothing in this group uses an existing canonical as-is. Two make good starting points: `row-machine` (its geometry for pin-row shape 1) and `dip-pullup-station` (its dip and pull-up handle anchors for `assisted-dip-chin`). `seated-cable-row` is the posture reference for the diverging row.

## Families

Shared by every row family below unless it says otherwise:

- **Tempo.** `PULL_TEMPO` (`_rows.ts`): pull 1.5 s, squeeze 0.5 s, return 2.2 s, stretch 0.4 s, phase labels from `PULL_PHASES`. Check with `controlledReturn` against the catalog's "avoid letting the weight abruptly yank your arms forward" [ACSM 2009; Schoenfeld 2015].
- **Shoulder blades.** `bladesApart` at full reach (≥ 5° protracted; the catalog's "push your shoulder blades forward and apart") and `bladesTogether` at the finish (≥ 12° drawn back; "pinch a pencil"). The existing rows read 10–15° protracted and 15–20° retracted [Gill, SBS].
- **Finish.** `elbowsReachTorso` ("elbows being level with your torso or slightly behind"): ≥ −2 cm, i.e. the elbows at least level with the torso.
- **Reach.** `armsStraight` (elbow ≤ 15° at full reach) wherever the catalog says "straight elbows" or "fully outstretched".
- **Flare** (`flareDeg`, seen from behind): tucked grips (neutral, underhand) ≤ 30° [Gill, SBS]; overhand ("allow your elbows naturally to flare") 35–65°; wide ("closer to forming a T") ≥ 65°. The library's chest-supported T-bar holds 40–50° where the catalog asks for a balance.
- **Effort posing.** `effort: true`, as both existing machine rows: list contacts, grasps and cue ranges only.
- **Unilateral convention.** The working side is the lifter's **right** (`"R"`), as in `single-arm-underhand-grip-cable-triceps-pushdown.ts`. The other lever stays at its stop (`pullDegL` fixed at 0).

### Family: Standing T-bar row, unsupported (5 exercises; nearest builder: `chest-supported-overhand-grip-t-bar-row.ts` for the grips and lever, `barbell-romanian-deadlift.ts` for the held hinge, `_rows.ts`)

**Movement.** The lifter stands on the footplates straddling the lever, feet close to hip width (heel centres ±0.12–0.14 m; the wide variant ±0.16 m, "close to shoulder width"), facing the plates. Setup: hinge with the hips back and the knees bent until the hands reach the handles, then deadlift the bar a few centimetres off its stop into the working hinge ("your torso should still be meaningfully inclined closer to horizontal than vertical, with your hips mostly bent"). The trunk, hips and knees then **stay fixed** ("maintain the same angle of bend in your hips and knees throughout your set"); only the shoulders, shoulder blades and elbows move.

| Joint | Start (full reach, the setup hinge) | End (top of the row) |
|---|---|---|
| root.pitch (pelvis forward) | 55–62 | same, `steady` |
| Trunk above horizontal | 25–40° (coaching says about 45° [T-bar coaching]; the catalog's "closer to horizontal than vertical" caps it at < 45°) | same |
| hip.flex | 75–85 | same |
| knee.flex | 20–30 ("let your knees shift mildly forward") | same |
| ankle.dorsi | 8–14 | same |
| lumbar.flex / thoracic.flex | −5..+5 / 0..+10 (flat: "keep your lower back flat and chest up") | same |
| neck.flex | −10..0 (neutral with the trunk) | same |
| clavicle.prot | +10..+20 | −10..−20 |
| shoulder.elev / plane | about 60 / 90 (arms plumb under a 60°-pitched trunk) | 45–60 / −60..−80 (neutral, underhand); 60–75 / −20..−40 (overhand, semi-neutral, 45° flare); 75–85 / −10..+10 (wide, near a T) |
| shoulder.twist | 0 (neutral), +15 (overhand), −15 (underhand) | +10..+40 depending on flare |
| elbow.flex | 3–10 | 95–115 |
| forearm.pron | 0 neutral; +30..+45 semi-neutral; +80 overhand and wide; −80 underhand | same |

Hand path *(derived)*: from about 0.58 m to about 0.90 m above the floor, and 0.18–0.20 m back toward the shins and belly along the lever's arc about the rear pivot. The grip finishes 5–12 cm from the lower ribs or upper abdomen. With the feet on 0.15 m plates and the trunk at 30° above horizontal, the shoulder joints sit about 1.25 m up, so straight arms (0.68 m) put the grips about 0.57 m up.

**Engine notes.**
- Support `standing`, feet planted flat on the tilted-zero footplates (`plantBothFeet` at y = 0.15; they are flat plates), `required` heel/ball/toe contacts on the footplate part. Nothing touches the trunk: no `passive` joints.
- Grasps: `machine.grasp(side, "neutral_L|semi_L|overhand_L|wide_L")` on the driven `lever` node, `holdGrasp` styles `neutral` / `overhand` / `underhand`. Both hands are on one rigid yoke: `support.bars: [["grip_L", "grip_R"]]`.
- Load: `lever: { pivot, axis: [1,0,0], horn }` with the plate sleeve as the horn, shared by both hands (a bar between both hands on one lever, as on the preacher curl), or a fixed share of about 0.6 per hand in `direction: [0, −1, 0]`. The lever angle is an extra (like `t-bar-row`'s `liftDeg`) or follows the hands' place on the arc (`handOnLever`). It is a two-key rep.
- Balance: the hips sit behind the heels and the load hangs in front of the toes. The engine's standing rule holds the centre of pressure over the midfoot; with a 40 kg bar and the trunk at 30° that is reachable (as the barbell RDL is). The straight-arm pulldown's note in `pulls.md` warns that a cue-posed (not effort-posed) standing spec cannot shift its hips back, so **pose this by effort**, with the hinge held through `steady` on root.pitch, hip.flex and knee.flex, not locked by `lockAngle` alone.
- The trunk must stay still: `steady` on the pelvis height and pitch and on the trunk's lean (`_standing-cable.ts` holds trunk lean, pelvis, knees and shins `steady` for the same reason).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Feet | Both soles flat on the footplates every frame (≤ 12 mm off): "the entirety of the soles of your feet are in contact with the foot plates" | catalog |
| Stance | Heel centres ±0.10–0.16 m ("close to hip-width"; wide variant "close to shoulder-width" ±0.14–0.20) | catalog |
| Hinge | Trunk 20–45° above horizontal at the start ("meaningfully inclined closer to horizontal than vertical, with your hips mostly bent") | catalog; [T-bar coaching] |
| Knees | 15–35° of knee bend, the knees ahead of the ankles by ≤ 12 cm ("knees should not track far forward … mildly forward") | catalog |
| Held hinge | Hip and knee flexion each change ≤ 4° over the rep; trunk pitch ≤ 3° ("maintain the same angle of bend in your hips and knees throughout your set") | catalog; [Fenwick 2009] |
| Flat back | `checkFlatBack` (lumbar flexion −5..+10° every frame): "keep your lower back flat and chest up" | catalog |
| Neck | `checkNeutralNeck` | — |
| Full reach | `armsStraight` ("elbows straight … resistance … when your elbows are fully straight in the starting position") | catalog |
| Blades | `bladesApart` / `bladesTogether` ("your shoulder blades will naturally move apart", "pinch a pencil") | catalog; [Gill, SBS] |
| Finish | `elbowsReachTorso` ("elbows being level with your torso or slightly behind") | catalog |
| Flare | Per grip, at the top: neutral/underhand ≤ 30° ("tucked fairly close"); overhand/semi-neutral 30–65° ("naturally flare … to a comfortable degree"); wide ≥ 65° ("closer to forming a T-shape") | catalog; [Gill, SBS] |
| Return | `controlledReturn` ("avoid letting the bar drop abruptly in an uncontrolled fashion") | catalog |

**Muscles.** Catalog: primary lats, rear delts, upper back (rhomboids, all trapezius); secondary forearms, biceps, lower back, upper traps. Wide: primary rear delts and upper back, lats secondary. Measured: no T-bar study. The standing bent-over row works the back muscles symmetrically and loads the lumbar extensors more than any supported row [Fenwick 2009], so the erectors should read clearly (a static hold), not lead. Tucked grips lean on the lats and flared grips on the traps and rear delts [Padovan 2025; Gill, SBS]. Underhand slightly favours the biceps, overhand the lats a little [Lusk 2010].

**Clipping and realism risks.** The lever runs between the feet and shins, so keep the shins and ankles (±0.12 m) clear of a 0.05–0.06 m lever: the knees track over the toes, not in. The yoke and handles finish within 5–12 cm of the belly and thighs, so a neutral (narrow) grip's fists come close to the thighs at the top; `keepApart` forearms vs abdomen and thighs as the plate-loaded row does. The plates sit in front of the toes; at the top, keep the knees and shins from meeting the plate edge (a 20 kg plate is 0.45 m across, so its bottom edge rises 0.2 m off the floor). A wide grip's hands at ±0.34 m clear the knees.

**Variants.**

| slug | What differs | Default load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| bent-over-neutral-grip-t-bar-row | Parallel neutral grips ±0.08–0.10 m, palms facing; flare ≤ 30° | 40 kg total (plates) | `PULL_TEMPO` | — | — |
| bent-over-overhand-grip-t-bar-row | Horizontal grips "slightly outside shoulder width" (hands ±0.22–0.26 m), palms back; flare 30–65° | 40 kg total | `PULL_TEMPO` | — | — |
| bent-over-semi-neutral-grip-t-bar-row | Outer angled grips, axis 30–45° out and back, hands ±0.16–0.20 m, `forearm.pron` +30..+45; flare "whichever degree you prefer": allow 20–60° | 40 kg total | `PULL_TEMPO` | — | — |
| bent-over-underhand-grip-t-bar-row | Horizontal grips held palms forward, "near shoulder-width" (±0.18–0.22 m), `forearm.pron` −75..−85; flare ≤ 30° | 35 kg total | `PULL_TEMPO` | — | — |
| bent-over-wide-grip-t-bar-row | Outer horizontal ends, hands ±0.32–0.36 m ("index fingers … where you would otherwise place your little fingers"); stance "close to shoulder-width"; flare ≥ 65° | 30 kg total | `PULL_TEMPO` | — | Catalog: the grip may be "completely horizontal … or angled outward and backward"; pick horizontal |

### Family: Bent-over plate-loaded lever row (2 exercises; nearest builder: the standing T-bar family above, the same body)

Neither exercise has catalog instructions. What the catalog does say: aliases "Bent-Over Overhand Grip Plate-Loaded **Linear** Machine Row", "Bent-Over Neutral Grip Linear Machine Row" and "Bent-Over **Iso-Lateral** Neutral Grip Machine Row"; secondary lower back, hip extension and trunk extension; bodyweight fraction 0.038–0.054 (so the trunk is unsupported); `weightPerSide` for the neutral one. I found no manufacturer page for an unsupported standing iso-lateral bent-over row (Hammer Strength's standing Iso-Lateral T-Bar Row is chest-supported [LF Iso-Lateral T-bar]). **Recommended depiction:** the standing T-bar family's body and checks, on the `lever-row` `bent-over` model. That model has two independent levers pivoting low in front of the platform (about 0.10 m up, 0.50 m ahead of the toes), with handles hanging about 0.55–0.60 m up at full reach, each swinging back and up 20–25° to beside the lower ribs. Its standard form comes from the barbell bent-over row and T-bar row: hinge 20–45° above horizontal, back flat, knees soft and fixed, pull to the lower ribs [Fenwick 2009; T-bar coaching].

**Movement, engine notes, form points, muscles, clipping.** As the standing T-bar family, except: two levers (`pullDegL/R` driven together, `mirrored`), no shared yoke (no `support.bars`), one horn per lever (`hornLoad`), and the handles move apart from the legs (outside the knees) rather than between them. The levers pivot in front, so the handles travel toward the lifter and up; check that the lever arms do not cross the shins at the bottom.

**Variants.**

| slug | What differs | Default load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| bent-over-overhand-grip-plate-loaded-machine-row | Horizontal grips, hands ±0.22–0.26 m, palms back; flare 30–65° | 50 kg total (25 per lever; catalog metric is `weight`) | `PULL_TEMPO` | — | No instructions; machine identity unconfirmed ("Linear" alias suggests a rail-guided handle, not a lever). Owner to confirm the machine. |
| bent-over-plate-loaded-machine-row | Neutral grips (alias "Neutral Grip … Iso-Lateral"), hands ±0.16–0.20 m, palms in; flare ≤ 30° | 25 kg perSide (catalog metric `weightPerSide`) | `PULL_TEMPO` | — | Same; `repsPerSide` metric on a bilateral exercise |

### Family: Seated low-to-high lever low row (4 exercises; nearest spec: `neutral-grip-plate-loaded-machine-row.ts`)

**Movement.** Seated facing +Z, torso upright against the chest pad, feet flat on the floor (the catalog allows footplates or a staggered half-stand; **use feet flat**: it is the library's default and needs no extra parts). Set the seat so "you … finish the lifting phase with your elbows bent by about 90 degrees" and the arm reaches the low handles "with straight wrists and elbows". The handles start low and in front; the hands travel back **and up** about 15–25° above horizontal ("this machine type will normally have its handles move at an upward angle") to beside the lower ribs.

| Joint | Start | End |
|---|---|---|
| root (from `seat.origin`) | y = seat + 0.09, pitch 0..+5 | same, `steady` |
| hip.flex / knee.flex / ankle.dorsi | 85–90 / 80–90 / 0..+10 | same (`passive`) |
| lumbar / thoracic / neck | 0 / 0 / 0 (chest on the pad) | same |
| clavicle.prot | +10..+25 | −10..−25 |
| clavicle.elev | −5..+5 (the hands are low; don't shrug) | 0..+8 (the up-angle lifts the hands a little; "too low … you have to shrug" is the fault) |
| shoulder.elev / plane | 65–75 / 90 (arms forward and about 20° below horizontal) | 30–45 / −60..−80 |
| shoulder.twist | 0 | 0..+15 |
| elbow.flex | 3–10 | 85–100 ("about 90 degrees") |
| forearm.pron | 0..+20 neutral (handles angled down); −75..−85 underhand | same |
| wrist.flex | 0 ±15 ("straight wrists") | same |

Hand path: about 0.40–0.45 m of travel, rising 0.10–0.15 m. Start: grips about 0.15–0.25 m below the shoulder joints and 0.62–0.66 m ahead. End: grips 0.05–0.15 m ahead of the lower ribs, about 0.15 m below the shoulders.

**Engine notes.** Copy `neutral-grip-plate-loaded-machine-row.ts`: `sitOnSeat`, `plantBothFeet`, chest-pad `within` band, `support: { kind: "seated", contacts: [chest rest], passive: ["hip","knee","ankle"] }`, `effort: true`, `steady` on root z. Load each hand with `lever: { pivot: lever_X pivot, axis, horn }` (`hornLoad`); the low row's horn sits in front of the high pivot, so the plate moment grows as the arm swings back toward horizontal. Two-key rep, the lever angle an extra or `handOnLever`. Unilateral: the free hand holds the fixed centre handle (`centre_handle`, a static grasp, `style: "neutral"`; "If your machine has a stationary center handle … you can grasp it with your free hand"), the idle lever stays at its stop, and `mirrored` is dropped. Hold the trunk square to the pad (`lumbar.twist`, `thoracic.twist` within ±5°) so the working side doesn't twist off it.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Chest on pad | `chestOnPad` every frame (≤ 1.5 cm off): "Keep your torso in contact with the chest pad throughout the set" | catalog |
| Feet | Soles flat (≤ 12 mm) | catalog (feet flat option) |
| Reach | `armsStraight`; wrists within ±15° ("Hold the handles with straight wrists and elbows") | catalog |
| Elbow at finish | 80–100° ("finish … with your elbows bent by about 90 degrees") | catalog |
| No shrug | `clavicle.elev` ≤ +10° at the finish ("you have to shrug your shoulders up" is the too-low fault) | catalog |
| Tucked | Flare ≤ 30°; forearm within 15° of the handle's line of travel ("keep your forearms aligned with the direction in which you are rowing") | catalog; [Gill, SBS] |
| Upward path | The grip rises 8–20 cm over the pull | catalog ("upward angle") |
| Finish | `elbowsReachTorso` | catalog |
| Blades | `bladesApart` / `bladesTogether` | catalog |
| Return | `controlledReturn` | catalog |

**Muscles.** Catalog: primary lats, rear delts, upper back; secondary forearms, biceps, upper traps. Measured: no machine study. A tucked seated row favours the lats, and the seated row works the middle traps and rhomboids hardest [Lehman 2004; Padovan 2025]. The low start with the arm at about 70° of flexion is extension-dominant, so the lats and teres major should lead the rear delts.

**Clipping and realism risks.** The forearms and fists pass the belly and the chest pad's edges at the finish: `keepApart` forearm vs abdomen/chest, as the existing row does. The low handles pass close to the thighs and knees at the start: the hands sit about 0.15–0.25 m below the shoulders, i.e. near the top of the pad, not in the lap. An underhand grip's elbows want to sweep the ribs, so hold elbows ≥ 3 cm off the trunk capsule. On one-arm reps the idle lever's handle must not clip the free arm reaching to the centre handle.

**Variants.**

| slug | What differs | Default load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| low-to-high-machine-low-row | Angled-down neutral handles ±0.18 m, palms in | 30 kg perSide | `PULL_TEMPO` | — | Catalog metric includes `repsPerSide` on a bilateral row |
| underhand-grip-low-to-high-machine-low-row | Horizontal handles held palms up, hands ±0.18–0.22 m, `forearm.pron` −75..−85; set the seat 2–3 cm higher (as the pin row's underhand note) | 27.5 kg perSide | `PULL_TEMPO` | — | — |
| single-arm-low-to-high-machine-low-row | Right arm only, neutral handle; left hand on the fixed centre handle | 30 kg (the one lever; catalog `weight`) | `PULL_TEMPO` | Right works; left holds the centre handle, its lever at its stop | — |
| single-arm-underhand-grip-low-to-high-machine-low-row | Right arm only, horizontal handle palm up | 27.5 kg | `PULL_TEMPO` | As above | — |

### Family: Seated D.Y. row (2 exercises; nearest spec: `neutral-grip-plate-loaded-machine-row.ts`)

**Movement.** Seated facing +Z, the mid and lower chest on the pad with the upper chest just above its top edge ("situate the seat where your upper chest can be positioned slightly above the top of the chest pad"). The pad is set so the arms reach the handles straight only with the shoulders "fully rounded forward". Feet on the floor or the foot bar. Grip "with … your palms angled upward" (underhand). The handles arc about an overhead pivot "around the shoulder joint" [LF DY Row]: from forward at about shoulder height, back and slightly down to beside the lower ribs and hips (elbows "slightly behind your torso").

| Joint | Start | End |
|---|---|---|
| root / hip / knee | Seated as the low row: hip 85–90, knee 80–90 | same |
| clavicle.prot | +15..+25 ("fully rounded forward") | −15..−25 |
| shoulder.elev / plane | 80–90 / 90 (arms forward, about level) | 25–40 / −70..−90 (elbows behind, tucked) |
| shoulder.twist | −10..0 | −10..+10 |
| elbow.flex | 3–10 | 85–105 |
| forearm.pron | −45..−70 (semi-supinated: "palms angled upward") | same |

Hand path: about 0.45–0.50 m back, falling 0.05–0.15 m; the grips finish 5–12 cm in front of the lower ribs, level with or just above the navel.

**Engine notes.** As the low row: seated support, chest-pad rest, `passive` legs, effort posing, `hornLoad` on each lever about the overhead pivot. The arc is centred near the shoulder, so the hands' distance from the shoulder hardly changes over the first half of the pull: the elbow bends late. Expect the solve to want to keep the arm straight longer; hold `elbow.flex` ≥ 85° at the end key. Unilateral as the low row.

**Form points.** As the low row, with: chest-pad contact (`chestOnPad`, "Keep your chest in contact with the chest pad throughout the set"); the pad's top edge 3–8 cm below the sternal notch (`sternum` anchor above the pad top: "upper chest … slightly above the top of the chest pad"); `bladesApart` with ≥ 12° protraction ("grasp the handles with straight elbows only when your shoulders are fully rounded forward"); flare ≤ 30° ("tucked fairly close to your sides"); finish with the elbows **behind** the torso (≥ +1 cm: "your elbows being slightly behind your torso", firmer than "level"); `controlledReturn`.

**Muscles.** Catalog as the low row. The underhand grip and the arc down toward the hips are said to emphasise the lower lats [LF DY Row] (manufacturer claim). An underhand grip raises the biceps' share [Lusk 2010; Youdas 2010].

**Clipping and realism risks.** At the finish the supinated fists come to the sides of the belly and hips: keep the knuckles and forearms off the abdomen and the thighs (`keepApart`). The upper chest rides above the pad edge, so the sternum and clavicles must not sink into the pad top as the shoulders round forward at full reach.

**Variants.**

| slug | What differs | Default load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| machine-d-y-row | Both arms, semi-supinated grips ±0.18–0.22 m | 30 kg perSide | `PULL_TEMPO` | — | `repsPerSide` metric on a bilateral row |
| single-arm-machine-d-y-row | Right arm, "underhand grip as your palm faces up" (`forearm.pron` −70..−85); left hand on the centre handle | 30 kg | `PULL_TEMPO` | Right works; left holds the centre handle | — |

### Family: Seated high row, plate- or pin-loaded (3 exercises; nearest builder: `_pulldown.ts` for the overhead arm path and blade depression, `_rows.ts` for the finish)

**Movement.** Seated facing +Z with the lower thighs snug under the thigh pad, feet flat, torso upright against the torso/chest pad ("Keep your torso upright against the chest pad … rather than leaning backward"). Setup: grip the handles standing, then sit; "allow your elbows to straighten … and your arms to raise overhead in line with the machine's resistance". Pull: "Drive your elbows down and back toward your sides … pull your shoulder blades down and back together", finishing with the elbows "slightly behind your torso". The handles travel down and back along the arm's arc about a low front pivot.

| Joint | Start (arms up, stretched) | End |
|---|---|---|
| root | seat + 0.09; pitch −5..+5 (upright) | same, `steady` |
| hip.flex / knee.flex / ankle.dorsi | 90–100 / 85–95 / 0..+10 | same (`passive`) |
| clavicle.elev | +15..+25 (blades "elevate with your arms") | −5..+5 (depressed) |
| clavicle.prot | +10..+20 | −10..−20 |
| shoulder.elev / plane | 140–155 / 50–70 (overhead, about 30–40° forward of vertical, "in line with the machine's resistance") | 25–40 / −50..−80 |
| shoulder.twist | 0..+20 | +10..+30 |
| elbow.flex | 3–10 | 100–120 |
| forearm.pron | +30..+50 (the angled grip between neutral and overhand) | same |

Hand path: from about 0.55–0.62 m above the shoulders and 0.30–0.40 m in front, to about shoulder height, 0.10–0.20 m in front of the chest. About 0.60–0.70 m of arc. The forearms stay in the line of pull ("keep your forearms aligned with the angle in which you are pulling").

**Engine notes.**
- `support: { kind: "seated", contacts: [chest/torso rest, thigh pad pushing down on the thighs (normal [0, −1, 0])], passive: ["hip","knee","ankle"] }`. The thigh pad matters only if the handles pull the lifter up; at a high row's load they pull up and forward, so keep it.
- Grasps on the driven levers. Plate version: `hornLoad`. **Pin version: `leverLoad`** (a stack resists with the same moment at every angle; `src/lever-force.ts`).
- Blades: drive depression with the arm as the pulldown does (`claviclesWithArms`, `clavicleRhythm`), or as a cue range at each key.
- Two-key rep. The unilateral one keeps the left arm at its side or on the centre handle and the left lever at its stop.
- The pin-loaded high row is the same shape and body, with a stack per arm ([LF High Row] MTS). Same builder, a `loading` switch.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Thighs | Thigh pad contact with the lower thighs ≤ 2 cm every frame ("thighs snugly against the thigh pad") | catalog |
| Feet | Flat on the floor (≤ 12 mm) | catalog |
| Upright torso | Trunk pitch within ±5° and changes ≤ 3° over the rep ("Keep your torso in the same position throughout your set rather than progressively leaning backward") | catalog |
| Torso on pad | Chest/torso within 1.5 cm of the pad every frame | catalog |
| Reach | `armsStraight` at the top ("Finish with your elbows fully straightened") | catalog |
| Arms overhead | Upper arm ≥ 130° elevation at the start ("raise overhead") | catalog |
| Blades down | Clavicle elevation ≥ 12° lower at the finish than at the start ("pull your shoulder blades down and back") | catalog; `_pulldown.ts`'s `scapulae-down` |
| Blades back | `bladesTogether` | catalog |
| Finish | Elbows ≥ +1 cm behind the torso ("elbows finishing slightly behind your torso") | catalog |
| Forearms in line | Forearm within 15° of the line from the elbow toward the lever's pivot (pin version: "keep your forearms aligned with the angle in which you are pulling") | catalog |
| Return | `controlledReturn` ("avoid letting the machine's resistance yank your arms up") | catalog |

**Muscles.** Catalog: primary lats, rear delts, upper back; secondary forearms, biceps. Secondary actions include shoulder girdle depression. No machine study; the closest measured pattern is the front lat pulldown, where the lats lead [Signorile 2002; Lusk 2010]. Arms 30–40° forward of vertical make it a blend of pulldown and row, so the lats should lead, then the middle and lower traps and rhomboids.

**Clipping and realism risks.** The overhead start puts the hands near the head: keep the fists ≥ 15 cm from the forehead and face, and the levers outside the shoulders. At the finish the elbows pass the torso pad's edges, so the pad must be narrow (≤ 0.30 m wide). The thigh pad's lower edge sits just above the knees; the knees mustn't sink into it.

**Variants.**

| slug | What differs | Default load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| plate-loaded-machine-high-row | `lever-row` `high`, horns (`hornLoad`) | 30 kg perSide | `PULL_TEMPO` | — | `repsPerSide` metric on a bilateral row |
| single-arm-plate-loaded-machine-high-row | Right arm only; left hand on the centre handle | 30 kg | `PULL_TEMPO` | Right works; left holds the centre handle ("Simultaneously pull your shoulder blade down … and back") | — |
| pin-loaded-machine-high-row | `pin-row-machine` high-row shape, a stack per arm (`leverLoad`); "lower chest" on the pad; optional foot bar (use the floor); catalog "If your machine has a thigh pad" (keep it) | 35 kg perSide | `PULL_TEMPO` | — | `weightPerSide` implies separate stacks; the catalog's chest pad is for the lower chest |

### Family: Chest-supported pin-loaded seated row (4 exercises; nearest spec: `neutral-grip-plate-loaded-machine-row.ts`, a near copy)

**Movement.** Exactly the library's neutral plate-loaded row, on `pin-row-machine` shape 1 with a stack. The photos (`1a15…30c3`) show it: seated upright, no backrest, chest on a small upright pad, feet flat on the angled base plate or the floor, arms forward. Pull to the sides of the torso. Seat: "shoulders approximately level with the parallel handles"; underhand set higher; wide set so the handles are "level with the middle of your chest". Chest pad depth: arms straight only with the blades protracted.

| Joint | Start | End |
|---|---|---|
| root | `seat.origin.y + 0.09`, z = seat − 0.27 (as `SEAT_Z`), pitch +3 | same, `steady` |
| hip / knee / ankle | 85 / 80 / 0 | same (`passive`) |
| lumbar / thoracic / neck | 0 / 0 / 0 | same |
| clavicle.prot | +15 (10–25) | −15 (−10..−25) |
| shoulder.elev / plane | 80 / 90 | neutral and underhand: 35 / −60 (the existing row's end hint); overhand: 55–70 / −20..−40; wide: 75–85 / −10..+10 |
| shoulder.twist | 0 | neutral and underhand 0..+10; overhand +20..+40; wide +30..+50 |
| elbow.flex | 3–8 | 95–110 (wide 85–100) |
| forearm.pron | 0 neutral; +80 overhand and wide; −80 underhand | same |

**Engine notes.** Copy the plate-loaded row spec. Swap the load to `lever: { pivot, axis }` with `leverLoad`: the stack's constant moment, replacing `LEVERAGE` 0.48 along a fixed direction. Swap the machine to `pin-row-machine` and set the `chest_pad` depth per variant so the arms are straight at the blades' protraction. Grasps: `neutral_L/R` or `overhand_L/R` (the horizontal grips), `style` per variant. The wide grip needs the long horizontal grips (hands at ±0.34–0.38 m).

**Form points.** The existing row's checks carry over unchanged: `chestOnPad`, `feet-flat`, `armsStraight`, `palms-in` (neutral only), `shoulders-level` (shoulders within 12 cm of the handles at full reach), `bladesApart`, `bladesTogether`, `elbows-tucked` (neutral and underhand: elbow ≤ 8 cm out from the shoulder), `elbowsReachTorso`, `controlledReturn`. Per variant: overhand flare 35–65° ("Allow your elbows naturally to flare out"); wide flare ≥ 65° ("closer to forming a 'T-shape'") with hands ≥ 1.6× shoulder-joint width apart; underhand palms within 30° of up and handles "just below your lower chest" at full reach (grip 0–12 cm below the sternum anchor).

**Muscles.** Catalog primary lats, rear delts, upper back; secondary forearms, biceps, upper traps (wide: rear delts and upper back primary, lats secondary). Seated row: middle traps and rhomboids high [Lehman 2004]. Narrow tucked grips favour the lats, wide flared grips the traps and rear and side delts [Padovan 2025]. Pronated vs supinated changes the lats only slightly [Lusk 2010].

**Clipping and realism risks.** As the existing row: forearms vs belly and chest, upper arms vs chest at the finish (`keepApart`). The wide grip's elbows sweep out past the chest pad's sides, so keep the pad ≤ 0.24 m wide (it is 0.22 m). An underhand grip's fists end close to the lower ribs. The handle levers pass outside the knees.

**Variants.**

| slug | What differs | Default load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| neutral-grip-pin-loaded-machine-row | Neutral grips ±0.22 m, palms facing; flare ≤ 30° | 55 kg total (stack) | `PULL_TEMPO` | — | Photos show the stack machine; matches the catalog |
| overhand-grip-pin-loaded-machine-row | Horizontal grips ±0.24–0.27 m palms down; flare 35–65° | 50 kg total | `PULL_TEMPO` | — | — |
| chest-supported-underhand-grip-pin-loaded-machine-row | Horizontal grips held palms up ±0.20–0.23 m (or semi-underhand, `forearm.pron` −45..−85: "either type of grip can be similarly used"); seat 2–3 cm higher than overhand | 50 kg total | `PULL_TEMPO` | — | — |
| wide-grip-pin-loaded-machine-row | Hands ±0.34–0.38 m on long horizontal grips, palms down; handles at mid-chest; flare ≥ 65° | 40 kg total | `PULL_TEMPO` | — | Catalog bodyweight fraction 0.054 on a supported row looks wrong (the sibling rows say 0) |

### Family: Pin-loaded row machine Kelso shrug (1 exercise; nearest spec: `neutral-grip-plate-loaded-machine-row.ts` start pose, `smith-machine-shrug.ts` for a shrug's checks)

**Movement.** The same machine and seat as the chest-supported pin row (photos `2925…`: seated, chest on the pad, arms straight forward, neutral grips). **The elbows stay straight**; only the shoulder blades move: from protracted beyond rest ("your shoulder girdles should resemble a slouched posture … pulled forward beyond their normal resting position") to fully retracted ("Pull your shoulder blades as far back as you can"). "The handles will only move a short distance": about 8–12 cm *(derived: clavicle protraction swings the shoulder joint about 0.18 m from the sternoclavicular joint, and 35–45° of swing moves it about 10 cm)*.

| Joint | Start (protracted) | End (retracted) |
|---|---|---|
| Seated base | As the pin row | same |
| clavicle.prot | +18..+25 | −15..−25 |
| clavicle.elev | 0..+5 | 0..+8 (retraction, not a shrug upward) |
| shoulder.elev / plane | 80–88 / 90 | 80–88 / 80–95 (the arm stays pointing forward; the thorax-relative plane hardly changes) |
| elbow.flex | 0–8 | 0–10 |
| forearm.pron | 0 (neutral grips, as the photos) or +80 (horizontal) | same |

**Engine notes.** A two-key rep on the pin row machine with the lever moving only about 10–14° (`pullDeg`). Hold the elbows with `angleWithin(elbow, 0, 10)` in `goals` (every frame), not only key goals. Effort posing will try to row with the arms; the elbow lock and a `steady` on shoulder elevation stop it. Load: `leverLoad` as the pin row. Tempo: `PULL_TEMPO`, or a slower squeeze (a 1 s hold at retraction is common [Kelso, coaching]); keep `PULL_TEMPO` for consistency.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Elbows straight | Elbow ≤ 12° every frame ("while keeping your elbows straight") | catalog |
| Chest on pad | `chestOnPad` every frame ("chest snugly in contact with the pad") | catalog |
| Retraction | Clavicle protraction changes ≥ 30° from start to end ("as far back as you can" / "slouched … beyond their normal resting position") | catalog |
| Start protracted | `bladesApart` with ≥ 15° | catalog |
| Short travel | Grip travels 5–15 cm | catalog ("only move a short distance") |
| No row | Shoulder elevation changes ≤ 8° | [Kelso, coaching] ("no / minimal movement at the shoulder and elbow joints") |
| Feet | Flat (≤ 12 mm) | catalog |
| Return | `controlledReturn` ("in a controlled manner") | catalog |

**Muscles.** Catalog primary upper traps and upper back (rhomboids, all three trapezius heads); secondary forearms. No study of the Kelso shrug. Prone and horizontal retraction work the middle and lower traps and rhomboids [Kelso, coaching, citing EMG work; Lehman 2004 for retraction in rows]. Lats, rear delts and biceps should stay low, since the arm does not move on the trunk. A rear delt or lat reading near the traps means the arm is rowing.

**Clipping and realism risks.** The protracted start rounds the upper back: the sternum must not sink into the pad's top edge while the shoulders roll forward. The arms stay straight in front of the pad, so no forearm–trunk issues.

**Variants.**

| slug | What differs | Default load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| pin-loaded-row-machine-kelso-shrug | Neutral grips (the photos; the catalog allows any) | 60 kg total | `PULL_TEMPO` | — | Catalog lists upper traps first; retraction loads the middle traps and rhomboids most (expect a `muscle-mismatch` warning on the upper traps; that is right) |

### Family: Pin-loaded incline row (2 exercises; nearest spec: `chest-supported-overhand-grip-t-bar-row.ts` for an inclined chest-supported pull, otherwise none)

**What is known.** No catalog instructions. Alias "Atlantis Incline Row". The Atlantis D-132 is selectorized with a 141 kg stack; the "user rows with feet braced against upper footplates"; neutral and pronated grips [Atlantis D132]. Secondary muscles in the neutral variant include the lower back, so some trunk work. I could not confirm the pad angle, whether the lifter lies prone on a pad or sits reclined, or the handle path.

**Recommended depiction** (to be confirmed by the owner before building the machine): a chest-supported incline row on a `pin-row-machine` shape. The chest pad is inclined 40–45° from vertical (as `t-bar-row`'s), with the lifter's chest on it, knees bent and feet braced against footplates above floor level. The arms hang toward handles on two independent levers (pivots low in front), and the lifter rows back toward the lower ribs. Body as the library's chest-supported T-bar row (root.pitch 50–55, trunk on the pad; start shoulder.elev 50–55 / plane 80–90, elbow 5; end shoulder.elev 45–60 / plane −40..−70, elbow 95–105; clavicle.prot +15 → −15), with the stack's `leverLoad`. If the owner prefers not to model a third pin-row shape, **leave both out** until the D-132's geometry is confirmed. Building a guessed machine for two catalog entries without instructions risks a wrong rep.

**Form points** (from the chest-supported rows; no catalog text to quote): chest on the pad every frame; feet braced on the footplates (≤ 1.5 cm); arms straight at the bottom; blades apart then together; elbows level with the torso at the top; neutral grip tucked ≤ 30°, overhand 35–65°; controlled return. Cite [Gill, SBS], [Lehman 2004], [Fenwick 2009] for the supported trunk.

**Muscles.** Catalog: primary lats, rear delts, upper back; secondary forearms, biceps, upper traps, plus lower back for the neutral variant. A chest-supported row takes the lumbar load off [Fenwick 2009], so the lower back should stay low.

**Clipping and realism risks.** As the chest-supported T-bar row: the elbows past the pad's sides, the handles near the pad's lower edge at the bottom, and the knees against the pad post.

**Variants.**

| slug | What differs | Default load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| neutral-grip-pin-loaded-machine-incline-row | Neutral grips ±0.15–0.20 m; flare ≤ 30° | 50 kg total | `PULL_TEMPO` | — | No instructions, machine unconfirmed; lower back listed secondary on a chest-supported machine |
| overhand-grip-pin-loaded-machine-incline-row | Pronated grips ±0.24–0.28 m; flare 35–65° | 45 kg total | `PULL_TEMPO` | — | No instructions, machine unconfirmed |

### Family: Diverging pin-loaded row without chest support (1 exercise; nearest spec: `neutral-grip-cable-row.ts`)

**Movement.** Seated on a low seat, feet on the footplates, knees "mild to moderately mild" bent. Lean forward to grasp the handles with straight elbows, then sit back to an upright torso with the arms "aligned with the cables". Pull the handles back "into a 'proud chest' posture", elbows anywhere from tucked to moderately flared, palms free to rotate; "your knees, hips, and lower back should remain nearly stationary … as you keep your torso upright". The handles diverge: closer together at full reach, wider at the finish [Precor RSL0310; Matrix Ultra].

| Joint | Start | End |
|---|---|---|
| root | seated on the low seat; pitch −3..+3 (upright) | same, `steady` |
| hip.flex / knee.flex | 75–85 / 30–45 (as the cable row's 34–36°) | same |
| lumbar / thoracic | 0 / 0..+5 | 0 / −5..0 ("proud chest") |
| clavicle.prot | +15..+20 | −15..−20 |
| shoulder.elev / plane | 80–90 / 90–100 (hands ±0.10–0.14 m, slightly inside the shoulders) | 35–55 / −50..−70 |
| shoulder.twist | 0 | 0..+20 |
| elbow.flex | 3–10 | 90–105 |
| forearm.pron | +40..+60 (palms angled down-in) | 0..+20 (rotating toward neutral) |

Hands diverge from ±0.10–0.14 m to ±0.20–0.26 m, about 0.40–0.45 m of travel back.

**Engine notes.** The machine: shape 4 of `pin-row-machine` (seat, footplates, two arms on vertical-ish diverging paths with a stack), or as a fallback the `seated-cable-row` station with two D-handles on two cable outlets ±0.12 m apart. Drive the arms from the hands (`handOnLever`). Support `seated`, feet on the footplates, the trunk **unsupported**: no chest contact, `passive` only the legs. `steady` on root pitch and lumbar flexion (Fenwick's still trunk). Load: `leverLoad` per arm, or each hand's cable to its own outlet with `share` = the stack's ratio. Palm rotation: let `forearm.pron` move between the keys (the catalog says "let your palms rotate if that feels natural"); no check on it.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Knees | 10–45° bend ("mild to moderately mild knee bend") | catalog; `pulls.md` cable row |
| Upright, still | Trunk lean ≤ 6°; knees, hips and lumbar move ≤ 5° over the rep ("remain nearly stationary … torso upright") | catalog; [Fenwick 2009] |
| Feet | On the footplates every frame (≤ 1.5 cm) | catalog |
| Reach | `armsStraight` ("Finish with your arms fully outstretched") | catalog |
| Forearms in line | Forearm within 15° of the arm/cable line ("Keep your forearms aligned with the machine's arms") | catalog |
| Blades | `bladesApart` ("without rounding your lower back": lumbar flexion ≤ 10°) and `bladesTogether` ("proud chest") | catalog |
| Finish | Elbows ≥ +1 cm behind the torso ("elbows finishing slightly behind your torso") | catalog |
| Flare | 0–60° ("tucked … or moderately flaring") | catalog |
| Return | `controlledReturn` | catalog |

**Muscles.** Catalog primary lats, rear delts, upper back; secondary forearms, biceps, upper traps. Seated row EMG as above [Lehman 2004]. Unsupported, so the erectors hold the trunk isometrically but should stay below the back muscles; the catalog does not list the lower back.

**Clipping and realism risks.** The handles start close together, so the hands nearly meet in front of the sternum: keep ≥ 4 cm between the fists. At the finish the hands pass outside the ribs: forearms vs trunk `keepApart`. The arms or cables pass over the knees at the start (the knees are bent up toward the handles).

**Variants.**

| slug | What differs | Default load | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| diverging-pin-loaded-machine-row-without-chest-support | The family itself | 50 kg total | `PULL_TEMPO` | — | Machine model not pinned down (Precor Resolute-type diverging arms vs a twin-cable station) |

### Family: Machine-assisted dip (8 exercises; nearest spec: `seated-plate-loaded-machine-triceps-dip.ts` for the dip's arm path and checks, `push-up.ts` for planted contacts)

**Movement.** Kneeling on the assist pad facing the tower, hands on the parallel dip handles "directly under the bases of your palms" with "mostly straight wrists". Start at lockout: elbows straight, arms down by the sides, shoulders set ("pull your shoulder blades back and down"; "avoid letting your shoulders … shrug up"). Lower by bending the elbows, the shoulders extending, through "the full range of motion that your shoulder mobility comfortably permits" (commonly "upper arms … at least parallel to the ground"; triceps dip: "elbows … bent by at least 90 degrees"). Press back to straight elbows. The knees stay bent on the pad throughout; the pad rides up and down with the lifter.

| Joint | Lockout (start key) | Bottom (end key) |
|---|---|---|
| root.pitch (trunk forward lean) | standard 8–18; chest 15–30; triceps 0–8 | same, `steady` |
| hip.flex | standard 5–20; chest 15–35 (the chest dip leans "at your hips"); triceps 0–10 | same |
| knee.flex | 85–100 (kneeling, shins back) | same |
| ankle.dorsi | −30..−45 (feet relaxed behind) | same |
| lumbar / thoracic | 0 / 0..+5 | same |
| clavicle.elev | −5..+5 ("not shrugged") | −5..+10 (some rise is natural at the bottom; ≤ 10) |
| clavicle.prot | −5..−15 ("pull your shoulder blades back") | −5..−15 |
| shoulder.elev / plane | 8–18 / −30..−60 (arms by the sides, hands slightly behind the shoulders) | 60–80 / −75..−95 (upper arm about parallel, behind the trunk) |
| shoulder.twist | +5..+15 | +10..+25 |
| elbow.flex | 3–10 | standard 90–105; chest 90–110; triceps 90–100 |
| forearm.pron | 0 (neutral handles) | 0 |
| wrist.flex | −10..+10 ("mostly straight") | −15..+10 |

Body travel: the shoulders and the pad drop about 0.30–0.35 m from lockout to the bottom *(derived)*. Peak shoulder extension in a bar dip averages 78 ± 10° [McKenzie 2022]: the bottom key's upper arm sits 70–85° behind vertical, in the trunk's frame. Flare (upper arm out from the side, seen from behind): triceps ≤ 15° with "elbows … stacked over your wrists"; standard ≤ 30° ("predominantly pointing backward"); chest 20–45° ("Aiming to flare your elbows less than 45 degrees").

**Engine notes.**
- Support: `kind: "planted"` with `contacts: [hold on each dip handle (the hands: kind "hold" so they can push down and be pulled), rest on the knee pad (anchors kneeFront_L/R, normal [0, 1, 0], share = 1 of the logged weight)]`. The pad's `share` makes the assistance a known upward push, sized by the logged weight. **Engine gap:** a contact `share` was built for a sled on rails; check it accepts a pad on a driven lever node via `carried(m.carrier("knee_lever"), ctx.live)`. If not, use a known load at `kneeFront_L/R` with `share: 0.5` each and `direction: [0, 1, 0]`, plus a zero-share rest contact so the pad can also take what balance needs.
- **Inverted load semantics.** The logged weight is assistance: the lifter's muscles carry body weight minus it. `defaultLoadKg` is then the assistance. The app shows it as `assistanceWeight` (catalog metric). Confirm the build's overload checks and the app's tiles read it that way; the engine has no assisted exercise yet.
- The knee pad's height is set by the knees (`handOnLever`-style, reading `kneeFront` against the pad's arc), so no extra is needed. Grasps: `machine.grasp(side, "dip_L|dip_R")`, style `neutral`, seated in the heel of the hand ("directly under the bases of your palms"), as the seated dip machine does.
- Two-key rep, lockout at start and the bottom at the end key, `hypertrophyTempo("toStart")`: lower 2 s, bottom 0.3 s, press 1.5 s, top 0.4 s. The catalog asks for "a slow and controlled tempo as you approach the bottom", so the 2 s lowering fits. **Pause variants:** bottom pause 2.0 s ("approximately two seconds"), i.e. `{ lower: 2, bottom: 2, raise: 1.5, top: 0.4 }`.
- Plate-loaded versus pin-loaded is the GLB's loading variant only; the lifter is identical.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Lockout | Elbows ≤ 10° at the start key ("until you have fully straightened your elbows") | catalog |
| Depth | Standard and chest: the upper arm ≥ parallel to the floor at the bottom (humerus within 10° of horizontal or below; "upper arms are at least parallel to the ground"); triceps: elbow ≥ 90° ("bent by at least 90 degrees") | catalog; [McKenzie 2022] |
| Within mobility | Shoulder extension at the bottom ≤ 90° (bar dip mean 78 ± 10°) | [McKenzie 2022] |
| Lean | Standard: chest 5–15 cm ahead of the hips seen from the side ("your chest being slightly in front of your hips"); chest dip: trunk 15–35° forward ("mildly lean forward at your hips"); triceps dip: trunk ≤ 10° ("upright torso … avoid leaning forward") | catalog; [McKenzie 2022] (bar-dip thoracic lean exceeds the bench dip's 12.6°) |
| Lean held | Trunk pitch changes ≤ 5° over the rep ("maintain this mild lean throughout your set") | catalog |
| No shrug | Clavicle elevation ≤ +10° every frame ("avoid letting your shoulders … shrug up") | catalog |
| No roll forward | Clavicle protraction ≤ +5° every frame ("avoid letting your shoulders roll forward") | catalog |
| Flare | Triceps ≤ 15° and elbows within 5 cm outside the wrists seen from behind ("elbows should remain stacked over your wrists"); standard ≤ 30°; chest 15–45° | catalog |
| Wrists | Wrist extension ≤ 20° ("mostly straight wrists") | catalog |
| Knees on pad | Both knees on the pad (≤ 2 cm) every frame | catalog ("keep your knees bent on the pad throughout your set") |
| Pause | Pause variants: ≥ 1.8 s stationary at the bottom | catalog ("approximately two seconds") |
| Tempo | `controlled-lowering` (lowering ≥ the press, 1.5–3 s) | catalog; [ACSM 2009] |

**Muscles.** Catalog. Standard dip: primary chest (pec major sternal and clavicular, triceps lateral and medial heads), secondary triceps, front delts. Chest dip: primary chest; secondary triceps, front delts. Triceps dip: primary triceps; secondary chest, front delts. Measured: the triceps lead every dip; the pec major and front delt work clearly [McKenzie 2022]. A more forward lean and wider elbows shift work toward the pecs (coaching consensus; no lean-controlled EMG found). Assistance lowers every muscle's load in proportion; it should not change the ranking.

**Clipping and realism risks.** The dip handles run alongside the hips and the forearms pass the ribs: at the bottom the elbows go behind the trunk and the forearms angle back, so keep the forearms and upper arms off the trunk capsule (`keepApart`). The chest dip's flare clears it; the triceps dip's tuck is tightest. The knee pad is between the knees, and the thighs and knees must rest on it, not sink. The shins and feet hang behind the pad, clear of the lever arm beneath. Keep the head clear of the pull-up handles' uprights as the trunk leans forward in the chest dip (the uprights are about 0.3 m ahead).

**Variants.**

| slug | What differs | Default load (assistance) | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| machine-assisted-dip | Pin-loaded; handles "slightly outside shoulder width" (±0.25–0.28 m); lean 8–18°; flare ≤ 30° | 20 kg total | `hypertrophyTempo("toStart")` | — | Catalog pattern "Horizontal Push" for a dip (a vertical push); primary list mixes triceps heads under "chest" |
| plate-loaded-machine-assisted-dip | As machine-assisted-dip, horn loading | 20 kg total | as above | — | As above |
| pause-machine-assisted-dip | As machine-assisted-dip with a 2 s bottom pause | 20 kg total | `{ lower: 2, bottom: 2, raise: 1.5, top: 0.4 }` | — | — |
| pause-plate-loaded-machine-assisted-dip | As above, horn loading | 20 kg total | as above | — | — |
| machine-assisted-chest-dip | Handles in the wide setting (±0.30–0.33 m); lean 15–30° from the hips; flare 20–45° | 20 kg total | `hypertrophyTempo("toStart")` | — | Reference photos show a mild lean only (about 15°) |
| plate-loaded-machine-assisted-chest-dip | As above, horn loading | 20 kg total | as above | — | — |
| machine-assisted-triceps-dip | Handles in the close setting (±0.22–0.25 m); upright trunk ≤ 8°; elbows tucked over the wrists | 25 kg total | `hypertrophyTempo("toStart")` | — | Primary list includes the pec heads under "triceps" |
| plate-loaded-machine-assisted-triceps-dip | As above, horn loading | 25 kg total | as above | — | — |

### Family: Machine-assisted pull-up and chin-up (6 exercises; nearest builder: `_pulldown.ts` for the arm path, grips and blade checks, `hanging-knee-raise.ts` for a hanging body)

**Movement.** Kneeling on the assist pad, hands on the overhead handles, facing the tower. Start hanging with straight elbows, then "pull your shoulder blades down and mildly arch your middle and upper back to angle your chest slightly upward" (the "proud chest", held through the set). "Pull your chest up toward the handles by driving your elbows down and toward your sides" until "the upper arms [are] close to the sides of the torso and the elbows bent enough that the forearms contact the biceps". Lower under control to straight elbows. The handles are fixed: **the body rises**, the knee pad rising with it, and the hands do not move [Doma 2013].

| Joint | Start (hang, after the blades set) | End (top) |
|---|---|---|
| root.pitch | −5..+5 | −10..0 (slight lean back as the chest rises toward the handles) |
| hip.flex / knee.flex / ankle.dorsi | 0..+15 / 85–100 / −30..−45 (kneeling) | same |
| thoracic.flex | −5..−12 ("mildly arch your middle and upper back") | −5..−12 (held) |
| lumbar.flex | −5..+5 | same |
| clavicle.elev | +10..+20 (set down from the passive hang's +26 in `hanging-knee-raise.ts`) | −5..+5 (depressed) |
| clavicle.prot | 0..+10 | −10..−20 |
| shoulder.elev / plane | 160–172 / overhand 20–35, neutral 40–60, chin-up 55–75 | overhand 40–60 / −10..+20 (elbows down and a little out); neutral and chin 25–45 / −40..−70 (elbows by the sides) |
| shoulder.twist | overhand +20..+40, neutral 0, chin −20..−40 | overhand +10..+30, others 0..−20 |
| elbow.flex | 3–10 | overhand 110–130 (pull-up range 93 ± 15° [Youdas 2010]); neutral 120–135; chin 125–145 ("forearms contact the biceps"; chin-up range 101 ± 15°) |
| forearm.pron | overhand +80; neutral 0; chin −80 (or −45..−80 on angled handles) | same |

Body travel: about 0.50–0.55 m vertically *(derived)*. The shoulder joints go from about 0.67 m below the grips to about 0.10–0.20 m below them; the chin reaches handle height or a little below on overhand, the upper chest closer on chin-ups.

**Engine notes.**
- Support: `kind: "hanging"`, with `contacts` replacing the default: `hold` on each hand's handle plus a `rest` contact on the knee pad (anchors `kneeFront_L/R`, normal up, `share` = 1 of the logged weight). Or the knee push as a known up-load with `direction: [0, 1, 0]`, as for the dips. Same inverted load semantics and the same engine gap.
- Grasps: the outer horizontal handles for overhand (hands ±0.24–0.30 m: "near shoulder-width apart or somewhat wider", 1.3–1.6× biacromial [Snarr 2017]); the inner horizontal sections or angled handles for chin-ups (±0.20–0.23 m); the inner neutral handles for neutral (±0.165 m). Style `hang`/`overhand`, `neutral`, `underhand`. The handles are static, not on a driven node.
- Knee pad driven by the knees' height (as the dips). The root moves about 0.5 m; seed `root.y` from the grip height: about grip.y − 1.04 at the start (the `hanging` posture's 1.22 m under the 2.26 m bar) and about grip.y − 0.52 at the top.
- Two-key rep, `PULL_TEMPO` (pull 1.5 s, squeeze 0.5 s, return 2.2 s, stretch 0.4 s), or `hypertrophyTempo("toEnd")`. The catalog: "actively control the entire descent rather than simply dropping down".
- Effort posing: hold `steady` on the trunk's arch and the knee angle; the solve will otherwise swing the legs under the body or kip with the hips.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Dead hang start | Elbows ≤ 10° at the start key ("arms fully overhead with straight elbows") | catalog |
| Blades set | Clavicle elevation at the start ≤ 20° and ≥ 10° below the passive hang ("pull your shoulder blades down") | catalog; [Prinold & Bull 2016] |
| Proud chest | Thoracic flexion ≤ −3° (extended) every frame ("maintain throughout your set") | catalog |
| Height | At the top the chin (`mouth` anchor) is within 10 cm below the handle line or above it (overhand and neutral: "Pull your chest up toward the handles") | catalog |
| Elbows down | At the top the elbows are ≥ 25 cm below the shoulders and near the sides; flare ≤ 35° (neutral and chin), ≤ 60° (overhand) | catalog ("driving your elbows down and toward your sides") |
| Full flexion | Chin-up and neutral: elbow ≥ 120° at the top ("forearms contact the biceps"); overhand ≥ 105° | catalog; [Youdas 2010] |
| Blades down at top | Clavicle elevation ≥ 12° lower at the top than at the start | `_pulldown.ts` `scapulae-down`; catalog secondary actions ("Shoulder Girdle Depression") |
| Knees on pad | ≤ 2 cm every frame ("keep your knees bent on the pad throughout your set") | catalog |
| Grip width | Overhand hands 1.2–1.8× shoulder-joint width; chin-up 1.0–1.3× ("near shoulder-width") | catalog; [Snarr 2017; Andersen 2014] |
| Controlled descent | `controlledReturn` | catalog |

**Muscles.** Catalog primary biceps, lats (biceps long and short heads, brachialis, brachioradialis, latissimus dorsi, teres major); secondary forearms, rear delts, upper back. Measured: the lats lead every pull-up grip; the chin-up works the biceps and pec major more and the pull-up the lower traps more [Youdas 2010]. Lifting works the biceps, brachioradialis and pec major far harder than lowering [Dickie 2017]. Grip variations do not change lat or biceps activity much [Snarr 2017]. Add these as measured tiers in `src/measured.ts` when the specs land.

**Clipping and realism risks.** At the top the face passes between the handles: keep the nose and chin ≥ 5 cm behind the handles' line and the head between the uprights (an overhand grip at ±0.25 m leaves room; the neutral handles at ±0.165 m put the forearms 12–15 cm from the head's sides). The forearms fold onto the biceps at the top of a chin-up: allow upper arm–forearm contact (soft tissue, ≤ 3 cm) rather than stopping short. The knees ride the pad and the shins hang behind it; at the bottom the feet hang about 0.6 m above the floor and must clear the steps and the lever beneath. The front uprights lean back over the head: check the head and hands against them at the top.

**Variants.**

| slug | What differs | Default load (assistance) | Tempo | Unilateral | Conflicts / questions |
|---|---|---|---|---|---|
| machine-assisted-chin-up | Underhand ±0.20–0.23 m (horizontal or angled-back handles), pin-loaded | 25 kg total | `PULL_TEMPO` | — | — |
| plate-loaded-machine-assisted-chin-up | As above, horn loading | 25 kg total | `PULL_TEMPO` | — | — |
| neutral-grip-machine-assisted-pull-up | Inner parallel handles ±0.165 m, palms facing; photos `1ec5…` | 25 kg total | `PULL_TEMPO` | — | Photo handles angle 20–30° nose-down |
| neutral-grip-plate-loaded-machine-assisted-pull-up | As above, horn loading | 25 kg total | `PULL_TEMPO` | — | — |
| overhand-grip-machine-assisted-pull-up | Outer horizontal handles ±0.24–0.30 m, palms forward; photos `1a15…f011` | 30 kg total | `PULL_TEMPO` | — | — |
| overhand-grip-plate-loaded-machine-assisted-pull-up | As above, horn loading | 30 kg total | `PULL_TEMPO` | — | — |

Assistance defaults assume an 80 kg trained lifter doing a controlled set of about 10 with assistance: 25–30 kg leaves 50–55 kg to lift (about 65–70% of body weight), a moderately hard 10 for someone who needs assistance. A trained lifter who can do bodyweight reps would use 0–10 kg; the app shows the logged number, so a mid value reads more naturally. *unsourced*

## Not feasible as a two-pose rep

None. Every exercise in the group is a rep between two postures. The four pause dips are two-key reps with a 2 s bottom hold in the tempo. The four single-arm lever rows are two-key reps with one lever moving and the free hand on a static centre handle. The Kelso shrug is a short two-key rep with the elbows locked.

Not buildable today, and why:
- **All 38 need a machine that doesn't exist:** `assisted-dip-chin` (14), `lever-row` (10, four shapes), `pin-row-machine` (9, three or four shapes), `standing-t-bar-row` (5).
- **Assisted machines (14):** need (a) a contact or known load on a pad riding a driven lever that pushes **up** with a share of the logged weight, and (b) the logged weight read as assistance (load-bearing = body weight − assistance) through build, QA and app. Neither has been exercised in the engine.
- **Incline row (2):** the machine's geometry is unconfirmed and the catalog has no instructions. Recommend leaving these two out until the owner confirms the Atlantis D-132's shape, or building them as the chest-supported incline pose above, knowingly as a guess.
- **Bent-over plate-loaded rows (2):** no instructions and no manufacturer page for an unsupported standing iso-lateral row. Buildable on the standing T-bar body with a guessed `bent-over` lever model; flag for the owner.

## Coverage check

| # | slug | Family |
|---|---|---|
| 1 | bent-over-neutral-grip-t-bar-row | Standing T-bar row |
| 2 | bent-over-overhand-grip-t-bar-row | Standing T-bar row |
| 3 | bent-over-semi-neutral-grip-t-bar-row | Standing T-bar row |
| 4 | bent-over-underhand-grip-t-bar-row | Standing T-bar row |
| 5 | bent-over-wide-grip-t-bar-row | Standing T-bar row |
| 6 | bent-over-overhand-grip-plate-loaded-machine-row | Bent-over plate-loaded lever row |
| 7 | bent-over-plate-loaded-machine-row | Bent-over plate-loaded lever row |
| 8 | low-to-high-machine-low-row | Seated low-to-high lever low row |
| 9 | underhand-grip-low-to-high-machine-low-row | Seated low-to-high lever low row |
| 10 | single-arm-low-to-high-machine-low-row | Seated low-to-high lever low row |
| 11 | single-arm-underhand-grip-low-to-high-machine-low-row | Seated low-to-high lever low row |
| 12 | machine-d-y-row | Seated D.Y. row |
| 13 | single-arm-machine-d-y-row | Seated D.Y. row |
| 14 | plate-loaded-machine-high-row | Seated high row |
| 15 | single-arm-plate-loaded-machine-high-row | Seated high row |
| 16 | pin-loaded-machine-high-row | Seated high row |
| 17 | neutral-grip-pin-loaded-machine-row | Chest-supported pin-loaded seated row |
| 18 | overhand-grip-pin-loaded-machine-row | Chest-supported pin-loaded seated row |
| 19 | chest-supported-underhand-grip-pin-loaded-machine-row | Chest-supported pin-loaded seated row |
| 20 | wide-grip-pin-loaded-machine-row | Chest-supported pin-loaded seated row |
| 21 | pin-loaded-row-machine-kelso-shrug | Kelso shrug |
| 22 | neutral-grip-pin-loaded-machine-incline-row | Pin-loaded incline row |
| 23 | overhand-grip-pin-loaded-machine-incline-row | Pin-loaded incline row |
| 24 | diverging-pin-loaded-machine-row-without-chest-support | Diverging row without chest support |
| 25 | machine-assisted-dip | Machine-assisted dip |
| 26 | plate-loaded-machine-assisted-dip | Machine-assisted dip |
| 27 | pause-machine-assisted-dip | Machine-assisted dip |
| 28 | pause-plate-loaded-machine-assisted-dip | Machine-assisted dip |
| 29 | machine-assisted-chest-dip | Machine-assisted dip |
| 30 | plate-loaded-machine-assisted-chest-dip | Machine-assisted dip |
| 31 | machine-assisted-triceps-dip | Machine-assisted dip |
| 32 | plate-loaded-machine-assisted-triceps-dip | Machine-assisted dip |
| 33 | machine-assisted-chin-up | Machine-assisted pull-up and chin-up |
| 34 | plate-loaded-machine-assisted-chin-up | Machine-assisted pull-up and chin-up |
| 35 | neutral-grip-machine-assisted-pull-up | Machine-assisted pull-up and chin-up |
| 36 | neutral-grip-plate-loaded-machine-assisted-pull-up | Machine-assisted pull-up and chin-up |
| 37 | overhand-grip-machine-assisted-pull-up | Machine-assisted pull-up and chin-up |
| 38 | overhand-grip-plate-loaded-machine-assisted-pull-up | Machine-assisted pull-up and chin-up |
