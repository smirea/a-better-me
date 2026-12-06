# New upper-body machines: arm machines (curl, triceps, lateral raise, pullover, rotator cuff), forearm, shrug, neck, torso rotation

67 exercises on about 25 machines the library doesn't have yet, in 24 families. Most are single-joint reps on a lever whose axle lines up with the working joint. That suits the engine well: the hand or pad rides an arc (`handOnLever`), a stack loads it through `leverLoad` and plates on a horn through `hornLoad`, and the machine fixes most of the posture. The work is mostly equipment: the catalog label `arm-machine` alone covers twelve distinct machines (preacher, horizontal and high curls, curls with the arms at the sides, three kinds of triceps machine, seated and standing lateral raises, the multi flight, the pullover and the rotator cuff machine). Each comes as a pin-loaded and a plate-loaded version with the same geometry. Three things are hard:

- **Fingers.** Six gripping exercises move only the fingers. The body has no finger joints, and a grasp's finger pose is a fixed preset, so they can't be animated yet.
- **Loads on something other than a hand.** On a lateral raise, pullover, neck or torso-rotation machine the lever pushes on the elbow, the head, the chest or the knees. `LoadAttachment.lever` accepts any body anchor, so this mostly works, but the body has no anchor on the outside of the upper arm, which is where a lateral-raise pad pushes.
- **Reps that aren't two poses.** The alternating hand-over-hand roller, the cheat shrug's dip and drive, and the alternating reverse lunge each need waypoints.

The plate-loaded preacher curl machine that already exists (`preacher-curl-machine`) covers one exercise as it is. Four more need small changes to it, and a sixth would use it as a pin-loaded stand-in (see Equipment). Body numbers below come from the engine's 1.78 m, 80 kg figure (`createBody()`, measured for this dossier). Standing, the shoulder joint is at y = 1.436 m, the elbow at 1.105 m, the wrist at 0.845 m, the hanging `grip` at 0.753 m and the hip at 0.947 m. Seated on a 0.42 m surface (`pelvisBottom` at 0.42), the shoulder joint is 0.574 m above the seat, the base of the neck (`neck` joint) 0.645 m above it, and the `chestFront` 0.475 m above it. The upper arm is 0.331 m from shoulder to elbow, the elbow is 0.26 m from the wrist, and the grip centre is 0.355 m from the elbow. The two shoulder joints are 0.38 m apart, and `BIACROMIAL` (the width across the shoulders) is 0.405 m.

## Sources

- **[Catalog]** The app catalog's own instructions, through `bun exercise-motion/scripts/exercise-brief.ts --concise <slug>`. 52 of 67 have them. The 15 without are listed under each family.
- **[Oliveira 2009]** Oliveira LF, Matta TT, Alves DS, Garcia MA, Vieira TM. Effect of the shoulder position on the biceps brachii EMG in different dumbbell curls. *J Sports Sci Med* 8(1):24–9. https://pmc.ncbi.nlm.nih.gov/articles/PMC3737788/ — the preacher position loads the biceps most near full extension and least at the top.
- **[Pedrosa 2023]** Pedrosa GF, et al. Training in the initial range of motion promotes greater muscle adaptations than at final in the arm curl. *Sports* 11(2):39. https://pmc.ncbi.nlm.nih.gov/articles/PMC9960616/ — use the stretched end of the curl.
- **[Kleiber 2015]** Kleiber T, Kunz L, Disselhorst-Klug C. Muscular coordination of biceps brachii and brachioradialis in elbow flexion with respect to hand position. *Front Physiol* 6:215. https://pmc.ncbi.nlm.nih.gov/articles/PMC4526813/ — biceps alike supinated and neutral; brachioradialis rises as the forearm turns over.
- **[Maeo 2023]** Maeo S, et al. Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position. *Eur J Sport Sci* 23(7):1240–50. https://pubmed.ncbi.nlm.nih.gov/35819335/ — the overhead position grows the long head about 1.5× more.
- **[Kholinne 2018]** Kholinne E, et al. The different role of each head of the triceps brachii muscle in elbow extension. *Acta Orthop Traumatol Turc* 52(3):201–5. https://pubmed.ncbi.nlm.nih.gov/29503079/ — the long head leads with the arm at the side, the medial head from 90° of elevation up.
- **[Soucie 2011]** Soucie JM, et al. Range of motion measurements: reference values and a database for comparison studies. *Haemophilia* 17(3):500–7. https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html — elbow flexion about 145–150° passive; used across the arm families as "fully bent ≥ 125–130° under load" (as `docs/form/arms.md`).
- **[Physio-pedia ROM]** Range of Motion Normative Values. https://www.physio-pedia.com/Range_of_Motion_Normative_Values — forearm pronation and supination 80° each, wrist flexion and extension 60° each in that table (other tables give flexion 80°, extension 70°), radial and ulnar deviation 20°.
- **[O'Driscoll 1992]** O'Driscoll SW, et al. The relationship between wrist position, grasp size, and grip strength. *J Hand Surg Am* 17(1):169–77. https://mayoclinic.elsevierpure.com/en/publications/the-relationship-between-wrist-position-grasp-size-and-grip-stren — people self-select 35° of wrist extension and 7° of ulnar deviation for a maximal grip; at 15° of extension grip falls to two thirds or three quarters.
- **[Atlantis A201]** Atlantis Precision Multi-Forearm, spec sheet. https://cdn.shopify.com/s/files/1/0262/8157/4456/files/A201_-_spec_sheet.pdf and https://atlantisstrength.com/gym-equipment/a201 — one selectorized machine with four stations: seated wrist curls, a roll-up bar, a supination and pronation handle, and a gripping lever. The stack is 93 kg (205 lb).
- **[Wrist roller]** Wrist roller. https://www.wikipedia.org/wiki/Wrist_roller — the rolling action, hand over hand. Rogue wrist roller: https://www.roguefitness.com/rogue-wrist-roller — used at shoulder level.
- **[Speediance forearms]** How to build bigger forearms. https://www.speediance.com/blogs/fitness/how-to-build-bigger-forearms — the coaching cues used here for wrist curls (elbows pinned, wrists turn alone), the roller (curl and extend the wrists through their full range) and cable pronation/supination (elbow at 90° pinned to the side, only the palm turns). This is a vendor blog, the weakest source here, and is used only where nothing better was found.
- **[Gripper]** Grippers. https://www.wikipedia.org/wiki/Grippers — torsion-spring hand grippers, and the "deep set" start with about 19 mm between the handles. Rogue's guide to the CoC key: https://support.roguefitness.com/hc/en-us/articles/47739197784340-Product-Guide-Captains-of-Crush-Key — the 19 mm and 54 mm handle gaps.
- **[Coratella 2020]** Coratella G, et al. Specific adaptations / EMG of lateral raise variations in bodybuilders. https://pmc.ncbi.nlm.nih.gov/articles/PMC7503819 — the lateral raise works the medial deltoid hardest of the shoulder lifts; already the source for `standing-dumbbell-lateral-raise`.
- **[Lateral raise 2025]** Dumbbell versus cable lateral raises for lateral deltoid hypertrophy: an experimental study. *Front Physiol* 2025. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12277279/ — a flatter resistance curve (cable) and a dumbbell grow the side delt alike over 8 weeks (3.3–4.6% thickness). This supports a machine whose resistance is flat across the range.
- **[Life Fitness PL-LR]** Hammer Strength Plate-Loaded Lateral Raise. https://lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-lateral-raise, and Delta Fitness listing https://delta-fitness.com/en/strength/199-hammer-strength-plate-loaded-lateral-raise.html — 114 × 142 × 119 cm, 1 lb starting resistance per arm, four weight horns, back pad angled 25°.
- **[Atlantis E252]** Atlantis standing lateral raise. https://atlantisstrength.com/gym-equipment/e252 — 69 × 206 × 127 cm, rubber foot plates. Retailer: https://www.beyondthebasicsfitness.com/product/atlantis-precision-standing-lateral-raise/ — foot platform adjustable by angle, 44–63°.
- **[Precor RSL0502]** Precor standing lateral raise. https://static.precor.com/sell-sheet/all/RSL/RSL0502-Standing-Lateral-Raise-ENG.pdf — 173 × 102 × 163 cm.
- **[Technogym multi flight]** Selection 900 Multi Flight. https://www.technogym.com/en-SG/product/selection-900-multi-flight_MN3P.html — a standing machine with two independent, height-adjustable arms (130 kg). Panatta Monolith Standing Multi Flight: https://keystonefitness.ca/product/panatta-monolith-standing-multi-flight/ — lateral raises and pec/back flies on the same arms.
- **[Botton 2013]** Botton CE, et al. Electromyographical analysis of the deltoid between different strength training exercises. *Medicina Sportiva* 17(2):67–71. https://lida.sport-iat.de/ta/Record/4029334 — reverse pec deck: posterior deltoid about 90% of maximum, middle deltoid about 48%.
- **[Nautilus pullover]** Nautilus Inspiration Pull Over. https://www.corehandf.com/cdn/shop/files/Product_Pull_Over_Inspiration_Nautilus_Product_Sheet.pdf and https://www.fitnesssuperstore.com/Nautilus-Inspiration-Pull-Over-9-IPPO3-60BZ-p/nau-9ippo360bz.htm — 147 × 147 × 163 cm, 91 kg stack, 1:1, a cam, the axis of rotation marked for alignment with the shoulder, and a claimed "250° of shoulder rotation" (a marketing figure; no shoulder turns that far).
- **[Marchetti 2011]** Marchetti PH, Uchida MC. Effects of the pullover exercise on the pectoralis major and latissimus dorsi muscles as evaluated by EMG. *J Appl Biomech* 27:380–4. Secondary copy: https://www.scribd.com/document/337237624/pullover-pdf — the barbell pullover works the pectoralis major more than the latissimus. Eight subjects.
- **[Reinold 2004]** Reinold MM, et al. Electromyographic analysis of the rotator cuff and deltoid musculature during common shoulder external rotation exercises. *J Orthop Sports Phys Ther* 34(7):385–94. https://pubmed.ncbi.nlm.nih.gov/15296366/ — external rotation at the side loads the infraspinatus and teres minor; side-lying is the strongest. Already cited in `docs/form/shoulders-core.md`.
- **[Decker 2003]** Decker MJ, et al. Subscapularis muscle activity during selected rehabilitation exercises. *Am J Sports Med* 31(1):126–34. https://pubmed.ncbi.nlm.nih.gov/12531769/ — internal rotation at 0° of abduction works the subscapularis.
- **[Rotator cuff machines]** Cybex Classic Shoulder Internal/External Rotation: https://ctxhomegyms.com/products/cybex-classic-shoulder-internal-external-rotation-refurbished — seated internal and external rotation on one selectorized machine. Power Body #06050 Selectorized Rotator Cuff Machine: https://power-body-fitness-inc.webware.io/products/selectorized-rotator-cuff-machine — 137 × 61 × 135 cm, 18 kg (40 lb) stack, adjustable seat, three lever settings. Patent US5738616A, rotator cuff exercise machine: https://patents.google.com/patent/US5738616.
- **[Swinton 2011]** Swinton PA, et al. A biomechanical analysis of straight and hexagonal barbell deadlifts using submaximal loads. *J Strength Cond Res* 25(7):2000–9. https://pubmed.ncbi.nlm.nih.gov/21659894/ — handles at the sides: lower peak moments at the lumbar spine and hip, higher at the knee. This is the nearest studied analogue of a lever deadlift with side handles.
- **[Camara 2016]** Camara KD, et al. An examination of muscle activation and power characteristics while performing the deadlift exercise with straight and hexagonal barbells. *J Strength Cond Res* 30(5):1183–8. https://hhd.fullerton.edu/knes/_resources/pdfs/research-lab/bmep/Camara-%20An%20examination%20of.pdf — the straight bar works the biceps femoris (lifting) and the erectors (lowering) more; side handles shift work toward the quads.
- **[Jo 2022]** Electromyographic examination of hip and knee extension hex bar exercises varied by starting knee and torso angles. https://www.pubmed.gov/35520010/ — hex-bar starts at included knee angles of 128°, 112° and 98° (52°, 68° and 82° of flexion) with the hips at 60–70°.
- **[Lee 2018]** Lee S, et al. Conventional and Romanian deadlift EMG, kinetics and kinematics. https://pmc.ncbi.nlm.nih.gov/articles/PMC6323186/ — RDL hip flexion 80 ± 16°, knee 34 ± 13°. Already the RDL source in `docs/form/hinges.md`.
- **[Schellenberg 2015]** Schellenberg F, et al. (split squat joint moments). Already cited in `docs/decisions/exercise-motion.md`: front knee 1.14 N·m/kg, rear knee 1.71 N·m/kg in a split squat.
- **[Ekstrom 2003]** Ekstrom RA, Donatelli RA, Soderberg GL. Surface electromyographic analysis of exercises for the trapezius and serratus anterior muscles. *J Orthop Sports Phys Ther* 33(5):247–58. https://pubmed.ncbi.nlm.nih.gov/12774999/ — of ten exercises, the shrug works the upper trapezius hardest.
- **[Pizzari 2014]** Pizzari T, et al. Modifying a shrug exercise can facilitate the upward rotator muscles of the scapula. *Clin Biomech* 29(2):201–5. https://pubmed.ncbi.nlm.nih.gov/24342452/ — a shrug with the arms at 30° of abduction works the upper and lower trapezius more than at 0°. (The catalog's machines hold the arms near 0–15°.)
- **[Hammer shrug]** Hammer Strength Plate-Loaded Seated/Standing Shrug. https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-seated-standing-shrug — handles at the sides, two weight horns, 11 kg (25 lb) starting resistance, adjustable seat. One machine is both the catalog's "Seated plate-loaded shrug" and a standing shrug machine.
- **[Nautilus leverage deadlift/shrug]** Nautilus Leverage Deadlift Shrug NPL3006 product sheet. https://shop.corehandf.com/cdn/shop/files/Nautilus_Leverage_Deadlift_Shrug_NPL3006_Product_Sheet.pdf — 188 × 156 × 79 cm (L × W × H), swivel handles.
- **[Conley 1997]** Conley MS, et al. Specificity of resistance training responses in neck muscle size and strength. *Eur J Appl Physiol* 75(5):443–8. https://pubmed.ncbi.nlm.nih.gov/9189733 — head-extension training (3 × 10 RM, 17.9 → 23.9 kg) grew the splenius capitis and the semispinalis capitis and cervicis; neck size doesn't change without neck-specific work.
- **[Youdas 1992]** Youdas JW, et al. Normal range of motion of the cervical spine: an initial goniometric study. *Phys Ther* 72(11):770–80. https://experts.umn.edu/en/publications/normal-range-of-motion-of-the-cervical-spine-an-initial-goniometr/ — cervical active range of motion by age and sex. All six ranges fall with age. The age-group table wasn't readable from search; the numbers below lean on the commoner norms (flexion 45–50°, extension 45–60° or more, side bend 45°) and stay inside the engine's limits.
- **[Hammer 4-way neck]** Hammer Strength Plate-Loaded 4-Way Neck. https://shop.lifefitness.com/products/hammer-strength-plate-loaded-4-way-neck — 36 × 60 × 69 in (91 × 152 × 175 cm, D × W × H), four horns, 1 kg (2 lb) starting resistance, a rotating head pad. Nautilus One Four-Way Neck: https://cdn.shopify.com/s/files/1/0134/3275/0138/files/Nautilus_One_Product_Sheet.pdf — 163 × 117 × 145 cm, 116 kg (255 lb) stack.
- **[Vinstrup 2015]** Vinstrup J, et al. (elastic vs machine torso twist EMG). https://pubmed.ncbi.nlm.nih.gov/26557405/ — the machine twist works the external oblique more than an elastic twist.
- **[Rystedt 1997]** Rystedt MF. An electromyographic study of trunk muscle activity during exercise on a rotary torso unit. https://commons.und.edu/pt-grad/391 — the rotary torso machine works the rectus abdominis, both obliques and the erector spinae.
- **[Rotary torso specs]** Cybex Eagle NX Torso Rotation. https://www.lifefitness.com/en-eu/catalog/cybex/cybex-products/cybex-eagle-nx-torso-rotation — 117 × 119 × 200 cm, starting positions every 10° each way, 93 kg stack. Nautilus Inspiration Rotary Torso: https://www.corehandf.com/products/inspiration-rotary-torso — range of motion set from −60° to +60°. Hoist RS-1602 Rotary Torso: https://www.hoistfitness.com/products/rs-1602-rotary-torso — starting positions at 40, 60, 80 and 100° from facing forward.
- **[Hammer combo twist]** Hammer Strength Ground Base Combo Twist. https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/ground-base-combo-twist and https://www.lifefitness.com.au/commercial/combo-twist-gbct — ground-based: push with one arm and pull with the other at once, resisting rotation both ways; two plate-storage horns; 150 × 150 × 122 cm (59 × 59 × 48 in).
- **[Hammer MTS biceps]** Hammer Strength MTS Iso-Lateral Biceps Curl. https://www.lifefitness.com.au/commercial/iso-lateral-bicep-curl-mtbc — 97 × 148 × 150 cm, separate stacks per arm. War Strength Iso High Bicep Curl: https://gymstore.com/war-strength-iso-high-bicep-curl — 102 × 157 × 150 cm, 55 kg stack per side.
- **[Schoenfeld 2015]** Schoenfeld BJ, Ogborn DI, Krieger JW. Effect of repetition duration during resistance training on muscle hypertrophy. *Sports Med* 45(4):577–85. https://pubmed.ncbi.nlm.nih.gov/25601394/ — reps of 0.5–8 s grow muscle alike. This is the basis for `hypertrophyTempo` and `LIFT_FIRST`.

Default loads in the variants tables are estimates for an 80 kg trained lifter doing about 10 controlled reps. No source gives them. For a plate-loaded lever they are the plates' weight, not counting the bare arm.

## Equipment

None of the group's canonical ids are built: `arm-machine`, `forearm-machine`, `shrug-machine`, `neck-machine`, `torso-rotation`, `split-squat-stand`. Each is a cluster of visibly different machines. The app's equipment photos (`app-ios/Assets/EquipmentImages/<id>.webp`) and the catalog's reference frames were checked for every model below. Where no manufacturer publishes a dimension, the number given is **fitted to the 1.78 m lifter** from the body measurements above, the way `preacher-curl-machine` was fitted (`docs/decisions/exercise-motion.md`: "A machine is fitted to the lifter it is built for"). Each one is marked *fitted*. Every lever axle below lines up with the joint it turns, because the catalog asks for that every time ("align your elbows/shoulders with the pivot points").

General rule for every lever model: one node per independently moving arm (`arm_L`/`arm_R` for iso-lateral machines, one `lever` where one frame carries both hands), plus a `seat` slide. A pin-loaded model adds a `stack` node that lifts at a fixed rate per radian (as `abCrunchMachine` does with `CRUNCH_LIFT`); a plate-loaded one adds `horn_L/R` points (as `preacher-curl-machine` does). The pin and plate versions of one machine can share a GLB builder with a `loading: "stack" | "horn"` switch. The pose and the form are identical; only the load law changes (`leverLoad` against `hornLoad`).

### Existing: `preacher-curl-machine` (plate-loaded, one lever under both hands)

The seat top is at 0.52 m (rail −0.08..+0.12). The 0.52 × 0.40 m arm pad sits at 45°, with its surface origin at (0, 0.90, 0.02). The lever axle is at (0, 0.797, 0.186), axis X, range −150°..+10°. The two handles, Ø 34 mm and 0.20 m long, are at x = ±0.18, 0.36 m from the axle. There is one horn on the lifter's left, 0.20 m out along the forearm.

| Exercise | Serves? | What it needs |
|---|---|---|
| `single-arm-plate-loaded-machine-preacher-curl` | **Yes, as is.** | One hand on `handle_R` (or L), `hornLoad(g, 1.0, …)`. The free hand rests on the top of the pad (catalog: "hold onto the top of the arm pad"): a `braceHandOnSurface` on `arm_pad`. The reference photos show a Hammer-style machine with independent arms; one shared lever with the other handle idle looks the same from the app's camera. |
| `pin-loaded-machine-preacher-curl`, `single-arm-pin-loaded-machine-preacher-curl` | **Geometry yes, loading no.** | Same pad, axle and reach, but a stack: the reference frames show a Cybex-style tower in front of the pad with one curved bar handle (palms up-and-in). Add `loading: "stack"` to the builder: a stack tower ahead of the pad and a cam at the axle, the load through `leverLoad`, no horn. Until then the plate GLB is an honest stand-in only if `leverLoad` (flat moment) is used, not `hornLoad`. |
| `machine-horizontal-biceps-curl` | **Needs a pad-angle state.** | The catalog's "horizontal" curl puts the upper arms on a near-level pad: armpits just behind it, the top of the pad near the armpits. Add `padAngleDeg` (45 today; 15–20 for this one). The axle moves with the pad so it stays under the elbows, at 0.30–0.31 m down the pad from its top edge. The catalog also allows a straight or EZ bar attachment: one bar between both handles, `support.bars`. |
| `plate-loaded-machine-triceps-extension` | **Needs an extension mode.** | The catalog's first option is the "plate-loaded preacher curl/triceps extension combo": the same machine, with the handles set *back* so the elbows start fully bent. Today the horn hangs below and in front of the axle, so curling lifts it; pressing the handles away would lower it, and the plates would help instead of resist. Add `mode: "extension"`: the handle arm re-pinned about 150° back on the axle, with the horn arm fixed so that straightening the elbows lifts it (horn behind and below the axle at the bent start). |
| `machine-triceps-extension` (pin) | **Needs an extension mode and a stack.** | "Pin-loaded triceps extension (with angled arm pad)" or "… combo". The reference frames (Hoist-style) show a steeper pad. The lifter leans in, the upper arms run down-forward about 30–40° below level, and the neutral handles are behind the forearms at the bent start. The same builder covers it with `mode: "extension"`, `loading: "stack"`, `padAngleDeg` ≈ 35. |

The other curl and triceps machines (high curl, curl with the arms at the sides, overhead extension, pushdown) need their own models, below.

### `arm-machine`: twelve distinct models

1. **Preacher, horizontal and extension combo.** These are the `preacher-curl-machine` changes above (pad angle, extension mode, stack loading). No new GLB.

2. **Iso-lateral high biceps curl** (pin: two stacks, one per arm; plate: two horns). Catalog labels: "Pin-loaded iso-lateral high biceps curl", "Plate-loaded iso-lateral high biceps curl". References: Hammer Strength MTS Iso-Lateral Biceps Curl, 97 × 148 × 150 cm; War Strength Iso High Bicep Curl, 102 × 157 × 150 cm, 55 kg per side. The equipment photos show a central seat and two upright frames, each carrying an arm pad at shoulder height with a lever beyond it. *Fitted:*
   - Seat top 0.45–0.60 m on a rail. At 0.50 m, the shoulder joints are at y = 1.07.
   - Upper arms rest on two pads in front of the lifter, out to the sides: `shoulder.elev` 85–90°, `shoulder.plane` 40–50° (half-way between straight out and straight ahead). Each pad is 0.20 × 0.12 m and slopes 5–10° down toward the elbow. It supports the back of the distal upper arm, its far end 0.04 m short of the elbow.
   - Each axle sits through its elbow, 0.331 m out along the upper arm. For the left arm at plane p the axis is horizontal and perpendicular to the upper arm: (−sin p, 0, cos p) for L, and mirrored for R. That puts the elbows about (±0.42, 1.07, 0.23) at p = 45°.
   - The handle reaches 0.355 m from the axle, set for palms up (`forearm.pron` −75 to −85).
   - Lever range from 0° (straight elbow) to 140°.
   - Nodes: `arm_L`, `arm_R`, `seat`, and `stack_L`/`stack_R` or horns.

3. **Seated curl with the arms at the sides** (pin and plate). Labels: "Pin-loaded biceps curl with arms at side", "Plate-loaded biceps curl with arms at side". The photos show a seat and backrest, with an arm pad on each side behind the lower triceps and a lever on each side whose axle is outside the elbow. *Fitted:*
   - Seat top 0.45 m (rail ±0.08). Backrest upright, 5–10° reclined.
   - Elbow axles on axis X at y = seat + 0.24, z = +0.05 to +0.08, x = ±0.21.
   - Upper arms nearly vertical, 10–20° forward and 15–20° out, so the straight-arm hand clears the seat's sides. A hand hanging straight down from an elbow at seat + 0.24 reaches 0.115 m *below* the seat top, beside the hip. So keep the seat pad at most 0.30 m wide at the front and the hands at |x| ≥ 0.23.
   - Arm pads 0.16 × 0.10 m behind each lower upper arm.
   - Handles 0.355 m from the axle, underhand (palms forward, `forearm.pron` −80 to −85).
   - Range 0–135°.
   - The Hammer plate version (photo) has independent arms (`arm_L/R`). The pin version has one stack and both arms on one cam; drive it from the mean, as the preacher does.

4. **Overhead triceps extension** (pin and plate). Labels: "Pin-loaded overhead triceps extension", "Plate-loaded overhead triceps extension". The photos show a seat with a tall backrest reclined about 15°, and an overhead handle (a bar with angled ends) on a lever whose axle runs across, above the head and in front of it. The plate model (Hammer-style) has iso-lateral arms and horns behind. Both may carry a foot pedal for setup, which the rep doesn't need (draw it static). *Fitted:*
   - Seat top 0.42–0.55 m, backrest 10–15° back.
   - Upper arms beside the head: `shoulder.elev` 150–160°, `shoulder.plane` 70–90° (elbows forward and tucked, 0.12–0.18 m apart more than the head's width, |x| ≈ 0.15–0.17).
   - Axle on axis X through both elbows, at about shoulder + 0.30 m in y and 0.10–0.14 m ahead of the shoulder line in z.
   - Handle 0.34–0.36 m from the axle.
   - Range 0° (straight) to 145°. The handle passes 0.06–0.10 m behind the occiput at the stretch.

5. **Triceps pushdown machine** (pin and plate). Labels: "Pin-loaded triceps pushdown", "Plate-loaded triceps pushdown". The catalog describes two layouts: axles in front of the back pad lined up with the elbows, or axles behind the seat. The pin photo (Technogym-style) shows the first; the plate photo (long arms with ball handles) shows the second. **Build one model with the axles at the elbows.** The catalog requires the upper arms to stay still ("Avoid letting your elbows move forward through shoulder motion"), and with a hand on a lever turning about a point behind the seat, the upper arm must move. The existing `seated-dip-machine` is that second layout, and it moves the shoulder, so it can't stand in. *Fitted:*
   - Seat 0.45 m, back pad upright (0–10°).
   - Axles on axis X at y = seat + 0.24, z = 0 to +0.05, x = ±0.21.
   - Arm pads behind the upper arms.
   - Neutral handles (palms in) 0.355 m from the axle.
   - Range 0–130°, with the handles at chest height at the start and beside the hips at lockout. As for the curl, the seat must be narrow at the front so the hands pass.

6. **Seated lateral raise** (pin and plate). Labels: "Seated pin-loaded lateral raise", "Seated plate-loaded lateral raise". In both photos the lifter sits with his back to the machine. The pin version (catalog reference frame) has arm pads at the elbows and short handles ahead of them on lever arms that come from behind the backrest at shoulder height. The plate version is the Hammer Strength PL-LR: 114 × 142 × 119 cm, back pad at 25°, 0.5 kg starting resistance per arm, four horns. The catalog notes chest-pad models that face the stack; the reference photo shows back-to-the-stack, so build that one. *Fitted:*
   - Seat top 0.42–0.55 m. The shoulder joint must meet the axle, so at seat 0.45 the axle is at y = 1.02.
   - Axles along Z (fore-aft) through each shoulder joint (x = ±0.19), with the hubs 0.12–0.15 m behind the shoulder, behind the backrest.
   - Elbow pads (0.15 × 0.10 m, roller-shaped) on the outside of each arm just above the elbow: 0.27–0.30 m from the axle along the arm, the pad surface at |x| ≈ 0.25 with the arm hanging.
   - Handles 0.30–0.35 m ahead of the pad, vertical (palms in), riding the same lever.
   - Lever range from a stop at 10–15° (arms hanging, just off the sides) to 95°.
   - Back pad on the PL-LR 25° back. Pin version upright, or 10° back.
   - The pad/handle lever must rotate as one rigid body about the Z axis, which holds the forearms pointing forward and the upper arm's twist constant. That is right: it is the pad, not the hand, that carries the load.

7. **Standing lateral raise** (pin and plate). Labels: "Standing pin-loaded lateral raise", "Standing plate-loaded lateral raise". In the catalog reference frames (pin), the lifter stands on a raised foot plate facing the stack. Two lever arms hang from cam hubs on the column at shoulder height, about 0.35 m ahead of the shoulders, and their handles sit just in front of the thighs. Atlantis E252: 69 × 206 × 127 cm, foot platform adjustable. Precor RSL0502: 173 × 102 × 163 cm. The plate equipment photo shows the same layout on a plate column. *Fitted:*
   - Hub axles along Z through each shoulder joint (x = ±0.19) at a fixed height of 1.60 m.
   - A foot plate 0.60 × 0.45 m, adjustable 0.10–0.25 m in height. At 0.164 m it puts the lifter's shoulder joints (1.436 m standing) on the axles.
   - Hubs at z = +0.35 m from the shoulder line, toward the machine.
   - A bent lever from each hub back to a handle 0.62–0.66 m from the axis (shoulder to grip with 10–20° of elbow bend), neutral, beside the front of the thigh. Handle height at rest ≈ foot plate + 0.80 m.
   - Range 0° (rest, at about 10° of abduction) to 90°.
   - Nodes `arm_L`, `arm_R`, `foot_plate` (slide Y), and a stack or horns.

8. **Standing multi flight** (pin). Labels: "Standing multi flight", "Standing pec fly". References: Technogym Selection 900 Multi Flight (130 kg), Panatta Monolith Standing Multi Flight. The equipment photo shows one column with two independent arms. Each arm sits on a head that slides up and down the column and can be turned to set the start angle, and ends in a long straight handle. There is a floor foot plate. Five exercises use it in four layouts (see the multi-flight family). *Fitted:*
   - Each arm's axle runs horizontal and perpendicular to the column face (the machine's Z axis).
   - The carriage height runs 0.85–1.75 m, so the axle can meet a standing shoulder (1.44 m, or 1.60 on a 0.16 m plate) or the shoulders of a lifter hinged to a near-horizontal trunk (0.90–1.00 m).
   - The handle sits 0.60–0.66 m from the axle, and its start angle is adjustable in 15° steps.
   - Lever range 0–180° (the pullover starts with the handle overhead).
   - Nodes: `carriage_L/R` (slide Y), `arm_L/R` (rotate), `stack`.

9. **Pullover** (pin and plate). Labels: "Pin-loaded pullover", "Plate-loaded pullover". The catalog reference frames show a Nautilus-style machine. There is a seat with a tall back pad and a belt, and a U-shaped lever with an elbow pad on each side and a curved bar running across over the head. The axle sits level with the shoulders, outside them. A foot pedal ahead of the seat is for setup only. On the pin version the stack is behind the lifter; on the plate version the horn sits at the end of a long arm out behind, about 0.5 m high. Nautilus Inspiration Pull Over: 147 × 147 × 163 cm, 91 kg stack, cam. *Fitted:*
   - Seat top 0.42–0.55 m (gas-adjusted), back pad reclined 10–15°, a lap belt.
   - Axle on axis X through both shoulder joints. At seat 0.48 that is (0, 1.05, −0.02).
   - Elbow pads (0.18 × 0.10 m, curved) 0.28–0.31 m from the axle on the back of each upper arm. The pad faces press forward-down on the arm, at |x| ≈ 0.20.
   - The bar is 0.75 m wide, Ø 32 mm, 0.45–0.50 m from the axle, curving across in front of and above the head.
   - Lever range ~150°, from the arms up and slightly back (`shoulder.elev` ≈ 160–170°) to the elbows at the sides (≈ 10–20°).
   - Foot pedal and foot bar static. Nodes `lever`, `seat`, `stack` or horn.

10. **Rotator cuff machine** (pin). Label: "Rotator cuff machine". The equipment photo shows a column with a stack, a narrow pad on a frame (the upper-arm pad) and a long flat platform. References: Cybex Classic Shoulder Internal/External Rotation (seated, both directions); Power Body #06050, 137 × 61 × 135 cm, 18 kg stack, three lever settings, adjustable seat. Model the **seated, arm-at-the-side** version that Cybex and Power Body describe. *Fitted:*
   - Seat 0.45 m.
   - The working upper arm hangs beside the trunk, abducted 10–20° (a pad between arm and ribs, like the towel roll in [Reinold 2004]), against a vertical upper-arm pad on the outside.
   - Elbow at 90°. The axle is vertical (axis Y) through the shoulder joint and elbow, at x = ±0.20–0.22, z ≈ 0.
   - A forearm pad or handle on the lever, 0.25–0.30 m from the axle at the wrist, neutral grip.
   - Lever range ±80° about forearm-forward.
   - One machine serves both directions by re-pinning the lever or reversing the cam. Model it as a `direction: "external" | "internal"` state that flips the sign of the stack's moment.

### `forearm-machine`: four models

1. **Multi-forearm** (pin). Labels: "Multi-forearm", "Wrist curl machine". The Atlantis A201 has one stack (93 kg) and four stations: seated wrist curls, a roll-up bar, supination/pronation, and a gripping lever. The equipment photo shows a seat, a horizontal forearm pad ahead of it, and a rotating head at the pad's front end carrying the attachments, with the stack behind. The "Wrist curl machine" photo is a narrower column with a pad on top and a bar at its front edge, the same wrist-curl station on its own; one model covers both labels. *Fitted:*
   - Seat top 0.45 m.
   - Forearm pad 0.40 × 0.18 m, horizontal, its top at 0.70–0.75 m (about 0.25 m above the seat, the height of forearms held with the elbows at 90° and the upper arms 30–45° forward). Its front edge is at z ≈ +0.45 from the hip.
   - A rotating head at the pad's front end, its axis coaxial with the wrists, with interchangeable attachments:
     - (a) a wrist bar: straight, Ø 30 mm, 0.45 m long, 0.08 m beyond the axis, axis X;
     - (b) a roller: Ø 50 mm, 0.40 m long, axis X, turning freely against the stack through a strap;
     - (c) a pronation/supination handle: a vertical Ø 32 mm grip on a disc whose axis lies along the forearm (axis Z), one at a time;
     - (d) a gripping lever: a fixed back bar and a front bar on a short lever, 50–60 mm apart open.
   - Nodes: `head` (rotate about its axis), `roller` (rotate), `grip_lever` (rotate a few degrees), `seat`, `stack`.

2. **Seated plate-loaded gripper.** Label: "Seated plate-loaded gripper". The photo shows a low bench seat at the back and an inclined frame ahead carrying two pairs of handles. The upper pair is angled palms down-and-in, the lower pair palms up-and-in. The front handle of each pair rides a lever pivoted low on the frame, with a horn and plate beside it. *Fitted:*
   - Seat 0.45 m.
   - Upper handle pair at y ≈ 0.85 m, lower pair at 0.70 m, both 0.50–0.55 m ahead of the hip.
   - Hands 0.30–0.40 m apart.
   - The back handle fixed. The front handle 55–60 mm ahead at the open position, travelling about 50 mm to touch the back one (fingers from straight to fully curled).
   - Horn on a lever whose ratio makes 50 mm of finger travel lift the plates about 0.10 m.

3. **Standing plate-loaded gripper.** Label: "Standing plate-loaded gripper". The photo shows a square floor frame about 0.90 m tall with a fixed top bar across it, and a lower bar on a carriage that slides on two guide rods and carries a plate post. The catalog warns about 20 kg plates (awkward to remove), so the plates sit low. *Fitted:*
   - Top bar Ø 30 mm, 0.60 m long, at 0.76–0.80 m: just above the knuckles of the hanging hands, whose grip is at 0.753 m.
   - Lower bar starts 55–60 mm below it and rises to touch.
   - The weight hangs straight from the carriage (no lever), so the load is the plates' weight shared between the fingers.

4. **Hand gripper** (prop). Label: "Hand gripper". A torsion-spring gripper: two knurled aluminium handles, Ø 28 mm and about 0.10 m long, joined at the top by a coil about 35 mm across. The handle ends are 55–60 mm apart when open and touch when closed ([Gripper]: the "deep set" start is 19 mm). Prop `prop-hand-gripper` with one articulated node (`front_handle`, a rotation about the coil axis of about 25°). "Weight" for a gripper is its spring rating, not a mass.

### `shrug-machine`: three models

1. **Lever shrug/deadlift machine** (plate). Label: "Shrug/deadlift machine". The photo shows a low platform with a long lever arm on each side. Each arm pivots near the floor at one end (the machine's "base"), has a neutral (swivel) handle about mid-way, and a plate horn beyond the handle at its free end. Nautilus Leverage Deadlift Shrug NPL3006: 188 × 156 × 79 cm, swivel handles. *Fitted:*
   - Platform 0.04 m.
   - Pivots at y = 0.15–0.25 m, 0.90–1.00 m ahead of the handles (toward the "base"). The lifter faces them for the hinges (catalog: "facing toward the base") and faces away for the squat, lunge, split squat and shrugs.
   - Handles 0.60 m apart centre to centre (hands at |x| = 0.30, about 15° of shoulder abduction from hanging). Ø 35 mm, 0.15 m long, vertical.
   - Two handle heights on the arm: low 0.40 m and high 0.55 m with the arm on its stop.
   - Horns 1.35–1.45 m from the pivot, so the plates rise about 1.45× as far as the hands.
   - Arm range from the stop to about 35° up (handle rise about 0.55 m).
   - Nodes `arm_L`, `arm_R` (independent, as on the Nautilus).

2. **Seated (and standing) plate-loaded shrug.** Label: "Seated plate-loaded shrug". This is the Hammer Strength Plate-Loaded Seated/Standing Shrug: handles at the sides, two horns, 11 kg starting resistance, adjustable seat. The photo shows a seat with a tall back pad in the middle and a lever on each side pivoted at the rear, with its handle beside the seat and its horn at the front. The catalog has the lifter sit facing away from the machine's pivots. *Fitted:*
   - Seat top 0.45–0.55 m. Back pad upright.
   - Handles at |x| = 0.28–0.30, vertical and neutral, at y = seat − 0.16 to seat − 0.13 with the arm on its stop. That is "slightly below the level of your hands when seated with your arms resting at your sides": seated upright, the hanging grip is 0.683 m below the shoulder joint, which puts it 0.11 m below the seat top (seat 0.42: shoulder 0.994, grip 0.311). The lifter hinges forward to reach the handles, sits up, and the shoulders drop 2–5 cm below rest at the bottom of each rep.
   - Pivots 0.50–0.60 m behind the handles.
   - Arm range about 15° (a shrug lifts the hands 0.08–0.10 m).

3. **Pin-loaded shrug** (seated). Label: "Pin-loaded shrug". The photo shows a seated machine with a back pad, handles low at both sides on a lever frame, and a stack beside it on the lifter's left. Same body geometry as model 2, with a stack.

`standing-machine-shrug` and `machine-cheat-shrug` list both "Shrug/deadlift machine" and "Seated plate-loaded shrug", which the Hammer machine allows standing. Use model 1 facing away from the base. It is already needed for nine other exercises.

### `neck-machine`: one machine and one prop

1. **4-way neck** (pin and plate). Labels: "Pin-loaded 4-way neck", "Plate-loaded 4-way neck". The plate model is the Hammer Strength 4-Way Neck: 91 × 152 × 175 cm, four horns, 1 kg starting resistance, a rotating head pad. The pin model is the Nautilus One Four-Way Neck: 163 × 117 × 145 cm, 116 kg stack. In the photos the lifter sits on a seat with handles at its sides; above the head, a lever carries a padded head piece (a pair of round pads); the seat turns, or the lifter turns on it, to face four ways. *Fitted:*
   - Seat top 0.45–0.60 m, turning in 90° steps (`seatYawDeg` 0/90/180/270), with handles at the seat's sides at seat + 0.10.
   - The lever axle is horizontal at the height of the body's `neck` joint (seat + 0.645 at seat 0.45: y = 1.095), passing through it. Its axis is X when the lifter faces the pad or away from it (curl, extension) and Z for a side bend. So it suffices to turn the seat about the vertical axis through the neck joint and keep the axle fixed.
   - The head pad is 0.18 × 0.12 m, on the lever 0.17–0.19 m from the axle. That is the distance from the `neck` joint to `forehead` (0.18 m), `occiput` (0.17 m) and `headSide_L/R` (0.165 m).
   - Lever range ±50°.
   - Nodes `lever`, `seat` (yaw), `stack` or horns.

2. **Head harness** (prop, used on the existing `adjustable-bench` at 0°). Labels: "Head harness and weight plates / kettlebell / elastic band". The photos show a webbing cradle over the crown with a strap around the back of the head and D-rings at the temples (`headSide_L/R`). For the extension, a chain about 0.55 m long runs from ring to ring through a plate hanging between the knees; for the curl, a band runs from ring to ring and is held behind the body. New prop `prop-head-harness`, carried by the head (placed from the `neck` joint's frame, like a bar on the traps). The chain can be drawn as two `band`-style tethers (a `chain` look) to a `prop-plate-10/15`. The band uses the existing band tethers.

### `torso-rotation`: five models

All four rotation machines turn one part of the lifter about a vertical axis through the spine (x = 0, z ≈ the lumbar spine's line, about −0.02) while another part is held. Ranges: Cybex starting positions every 10° each way; Nautilus Inspiration −60° to +60°; Hoist RS-1602 starts 40–100° from forward. The engine's trunk turns at most 45° each way (`lumbar.twist` ±10 + `thoracic.twist` ±35), so build each machine to −60..+60° and set its start at 40°.

1. **Upper torso rotation with chest pad** (pin). Label: "Upper torso rotation with chest pad". The photo (Cybex-style) shows a seat with knee pads that hold the pelvis, a column ahead carrying a chest pad at chest height with a handle each side, and a stack behind. The column turns. *Fitted:*
   - Seat 0.45–0.60 m (adjusted to bring the pad to `chestFront`: seat + 0.475).
   - Knee pads ahead of the knees at seat height, 0.12 m apart.
   - Chest pad 0.30 × 0.20 m, 0.13 m ahead of the spine axis.
   - Handles beside the pad at |x| = 0.22, vertical.
   - Nodes `column` (rotate Y), `seat`, `stack`.

2. **Upper torso rotation with arm or shoulder pads** (pin). Label: "Upper torso rotation with arm or shoulder pads". The photo (Nautilus-style) shows a fixed seat with knee pads and footplates, and above it a turning frame with two padded uprights. Either the arms spread against the outsides of the uprights, or (the shoulder-pad variant) pads drop onto the shoulders. Handles sit on the frame. Seat height is not adjustable (catalog). *Fitted:*
   - Seat 0.50 m.
   - Uprights 0.30 m apart, pads from y = seat + 0.35 to + 0.65.
   - Frame turning about the spine axis. Nodes `frame`, `stack`.

3. **Seated lower torso rotation** (pin). Label: "Seated lower torso rotation". The photo shows a seat on a turntable with knee pads and footplates that turn with it, and a fixed column ahead with a chest pad and handles. *Fitted:* turntable axis through the spine, seat 0.45–0.60 m, chest pad 0.13 m ahead of the spine axis at `chestFront`. Nodes `turntable` (rotate Y, carrying the seat, knee pads and footplates), `seat` (slide Y), `stack`.

4. **Kneeling lower torso rotation** (pin). Label: "Kneeling torso rotation". The photo shows a kneeling cradle (thigh and shin pad) on a turntable, and a tall fixed column with a chest pad and handles. *Fitted:*
   - Shin pad top 0.25 m.
   - Tall kneeling (thighs vertical) puts the hips at 0.25 + 0.47 = 0.72 m and `chestFront` at about 1.11 m.
   - Chest pad adjustable 1.0–1.25 m.
   - Nodes `turntable`, `chest_pad` (slide Y), `stack`.

5. **Combo twist** (plate). Label: "Combo twist". This is the Hammer Strength Ground Base Combo Twist, 150 × 150 × 122 cm (59 × 59 × 48 in), with two plate-storage horns. Ground based: the lifter stands on its platform. The photo shows two independent arms, each pivoting low on its side frame, each with an upright handle near chest height and a plate horn. One arm is pushed forward while the other is pulled back. Only the footprint is published, so the rest is *fitted*:
   - Pivots at y ≈ 0.25 m, about 0.55 m either side of the midline.
   - Handles at chest height (1.25–1.35 m) about 0.75–0.85 m above the pivots.
   - Arms swinging fore-aft ±30°.
   - Nodes `arm_L`, `arm_R`.

### `split-squat-stand`

Only `shrug-machine-bulgarian-split-squat` names it, and its support options also list "Flat bench | Adjustable bench | Plyometric box | Aerobic step". `dumbbell-bulgarian-split-squat` already puts the rear foot on the `aerobic-step`. Use the existing `adjustable-bench` at 0° (pad top ≈ 0.45 m, the usual rear-foot height) behind the lever machine, and don't build a roller stand for one exercise. The catalog's Bulgarian split squat brief mentions "adjustable roller pads or a fixed foot bar" on some shrug machines, but its setup section is empty in the brief.

## Families

Angle conventions as in `AUTHORING.md`. `forearm.pron` is 0 with the palm facing the thigh, + toward palm-back (overhand), − toward palm-forward (underhand). `wrist.flex` is + when the palm side closes. `neck.bend`, `thoracic.twist`, `lumbar.twist` and `root.yaw` are + toward the lifter's left (`body.ts`: "a left bend or left twist of the spine"). Tempo names refer to `src/exercises/_arms.ts` (`LIFT_FIRST` 1.3 / 0.3 / 2.0 / 0.35 s) and `src/exercises/_tempo.ts` (`hypertrophyTempo`, 1.5 s lift, 0.4 s squeeze, 2 s lower). Every family uses `effort: true` unless it says otherwise.

### Family: finger flexion / gripping (6 exercises; nearest existing builder: none)

**Movement.** Only the fingers move, mostly at the knuckles (MCP), "like the 'come here' gesture" (catalog). The thumb and the base of the palm stay fixed against a back handle, and the four fingers pull a front handle toward it, from the fingers straight (proximal phalanges in line with the metacarpals) to fully curled (handles touching). Elbows, wrists and trunk stay still. Posture depends on the machine:
- **Seated plate-loaded gripper (2):** seated upright, hips 85–90°, knees 85–95°, feet flat; arms reaching forward at `shoulder.elev` 55–70°, `shoulder.plane` 80–90°, elbows 20–40°. Upper handles turn the palms down and in (`forearm.pron` +40..+60), lower handles up and in (−40..−60). The catalog says most people use the upper pair.
- **Standing plate-loaded gripper (2):** standing upright (or a slight lean, catalog), hip-to-shoulder-width stance (0.20–0.30 m between heels). Arms hang straight (`shoulder.elev` 5–12°, elbows 0–8°), palms facing back (`forearm.pron` +75..+85). Wrists straight. The bottom bar is hooked on the finger joints and lifted to the fixed top bar.
- **Hand gripper (1):** the catalog's reference posture: standing or seated, upper arm at the side (`shoulder.elev` 5–10°), elbow 90°, palm in (`forearm.pron` 0..+10), forearm pointing forward. The coil faces up, the back handle sits deep in the palm (not on the thumb's pad), the little finger is at the bottom of the front handle. The wrist "may naturally cock back": 20–35° of extension ([O'Driscoll 1992]).
- **Multi-forearm finger curl (1):** no catalog instructions. On the Atlantis A201 the gripping lever is pressed with the forearm on the pad ([Atlantis A201]). Seated, forearm resting on the pad, palm up, the back bar in the palm, the four fingers curling the front bar.

**Engine notes.** **Not buildable today.** The body has no finger joints (`body.ts` has none below the wrist), and a grasp's finger pose is a fixed preset per `HandGrip` (`bar`, `hook`, `open`, …) chosen once for the whole rep. What's needed:
1. A per-frame finger closure: one extra or one DOF per hand, `fingers.curl` 0..1, that blends the MakeHuman finger pose from `hook`/`open` (straight proximal phalanges) to `bar` (closed). The thumb stays as it is.
2. A grasp that holds two handles at once: the back handle in the palm (`palmHeel`/`press` anchor) and the front handle in the finger pads (a new `fingerPads_L/R` anchor at the middle phalanges).
3. A load at the finger pads. The muscle model already has a grip actuator (`grip_${side}`, 800 N in `muscles.ts`), so a load at `fingertips_L/R` pulling away from the palm, shared as the machine says, gives the forearm reading.

Loads, once that exists:
- Standing gripper: the plates' weight straight down at both hands' finger pads, `share` 0.5 each (bilateral) or 1 (single arm).
- Seated gripper: `hornLoad` on the front handle's lever.
- Hand gripper: a spring. A force toward open that rises linearly from about 60% of the rating at the open position to 100% closed. Engine gap: no spring load type; approximate it with a fixed force.
- Multi-forearm: `leverLoad` on the gripping lever.

Each is a two-key rep (open → closed). The support is `standing` (feet) or `seated`.

**Recommended depiction until fingers exist:** leave the family out. With the fingers frozen, the rep shows a lifter holding still, and every form check (the finger range) would have to be dropped.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Only the fingers move | Elbow and wrist angles change < 5° over the rep; thumb and palm base on the back handle every frame (< 1 cm). "Continue keeping your elbows and wrists still while your thumbs remain stationary around the back handle throughout your set." | Catalog (all four plate-loaded) |
| Full closure | Front handle touches the back handle at the top (gap < 0.5 cm). "Squeeze the handles together until they touch." / "Curl your four long fingers to lift the bottom handle upward until it taps the top handle." | Catalog |
| Full opening | "Finish with the finger bones attached to your knuckles pointing straight forward [standing: straight down] away from your wrist", fingertips still hooked: MCP flexion 0–15° at the bottom | Catalog |
| Wrist | Plate grippers: straight (`wrist.flex` −15..+15, "with straight wrists"). Hand gripper: free, 20–35° of extension is where grip is strongest; at 15° of extension grip strength falls to ⅔–¾ of maximum | Catalog; [O'Driscoll 1992] |
| Elbows (standing) | Straight: `elbow.flex` ≤ 10°, "keeping your elbows straight" | Catalog |
| Torso (standing) | Upright or a held slight lean: trunk lean ≤ 15° and steady | Catalog ("you may have to maintain a slight forward lean") |
| Tempo | Controlled opening: lowering ≥ 1.5 s and slower than the squeeze. "Avoid letting the weight rapidly uncurl your fingers" / "do not let the gripper abruptly yank your hand open" | Catalog; [Schoenfeld 2015] |

**Muscles.** Catalog: forearms (flexor digitorum superficialis and profundus, flexor pollicis longus, and the intrinsic hand muscles: lumbricals, interossei, thenar and hypothenar groups). No EMG study of these machines was found. The engine shows them as `forearms`. Expect forearms to lead, the shoulder to read low (the arm hangs or rests), and the upper back and traps to tick over in the standing version, holding the plates.

**Clipping and realism risks.** Fingers through the front handle as they curl (the grip anchor would have to follow the handle). The thumb on the wrong side of the back handle ("so that they are not in between the front and back handles"). Standing: the plate post against the shins, and the knuckles 2–3 cm in front of the thighs.

**Variants.**

| slug | Differs from base | Default load (80 kg lifter, ~10 reps) | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `hand-gripper-crushing` | Prop `prop-hand-gripper`; arm at the side, elbow 90°, palm in; wrist free (20–35° extension) | 45 kg spring rating, `perSide` (a "trainer" gripper; "weight" is the rating) | squeeze 1 s, release 1.5 s | Right hand works; left hand relaxed at the side (catalog: "wherever you wish, so long as it does not touch the gripper") | Catalog category is bodyweight while the label is a spring gripper; the loading law is a spring (engine gap) |
| `multi-forearm-finger-curl` | Multi-forearm, gripping lever; seated, forearms on the pad, palms up | 20 kg stack, `total` | `LIFT_FIRST` | Bilateral | **No catalog instructions.** The A201 has one gripping lever, so "bilateral" may mean one hand at a time on most machines. Source: [Atlantis A201] only |
| `seated-plate-loaded-machine-finger-curl` | Seated gripper, upper handles, both hands | 20 kg plates, `total` | squeeze 1.3 s, open 2 s | Bilateral | — |
| `seated-single-arm-plate-loaded-machine-finger-curl` | As above, one hand; free arm at the side | 12.5 kg, `perSide` | same | Right hand works; left hand rests on the thigh (catalog: "such as resting by your side") | — |
| `standing-plate-loaded-machine-finger-curl` | Standing gripper, both hands, palms back | 30 kg plates, `total` | squeeze 1.3 s, open 2 s | Bilateral | Catalog advises plates ≤ 15 kg each, so 2 × 15 kg |
| `standing-single-arm-plate-loaded-machine-finger-curl` | As above, one hand | 15 kg, `perSide` | same | Right hand works; left arm hangs relaxed | — |

### Family: wrist flexion and extension on the multi-forearm (2 exercises; nearest existing builder: none)

**Movement.** No catalog instructions for either, so this is the standard seated machine wrist curl: the A201's "seated wrist curls" station ([Atlantis A201]) and the coaching cues in [Speediance forearms] ("pin your elbows in place … without rotating your wrists"). Seated, hips 85–90°, feet flat 0.25–0.30 m apart. Leaning slightly forward (trunk 10–20°), forearms flat on the horizontal pad, parallel, 0.15–0.25 m apart; `shoulder.elev` 35–50°, `shoulder.plane` 85–90°, `elbow.flex` 90–100°. The hands project past the pad's front edge with the wrist creases on the machine's axis. Hand on the wrist bar with a closed grip at about shoulder width.
- **Wrist curl** (flexion): palms up, `forearm.pron` −80..−85. From `wrist.flex` −50..−60 (hand dropped, extended) to +60..+70 (flexed).
- **Wrist extension:** palms down, `forearm.pron` +80..+85. From `wrist.flex` +50..+60 (flexed) to −50..−60 (extended).

Normal wrist range is flexion 60–80° and extension 60–70° ([Physio-pedia ROM]). The engine's limits are −70..+80, so stay 10° inside them. Only the wrists move; forearms stay on the pad (they lift < 1 cm).

**Engine notes.** `support: seated`, with `contacts` for each forearm on the pad (`forearmMid_L/R`, a `rest` contact with the pad's normal) and `passive: ["hip","knee","ankle"]`. Grasp: both hands on the multi-forearm's wrist bar (`machine.grasp(side, "wrist_bar")`, one bar for both hands, `support.bars: [["grip_L","grip_R"]]`). Underhand style for the curl, overhand for the extension. The bar rides the `head` node about axis X through the wrists, driven from the hands with `handOnLever` (as the preacher curl is, no extra). Load: `leverLoad` (stack, a flat moment) at both grips, `share` 0.5 each, with the axis sign set so the bar falls back toward extension for the curl and toward flexion for the extension. A two-key rep. The grip radius is 15 mm, and the bar is 0.08 m beyond the axis, so the bar's arc stays in the hand. Needs the multi-forearm machine (missing).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Elbows and forearms still | Forearms on the pad every frame (gap < 1 cm); elbow angle changes < 5°; "pin your elbows in place" | [Speediance forearms]; machine design |
| Wrist only | Wrist moves ≥ 100° (curl: −55 → +65; extension: +55 → −55); `forearm.pron` changes < 5° ("without rotating your wrists") | [Speediance forearms]; [Physio-pedia ROM] |
| Full range | Curl: extended ≥ 45° at the bottom, flexed ≥ 55° at the top. Extension: flexed ≥ 45° at the start, extended ≥ 45° at the top | [Physio-pedia ROM] (60/60) |
| Grip | Bar held in a closed grip, not rolled down onto the fingers (grasp offset < 1 cm) | Standard cue; grasp QA |
| Torso | Still, lean held within 3° | Machine design |
| Tempo | `LIFT_FIRST`: lift 1.3 s, lower 2 s | [Schoenfeld 2015] |

**Muscles.** Curl: palmaris longus, flexor carpi radialis and ulnaris, finger flexors (catalog: forearms). Extension: extensor carpi radialis longus and brevis, extensor carpi ulnaris, extensor digitorum (catalog: forearms). No EMG study of this machine was found. Expect forearms ≫ everything else, and the elbow flexors quiet: the forearm lies on the pad.

**Clipping and realism risks.** Knuckles and bar against the pad's front edge at full extension of a curl (the hand drops below the pad top, so the axis must sit 2–3 cm beyond the edge). Thighs under the pad: the pad top must clear the thighs by ≥ 4 cm (thighs at about seat + 0.15). The forearms' soft tissue sinks into the pad: allow ≤ 3 cm.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `machine-wrist-curl` | Palms up; wrist −55 → +65 | 20 kg stack, `total` | `LIFT_FIRST` | Bilateral | **No catalog instructions.** Resistance also lists "Wrist curl machine", which the multi-forearm's wrist station stands in for |
| `machine-wrist-extension` | Palms down; wrist +55 → −55 | 10 kg stack, `total` | `LIFT_FIRST` | Bilateral | **No catalog instructions.** Extensors are about half as strong as the flexors, hence the lighter load |

### Family: roller wrist curl and extension on the multi-forearm (2 exercises; nearest existing builder: none)

**Movement.** No catalog instructions. Sources: the A201's "roll up bar" station ([Atlantis A201]); a wrist roller is turned hand over hand ([Wrist roller]); "extend and curl the wrists upward as high as possible, then lower with control" ([Speediance forearms]). Seated as in the wrist-curl family, forearms on the pad, hands on the roller (Ø 50 mm), 0.20–0.25 m apart. Laterality "asymmetrical": the hands **alternate**. One wrist turns the roller through its full range while the other holds the roller still; then the other hand regrips and turns.
- **Roller wrist curl:** palms up (`forearm.pron` −80); each turn takes a wrist from −50 to +60.
- **Roller wrist extension:** palms down (+80); each turn takes a wrist from +50 to −50.

The roller turns about 100° per stroke.

**Engine notes.** **Not a two-pose rep.** It needs a waypoint sequence:
1. Both hands at the start angle.
2. Left wrist turns the roller 100°; right hand holds still and slides on the roller (its grasp would have to slip).
3. Right hand releases, returns to the start angle and regrips.
4. Right turns while left holds.

The engine's grasps are fixed to one handle for the whole rep and can't slip or regrip; a roller that keeps turning needs the `roller` node to accumulate angle. **Recommended depiction:** a two-key rep in which both wrists turn the roller together through one stroke and return (it reads like a wrist curl on a roller). Or leave the variant out until regrips exist. Load: `leverLoad` about the roller's axis at the turning hand, with the stack's moment (the strap winds on the roller, radius 25 mm; on the A201 it is a selectorized stack, a flat moment).

**Form points.** As the wrist-curl family, plus:

| Point | Form (measurable) | Source |
|---|---|---|
| Hand over hand | One wrist turns at a time; the other holds (its wrist angle changes < 5° during the other's stroke) | [Wrist roller] |
| Full stroke | Each wrist turns ≥ 90° per stroke | [Speediance forearms] ("as high as possible") |
| Forearms on the pad | Gap < 1 cm every frame | Machine design |

**Muscles.** As the wrist curl and extension, plus grip (the hand holds a roller under load). No EMG study found.

**Clipping and realism risks.** The two hands' fingers touching across the roller's middle (keep ≥ 0.18 m between the grips). The roller's diameter (50 mm) is larger than the 29 mm the grip presets are measured on, so `bar` wraps it loosely: check the grasp's radius handling.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `multi-forearm-machine-roller-wrist-curl` | Palms up, flexion strokes | 15 kg stack, `total` | 1 s per stroke, ~0.3 s regrip | Alternating hands, both work | **No catalog instructions.** Needs regrip waypoints (engine gap) |
| `multi-forearm-machine-roller-wrist-extension` | Palms down, extension strokes | 10 kg stack, `total` | same | Alternating | **No catalog instructions.** Same gap |

### Family: forearm pronation and supination on the multi-forearm (2 exercises; nearest existing builder: none)

**Movement.** No catalog instructions. Sources: the A201's "wrist supination and pronation" station ([Atlantis A201]); "lock your elbow at 90° and pin it against your side … rotate the palm up and down while keeping the upper arm completely still" ([Speediance forearms]). Seated as in the wrist-curl family, one forearm on the pad. Elbow 90–100°, upper arm 30–45° forward (`shoulder.elev` 35–45, plane 85–90). The hand grips the vertical handle on the disc, whose axis runs along the forearm. The free hand rests on the thigh.
- **Pronation:** resisted turning toward palm-down, `forearm.pron` from −70 (supinated) to +70 (pronated).
- **Supination:** the reverse, +70 → −70.

The normal range is 80° each way ([Physio-pedia ROM]); the engine allows ±85. Wrist neutral (−10..+10); only the forearm turns.

**Engine notes.** `support: seated`, a forearm rest contact on the pad, the hand grasping the `head` node's handle (`machine.grasp(side, "rotation_handle")`, neutral style), the head driven from the hand's roll. That needs `handOnLever` with an axis along Z through the forearm. **Engine gap:** a lever whose axis runs *through* the grip carries the hand's turn, not its position. `handOnLever` reads an angle from where the hand sits on an arc, and here the grip centre sits on the axis. Read the head's angle from the hand's palm normal instead (a `handTwistOnLever` helper). Load: a torque about the forearm axis. `leverLoad` acts along an arc at an anchor, so put it at an anchor off the axis: `knuckles_L/R` (about 4–5 cm from the grip centre). The force then scales with that radius, giving the stack's moment (kg·g·r_cam). Or add a pure-torque load type. A two-key rep; unilateral.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Elbow still and at 90° | `elbow.flex` 85–100° every frame, the forearm on the pad (gap < 1 cm), upper arm turning < 5° (`shoulder.twist` changes < 5°) | [Speediance forearms] |
| Forearm turns through its range | `forearm.pron` moves ≥ 120° (from ≤ −60 to ≥ +60) | [Physio-pedia ROM] |
| Wrist neutral | `wrist.flex` and `wrist.dev` within ±15° | Standard cue |
| Tempo | `LIFT_FIRST` | [Schoenfeld 2015] |

**Muscles.** Pronation: pronator teres and pronator quadratus (catalog). Supination: supinator and biceps brachii (catalog lists biceps long and short heads as primary). The engine's `forearms` group carries the `forearm.pron` actuators (`muscles.ts`, ±12–14 N·m). The biceps's supination moment is not modelled as a separate actuator: check whether `biceps` shows for the supination variant. If it can't, that is a muscle-model gap to report, not to tune. No machine EMG study was found.

**Clipping and realism risks.** The thumb and the handle's disc. The shoulder rotating to fake the turn (lock `shoulder.twist`). The elbow sliding off the pad.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `multi-forearm-machine-pronation` | Resisted toward palm-down: −70 → +70 | 7.5 kg stack, `perSide` | `LIFT_FIRST` | Right arm works; left hand rests on the left thigh | **No catalog instructions.** Load law is a torque (engine gap) |
| `multi-forearm-machine-supination` | Resisted toward palm-up: +70 → −70 | 7.5 kg stack, `perSide` | `LIFT_FIRST` | Right arm works; left hand on the thigh | **No catalog instructions.** Biceps-as-supinator modelling, see Muscles |

### Family: pad-supported machine curls (6 exercises; nearest existing builder: `src/exercises/plate-loaded-machine-preacher-curl.ts`)

**Movement.** Seated, upper arms resting on a pad in front of the body, elbows on the lever's axle; only the elbows move. The existing preacher spec sets the base: `hip.flex` 80, `hip.abd` 8, `shoulder.elev` 60, `shoulder.plane` 88, `forearm.pron` −75 (palms up and slightly in, the angled-handle grip), `elbow.flex` 6 → 132, wrists straight (`wrist.flex` −10..+10). Hands about shoulder width (handles x = ±0.18). The handles move on an arc of radius 0.355–0.36 m about the elbow axle, from in front of and below the elbow at the start to in front of the shoulders at the top. Trunk, shoulders and head stay still: the `SHOULDERS_SET` girdle (`clavicle.elev` −6..10, `clavicle.prot` −14..8).

The three layouts:
- **Preacher (45° pad):** the base above.
- **Horizontal (pad 15–20°):** upper arms almost level, `shoulder.elev` 75–85, plane 88–90, trunk upright (`hip.flex` 85–90), armpits just behind the pad's top edge. `elbow.flex` 5 → 135; the hands end in front of the face, 0.12–0.18 m ahead of the nose.
- **High curl (iso-lateral, arms forward-out):** `shoulder.elev` 85–90, `shoulder.plane` 40–50, trunk upright against a short chest or seat support, `elbow.flex` 5 → 135, `forearm.pron` −80 (palms up). At the top the hands sit beside and above the ears, 0.15–0.20 m out from the head, like a front double-biceps pose.

**Engine notes.**
- `support: seated` on the seat, `contacts` for both upper arms on their pad(s) (`upperArmBack_L/R`, `rest`), `passive: ["hip","knee","ankle"]`, feet flat.
- Grasps: `machine.grasp(side, "handle_L|R")`, style `press`/`bar` underhand (pron −75 for angled, −85 for straight handles).
- Driver: `handOnLever` per arm (iso-lateral) or the two-hand mean (one lever).
- Loads: plate machines `hornLoad(g, share, pivot, horn, …, "hang")`; pin machines `leverLoad` with the stack mass (a flat moment). The pin preacher needs the preacher builder's `loading: "stack"`, which doesn't exist yet. Until it does, use `leverLoad` on the plate GLB.
- Form checks to reuse from the preacher spec: `elbows-on-axle` (≤ 4 cm), arms on the pad (gap ≤ 1 cm), forearm rotation (palms up), elbow straight at the start (≤ 12°), fully bent at the top (≥ 125°), `checkControlledLowering`.
- Two-key rep; tempo `hypertrophyTempo("toEnd")` as in the preacher.
- Single-arm: the working arm on its handle; the free hand rests on the pad's top edge (`braceHandOnSurface` on `arm_pad`, catalog: "use your other hand to hold onto the top of the arm pad"). Both upper arms stay on the pad in the photos; only the working one bears load.
- The horizontal curl needs `padAngleDeg`. The high curl needs a new GLB (model 2), with its axles perpendicular to each upper arm (not along X).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Arms on the pad | Back of each upper arm within 1 cm of the pad every frame. "While keeping your elbows and the back of your upper arms in contact with the arm pad…" | Catalog (all six) |
| Elbows on the axle | Elbow joint centre ≤ 4 cm from the axle, seen along the axle. "…your elbows are aligned with the machine's pivot point" | Catalog |
| Start straight | `elbow.flex` ≤ 12° at the start (high curls: ≤ 15°, "close to being fully straightened … these machines often stop providing resistance just before") | Catalog; `docs/form/arms.md` |
| Fully bent | `elbow.flex` ≥ 125° at the top | Catalog ("until they are fully bent"); [Soucie 2011] |
| Palms up | `forearm.pron` ≤ −45 (angled handles −60..−80; horizontal bar −80..−85) | Catalog ("palms angled upward"); [Kleiber 2015] |
| Wrists straight | `wrist.flex` within ±15° | Catalog ("Your wrists should be mostly straight") |
| Body still | Trunk pitch changes < 3°, shoulder elevation changes < 6° over the rep; no shrug (`clavicle.elev` ≤ 10) | Catalog ("the rest of your body should remain stationary"; horizontal: "Avoid setting the seat too low to the point where you have to shrug") |
| Armpits at the pad's top edge | Preacher and horizontal: shoulder joint 0.02–0.08 m behind the pad's top edge, above it | Catalog ("the top of the pad being close to your armpits") |
| Controlled lowering | Lowering ≥ 1.5 s and slower than the lift ("slow and controlled"; horizontal and high: "avoid letting the machine's resistance abruptly yank your forearms forward") | Catalog; [Schoenfeld 2015] |

**Muscles.** Catalog: biceps (long and short heads), brachialis, brachioradialis primary. A preacher position loads the biceps most near full extension and least at the top ([Oliveira 2009]); training the stretched part of the curl grows more ([Pedrosa 2023]). Brachioradialis rises as the palm turns toward neutral ([Kleiber 2015]); the angled preacher handle (−60..−75) gives a little more brachioradialis than a straight bar. Expect `biceps` to lead, `forearms` second, the shoulder flexors light (arms rest on the pad) and the trunk quiet.

**Clipping and realism risks.**
- Preacher and horizontal: the forearms and handles pass the face at the top (horizontal: the hands stop 0.12–0.18 m short of the nose). The armpits over the pad's top edge, with no gap through the pad; the chest against the pad's back face.
- High curl: the hands come within 0.15–0.20 m of the head at the top, so keep `shoulder.plane` ≥ 40 or the hands meet the ears. The pads must sit under the distal upper arm, not under the elbow tip; the axles must be perpendicular to the upper arm, not along X, or the elbow drifts off its pivot by up to 0.10 m.
- Single arm: the free hand on the pad's top edge must not overlap the working arm's pad zone (≥ 0.10 m apart).
- Seat clearance: thighs under the pad's lower edge (≥ 3 cm).

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `pin-loaded-machine-preacher-curl` | Preacher base, one curved bar (palms up-and-in, pron −70), stack | 30 kg stack, `total` | `hypertrophyTempo("toEnd")` | Bilateral | Needs `loading: "stack"`; until then plate GLB + `leverLoad` |
| `single-arm-pin-loaded-machine-preacher-curl` | Preacher, right hand only, stack | 15 kg, `perSide` | same | Right arm works; left hand holds the pad's top edge | Same stack gap |
| `single-arm-plate-loaded-machine-preacher-curl` | Preacher, right hand on `handle_R`, horn | 15 kg plates, `perSide` | same | Right arm works; left hand on the pad's top edge | **Serves today** on `preacher-curl-machine` |
| `machine-horizontal-biceps-curl` | `padAngleDeg` 15–20; `shoulder.elev` 80, trunk upright (`hip.flex` 88); straight bar or EZ attachment (pron −85 straight, −65 EZ) | 30 kg stack, `total` | same | Bilateral | Needs `padAngleDeg` and a stack |
| `pin-loaded-machine-high-biceps-curl` | Model 2 (two stacks), `shoulder.elev` 88, plane 45, pron −80, independent levers | 15 kg per stack, `perSide` | same | Bilateral, independent arms | New GLB; no reference photos for the exercise (equipment photo only), so the arm geometry rests on [Hammer MTS biceps] |
| `plate-loaded-machine-high-biceps-curl` | As above with two horns | 15 kg plates, `perSide` | same | Bilateral, independent arms | New GLB; no reference photos |

### Family: machine curl with the arms at the sides (2 exercises; nearest existing builder: none; nearest spec `_standing-curl.ts` for the elbow checks)

**Movement.** Seated upright against the backrest (`hip.flex` 85–95, trunk 5–10° back), feet flat. Upper arms hang beside the trunk, slightly forward and out (`shoulder.elev` 15–20, `shoulder.plane` 45–70; elbows at seat + 0.24, |x| ≈ 0.21). The lower triceps press back against the arm pads. Underhand grip, palms forward (`forearm.pron` −80..−85). `elbow.flex` 5 → 130. The hands start beside and slightly ahead of the hips, 0.11 m below the seat top. At the top they are in front of the shoulders. Only the elbows move.

**Engine notes.** `support: seated`, backrest contact (`upperBack`), arm-pad contacts at `upperArmBack_L/R`. Grasps on `handle_L/R`, `bar` style underhand. Driver: `handOnLever` per arm (plate, iso-lateral) or the two-hand mean (pin, one cam). Loads: `hornLoad` (plate, two horns) or `leverLoad` (pin stack). Two-key rep, `hypertrophyTempo("toEnd")`. Needs model 3 (missing).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Upper arms pinned | Back of each upper arm within 1 cm of its pad; `shoulder.elev` changes < 6°. "…keeping your upper arms pinned against the machine's arm pads (rather than allowing your upper arms to swing forward)" | Catalog (both) |
| Start straight | `elbow.flex` ≤ 12° | Catalog ("Starting from a position where your elbows are straight") |
| Fully bent | `elbow.flex` ≥ 125° | Catalog ("After your elbows have fully bent"); [Soucie 2011] |
| Palms forward | `forearm.pron` ≤ −70 | Catalog ("underhand grip that results in your palms facing forward") |
| Upright and back on the pad | Trunk within 3° of its start; upper back on the backrest (gap < 2 cm) | Catalog ("upright posture … your back against the backrest") |
| Controlled lowering | Lowering ≥ 1.5 s, slower than the lift | Catalog ("in a controlled manner"); [Schoenfeld 2015] |

**Muscles.** Catalog: biceps long and short heads, brachialis, brachioradialis. With the arm near the side, the biceps' long head is less stretched than in an incline curl and more than in a preacher ([Oliveira 2009]). Expect `biceps` to lead and `forearms` second.

**Clipping and realism risks.** The straight-arm hands beside the seat: the hands end 0.115 m below the seat top, so they must pass outside the seat pad (|x| ≥ 0.23 at the hands, seat ≤ 0.30 m wide at the front). Forearms against the thighs at the start (the hand is beside, not over, the thigh). The elbows against the ribs (keep elev ≥ 15 and plane ≤ 70 so the elbows are 3–5 cm off the trunk).

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `machine-biceps-curl-with-arms-at-sides` | Pin, one stack, levers joined | 30 kg stack, `total` | `hypertrophyTempo("toEnd")` | Bilateral | No reference photos; geometry from the equipment photo |
| `plate-loaded-machine-biceps-curl-with-arms-at-side` | Plate, two horns, independent arms | 15 kg plates, `perSide` | same | Bilateral, independent arms | No reference photos |

### Family: pad-supported machine triceps extension (2 exercises; nearest existing builder: `plate-loaded-machine-preacher-curl.ts` with an extension mode)

**Movement.** Seated, leaning slightly forward at the hips (`hip.flex` 95–105, trunk 15–25° forward of vertical), upper arms on the angled pad with the elbows on the axle. Only the elbows move: `elbow.flex` 130–140 → 3–8. The arms on the pad: on the combo machine (45° pad) `shoulder.elev` 55–60, `shoulder.plane` 88; on the dedicated angled-pad machine (pad ≈ 35°) `shoulder.elev` 50–55.

Grip:
- Pin machine: neutral, palms facing in (`forearm.pron` 0..+10), per the catalog ("palms facing in toward each other").
- Plate machine: neutral or overhand "depends on how the handles are designed" (pron 0 or +75). Use neutral to match the reference frames.

The handles travel on a 0.36 m arc about the elbows, from beside the shoulders (bent) to in front of and below the elbows (straight).

**Engine notes.** As the preacher family, plus the builder's `mode: "extension"` (handle arm re-pinned ~150° back, horn arranged to resist extension). The pin machine needs `loading: "stack"` and `padAngleDeg` ≈ 35. Grasp style `neutral` (palms in) on `handle_L/R`. Loads: `hornLoad` (plate) or `leverLoad` (pin). Two-key rep. The lift is the *extension* (`hypertrophyTempo("toStart")` if the rep is authored bent → straight as start → end; check the builder's convention). Contacts: arms on the pad, feet on the floor or foot bar, the pelvis against the lower back pad where present.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Triceps on the pad | Back of the upper arms within 1 cm of the pad every frame. "While keeping your triceps in contact with the arm pad…" | Catalog (both) |
| Elbows on the axle | ≤ 4 cm from the axle | Catalog ("elbows aligned with the machine's pivot point") |
| Full lockout | `elbow.flex` ≤ 10° at the end. "You should finish with your elbows fully straightened" | Catalog |
| Deep start | `elbow.flex` ≥ 120° at the start ("as close to fully bent as you can achieve") | Catalog |
| Upper arms still | `shoulder.elev` changes < 6° ("your upper arms in the same position in which they started") | Catalog |
| Slight lean held | Trunk 10–25° forward and within 3° of its start ("lean slightly forward at your hips … Maintain this position") | Catalog |
| No shrug, no slump | `clavicle.elev` ≤ 10; `thoracic.flex` ≤ 15 ("If you have to shrug … too low"; "slump forward and round your back … too high") | Catalog |
| Controlled return | Return ≥ 1.5 s, slower than the press ("avoid letting the weight abruptly swing your forearms backward") | Catalog; [Schoenfeld 2015] |

**Muscles.** Catalog: triceps lateral, long and medial heads. With the shoulder flexed 50–60°, the long head is moderately lengthened. [Kholinne 2018] finds the long head leads with the arm low and the medial head takes over from 90° of elevation, so all three heads work here. [Maeo 2023] shows more long-head growth overhead than with the arm low; this family is between the two. Expect `triceps` to lead, and the shoulder and trunk quiet.

**Clipping and realism risks.** At the bent start the hands and handles sit beside the shoulders and in front of the deltoids, 0.06–0.10 m from the chest: keep the hands ≥ 0.05 m off the body. The forearms over the pad's top edge at the deep start. The lean pushes the chest into the pad's back face.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `machine-triceps-extension` | Pin, `padAngleDeg` 35, neutral grip, stack | 35 kg stack, `total` | lift-first press, 2 s return | Bilateral | Needs extension mode + stack |
| `plate-loaded-machine-triceps-extension` | Combo (45° pad), plates on the horn, neutral grip | 30 kg plates, `total` | same | Bilateral | Needs extension mode. The catalog also allows a dedicated machine with hand pads ("the little finger side of your lower forearms against the pads"); not modelled |

### Family: overhead machine triceps extension (2 exercises; nearest existing spec: `src/exercises/cable-rope-overhead-triceps-extension.ts`, seated)

**Movement.** Seated upright, back against a backrest reclined 10–15°, feet flat. Upper arms beside the head, elbows high and tucked: `shoulder.elev` 150–160, `shoulder.plane` 70–90, the elbows 0.12–0.18 m apart more than the head's width (|x| ≈ 0.15–0.17). `elbow.flex` 140–145 (handle behind the head, "base of someone's neck … reasonably close to being level with the handle") → 3–8 (handle overhead). Grip on the angled handle, palms in (`forearm.pron` 0..+20), wrists straight. Upper arms and trunk still; the handle passes 0.06–0.10 m behind the occiput at the stretch. The foot pedal is only for setup; draw it static.

**Engine notes.** `support: seated`, backrest contact (`upperBack`), feet planted. Grasps on the handle's two angled grips (`neutral`), one handle for both hands (`support.bars`). Driver: `handOnLever` from the two-hand mean (pin) or per arm (plate model, iso-lateral arms). Loads: `leverLoad` (stack) or `hornLoad` (plates, horns behind). The axle (axis X) runs through the elbows at shoulder + 0.30 m up, 0.10–0.14 m ahead. Two-key rep; the press up is the lift. Needs model 4 (missing).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Upper arms still and high | `shoulder.elev` ≥ 145 every frame and changing < 6° ("keeping your upper arms stationary") | Catalog (both) |
| Elbows tucked | Elbows ≤ 0.20 m from the midline (|x| ≤ 0.20), `shoulder.plane` ≥ 65 ("held high and tucked in (rather than being meaningfully flared out…)") | Catalog |
| Full lockout | `elbow.flex` ≤ 10° at the top ("your elbows should be fully straightened") | Catalog |
| Full stretch | `elbow.flex` ≥ 125° at the bottom ("with your elbows fully bent through your full range of motion") | Catalog |
| Upright, back on the pad | Trunk within 3° of the backrest angle, upper back on the pad (gap < 2 cm) | Catalog ("with an upright torso as your back is resting against the backrest") |
| Wrists fairly straight | `wrist.flex` within ±20° | Catalog |
| Controlled lowering | ≥ 1.5 s ("avoid letting the machine's resistance rapidly pull the handle back down") | Catalog; [Schoenfeld 2015] |

**Muscles.** Catalog: triceps lateral, long and medial heads. Overhead extension grows the long head about 1.5× more than the arm-at-side pushdown ([Maeo 2023]). The medial head is the most active head above 90° of elevation ([Kholinne 2018]). Expect `triceps` to lead, the shoulder flexors to hold (the arms are held up against gravity), and the lower trapezius and serratus active to hold the shoulder blades up.

**Clipping and realism risks.** The handle and the head: at the stretch the handle sits 0.06–0.10 m behind the occiput, and a 3D figure with a slightly forward head puts the occiput into the bar. Drive the head upright (`neck.flex` 0..10) and check the clearance each frame. The upper arms against the ears (keep |x| ≥ 0.15 at the elbows). The forearms against the backrest's top.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `pin-loaded-machine-overhead-triceps-extension` | One stack, one handle | 30 kg stack, `total` | lift-first, 2 s lowering | Bilateral | New GLB |
| `plate-loaded-machine-overhead-triceps-extension` | Iso-lateral arms with horns behind; one handle per arm | 15 kg plates, `perSide` | same | Bilateral, independent arms | New GLB |

### Family: machine triceps pushdown (2 exercises; nearest existing spec: `src/exercises/cable-rope-triceps-pushdown.ts`, seated on a machine; `seated-dip-machine` does not fit, see Equipment)

**Movement.** Seated upright, back against the upright back pad (`hip.flex` 85–95), feet flat. Upper arms by the sides (`shoulder.elev` 5–15, `shoulder.plane` 30–60), elbows on the axles at seat + 0.24, |x| ≈ 0.21, triceps against the arm pads. Neutral handles (`forearm.pron` 0..+10). `elbow.flex` 120–130 (handles at the lower chest) → 3–8 (handles beside the hips). Only the forearms move; the shoulders stay relaxed (neither shrugged nor depressed).

**Engine notes.** `support: seated`, back contact, arm-pad contacts. Grasps on `handle_L/R`, `neutral`. Driver: two-hand mean (pin, one cam) or per arm (plate, independent). Loads: `leverLoad` (stack) or `hornLoad`. Two-key rep, the push down is the lift. Needs model 5 (missing), axles at the elbows.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Upper arms still | `shoulder.elev` changes < 6°, elbows ≤ 4 cm from the axle ("Avoid letting your elbows move forward through shoulder motion") | Catalog (both) |
| Full lockout | `elbow.flex` ≤ 10° ("press the handles down by fully straightening your elbows") | Catalog |
| Range | `elbow.flex` ≥ 110° at the top ("through the full range of motion in which the machine provides resistance") | Catalog |
| Shoulders relaxed | `clavicle.elev` −6..+10 ("not shrugged up or packed down") | Catalog |
| Back on the pad | Upper back within 2 cm of the pad, trunk within 3° | Catalog |
| Controlled return | ≥ 1.5 s ("avoid letting the weight abruptly swing your forearms upward") | Catalog; [Schoenfeld 2015] |

**Muscles.** Catalog: triceps lateral, long and medial heads. With the arm at the side, the long head is short. [Kholinne 2018] still finds it active with the arm low; [Maeo 2023] shows it grows less than overhead. Expect `triceps` to lead and the rest quiet.

**Clipping and realism risks.** The hands and handles past the seat edge at lockout: the hands end beside the hips, 0.05–0.10 m below the seat top, so the seat must be narrow at the front. Forearms against the thighs at lockout (thighs are horizontal, so the hands must be outside them, |x| ≥ 0.20). The elbows against the ribs.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `pin-loaded-machine-triceps-pushdown` | One stack, levers joined | 40 kg stack, `total` | lift-first, 2 s return | Bilateral | New GLB; the catalog allows hand pads instead of handles (not modelled) |
| `plate-loaded-machine-triceps-pushdown` | Independent arms, horns | 25 kg plates, `perSide` | same | Bilateral, independent arms | The plate photo shows axles behind the seat (dip-style). Built with axles at the elbows to honour "Avoid letting your elbows move forward"; see Equipment |

### Family: seated machine lateral raise (3 exercises; nearest existing spec: `src/exercises/standing-dumbbell-lateral-raise.ts` for the shoulder checks)

**Movement.** Seated with the back to the stack (model 6), back on the pad (upright or the PL-LR's 25° back pad), feet flat, `hip.flex` 80–95. Upper arms by the sides, elbows bent to 90° (`elbow.flex` 85–95), forearms pointing forward, palms in on the short vertical handles (`forearm.pron` 0..+10). The outsides of the arms, just above the elbows, press against the roller pads. The elbows travel on an arc in the frontal plane about each shoulder: `shoulder.elev` 10–15 → 85–90, `shoulder.plane` 0–15 throughout, the elbow fixed at 90°. The forearm stays pointing forward because the pad/handle lever turns as one body about the fore-aft axle. `shoulder.twist` therefore stays where the start puts it (forearm forward). Check the engine's twist reference along the swing, because it may need to change by a few degrees to keep the forearm level. The shoulder blades move freely ("Allow your shoulder blades to move naturally"): at the top `clavicle.elev` 10–20 is right, not a shrug fault. Optional slight forward lean of 5–15° ("you can sit with a fully upright torso, or you can lean slightly forward"), held for the set.

**Engine notes.** `support: seated`, back contact. Grasps on `handle_L/R` (`neutral`), but **the load sits on the arm pads, not the handles**. The lever pushes on the outside of the distal upper arm. Engine gap: there is no lateral upper-arm anchor (`upperArmBack` is behind, `elbowTip` behind the olecranon). Add `upperArmOuter_L/R`, about 0.27 m down the upper arm on its lateral surface. Then the load is a `leverLoad` (pin) or `hornLoad` (plate) about the Z-axis axle at that anchor, with `share` 0.5 per side (pin, one stack with both levers joined) or one horn per arm (plate). The handles carry no load; draw them held lightly. The driver is the arm's elevation about the axle (`handOnLever` reading the hand works, since the hand is on the same rigid lever). Two-key rep, `hypertrophyTempo("toEnd")` or the dumbbell spec's `{ lower 1.4, bottom 0.3, raise 1.8, top 0.35 }`. Needs model 6 (missing).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Upper arms near parallel at the top | `shoulder.elev` 80–95 at the top ("until your upper arms are close to parallel with the ground"; single arm: "half of a 'T-shape'") | Catalog |
| Elbows at 90° | `elbow.flex` 80–100 every frame ("your elbows bent to near 90 degrees") | Catalog |
| Arms on the pads | Outer distal upper arm within 1 cm of the pad every frame ("Keep your arms snugly in contact with the arm pads") | Catalog |
| Shoulders on the axles | Shoulder joint ≤ 5 cm from the axle seen along it ("aligns the machine's pivot points with the height of your shoulders") | Catalog |
| In the frontal plane | `shoulder.plane` −5..+20 every frame | Catalog ("Drive your elbows out and away from your sides"); `standing-dumbbell-lateral-raise.ts` |
| Torso still | Trunk within 3° of its start; back on the pad | Catalog ("Either torso position…") |
| Controlled lowering | ≥ 1.5 s ("Do not let the weight abruptly swing your arms downward") | Catalog; [Schoenfeld 2015] |
| Full bottom | `shoulder.elev` ≤ 20 at the bottom ("lightly tap the weights … against the rest of the weight stack") | Catalog |

**Muscles.** Catalog: lateral deltoid and supraspinatus primary; anterior deltoid and upper trapezius secondary. The lateral raise works the medial deltoid hardest of the shoulder lifts ([Coratella 2020]). A flatter resistance curve (cable, and by extension a cammed machine) grows the side delt as well as a dumbbell does ([Lateral raise 2025]). Expect `side_delts` to lead, `front_delts` and `upper_traps` to show moderately, and the biceps and forearms near zero (the hands carry nothing).

**Clipping and realism risks.**
- The pads must ride on the outside of the arm, not inside it: with the arm hanging, the pad surface is at |x| ≈ 0.25 and the arm's lateral surface at about 0.24.
- At the top, the forearms point forward from shoulder height: the hands sit 0.30–0.35 m ahead of the shoulders at head height minus 0.30 m, clear of the face.
- The elbows against the backrest wings at the bottom (the pads sit beside the backrest, not over it).
- The deltoid bulge sinking into the pad (allow ≤ 2 cm).
- Plate version: the horns behind and above the shoulders, swinging inward over the lifter's head as the arms rise. Keep ≥ 0.15 m between the horn and the head at the top.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `seated-machine-lateral-raise` | Pin, back-to-stack, upright back pad, levers joined to one stack | 25 kg stack, `total` | `hypertrophyTempo("toEnd")` | Bilateral | The catalog also describes chest-pad models facing the stack; the reference frame shows back-to-stack. Needs the `upperArmOuter` anchor |
| `seated-plate-loaded-machine-lateral-raise` | Hammer PL-LR, back pad 25°, independent arms, horns | 10 kg plates, `perSide` (the arm itself weighs ~0.5 kg at the pad) | same | Bilateral, independent arms | Needs the anchor |
| `seated-single-arm-plate-loaded-machine-lateral-raise` | Right arm only; left hand on the left thigh or by the side | 10 kg plates, `perSide` | same | Right arm works; left hand rests on the thigh ("Situate your free hand … resting it by your side") | Needs the anchor; the catalog mentions handle-only models without pads, not modelled |

### Family: standing machine lateral raise (4 exercises; nearest existing spec: `src/exercises/standing-dumbbell-lateral-raise.ts`)

**Movement.** Standing on the raised foot plate (model 7) facing the machine, feet hip-width (0.20–0.30 m between the heels), handles "just in front of your thighs". Shoulder joints on the hub axles (foot plate ≈ 0.164 m for this figure). Palms in on the handles (`forearm.pron` 0..+10), elbows slightly bent (`elbow.flex` 10–20), held still. Base from the dumbbell spec: `hip.flex` 10, `knee.flex` 6, `shoulder.elev` 14 → 88, `shoulder.plane` 10 → 15, `shoulder.twist` 0. Optional slight hinge: `hip.flex` 15–25 with knees 8–15 ("sitting your buttocks slightly backward with a slight knee bend"), held for the set. The handles sweep on circles of radius 0.62–0.66 m about the axles, from in front of the thighs to shoulder height out to the sides, slightly ahead of the frontal plane. Scapulae move freely; at the top `clavicle.elev` 10–20.

**Engine notes.** `support: standing` on the foot plate (`soleContacts` at plate height), grasps on `handle_L/R` (`neutral`); the load is at the hands. Drive each lever with `handOnLever` (per arm). Loads: `leverLoad` (pin, one stack and both cams, `share` 0.5; or per arm on the single-arm version) or `hornLoad` (plate). Two-key rep. Single arm: the free hand holds the other (unloaded) handle, a centre grip, or rests by the side. Pick resting by the side: the free handle would need its own lever state. Needs model 7 (missing).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Arms to parallel | `shoulder.elev` 80–95 at the top ("until your upper arms are close to parallel with the ground"; single arm: "until your elbow is near shoulder height … half of a 'T-shape'") | Catalog |
| Slightly bent elbows, held | `elbow.flex` 5–25 every frame, changing < 10° | Catalog ("with slightly bent elbows") |
| Shoulders at the pivots | Shoulder joint ≤ 5 cm from each axle, seen along it | Catalog |
| Torso and legs still | Trunk within 3°, knees within 5° of their start ("Maintain your preferred torso position … without moving your lower body or torso") | Catalog |
| Lean, if any, slight | Trunk 0–25° forward | Catalog ("Optionally lean your torso slightly forward") |
| In the frontal plane | `shoulder.plane` −5..+30 | Catalog; dumbbell spec |
| Controlled lowering | ≥ 1.4 s ("Do not let the weight abruptly swing your arms downward") | Catalog; [Schoenfeld 2015] |

**Muscles.** As the seated family: lateral deltoid and supraspinatus primary ([Coratella 2020]); front delts and upper traps secondary. Grip and forearms show a little (the hands hold the load). The legs and trunk hold the stance; with the slight hinge the erectors work lightly.

**Clipping and realism risks.** The handles start "just in front of your thighs": 3–6 cm in front of the thigh surface, not through it. The lever arms pass outside the hips and shoulders: the hubs are 0.35 m ahead of the shoulders, and the bent lever must clear the lifter's arm and the deltoid at the top. The feet on the plate's surface, not through it. The head between the two hubs at the top: the hubs are at |x| = 0.19, so a 0.16 m-wide head clears them by ≥ 0.10 m.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `standing-machine-lateral-raise` | Pin, both arms on one stack | 20 kg stack, `total` | dumbbell spec's tempo | Bilateral | Resistance also lists "Standing multi flight": the same movement on model 8 with the carriages at shoulder height |
| `standing-plate-loaded-machine-lateral-raise` | Plate, independent arms, horns | 10 kg plates, `perSide` | same | Bilateral, independent arms | — |
| `standing-single-arm-machine-lateral-raise` | Pin, right arm | 10 kg stack, `perSide` | same | Right arm works; left arm hangs by the side | Also "Standing multi flight" |
| `standing-single-arm-plate-loaded-machine-lateral-raise` | Plate, right arm | 10 kg plates, `perSide` | same | Right arm works; left arm hangs by the side | — |

### Family: standing multi-flight single-joint shoulder moves (5 exercises; nearest existing specs: `cable-front-raise.ts`, `cable-bar-straight-arm-lat-pulldown.ts`, `neutral-grip-machine-rear-delt-fly.ts`)

**Movement.** All five stand on the multi flight's foot plate (model 8), the working shoulder on a carriage's axle, the arm nearly straight (`elbow.flex` 0–15, held), and only the shoulder moving. The axle is perpendicular to the column face (machine Z), so the layout sets which plane the arm moves in:
- **Front raise (side-on, facing away from the unused handle):** body sideways to the column, so the axle runs along the lifter's X. Overhand, palm back (`forearm.pron` +80, as `cable-front-raise.ts`). `shoulder.elev` 5–12 → 90–95, `shoulder.plane` 80–90; the optional higher finish to 110–120 ("you optionally can continue lifting your arm higher"). Base: `hip.flex` 10, `knee.flex` 7, as the cable front raise.
- **Shoulder extension (side-on, facing toward the unused handle):** overhand, palm back. `shoulder.elev` 0–5 → 40–55 at `shoulder.plane` −90 (arm behind the body), "proud chest": `thoracic.flex` −5..0, `clavicle.prot` −10..−20 at the end ("pull your shoulder blade backward"). Normal extension at the shoulder is 50–60° ([Physio-pedia ROM]).
- **Pullover (side-on, facing toward the handle):** overhand, palm back at the start (the palm faces forward-down as the arm comes down). Carriage high, handle rotated "as high up as your machine allows". `shoulder.elev` 150–165 at plane 85–95 (arm overhead, slightly forward) → 0–10 (hand "right by your thigh"). Trunk upright, ribs down.
- **Rear delt fly (facing the column, hinged):** hinged with a flat back to a trunk 45–70° forward of vertical ("as close to horizontal as needed"): `hip.flex` 55–80, `knee.flex` 15–25, `lumbar.flex`/`thoracic.flex` 0..10. Carriages low enough that the shoulders meet the axles (0.90–1.10 m with this hinge). Palms in (`forearm.pron` 0..+10), elbows 10–20. The arms hang down to the handles, hands together under the chest: `shoulder.elev` 80–90 relative to the trunk at `shoulder.plane` 85–90 → `shoulder.plane` −5..+5 at the same elevation (horizontal abduction to "near shoulder height"). Base: `neutral-grip-machine-rear-delt-fly.ts` (start plane 86, twist −10; end plane −2, twist −85, `clavicle.prot` −14).
- **Single-arm rear delt fly:** as above, one arm; the free hand holds the other handle still.

**Engine notes.**
- `support: standing` on the foot plate. Grasp the carriage arm's long handle (`bar` overhand for front raise, extension and pullover; `neutral` for the flies).
- Load at the hand: `leverLoad` about the carriage axle (pin stack, flat moment).
- The axle must pass through the working shoulder joint (≤ 5 cm).
- The flies hinge; reuse `support.leans` and the hinge checks from `_rows.ts`/`docs/form/hinges.md` (flat back, hips back).
- Single-arm moves: the non-working arm rests by the side (front raise, extension, pullover) or holds the other handle static (fly). A held handle needs a fixed arm state for that carriage.
- All two-key reps, `hypertrophyTempo("toEnd")`. The carriage height and arm start angle are the machine's state per variant.
- Needs model 8 (missing).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Shoulder on the pivot | Working shoulder joint ≤ 5 cm from the axle (all five: "align the side of your shoulder … with the machine's pivot point") | Catalog |
| Front raise to shoulder height | `shoulder.elev` ≥ 85 at the top; ≤ 125 if the optional higher finish is used | Catalog ("lift the handle near shoulder height … optionally … higher") |
| Extension through the available range | `shoulder.elev` ≥ 40 behind the body (plane ≤ −70) at the end; the shoulder doesn't tip forward: `clavicle.prot` ≤ 0 at the end | Catalog ("Simultaneously pull your shoulder blade backward as you avoid letting your shoulder tip forward"); [Physio-pedia ROM] |
| Pullover from overhead to the thigh | `shoulder.elev` ≥ 145 at the start, ≤ 15 at the end ("until it is right by your thigh") | Catalog |
| Ribs down (pullover, extension) | `lumbar.flex` ≥ −10 (no hyperextension), trunk within 3° | Catalog ("'proud chest' posture"; "keep your legs and torso stationary") |
| Flies to shoulder height | Elbow at or within 0.05 m of the shoulder's height at the end (in the trunk frame: `shoulder.plane` ≤ +10 at elev 80–95) | Catalog ("until your elbows are near shoulder height") |
| Hinge held, back flat | Trunk 45–80° forward, within 3° over the rep; `lumbar.flex` ≤ 15 | Catalog ("Statically maintain your hinged torso position … keeping your back flat") |
| Elbows slightly bent and still | `elbow.flex` ≤ 25 and changing < 10° | Catalog ("slightly bent elbows throughout") |
| Controlled return | ≥ 1.5 s ("avoid letting the machine abruptly swing your arms") | Catalog; [Schoenfeld 2015] |

**Muscles.**
- Front raise: anterior deltoid primary, lateral secondary (catalog). No machine study was found; the cable front raise spec's reading applies.
- Shoulder extension: latissimus dorsi, posterior deltoid and teres major primary; rear delts secondary (catalog). No study.
- Pullover (standing): latissimus dorsi and teres major primary, rear delts secondary (catalog).
- Rear delt fly: posterior deltoid primary; lateral deltoid, upper trapezius and upper back secondary (catalog). In a reverse pec deck, the posterior deltoid reaches about 90% of maximum and the middle deltoid about 48% ([Botton 2013]).

**Clipping and realism risks.**
- Side-on moves: the lever arm passes 0.10–0.20 m beside the trunk (front raise, extension) and in front of the face (pullover start overhead). Keep the handle ≥ 0.10 m from the head, which at plane 85–95 and elev 155 sits beside it.
- Extension: the hand passes behind the buttock; keep ≥ 0.05 m clearance.
- Pullover end: the hand "right by your thigh", 0.04–0.08 m from it.
- Flies: the hands meet under the chest at the start; keep ≥ 0.06 m between them (the two carriage arms collide in the real machine before the hands touch). The head against the optional head pad (forehead), and the carriage heads against the shoulders.
- Foot plate: the soles on it, not through it.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `lateral-raise-machine-front-raise` | Side-on, facing away from the unused handle; overhand; elev 8 → 92 at plane 88 | 10 kg stack, `perSide` | `hypertrophyTempo("toEnd")` | Right arm works; left hand rests by the side | The slug says "lateral raise machine", but the resistance is "Standing multi flight" only. Built on model 8 |
| `single-arm-lateral-raise-machine-shoulder-extension` | Side-on, facing toward the unused handle; overhand; elev 2 → 45 at plane −90; scapula retracts at the end | 15 kg stack, `perSide` | same | Right arm works; left hand by the side | Resistance also allows "Standing pin-loaded lateral raise" (model 7), whose axles along Z can't carry a sagittal swing for a lifter facing the column. Side-on on model 7 works only if he stands off the foot plate, so use model 8 |
| `multi-flight-machine-pullover` | Side-on, facing toward the handle; overhand; elev 155 → 5 at plane 90; carriage high (axle at shoulder height on the plate) | 20 kg stack, `perSide` | same | Right arm works; left hand by the side | **Catalog conflict:** "reach up and firmly grasp the handle" and "rotate the handles as high up as your machine allows", but also "In the starting position, you should be standing upright with your arm directed down toward the ground". Follow the technique (arm overhead → thigh); the "arm directed down" line is the template of the front raise. Also lists "Standing pec fly". No reference photos |
| `multi-flight-rear-delt-fly` | Facing the column, hinged (trunk 55–65° forward, `hip.flex` 65, knees 20), palms in, both arms; horizontal abduction from plane 88 → 0 | 20 kg stack, `total` (unsourced; if the model has two stacks, 10 kg `perSide`) | same | Bilateral | No reference photos; the multi flight's stack count is unsourced |
| `single-arm-multi-flight-rear-delt-fly` | As above, right arm only | 10 kg, `perSide` | same | Right arm works; left hand holds the other handle still ("holding the other handle with your non-working arm stationary") | No reference photos |

### Family: machine pullover (2 exercises; nearest existing spec: `src/exercises/cable-bar-straight-arm-lat-pulldown.ts`, for the shoulder-extension checks)

**Movement.** Seated (model 9), upright with a "proud chest", the back and the back of the hips on the backrest (reclined 10–15°), the lap belt fastened, feet flat or on the foot bar. Shoulder joints on the axle. The backs of the upper arms and elbows rest against the elbow pads; the hands rest lightly on the bar across the front (overhand or semi-neutral, `forearm.pron` +40..+80). Elbows bent 90–110°, held.
- **Start (stretch):** `shoulder.elev` 155–170 at `shoulder.plane` 80–90 (arms overhead, elbows up beside the head, as far as "your shoulder mobility comfortably permits"). `clavicle.elev` 20–30 (the scapulae upwardly rotated).
- **End:** `shoulder.elev` 10–25 (elbows by the sides), the bar across the lower abdomen or the lap, `clavicle.elev` −5..+5, `clavicle.prot` −10..0 ("pulling back during the latter half").

Trunk and pelvis still against the backrest: no rib flare at the top, no slump at the bottom. The foot pedal is for setup only; draw it static.

**Engine notes.**
- `support: seated`, contacts: back (`upperBack`, `lumbar`), the lap belt (draw it; no contact needed).
- **The load sits on the elbow pads**, not the hands ("Emphasize driving your elbows down into the arm pads rather than pulling the handle with your hands"). Load: `leverLoad` (pin) or `hornLoad` (plate, horn on a long arm behind) about the axis-X axle through the shoulders, applied at `upperArmBack_L/R` or `elbowTip_L/R`, `share` 0.5 each.
- The hands grasp the bar (`bar`, or `open` if the hand only rests on it) with no load share. Mark their grasp passive or use a light hold.
- Driver: the upper arm's angle about the axle, read from the elbow, not from `handOnLever`.
- Two-key rep. The lift is the pull down: start = arms up, end = elbows at the sides, `hypertrophyTempo("toEnd")`.
- Needs model 9 (missing).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Shoulders on the axle | Shoulder joint ≤ 5 cm from the axle ("aligns your shoulders with the machine's pivot points") | Catalog (both) |
| Elbows on the pads | Back of each upper arm within 1 cm of its pad every frame | Catalog ("situate your elbows and triceps snugly against the arm pads") |
| Arms high at the start | `shoulder.elev` ≥ 150 ("it is common to be able to reach near the point at which the upper arms are …" overhead) | Catalog |
| Elbows to the sides | `shoulder.elev` ≤ 25 at the end ("until your elbows are by your sides") | Catalog |
| Elbow angle held | `elbow.flex` 80–120, changing < 15° | Machine design (pads carry the arm) |
| No rib flare | `lumbar.flex` ≥ −10 at the start; trunk within 3° ("avoid letting your lower back excessively arch from flaring your ribs") | Catalog |
| Back on the pad | Upper back within 2 cm of the backrest every frame ("chest up and back in contact with the backrest rather than slumping forward") | Catalog |
| Controlled return | ≥ 1.5 s ("avoid letting the machine's resistance abruptly swing your arms upward") | Catalog; [Schoenfeld 2015] |

**Muscles.** Catalog: latissimus dorsi and teres major primary; chest (pectoralis major) and rear delts secondary. With the barbell pullover, the pectoralis major works more than the latissimus ([Marchetti 2011], eight subjects); on the machine, the elbow pads take the hands and the long head of the triceps out, and Nautilus designed it as a lat isolation ([Nautilus pullover]). Expect `lats` to lead, the long head of the triceps light (it extends the shoulder too), the lower chest to show at the stretch, and the abs to hold the ribs down.

**Clipping and realism risks.** The bar across the face: at the start it passes 0.10–0.20 m in front of and above the forehead. The elbows beside the head: with elev 160 and plane 85, the elbows are 0.10–0.14 m from the ears; the pads are outside the elbows, so the pads must clear the head. The bar against the thighs at the end (it ends 0.03–0.06 m above them). The back pad's top against the occiput as the arms rise. The lap belt through the abdomen.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `pin-loaded-machine-pullover` | Stack behind the lifter, foot pedal (static) | 45 kg stack, `total` | `hypertrophyTempo("toEnd")` | Bilateral | New GLB |
| `plate-loaded-machine-pullover` | Horn on a long arm behind; foot bar; may have no pedal (start from the lever's stop) | 40 kg plates, `total` | same | Bilateral | New GLB. The plate text gives two setups (with and without a pedal); the rep is the same |

### Family: rotator cuff machine (2 exercises; nearest existing specs: `src/exercises/cable-shoulder-external-rotation-with-arm-at-side.ts`, `cable-shoulder-internal-rotation-with-arm-at-side.ts`)

**Movement.** No catalog instructions for either. Sources: the seated machine designs ([Rotator cuff machines]) and the arm-at-the-side exercises in [Reinold 2004] (external rotation, with a towel roll under the arm) and [Decker 2003] (internal rotation at 0° of abduction). Seated upright (model 10), `hip.flex` 85–95, feet flat. The working upper arm by the side, abducted 10–20° over the arm pad (`shoulder.elev` 10–20, `shoulder.plane` 70–90 as in the cable specs, which use elev 14, plane 85). Elbow at 90° (`elbow.flex` 85–95), forearm horizontal, neutral grip on the lever's handle (`forearm.pron` 0..+10), wrist straight. Only `shoulder.twist` moves; the elbow stays on the vertical axle.
- **External rotation:** from `shoulder.twist` +55..+65 (forearm across the abdomen, as the cable spec's +65) → −45..−60 (forearm turned out). A healthy shoulder turns 60–90° out at the side (cable spec note); under load, stop 10° short.
- **Internal rotation:** the reverse, from −45..−55 → +55..+65 (the forearm ends across the front of the abdomen, 3–8 cm from it).

The free hand rests on the thigh or the machine's grip.

**Engine notes.** `support: seated`, a contact for the working upper arm on its pad (lateral: needs the `upperArmOuter` anchor, or `elbowTip` against a stop). Grasp on the lever handle (`neutral`). Load: `leverLoad` about the vertical axle through the elbow (axis Y), at the hand, with the sign set by the `direction` state (resisting external rotation for ER, internal for IR). Driver: `handOnLever`. Two-key rep, `hypertrophyTempo("toEnd")`, as the cable specs. Reuse their checks: `elbow-90`, `elbow-pivot` (≤ 4 cm of elbow travel), and the across-the-abdomen start (ER) or end (IR). Needs model 10 (missing).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Elbow at 90° | `elbow.flex` 75–105 every frame | [Reinold 2004]; cable spec `elbow-90` |
| Elbow stays put | ≤ 4 cm of elbow travel (the elbow is the axle) | Cable spec `elbow-pivot`; machine design |
| Arm by the side, slightly abducted | `shoulder.elev` 5–25 every frame (the pad between arm and ribs) | [Reinold 2004] (towel roll); [Rotator cuff machines] |
| External range | ER: `shoulder.twist` ≤ −40 at the end, from ≥ +50 | Cable spec; [Reinold 2004] |
| Internal range | IR: forearm ends within 8 cm of the abdomen (`shoulder.twist` ≥ +55) | Cable IR spec; [Decker 2003] |
| Trunk still | Trunk twist < 5°, no lean toward the working side | Standard cue |
| Wrist neutral | `wrist.flex` and `wrist.dev` within ±15° | Standard cue |
| Controlled return | ≥ 1.5 s | [Schoenfeld 2015] |

**Muscles.** ER, catalog: infraspinatus and teres minor primary. [Reinold 2004]: ER at the side (with a towel roll) gives infraspinatus about 50% MVIC and teres minor about 50%, with the posterior deltoid less; side-lying gives the most. IR, catalog: subscapularis primary; lats and front delts secondary. [Decker 2003]: IR at 0° of abduction works the upper and lower subscapularis, with the pectoralis major active. The engine's muscle groups may show ER as `rear_delts`/`upper_back` and IR as `chest`/`lats`; check which group carries the rotator cuff before reading the results.

**Clipping and realism risks.** IR end: the forearm and hand against the abdomen (the cable spec's 3–8 cm gap). The arm pad between the arm and the ribs: the arm must not pass through it. The lever handle against the thigh, since the forearm is at the height of the lower ribs above the thigh: hand ≥ 0.10 m above the thigh.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `rotator-cuff-machine-external-rotation` | `direction: "external"`; twist +60 → −50 | 7.5 kg stack, `perSide` | `hypertrophyTempo("toEnd")` | Right arm works; left hand on the left thigh | **No catalog instructions, no photos.** Machine layout from [Rotator cuff machines]; the 18 kg Power Body stack sets the scale |
| `rotator-cuff-machine-internal-rotation` | `direction: "internal"`; twist −50 → +60 | 10 kg stack, `perSide` | same | Right arm works; left hand on the left thigh | **No catalog instructions, no photos.** IR is about 1.3–1.5× stronger than ER (unsourced) |

### Shared notes for the five shrug-machine families (lever shrug/deadlift machine, model 1)

- **Lever geometry and handle path.** Each handle swings on a circle of about 0.95 m radius about a pivot 0.15–0.25 m high, 0.90–1.00 m toward the base. Rising from the low setting (grip 0.44 m above the floor, counting the 0.04 m platform) to standing hang height (0.79 m), the handle moves about 0.14 m *toward the base*. The lifter's hands therefore end closer to the base than they start:
  - Facing the base (hinges): the hands start a little behind the toes and finish beside the thighs.
  - Facing away (squat, lunge, shrugs): the hands finish slightly behind the hips. This matches the lunge text: "your buttocks are between your hands with your arms angled slightly backward".
  - The arm's arc is why the shoulder angle changes by 5–15° over these reps even with the arms hanging.
- **Load.** `hornLoad(g, 0.5, pivot_side, horn_side, …, "hang")` per hand, one arm per hand (independent arms). The horns are about 1.45× the handle's distance from the pivot, so the force at the hands is about 1.45 × the plate mass plus the arm's own weight (unsourced; measure from the model once built). In the variant tables, **"plates" is the mass on the horns, and the bracket gives the estimated force at the hands.**
- **Grip.** Neutral swivel handles, palms in (`forearm.pron` 0..+10), elbows straight (`elbow.flex` ≤ 10), hands at |x| = 0.30 (about 15° of abduction: `shoulder.elev` 12–18, `shoulder.plane` 0–30).
- **Low or high handles.** The catalog says use the lower pair if you can reach them without rounding (all lower-body variants). The figure reaches the low handles with the hinge and squat depths below.
- **No reference photos** for any of the twelve exercises; geometry rests on the equipment photo and [Nautilus leverage deadlift/shrug].

### Family: shrug-machine hinges (4 exercises; nearest existing specs: `src/exercises/dumbbell-romanian-deadlift.ts`, `barbell-romanian-deadlift.ts`, `docs/form/hinges.md`)

**Movement.** All face the base, hip-width stance (heels 0.20–0.28 m apart), the handles beside the feet.
- **Deadlift (from the floor, dead stop):** start with the handles on the stops: hips back and down, `hip.flex` 70–85, `knee.flex` 55–70, `ankle.dorsi` 15–20, trunk 40–50° forward (`root.pitch` 40–50), back flat (`lumbar.flex` −5..+10), arms vertical. [Jo 2022] measures hex-bar starts at knee flexion 52–82° with the hips at 60–70°. End standing tall: `hip.flex` 0–5, `knee.flex` 0–6, glutes squeezed, no lean back. "Allow the weight to come to a dead stop at the bottom for a moment."
- **RDL (from standing):** the dumbbell RDL spec's hints. Start standing (`hip.flex` 9, `knee.flex` 12, `root.pitch` 3). Bottom `root.pitch` 70–80, `hip.flex` 92–100, `knee.flex` 12–20, shins vertical (`ankle.dorsi` 0..8), hands "at least below your knees" (0.40–0.48 m off the floor, just above the low stop). Back flat, neck neutral (`neck.flex` 0..10). The handles stay off the stops.
- **B-stance RDL:** lead foot flat; the rear foot "a small step backward … toes … just slightly behind your lead foot's heel", hip-width, on its ball (`ankle.dorsi` −30..−40 rear, heel 0.06–0.10 m up). ≥ 90% of the weight on the lead foot. Lead leg as the RDL (hip 90–98, knee 15–20, shin vertical). The rear knee bends 20–30° and its hip follows.
- **Single-leg RDL:** stance leg as the RDL (hip 90–100, knee 15–25). The free leg swings back in line with the trunk "in a see-saw-like manner" (free `hip.flex` −10..+10 relative to the pelvis at the bottom, knee 0–20, foot 0.5–0.8 m off the floor). Pelvis level (`root.roll` within ±5°, the free side not dropping, `hip.rot` of the stance leg ≤ 10°).

**Engine notes.**
- `support: standing` (both feet), with `stance: "staggered"` and the weight share on the lead foot (≥ 0.9) for the B-stance; single-leg support (`planted` on one foot, the other free) for the SL RDL.
- Grasps on `handle_L/R`, neutral. Loads as the shared notes. Reuse the hinge checks from `docs/form/hinges.md` (back flat, hips back, shins near vertical, hands below the knees, no lean back at the top, controlled lowering).
- Deadlift: a two-key rep (floor → stand) with the lift first, a pause at the bottom (handles on the stops: `bottom` ≥ 0.4 s, load off). RDL family: lowering first (`hypertrophyTempo("toStart")`, as the dumbbell RDL).
- Unilateral variants (B-stance and SL RDL): the right leg leads or stands; mirror for the left.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Back flat | `lumbar.flex` ≤ 15 and `thoracic.flex` ≤ 20 every frame ("keep your lower back flat, chest up") | Catalog (all four); `docs/form/hinges.md` |
| Hip hinge, not squat (RDL family) | Bottom: `hip.flex` ≥ 85, `knee.flex` ≤ 25, shin within 10° of vertical ("your shins should remain vertical … do not keep your knees fully straight") | Catalog; [Lee 2018] (RDL hip 80 ± 16°, knee 34 ± 13°) |
| Depth | Hands at or below the knees at the bottom ("hinge until their hands are at least below their knees") | Catalog |
| Deadlift start | `knee.flex` 50–75, `hip.flex` 65–90, hips above the knees; hips and shoulders rise together (trunk angle changes < 10° over the first 0.1 m of lift: "Avoid letting your hips shoot up") | Catalog; [Jo 2022] |
| Lockout | `hip.flex` ≤ 8, no backward lean (trunk −5..+5°) ("draw a straight line … Avoid leaning your torso back") | Catalog |
| Elbows straight | `elbow.flex` ≤ 10 | Catalog |
| Feet flat | Lead or both soles flat every frame; B-stance rear heel off the floor | Catalog |
| B-stance weight | ≥ 90% of the vertical ground force on the lead foot | Catalog ("at least 90% of your weight through your front leg") |
| SL RDL pelvis level | Pelvis roll within ±5° | Catalog ("keep the tops of your hip bones level") |
| Neck neutral | `neck.flex` −5..+15 relative to the trunk | Catalog (RDL) |
| Controlled descent | Lowering ≥ 1.5 s ("you should clearly be in control of the entire descent") | Catalog; [Schoenfeld 2015] |
| Dead stop (deadlift) | Handles on the stops ≥ 0.3 s at the bottom ("rather than trying to bounce") | Catalog |

**Muscles.** Catalog: hamstrings, glutes and adductor magnus primary (all four); forearms, lower and upper back secondary (the deadlift adds quads). With handles at the sides, the deadlift's peak lumbar and hip moments are lower and the knee moment higher than with a straight bar ([Swinton 2011]); the straight bar works the biceps femoris and erectors more ([Camara 2016]). For the RDL: hamstrings and glutes lead, erectors hold, the quads stay light ([Lee 2018]). The B-stance puts most of that on the lead leg; the SL RDL adds gluteus medius on the stance side.

**Clipping and realism risks.** The handles and the legs: at the bottom the hands are beside the feet and 0.30 m out, clear of the knees (knees at |x| ≈ 0.12–0.15). The lever arms pass beside the shins; with the feet hip-width (|x| ≤ 0.15 at the outer edge of the shoe) there is ≥ 0.10 m to the levers. The SL RDL free foot swings back toward nothing (facing the base, the space behind is open). The B-stance rear foot must stay hip-width ("Avoid stepping inward") or the feet cross.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `shrug-machine-deadlift` | Floor start, handles on the stops; dead stop each rep | 80 kg plates, `total` (≈ 120 kg at the hands) | lift 1.2 s, top 0.3, lower 1.5 s, bottom 0.5 s dead stop | Bilateral | No photos |
| `shrug-machine-romanian-deadlift` | From standing, hinge to the bottom, handles stay off the stops | 70 kg plates, `total` (≈ 100 kg) | `hypertrophyTempo("toStart")` | Bilateral | No photos |
| `b-stance-shrug-machine-romanian-deadlift` | Right foot leads, left toes beside the right heel on the ball of the foot | 50 kg plates, `total` (≈ 70 kg) | same | Right leg works; left foot steadies on its ball. Laterality "asymmetrical" | No photos |
| `single-leg-shrug-machine-romanian-deadlift` | Stance on the right leg; left leg swings back | 35 kg plates, `total` (≈ 50 kg) | same, slower down (2.5 s) | Right leg works; left leg free | No photos. Single-leg balance needs the solver to hold the COM over one foot |

### Family: shrug-machine squat, lunge and split squat (3 exercises; nearest existing specs: `src/exercises/barbell-back-squat.ts` (depth), `dumbbell-bulgarian-split-squat.ts`, `smith-machine-split-squat.ts`)

**Movement.** All face away from the base (the lunge explicitly; the squat "facing away … more squat-like movement with greater quad involvement"; the BSS because the machine's foot bar or roller is at the base end). Handles at the sides, neutral, elbows straight.
- **Squat:** near shoulder-width stance (heels 0.30–0.38 m apart, toes out 10–20°). Start at the bottom, handles on or just over the stops: `hip.flex` 95–110, `knee.flex` 100–115, `ankle.dorsi` 20–28, trunk 30–40° forward (`root.pitch` 30–40), back flat. Up to standing (`hip.flex` 0–5, `knee.flex` 0–6). Knees over the 2nd–3rd toes. The grip drops 0.35 m from standing to reach the low handles: deeper than the hinges in the knees, shallower than a full back squat (the barbell squat's 124°/124° is too deep here).
- **Lunge (reverse, alternating):** start standing tall, feet together hip-width, "your buttocks … between your hands with your arms angled slightly backward" (`shoulder.elev` 10–15 at `shoulder.plane` −30..−60, behind the trunk). One foot steps back 0.70–0.85 m, lands on its forefoot, and both knees bend until the rear knee taps the floor (front `hip.flex` 80–95, `knee.flex` 90–100; rear `hip.flex` −10..−20, `knee.flex` 90–110, `ankle.dorsi` −35..−45). Trunk leans 10–25° forward. Drive up through the front foot, step forward, repeat with the other leg.
- **Bulgarian split squat:** the rear instep on the foot bar or roller (or the substitute bench, 0.45 m), feet hip-width (|x| 0.10–0.13 each). Front foot 0.60–0.75 m ahead of the support. The dumbbell BSS spec gives the pose:
  - Top: front `hip.flex` 28, `knee.flex` 10; rear `hip.flex` −18, `knee.flex` 75, `ankle.dorsi` −40.
  - Bottom: front `hip.flex` 95, `knee.flex` 90, `ankle.dorsi` 12; rear `hip.flex` −15, `knee.flex` 105; `root.pitch` 10.

  The catalog says to grasp the handles *at the bottom* ("Once you are in the bottom position, firmly grasp the handles"), so the rep starts at the bottom. The rear knee may "lightly tap the ground".

**Engine notes.**
- Squat: `support: standing`, two-key, lift first from the bottom. The arms hang slightly behind vertical at the top (shared notes).
- BSS: `support: standing` on the front foot plus a `contacts` entry for the rear instep (`toes`/dorsum on the roller or bench) as in `dumbbell-bulgarian-split-squat.ts`. Two-key, start at the bottom. **Equipment:** model 1's roller or foot bar at the base end, or `adjustable-bench` at 0° set between the two lever arms (the arms are at |x| = 0.30; a 0.26–0.30 m bench pad fits between them).
- Lunge: **not a two-pose rep** (an alternating step back with a change of foot contacts). See "Not feasible as a two-pose rep". Recommended depiction: a waypoint sequence, or as a fallback a static split-stance lunge on one side (the BSS's two-key pattern with the rear foot on the floor), which `smith-machine-split-squat.ts` already does.
- Loads as the shared notes.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Back flat, chest up | `lumbar.flex` ≤ 15 every frame | Catalog (all three) |
| Squat depth | Handles reach the stops ("lightly tap the machine's lever arms against the stoppers"): `knee.flex` ≥ 95 at the bottom | Catalog |
| Squat lean | Trunk 20–45° forward at the bottom ("let your torso naturally lean forward … but avoid letting your lower back round") | Catalog |
| Knees over toes | Knee within 5 cm of the line over the 2nd–3rd toe, seen from the front ("avoid letting your knees cave inward") | Catalog |
| Feet flat | Soles flat (squat, lead foot); rear forefoot only (lunge, BSS: rear instep on the support) | Catalog |
| Lockout without lean-back | Hips 0–8°, trunk −5..+5° | Catalog ("Avoid leaning your torso back through excessive lower back arching") |
| Lunge depth | Rear knee within 3 cm of the floor at the bottom ("tap the ground gently with the kneecap") | Catalog |
| Lunge step straight back | Feet stay hip-width: |x| of the rear foot within 4 cm of its start ("step backward in a straight line") | Catalog |
| Pelvis level (lunge) | Pelvis roll within ±5° | Catalog ("Keep the top of your hip bones level") |
| BSS depth | Rear knee near the floor or front hip at its end range: front `knee.flex` ≥ 85 | Catalog |
| Controlled lowering | ≥ 1.5 s; no bounce | Catalog; [Schoenfeld 2015] |

**Muscles.** Squat, catalog: quads, glutes and adductors primary; hamstrings, lower back and forearms secondary. Handles at the sides move the moment toward the knee ([Swinton 2011]): quads lead. Lunge and BSS, catalog: glutes, quads and adductors primary; forearms secondary. In a split squat the front knee carries 1.14 N·m/kg and the rear knee 1.71 N·m/kg ([Schellenberg 2015]), so the rear leg's quads work too.

**Clipping and realism risks.** The hands and handles behind the hips at lockout (shared notes): the forearms 0.05–0.10 m behind the buttocks, not through them. Squat: the thighs against the forearms at the bottom (the hands are beside the knees at |x| 0.30; knees at |x| 0.18–0.25 with toes out, so keep the stance ≤ 0.38 m). BSS: the rear foot on the bench between the lever arms (keep the rear shin ≥ 0.12 m from each arm). Lunge: the rear foot must land clear of the base ("without contacting the machine with your foot").

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `shrug-machine-squat` | Facing away, shoulder-width, from the stops to standing | 70 kg plates, `total` (≈ 100 kg) | lift 1.3 s, top 0.4, lower 2 s, bottom touch 0.2 s | Bilateral | No photos |
| `shrug-machine-lunge` | Alternating reverse lunge, facing away | 40 kg plates, `total` (≈ 60 kg) | step-back + descent 1.5 s, knee tap, rise + step 1.5 s, per leg | Alternating, both legs | Waypoints needed; no photos |
| `shrug-machine-bulgarian-split-squat` | Right foot forward, left instep on the roller or bench (0.45 m) | 35 kg plates, `total` (≈ 50 kg) | lift first from the bottom, `hypertrophyTempo` | Right leg works; left leg on the support. Laterality "asymmetrical" | Support options list "Split squat roller stand" first; use the machine's roller or the substitute bench (see Equipment). The catalog brief's setup steps are missing (starts at "Shift your bodyweight") |

### Family: standing lever-machine shrugs (2 exercises; nearest existing spec: `src/exercises/smith-machine-shrug.ts`)

**Movement.** Standing between the handles facing away from the base, shoulder-width (standing shrug) or near hip-width (cheat shrug). Arms straight and hanging, handles at the sides (neutral, |x| = 0.30). Base from the Smith shrug spec: `hip.flex` 6, `knee.flex` 6, `root.pitch` 3, `shoulder.elev` 14, `elbow.flex` 5, `neck.flex` 0, `lumbar.flex`/`thoracic.flex` −2. The handles are at the sides, so `shoulder.plane` is 0–30 (not the Smith spec's 75) and the twist near 0. Range: `clavicle.elev` from −8 (shoulders "a little lower than where they are normally situated") → +28..+30 ("toward your earlobes"); the handles rise 0.08–0.10 m. Neck neutral throughout.
- **Standing machine shrug:** only the shoulder girdle moves.
- **Cheat shrug:** a dip and drive. Stand → quick dip (`knee.flex` 15–25, `hip.flex` 10–15, chest up, 0.2–0.3 s) → forceful knee extension while shrugging hard (knees 0–5, `clavicle.elev` +30, heels may rise 0–3 cm, 0.25–0.35 s) → controlled lowering of the shoulders alone, with torso and legs still (≥ 1.5 s).

**Engine notes.** `support: standing`. Grasps neutral on the handles; loads as the shared notes. The standing shrug is a two-key rep, `hypertrophyTempo("toEnd")`, reusing the Smith shrug's clavicle checks and ranges (`docs/form/*`: −7 → +28). The cheat shrug is **not a two-pose rep** (dip → drive → lower): waypoints, see below.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Full shrug | `clavicle.elev` ≥ +22 at the top | Catalog ("through your available range of motion"; cheat: "toward your earlobes"); `smith-machine-shrug.ts` |
| Full depression | `clavicle.elev` ≤ −3 at the bottom ("a little lower than where they are normally situated") | Catalog |
| Elbows straight | `elbow.flex` ≤ 10 | Catalog ("keeping your elbows extended") |
| Neck neutral | `neck.flex` −5..+10 ("look straight ahead") | Catalog |
| Body still (standing shrug) | Hips and knees change < 5°, trunk < 3° | Catalog |
| Cheat: dip slight | Knees 10–30° at the bottom of the dip, trunk within 10° of upright ("Dip down slightly … keeping your chest up") | Catalog |
| Cheat: lowering by the shoulders alone | Knees and hips change < 5° during the lowering ("keeping your torso upright and legs stationary") | Catalog |
| Controlled lowering | ≥ 1.5 s ("avoid letting the weight abruptly yank you downward") | Catalog |

**Muscles.** Catalog: upper trapezius and levator scapulae primary; forearms and upper back secondary. Of ten exercises, the shrug works the upper trapezius hardest ([Ekstrom 2003]). With the arms at 0–15° of abduction, the upper and lower traps work less than at 30° ([Pizzari 2014]). For the cheat shrug, the legs (quads, glutes, calves) produce the drive.

**Clipping and realism risks.** The hands and the thighs: the handles at |x| 0.30 are well outside the thighs, but the forearms may graze the lever arms at the top. Facing away, the hands sit 0.05–0.10 m behind the hip line (shared notes). The shoulders up toward the ears: at +30 the acromion comes within 0.06–0.08 m of the earlobes; clipping of the trapezius mesh into the neck is a known skinning risk; check it.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `standing-machine-shrug` | Shoulder-width stance, strict | 80 kg plates, `total` (≈ 120 kg) | `hypertrophyTempo("toEnd")` | Bilateral | Resistance also "Seated plate-loaded shrug" (Hammer, standing); model 1 used |
| `machine-cheat-shrug` | Near hip-width; dip-drive-shrug, slow lowering | 100 kg plates, `total` (≈ 145 kg) | dip 0.25 s, drive 0.3 s, top 0.2 s, lower 2 s | Bilateral | Waypoints; ballistic |

### Family: seated machine shrugs (2 exercises; nearest existing spec: `src/exercises/smith-machine-shrug.ts`)

**Movement.** Seated facing away from the machine's pivots (models 2 and 3), upright, back near the back pad, feet flat, `hip.flex` 85–95, `knee.flex` 85–95. Arms hang straight beside the seat, neutral grip on the low handles (|x| 0.28–0.30, 0.13–0.16 m below the seat top). Setup: hinge forward with straight elbows and a neutral lower back to reach the handles, then sit up. Rep: `clavicle.elev` −8 → +28, `elbow.flex` ≤ 10, neck neutral, trunk still. The handles rise 0.08–0.10 m.

**Engine notes.** `support: seated`, feet planted, grasps neutral. Loads: `hornLoad` (model 2, two horns at the front) or `leverLoad` (model 3, stack on the lifter's left). Two-key rep, `hypertrophyTempo("toEnd")`. The shoulder-to-grip distance (0.683 m) must reach the handle line: at seat 0.45 with the handles at seat − 0.15, the arms are straight with the shoulders 2–5 cm depressed at the bottom, which the catalog wants. The hands pass beside the seat edge: the seat must be ≤ 0.40 m wide.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Full shrug | `clavicle.elev` ≥ +22 at the top | Catalog ("through your available range of motion") |
| Stretch at the bottom | `clavicle.elev` ≤ −3 ("a little lower than where they are normally situated") | Catalog |
| Elbows extended | `elbow.flex` ≤ 10 | Catalog |
| Upright, lower back neutral | Trunk within 10° of vertical, `lumbar.flex` −10..+10 ("Sit upright … your lower back near a neutral position") | Catalog |
| Neck neutral | `neck.flex` −5..+10 | Catalog |
| Controlled lowering | ≥ 1.5 s | Catalog; [Schoenfeld 2015] |

**Muscles.** As the standing shrugs: upper trapezius and levator scapulae primary ([Ekstrom 2003]); forearms and upper back secondary. Seated takes the legs out.

**Clipping and realism risks.** The hands and forearms beside the seat edge and the thighs (hands at |x| 0.28–0.30, thighs at up to 0.20). The handles and the seat's frame. The back pad against the shoulder blades as they rise (the pad must sit below the scapulae, or allow 1–2 cm of slide).

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `seated-machine-shrug` | Model 2 (Hammer plate-loaded seated/standing shrug), horns | 60 kg plates, `total` (lever ratio unsourced; the hands feel more than the plates) | `hypertrophyTempo("toEnd")` | Bilateral | No photos |
| `seated-pin-loaded-machine-shrug` | Model 3, stack | 80 kg stack, `total` | same | Bilateral | No photos |

### Family: shrug-machine row (1 exercise; nearest existing specs: `src/exercises/single-arm-dumbbell-row-elbow-in.ts`, `chest-supported-overhand-grip-t-bar-row.ts`, `_rows.ts`)

**Movement.** **No catalog instructions, no photos, and no source found** for a row on a shrug/deadlift lever (one web search, "shrug machine row" / "leverage deadlift shrug" row, returned only generic machine-row pages). The catalog's metadata is the only evidence: unilateral, horizontal pull; primary lats, rear delts and upper back (rhomboids, middle and lower trapezius, teres major); joint actions shoulder horizontal extension, shoulder extension, scapular retraction; elbow flexion and *trunk extension* secondary. The lever's handle can only move on its arc, mostly vertically near the bottom of its range, so a "horizontal pull" on it needs the trunk near horizontal. The plausible form is a one-arm hinged row beside one lever arm (like a landmine "Meadows" row). Unsourced:
- Staggered stance beside the right lever, facing the base, the left foot forward. The trunk hinged 60–75° forward (`hip.flex` 70–85, `knee.flex` 20–30), back flat. The left forearm braced on the left thigh.
- The right hand on the right handle, neutral or overhand: `shoulder.elev` 85–90 (arm hanging toward the floor, perpendicular to the trunk), `elbow.flex` 5 → `elbow.flex` 90–100, with `shoulder.elev` ≈ 30–45 in the trunk frame (elbow up past the trunk) and the scapula retracted (`clavicle.prot` −15..−20).
- The handle rises 0.25–0.35 m.

**Engine notes.** `support: standing`, `stance: "staggered"`, a `braceHandOnSurface` for the free hand on the thigh (contact `palm` on `thigh_L`). One grasp, one `hornLoad`. Two-key rep. Reuse the row checks in `_rows.ts` (trunk held, elbow travel, scapular retraction). Everything here is unsourced.

**Form points.** All unsourced (standard one-arm row cues, as `single-arm-dumbbell-row-elbow-in.ts`):

| Point | Form (measurable) | Source |
|---|---|---|
| Trunk held | Trunk angle within 5° over the rep, back flat (`lumbar.flex` ≤ 15) | Unsourced (standard row cue) |
| Full pull | Elbow behind the trunk's back plane at the top; `elbow.flex` ≥ 80 | Unsourced |
| Full reach | `elbow.flex` ≤ 15 at the bottom, scapula protracted | Unsourced |
| No twist | Trunk twist ≤ 15° | Unsourced |

**Muscles.** Catalog only (above). No EMG study.

**Clipping and realism risks.** The lever arm beside the working-side leg: the handle is at |x| 0.30 from the machine's centre, so the lifter stands off-centre with the working hand over the lever. The free arm on the thigh.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `shrug-machine-row` | One-arm hinged row on the right lever (unsourced form) | 25 kg plates on that arm, `perSide` (≈ 35 kg at the hand) | `LIFT_FIRST` | Right arm works; left forearm braced on the left thigh | **No instructions, photos or sources.** Recommend leaving it out until a description is found |

### Family: head-harness neck flexion and extension (2 exercises; nearest existing builder: none)

**Movement.** Seated on a flat bench (`adjustable-bench` at 0°), feet flat and "moderately spread apart" (heels 0.45–0.60 m apart, knees out 20–30°), `knee.flex` 80–95. Only the neck moves (`neck.flex`; the head rides on it). The neck range is about 50° of flexion and 60–70° of extension in healthy adults, falling with age ([Youdas 1992]; values from common norms, since the age table couldn't be read). The engine allows −60..+50.
- **Extension (plate or kettlebell on a chain):** lean forward "moderately to mildly" at the hips: trunk 30–45° forward (`hip.flex` 110–125 on the seat, `root.pitch` 30–45). The hands rest on the thighs just above the knees (catalog: no instruction for the hands; resting on the knees is the usual brace, unsourced). The plate hangs between the knees on a 0.55 m chain from the temple rings, the chain taut. Start: chin near the chest, `neck.flex` +40..+50. End: the face angled forward: `neck.flex` −20..−35 relative to the trunk, so the head is about upright in the world. Optionally a little more, but "There is no need to nod your head all the way up until you are looking up at the ceiling."
- **Curl (band):** sit upright (trunk 0–10° back), the band from the temple rings draped behind the body, held at its bottom "with straight arms" behind the hips (`shoulder.elev` 20–30 at `shoulder.plane` −60..−90, `elbow.flex` ≤ 10, the hands at about seat height behind the pelvis). The band pulls the head back and down. Start with the face "angled diagonally forward and upward" (`neck.flex` −25..−35) → chin toward the collarbone (`neck.flex` +40..+50).

**Engine notes.**
- `support: seated` on the bench; feet planted.
- Extension: the hands braced on the thighs (`braceHandOnSurface`, palm on the distal thigh), `support.leans` for the forward trunk.
- Curl: both hands grasp the band's bottom (a band tether to `hook`-style grips), arms straight behind.
- Loads:
  - Extension: a hanging weight shared between `headSide_L` and `headSide_R` (0.5 each), pulling straight down. The chain runs to a plate between the knees; the force direction is from the rings toward the plate (about vertical, 5–10° inward).
  - Curl: a band force at both `headSide` anchors toward the hands, rising with stretch. If the engine has no band load at a body anchor, a constant force toward the hands approximates it.
- Needs `prop-head-harness`, a chain tether, and a plate or kettlebell prop on the chain (missing).
- Two-key reps; "This is an intentionally slow exercise": lift 2 s, lower 2.5–3 s.
- The extension starts at the stretch (chin down) and lifts first.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Chin toward the chest | `neck.flex` ≥ +35 at the flexed end ("until the chin is very close to touching the collarbone") | Catalog (both) |
| Face forward, not to the ceiling (extension) | Head pitch in the world −10..+15° at the top (face forward); `neck.flex` ≥ −40 | Catalog ("your face should be angled forward in the top position") |
| Face diagonally up (curl start) | `neck.flex` −20..−40 at the start | Catalog ("face angled diagonally forward and upward") |
| Body still | Trunk pitch within 3°, hips within 5° ("the rest of your body should remain stationary") | Catalog |
| Lean held (extension) | Trunk 25–50° forward every frame ("Moderately to mildly lean forward") | Catalog |
| Weight between the legs | Plate centre within 0.10 m of the midline, ≥ 0.05 m from each thigh ("The weight should now be hanging between your legs") | Catalog |
| Arms straight (curl) | `elbow.flex` ≤ 15 while holding the band | Catalog ("tension the band with straight arms") |
| Slow | Lift ≥ 1.5 s, lower ≥ 2 s ("This is an intentionally slow exercise") | Catalog |

**Muscles.** Extension, catalog: semispinalis capitis and cervicis, splenius capitis and cervicis, the suboccipitals and levator scapulae. Neck-extension training grew the splenius capitis and semispinalis capitis and cervicis ([Conley 1997]). Curl, catalog: longus capitis and colli, sternocleidomastoid, rectus capitis anterior. The engine's neck actuators (flex, bend, twist; Vasavada 2001) show these as `neck`. Expect `neck` to lead and the trunk extensors to hold the lean in the extension variant.

**Clipping and realism risks.** The chain and the face or chin: the chain runs from the temples past the cheeks, 0.03–0.06 m from the face; at the chin-down start, the chain passes in front of the chin (it should, slightly). The plate between the knees: ≥ 0.05 m clearance to each thigh and the bench. Curl: the band passes behind the shoulders and the back; the band from the temples must clear the ears and the trapezius (it lies on them, a 1–2 cm penetration of the soft mesh is acceptable). The harness on the head: it must follow the head (attached to the head segment), not float.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `head-harness-neck-extension` | Forward lean 35°, hands on the knees, plate on a chain; `neck.flex` +45 → −25 | 15 kg plate, `total` ([Conley 1997]'s subjects reached 17.9 → 23.9 kg for 3 × 10 RM) | lift 2 s, top 0.5 s, lower 2.5 s | Bilateral | Category "freeWeights"; the catalog also allows a kettlebell or a band. Needs the harness and chain props |
| `head-harness-neck-curl` | Upright, band held behind; `neck.flex` −30 → +45 | Band ≈ 10 kg-equivalent at mid-range, `total` (unsourced) | same | Bilateral | **Catalog conflict:** the technique text for the curl repeats the extension's "stretching sensation in some of the muscles on the back of your neck in the bottom position", which belongs to the extension. Follow the movement (nod down against a band pulling back). Needs a band load at the head |

### Family: 4-way neck machine (6 exercises; nearest existing builder: none)

**Movement.** **No catalog instructions for any of the six.** Sources: the machines ([Hammer 4-way neck]) and the training study [Conley 1997]. Seated upright on the machine, feet flat, both hands on the seat's handles (`elbow.flex` 20–40, the hands at the seat's sides, `hook`/`neutral`), the trunk held still (on a chest pad or back pad, or by the hands). The head pad sits on the part of the head that pushes; the lever's axle runs through the `neck` joint. Only the neck moves.
- **Extension:** facing away from the head pad (seat yaw 180°), pad on the back of the head (`occiput`). `neck.flex` +35..+40 (chin toward the chest) → −35..−45 (head back, face toward the ceiling at ~30°).
- **Flexion (curl):** facing the pad (yaw 0°), pad on the forehead. `neck.flex` −30..−35 (head back) → +35..+45 (chin toward the chest).
- **Side bend (right side works):** seated sideways, the pad on the right side of the head above the ear (`headSide_R`). `neck.bend` +20..+30 (head tilted to the left, stretched right side) → −30..−35 (ear toward the right shoulder). The face stays forward: `neck.twist` and `neck.flex` within ±10.

These ranges sit 5–15° inside the healthy active ranges (about 50° flexion, 60–70° extension, 40–45° side bending: [Youdas 1992], from the common norms) and inside the engine's limits (`neck.flex` −60..+50, `neck.bend` ±40).

**Engine notes.**
- `support: seated`; grasps on the seat handles (passive hold, no load share). Trunk contacts: a chest or back pad where the model has one; otherwise `steady` for the trunk.
- Load: `leverLoad` (pin) or `hornLoad` (plate) about the head lever's axle through the `neck` joint, at `occiput` (extension), `forehead` (flexion) or `headSide_R` (right side bend), with the sign set to resist the movement.
- Driver: the head's angle about the axle (the head pad stays on its anchor: a contact `rest` on the pad).
- The seat's yaw is machine state. Two-key rep, slow (2 s / 0.5 s hold / 2.5 s).
- Needs the 4-way neck model (missing).
- Neck actuators exist, so the muscle readout works.

**Form points.** All from the standard cues for this machine and the head-harness catalog text (which is the nearest catalog material):

| Point | Form (measurable) | Source |
|---|---|---|
| Neck only | Trunk pitch, roll and yaw each change < 3° ("the rest of your body should remain stationary", harness text) | Catalog (harness); standard cue |
| Head on the pad | The loaded anchor within 1 cm of the pad every frame | Machine design |
| Neck joint on the axle | `neck` joint ≤ 3 cm from the axle | Machine design ([Hammer 4-way neck]: the head pad pivots about the neck) |
| Extension range | `neck.flex` from ≥ +30 to ≤ −30 | [Youdas 1992] (norms); [Conley 1997] |
| Flexion range | `neck.flex` from ≤ −25 to ≥ +35 | [Youdas 1992] |
| Side-bend range | `neck.bend` from ≥ +15 to ≤ −25, `neck.flex` and `neck.twist` within ±10 | [Youdas 1992] |
| Slow and controlled | Lift ≥ 1.5 s, lower ≥ 2 s ("This is an intentionally slow exercise", harness text) | Catalog (harness); [Schoenfeld 2015] |

**Muscles.** Extension: semispinalis capitis and cervicis, splenius capitis and cervicis, upper trapezius, levator scapulae (catalog); trained, the splenius and semispinalis grow ([Conley 1997]). Flexion: sternocleidomastoid, longus capitis and colli, rectus capitis anterior (catalog). Side bend: scalenes, sternocleidomastoid and levator scapulae on the working side, plus longissimus and iliocostalis cervicis and the intertransversarii (catalog). Expect `neck` to lead and everything else quiet.

**Clipping and realism risks.** The head pad and the face: on the flexion variant the pad sits on the forehead and passes 0.03–0.05 m above the eyebrows; at the chin-down end the lever and the pad must not drop onto the nose. On the side bend, the pad sits above the ear, not on it, and the shoulder rises to meet the ear at the end (keep `clavicle.elev` within ±5: no shrug to shorten the range). The lever's frame against the shoulders at the ends of the range.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `pin-loaded-machine-neck-extension` | Yaw 180°, pad on the occiput, stack; `neck.flex` +38 → −38 | 25 kg stack, `total` | lift 2 s, hold 0.5 s, lower 2.5 s | Bilateral | **No catalog instructions or photos** |
| `plate-loaded-machine-neck-extension` | As above, horns | 20 kg plates, `total` | same | Bilateral | **No instructions or photos** |
| `pin-loaded-machine-neck-curl` | Yaw 0°, pad on the forehead, stack; `neck.flex` −30 → +40 | 15 kg stack, `total` | same | Bilateral | **No instructions or photos.** Flexors are weaker than extensors, hence ~60% of the extension load (unsourced) |
| `plate-loaded-machine-neck-curl` | As above, horns | 12 kg plates, `total` | same | Bilateral | **No instructions or photos** |
| `pin-loaded-machine-neck-side-bend` | Seated sideways, pad on the right temple, stack; `neck.bend` +25 → −32 | 15 kg stack, `perSide` | same | Right side works; mirror for the left | **No instructions or photos** |
| `plate-loaded-machine-neck-side-bend` | As above, horns | 12 kg plates, `perSide` | same | Right side works | **No instructions; no photos** |

### Family: upper torso rotation machines (2 exercises; nearest existing builder: none)

**Movement.** Seated, the pelvis held (knees against the knee pads, buttocks on the seat, feet on the footplates or the floor), lower back neutral. The chest turns against the pad or the arm or shoulder pads, about a vertical axis through the spine: "turning an imaginary laser beam … from the middle of your chest without moving your imaginary belt buckle". The arms hold the handles only to transmit force ("do not actively try to push or pull the machine with your arms").
- **Start:** chest turned fully to one side, which the machine sets: build it at 40° (see Equipment). `thoracic.twist` +30..+32 and `lumbar.twist` +8..+10 (turned left).
- **End:** chest turned the same amount to the other side, −30..−32 and −8..−10.
- The neck turns with the chest (head facing the same way, `neck.twist` 0..±10).
- The pelvis and legs stay still (`root.yaw` constant).

The total spine twist is about 80° across the rep, within the engine's ±45°.
- **Chest pad (model 1):** the chest against the pad, hands on the handles beside it (`shoulder.elev` 30–45, `shoulder.plane` 80–90, `elbow.flex` 70–90, neutral grip). The arms are carried with the chest.
- **Arm or shoulder pads (model 2):** the arms spread so their inner surfaces press the outsides of the two uprights (`shoulder.elev` 70–85, `shoulder.plane` 50–70, elbows 30–60, the hands on handles at the top of the uprights). On the shoulder-pad version, pads sit on top of the shoulders and the hands hold handles in front.

**Engine notes.**
- `support: seated`, knee contacts (`kneeFront_L/R` against the knee pads), feet planted on the footplates.
- Chest-pad model: a contact of `chestFront` on the pad. Arm-pad model: contacts on the inside of each upper arm. The engine lacks an inner-upper-arm anchor; `upperArmBack` with an offset or a new `upperArmInner` anchor (same gap as `upperArmOuter`).
- Grasps on the handles (`neutral`), passive.
- Load: `leverLoad` about the column's vertical axle (axis Y through the spine) at `chestFront` (chest pad) or at both arm contacts, resisting the turn.
- Driver: the chest's yaw.
- Two-key rep, `hypertrophyTempo("toEnd")`. Asymmetrical: one set per side, so author the right-turning rep and mirror it.
- Needs models 1 and 2 (missing). Muscles: the obliques' twist actuators must exist in the trunk model for a meaningful readout; check whether `lumbar.twist`/`thoracic.twist` have oblique actuators before reading it.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Pelvis still | `root.yaw` within 3° over the rep; knees on the pads ("keep your buttocks on the seat, knees against the knee pad … and feet stationary") | Catalog (both) |
| Chest on the pad / arms on the pads | Contact within 1 cm every frame ("keep your chest snugly against the chest pad"; "keeping your arms or shoulders … in contact with the pads") | Catalog |
| Range side to side | Chest yaw relative to the pelvis from ≥ +30 to ≤ −30 (thoracic + lumbar twist) ("Move through the full range of motion your mobility comfortably permits") | Catalog; [Rotary torso specs] |
| Upright, lower back neutral | Trunk pitch within ±8° of vertical, `lumbar.flex` −10..+10 ("Rather than being rounded or excessively arched") | Catalog |
| Arms passive | Elbow angle changes < 10°, shoulder angles change < 10° (the arms move only with the chest) | Catalog ("do not actively try to push or pull the machine with your arms") |
| Controlled return | ≥ 1.5 s ("rather than letting the machine's resistance abruptly twist you back") | Catalog |

**Muscles.** Catalog: internal and external obliques, rotatores. A rotary torso unit works the rectus abdominis, both obliques and the erector spinae ([Rystedt 1997]); a machine twist works the external oblique more than an elastic twist ([Vinstrup 2015]). Turning right is led by the left external and right internal oblique.

**Clipping and realism risks.** The arms and the uprights (model 2): the inner arm against the upright's pad, not through the frame. The chest pad and the arms (model 1): the handles beside the pad, and the hands mustn't collide with the pad's sides. The knee pads and the knees as the trunk turns: the knees are held; the thighs must not drift. The head: the neck turns with the chest, keep the face forward relative to the chest.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `machine-upper-torso-rotation-with-chest-pad` | Model 1; chest on the pad, hands on handles | 40 kg stack, `total` | `hypertrophyTempo("toEnd")` | Asymmetrical: turning right from +40 to −40; mirror for left | The catalog's range "fully to one side" goes past the engine's ±45° trunk; start at 40 |
| `machine-upper-torso-rotation-with-arm-or-shoulder-pads` | Model 2; arms spread against the uprights | 40 kg stack, `total` | same | Asymmetrical, as above | Needs an inner-upper-arm anchor; shoulder-pad sub-variant not modelled |

### Family: lower torso rotation machines (2 exercises; nearest existing builder: none)

**Movement.** The chest is held against a fixed pad with the hands on its handles; the pelvis and legs turn on a turntable: "Rotate your imaginary belt buckle … Your legs should only turn because you are rotating your torso".
- **Seated (model 3):** seated, knees against the knee pads and feet on the footplates (all on the turntable), `hip.flex` 85–95, `knee.flex` 85–95. Chest on the pad at `chestFront`, hands on the handles (`shoulder.elev` 30–45, `shoulder.plane` 80–90, `elbow.flex` 70–90).
- **Kneeling (model 4):** tall kneeling on the shin pad, thighs vertical (`hip.flex` 0..5, glutes squeezed), `knee.flex` 85–95, the shins on the pad, the feet behind. Chest on the pad at about 1.11 m, hands on the handles.

The rep (both): start with the pelvis turned to one side, `root.yaw` −40 (belt buckle facing right) with the chest still forward, so the spine is twisted +40 (thoracic +30..+32, lumbar +8..+10: chest left of the pelvis). End: `root.yaw` +40, spine twist −40. The chest and head face forward throughout (head yaw in the world within ±5°).

**Engine notes.**
- `support: seated` (model 3) or `contacts` for the kneeling shins on the pad (model 4).
- The legs ride the turntable: their contacts move with the `turntable` node, as a sled carries the feet.
- The chest held: a `chestFront` contact on the fixed pad, the hands grasping the fixed handles.
- Load: `leverLoad` about the turntable's vertical axle at the pelvis (`pelvisBottom`) or at the knee contacts (`kneeFront_L/R`), resisting the turn.
- Driver: the turntable's yaw, which equals `root.yaw` (the root turns with the pelvis while the chest stays still, so the spine twist is the opposite of `root.yaw`).
- Two-key rep. Asymmetrical: mirror for the other side.
- Needs models 3 and 4 (missing).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Chest still on the pad | `chestFront` within 1 cm of the pad; chest yaw in the world within 3° ("keep your chest snug against the chest pad") | Catalog (both) |
| Pelvis turns through the range | `root.yaw` from ≤ −30 to ≥ +30 | Catalog ("Move through the full range of motion your mobility comfortably permits"); [Rotary torso specs] |
| Legs turn only with the pelvis | Knees on their pads, feet on the plates (seated) or shins on the pad (kneeling), each within 1 cm | Catalog ("your legs should only turn because you are rotating your torso") |
| Tall kneeling (kneeling) | `hip.flex` −5..+10, thighs within 10° of vertical, knees under the hips ("thighs are vertical … knees should be vertically stacked underneath your hips") | Catalog |
| Lower back neutral | `lumbar.flex` −10..+10 | Catalog |
| Controlled return | ≥ 1.5 s | Catalog |

**Muscles.** Catalog: internal and external obliques (the kneeling version adds the rotatores). [Rystedt 1997]: rotary torso work recruits the rectus abdominis, both obliques and the erectors. In the kneeling version, the glutes hold the hips extended ("Squeeze your glutes").

**Clipping and realism risks.** The thighs (seated) turn under the fixed chest pad: the pad's lower edge must clear the thighs by ≥ 0.05 m. Kneeling: the feet and shins swing behind the turntable's arc; the feet must stay on the cradle. The arms and the pad: the hands hold fixed handles beside the pad. The pelvis turns ±40° while the chest stays forward: the waist's skin mesh twists hard here; check the lumbar region's deformation for collapse.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `seated-machine-lower-torso-rotation` | Model 3; seated on the turntable | 35 kg stack, `total` | `hypertrophyTempo("toEnd")` | Asymmetrical: pelvis −40 → +40; mirror | Range limited by the engine's ±45° spine twist |
| `kneeling-machine-lower-torso-rotation` | Model 4; tall kneeling on the cradle | 30 kg stack, `total` | same | Asymmetrical, as above | — |

### Family: combo twist (1 exercise; nearest existing builder: none)

**Movement.** **No catalog instructions or photos.** Source: the machine's description, "push with one arm and pull with the other at once, resisting rotation both ways" ([Hammer combo twist]). Unsourced from here on. Standing on the platform between the two arms, feet shoulder-width (heels 0.35–0.45 m apart), knees 10–20°, hips 10–20°, an athletic stance. Each hand holds its upright handle at chest height (neutral grip). The rep is a trunk rotation that drives one handle forward and the other back:
- **Start (turned right):** `thoracic.twist` −25..−30, `lumbar.twist` −8 (chest turned right), the right arm pulled back (`shoulder.elev` 30–45, `shoulder.plane` −30..0, `elbow.flex` 90–110), the left arm forward (elev 60–75, plane 60–80, elbow 30–50).
- **End (turned left):** the mirror. Hips turn too (`root.yaw` ±10–15) with the feet planted; the pivot foot's heel may rise.

The catalog lists chest and lats primary, the arms and obliques secondary, and laterality "asymmetrical". Model it as a mirrored two-key rep (right → left), each key a held turn.

**Engine notes.** `support: standing`, feet planted. Grasps on `handle_L/R` (neutral). Loads: two `hornLoad`s, one per arm, each resisting its arm's travel away from rest (the left handle resists being pushed forward, the right resists being pulled back; on the return the roles swap). Driver: each handle from its hand. A two-key rep across the mirror, tempo 1.5 s each way. Needs model 5 (missing).

**Form points.** All unsourced except the machine's push-pull description:

| Point | Form (measurable) | Source |
|---|---|---|
| Push and pull at once | The two handles move in opposite directions together (their angles' sum stays within 10°) | [Hammer combo twist] |
| Trunk turns | Chest yaw changes ≥ 40° across the rep | Unsourced |
| Feet planted | Soles within 2 cm of the platform (heel lift ≤ 3 cm on the pivot foot) | Unsourced |
| Back neutral | `lumbar.flex` −10..+10 | Unsourced |

**Muscles.** Catalog: chest and lats primary; triceps, biceps, front delts, obliques, rear delts and upper back secondary. No study found.

**Clipping and realism risks.** The arms crossing the trunk: the forward hand passes 0.15–0.25 m in front of the chest. The lever arms against the hips at the ends (pivots 0.55 m out to the sides, so the arms pass outside the hips). The two hands mustn't collide in front.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `combo-twist` | Standing, push one handle and pull the other with a trunk turn; two-key mirrored rep | 20 kg plates per arm, `perSide` | 1.5 s each way | Asymmetrical: both arms work every rep, alternating roles | **No instructions or photos.** Machine geometry partly fitted |

## Not feasible as a two-pose rep

| slug | Why | Recommended depiction |
|---|---|---|
| `shrug-machine-lunge` | An alternating reverse lunge: a foot steps back and returns each rep, so the foot contacts change, and the legs alternate | A waypoint sequence per side: (1) stand, feet together, hip-width; (2) right foot steps back 0.75 m and lands on its forefoot (0.4 s); (3) both knees bend until the rear knee is 1–3 cm off the floor (1.1 s); (4) drive up through the front foot (1.0 s); (5) the right foot steps forward beside the left (0.4 s); then (2)–(5) on the left. Fallback: a static split-stance reverse lunge on one side as a two-key rep (the `smith-machine-split-squat.ts` pattern), noted as a simplification |
| `machine-cheat-shrug` | Ballistic: a dip and leg drive that launch the shrug, then a slow lowering by the shoulders alone. Three distinct phases | Waypoints: (1) stand tall, `clavicle.elev` −8; (2) dip, `knee.flex` 20, `hip.flex` 12, 0.25 s; (3) drive and shrug, knees 3, `clavicle.elev` +30, 0.3 s; (4) hold 0.2 s; (5) lower the shoulders alone to −8, legs still, 2 s |
| `multi-forearm-machine-roller-wrist-curl` | Alternating hand over hand: one wrist turns while the other holds, then the hands swap and regrip. The grasps would have to slip and regrip, and the roller keeps turning | A waypoint cycle with grasp release and regrip per hand (engine gap: grasps can't release mid-rep). Until then, a two-key rep with both wrists turning the roller together through one stroke and back (reads as a roller wrist curl); or leave it out |
| `multi-forearm-machine-roller-wrist-extension` | As above, palms down | As above |

Six more are two-pose reps that the engine can't animate yet, for reasons other than the rep's shape:
- **The finger-flexion family** (`hand-gripper-crushing`, `multi-forearm-finger-curl`, `seated-plate-loaded-machine-finger-curl`, `seated-single-arm-plate-loaded-machine-finger-curl`, `standing-plate-loaded-machine-finger-curl`, `standing-single-arm-plate-loaded-machine-finger-curl`): no finger joints. **Leave them out** until a per-frame finger-curl DOF exists; a frozen hand would show nothing moving.

Recommended to leave out:
- `shrug-machine-row`: no catalog instructions, photos or source; the dossier's form is a guess.
- The six finger-flexion exercises, until fingers can move.
- The two roller exercises, unless the simultaneous-stroke simplification is acceptable.

## Coverage check

| # | slug | family |
|---|---|---|
| 1 | `hand-gripper-crushing` | Finger flexion / gripping |
| 2 | `machine-wrist-curl` | Wrist flexion and extension on the multi-forearm |
| 3 | `multi-forearm-finger-curl` | Finger flexion / gripping |
| 4 | `multi-forearm-machine-roller-wrist-curl` | Roller wrist curl and extension |
| 5 | `seated-plate-loaded-machine-finger-curl` | Finger flexion / gripping |
| 6 | `seated-single-arm-plate-loaded-machine-finger-curl` | Finger flexion / gripping |
| 7 | `standing-plate-loaded-machine-finger-curl` | Finger flexion / gripping |
| 8 | `standing-single-arm-plate-loaded-machine-finger-curl` | Finger flexion / gripping |
| 9 | `machine-biceps-curl-with-arms-at-sides` | Machine curl with the arms at the sides |
| 10 | `machine-horizontal-biceps-curl` | Pad-supported machine curls |
| 11 | `pin-loaded-machine-high-biceps-curl` | Pad-supported machine curls |
| 12 | `pin-loaded-machine-preacher-curl` | Pad-supported machine curls |
| 13 | `plate-loaded-machine-biceps-curl-with-arms-at-side` | Machine curl with the arms at the sides |
| 14 | `plate-loaded-machine-high-biceps-curl` | Pad-supported machine curls |
| 15 | `single-arm-pin-loaded-machine-preacher-curl` | Pad-supported machine curls |
| 16 | `single-arm-plate-loaded-machine-preacher-curl` | Pad-supported machine curls |
| 17 | `lateral-raise-machine-front-raise` | Standing multi-flight single-joint shoulder moves |
| 18 | `b-stance-shrug-machine-romanian-deadlift` | Shrug-machine hinges |
| 19 | `shrug-machine-deadlift` | Shrug-machine hinges |
| 20 | `shrug-machine-romanian-deadlift` | Shrug-machine hinges |
| 21 | `single-leg-shrug-machine-romanian-deadlift` | Shrug-machine hinges |
| 22 | `shrug-machine-row` | Shrug-machine row |
| 23 | `multi-flight-machine-pullover` | Standing multi-flight single-joint shoulder moves |
| 24 | `pin-loaded-machine-pullover` | Machine pullover |
| 25 | `plate-loaded-machine-pullover` | Machine pullover |
| 26 | `single-arm-lateral-raise-machine-shoulder-extension` | Standing multi-flight single-joint shoulder moves |
| 27 | `seated-machine-lateral-raise` | Seated machine lateral raise |
| 28 | `seated-plate-loaded-machine-lateral-raise` | Seated machine lateral raise |
| 29 | `seated-single-arm-plate-loaded-machine-lateral-raise` | Seated machine lateral raise |
| 30 | `standing-machine-lateral-raise` | Standing machine lateral raise |
| 31 | `standing-plate-loaded-machine-lateral-raise` | Standing machine lateral raise |
| 32 | `standing-single-arm-machine-lateral-raise` | Standing machine lateral raise |
| 33 | `standing-single-arm-plate-loaded-machine-lateral-raise` | Standing machine lateral raise |
| 34 | `shrug-machine-bulgarian-split-squat` | Shrug-machine squat, lunge and split squat |
| 35 | `shrug-machine-lunge` | Shrug-machine squat, lunge and split squat |
| 36 | `multi-forearm-machine-pronation` | Forearm pronation and supination |
| 37 | `multi-forearm-machine-supination` | Forearm pronation and supination |
| 38 | `head-harness-neck-extension` | Head-harness neck flexion and extension |
| 39 | `pin-loaded-machine-neck-extension` | 4-way neck machine |
| 40 | `plate-loaded-machine-neck-extension` | 4-way neck machine |
| 41 | `head-harness-neck-curl` | Head-harness neck flexion and extension |
| 42 | `pin-loaded-machine-neck-curl` | 4-way neck machine |
| 43 | `pin-loaded-machine-neck-side-bend` | 4-way neck machine |
| 44 | `plate-loaded-machine-neck-curl` | 4-way neck machine |
| 45 | `plate-loaded-machine-neck-side-bend` | 4-way neck machine |
| 46 | `kneeling-machine-lower-torso-rotation` | Lower torso rotation machines |
| 47 | `machine-upper-torso-rotation-with-arm-or-shoulder-pads` | Upper torso rotation machines |
| 48 | `machine-upper-torso-rotation-with-chest-pad` | Upper torso rotation machines |
| 49 | `seated-machine-lower-torso-rotation` | Lower torso rotation machines |
| 50 | `combo-twist` | Combo twist |
| 51 | `machine-wrist-extension` | Wrist flexion and extension on the multi-forearm |
| 52 | `multi-forearm-machine-roller-wrist-extension` | Roller wrist curl and extension |
| 53 | `multi-flight-rear-delt-fly` | Standing multi-flight single-joint shoulder moves |
| 54 | `single-arm-multi-flight-rear-delt-fly` | Standing multi-flight single-joint shoulder moves |
| 55 | `rotator-cuff-machine-external-rotation` | Rotator cuff machine |
| 56 | `rotator-cuff-machine-internal-rotation` | Rotator cuff machine |
| 57 | `shrug-machine-squat` | Shrug-machine squat, lunge and split squat |
| 58 | `machine-triceps-extension` | Pad-supported machine triceps extension |
| 59 | `pin-loaded-machine-overhead-triceps-extension` | Overhead machine triceps extension |
| 60 | `pin-loaded-machine-triceps-pushdown` | Machine triceps pushdown |
| 61 | `plate-loaded-machine-overhead-triceps-extension` | Overhead machine triceps extension |
| 62 | `plate-loaded-machine-triceps-extension` | Pad-supported machine triceps extension |
| 63 | `plate-loaded-machine-triceps-pushdown` | Machine triceps pushdown |
| 64 | `machine-cheat-shrug` | Standing lever-machine shrugs |
| 65 | `seated-machine-shrug` | Seated machine shrugs |
| 66 | `seated-pin-loaded-machine-shrug` | Seated machine shrugs |
| 67 | `standing-machine-shrug` | Standing lever-machine shrugs |

67 slugs, each in exactly one of 24 families. Per family: Finger flexion / gripping 6; Wrist flexion and extension on the multi-forearm 2; Roller wrist curl and extension 2; Forearm pronation and supination 2; Pad-supported machine curls 6; Machine curl with the arms at the sides 2; Pad-supported machine triceps extension 2; Overhead machine triceps extension 2; Machine triceps pushdown 2; Seated machine lateral raise 3; Standing machine lateral raise 4; Standing multi-flight single-joint shoulder moves 5; Machine pullover 2; Rotator cuff machine 2; Shrug-machine hinges 4; Shrug-machine squat, lunge and split squat 3; Standing lever-machine shrugs 2; Seated machine shrugs 2; Shrug-machine row 1; Head-harness neck flexion and extension 2; 4-way neck machine 6; Upper torso rotation machines 2; Lower torso rotation machines 2; Combo twist 1.
