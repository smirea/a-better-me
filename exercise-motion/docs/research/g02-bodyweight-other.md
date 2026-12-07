# Bodyweight and plates: push-ups, lunges, squats, bridges, wall sits, plate raises, calf raises, misc; stability ball, medicine ball

69 exercises, sorted below into 22 families. Most are bodyweight (load 0, `loadUnit: "total"`), and nearly all fit the floor, an existing canonical prop (plates, medicine ball, stability ball) or an existing machine used only as a handhold (adjustable bench, Smith machine, power rack). Five things make this group hard. (1) **Floor-supported poses with no equipment**: supine bridges, prone raises, quadruped and side-lying work, and push-ups on the knees need contacts the engine has no helpers for yet (shoulder blades, knees, a forearm and hip on the floor). (2) **A wall**: 7 exercises lean on one, and no wall exists in the library. The catalog's photos show a white panel mounted in a power rack. (3) **Hand-held plates and balls have no grip anchors.** Plates are discs with no `handles`, and the medicine ball has none, so a rim pinch, a grip-hole hold, two palms on a ball, and a plate lying on the back all need grasp or placement work. (4) **Stepping and ballistic reps**: forward, reverse and walking lunges, the slams, the burpee, the plyometric and hand-release push-ups, and the halo are multi-stage, which takes `waypoints`, a feature no spec uses yet. (5) **Two reverse-hyper machines are not built**. The catalog files both as "Bodyweight only", so the group file lists nothing missing for them, but each needs a padded table with a swinging leg lever.

Engine conventions used throughout: Y up, the lifter faces +Z, the lifter's left is +X. Angles are in degrees, from `AUTHORING.md`. `root.pitch` is 0 upright, +90 prone face-down (head toward +Z), −90 supine (head toward −Z). Past −90, the hips sit higher than the shoulders (a bridge); ±180 is inverted (a handstand). Body segments: thigh 0.436 m, shank 0.438 m, ankle 0.0735 m, hip-joint height ≈ 0.89 m standing (`root.y` 0.947). "Shoulder width" means the biacromial width, about 0.40 m on this figure. A palm centre at x = ±0.20 is "under the shoulder".

**Web research was available.** Every number below carries a source. "Unsourced" marks a number I derived from the figure's geometry or estimated.

## Sources

- **[Catalog]** The app's exercise catalog, via `bun exercise-motion/scripts/exercise-brief.ts --concise <slug>`. Its instructions and reference photos (`app-ios/Assets/ExerciseImages/<catalogId>_{a,b,c}.webp`) define each variant. 51 of the 69 have photos, and I looked at all 125 frames. 4 have no instructions (`single-arm-push-up`, `burpee`, `plate-halo`, `handstand-push-up`).
- **[Wurm/Ebben 2011]** Ebben WP, Wurm B, et al. *Kinetic analysis of several variations of push-ups.* ISBS Proceedings 29. https://ojs.ub.uni-konstanz.de/cpa/article/view/4457 — peak ground force on the hands as a share of body mass: regular 0.64, hands raised 30 cm 0.55, knees 0.49, feet raised 30 cm 0.70 and 61 cm 0.74.
- **[Suprak 2011]** Suprak DN, Dawes J, Stephenson MD. *The effect of position on the percentage of body mass supported during traditional and modified push-up variants.* JSCR 25(2):497–503. https://pubmed.ncbi.nlm.nih.gov/?term=Suprak+2011+percentage+of+body+mass+supported+push-up — hands carry 69% of body mass at the top and 75% at the bottom of a regular push-up. Already cited in `docs/form/presses.md`.
- **[Cogley 2005]** Cogley RM, et al. *Comparison of muscle activation using various hand positions during the push-up exercise.* JSCR 19(3):628–633. https://www.proquest.com/docview/213066347 — narrow base (index fingers and thumbs touching, a diamond) gave the highest pectoralis major and triceps EMG, wide (twice shoulder width) the lowest.
- **[Marcolin 2015]** Marcolin G, et al. *Selective activation of shoulder, trunk, and arm muscles: a comparative analysis of different push-up variants.* J Athl Train 51(1). https://pmc.ncbi.nlm.nih.gov/articles/PMC4732391 — push-up variant EMG; narrow > standard > wide for triceps and pectoralis. Wide raises the elbow-out flare.
- **[Freeman 2006]** Freeman S, Karpowicz A, Gray J, McGill S. *Quantifying muscle patterns and spine load during various forms of the push-up.* MSSE 38(3):570–577. https://pubmed.ncbi.nlm.nih.gov/16540847/ — the plyometric (clap) and one-arm push-ups have the highest spine compression and the most abdominal and oblique activity. One-arm push-ups load the trunk asymmetrically.
- **[Ekstrom 2003]** Ekstrom RA, Donatelli RA, Soderberg GL. *Surface electromyographic analysis of exercises for the trapezius and serratus anterior muscles.* JOSPT 33(5):247–258. https://pubmed.ncbi.nlm.nih.gov/12774999/ — the prone arm raise overhead in line with the lower trapezius fibres (a Y, about 125° abduction) gave the highest lower-trapezius EMG (97% MVIC). Prone horizontal abduction with external rotation (a T, thumbs up) gave the highest middle trapezius (101%).
- **[Cools 2007]** Cools AM, et al. *Rehabilitation of scapular muscle balance: which exercises to prescribe?* Am J Sports Med 35(10):1744–1751 (as summarised in https://pmc.ncbi.nlm.nih.gov/articles/PMC2953285) — side-lying ER, side-lying forward flexion, prone horizontal abduction with ER and prone extension have the best lower/middle-to-upper-trapezius ratios. Prone horizontal abduction with ER: lower trapezius about 80% MVIC, upper under 50%.
- **[Hardwick 2006]** Hardwick DH, Beebe JA, McDonnell MK, Lang CE. *A comparison of serratus anterior muscle activation during a wall slide exercise and other traditional exercises.* JOSPT 36(12):903–910. https://doi.org/10.2519/jospt.2006.2306 — wall slide serratus activity rises with humeral elevation (90°, 120°, 140° measured), equal to scaption. Upper trapezius is higher in the wall slide at 120°.
- **[DiStefano 2009]** DiStefano LJ, Blackburn JT, Marshall SW, Padua DA. *Gluteal muscle activation during common therapeutic exercises.* JOSPT 39(7):532–540. https://pubmed.ncbi.nlm.nih.gov/19574661/ — gluteus maximus % MVIC: single-limb squat 59, single-limb deadlift 59, clam 34 ± 27 (significantly lower). Side-lying abduction leads the gluteus medius.
- **[Selkowitz 2013]** Selkowitz DM, Beneck GJ, Powers CM. *Which exercises target the gluteal muscles while minimizing activation of the tensor fascia lata?* JOSPT 43(2):54–64. https://pubmed.ncbi.nlm.nih.gov/23160432/ — fine-wire EMG: the clam (index 115), unilateral bridge (59) and quadruped hip extension with the knee bent (a donkey kick, 50) all work the gluteus maximus and medius well above the TFL.
- **[Lehecka 2017]** Lehecka BJ, et al. *Building a better gluteal bridge: electromyographic analysis of hip muscle activity during modified single-leg bridges.* IJSPT 12(4):543–549. https://pmc.ncbi.nlm.nih.gov/articles/PMC5534144 — a single-leg bridge with the bridging knee bent to 135° works the gluteus maximus and medius more than the usual 90°. The paper notes frequent hamstring cramping in single-leg bridges: the straighter the knee, the more the hamstrings carry the hip extension, which is the catalog's "hamstring bridge".
- **[Riemann 2013]** Riemann BL, Lapinski S, Smith L, Davies G. *Biomechanical comparison of forward and lateral lunges at varying step lengths.* JSCR (2013). https://pubmed.ncbi.nlm.nih.gov/23584319/ — forward lunges at a step of 60% of body height put the most demand on the hip extensors. Longer steps move work from knee to hip.
- **[Comfort 2015]** Comfort P, Jones PA, Smith LC, Herrington L. *Joint kinetics and kinematics during common lower limb rehabilitation exercises.* J Athl Train 50(10):1011–1018. https://pmc.ncbi.nlm.nih.gov/articles/PMC4641539 — hip moments are greater in the forward lunge than the reverse lunge (P = .003) and the single-leg squat. Knee and ankle loading runs the other way: reverse lunge lowest.
- **[Farrokhi 2008]** Farrokhi S, et al. *Trunk position influences the kinematics, kinetics, and muscle activity of the lead lower extremity during the forward lunge exercise.* JOSPT 38(7):403–409. https://pubmed.ncbi.nlm.nih.gov/18591759/ — leaning the trunk forward in a lunge raises hip-extensor impulse and gluteus maximus and biceps femoris EMG. This is the basis of the "glute-dominant reverse lunge".
- **[Schellenberg 2015]** As in `docs/form/squats.md`: split-squat moments, rear knee 1.71 and front knee 1.14 N·m/kg, front hip 1.71 and rear hip 0.91.
- **[Glassbrook 2019], [Fry 1993], [Illmeier 2023], [Lorenzetti 2018]** As in `docs/form/squats.md`: full-depth squat angles (hip 111–121°, knee 113–124°, ankle 30–33°), trunk lean, knee travel past the toes, stance width and toe-out.
- **[SLS variants]** Single-leg squat variants (front, middle, back free-leg positions), Boston University lab: https://pmc.ncbi.nlm.nih.gov/articles/PMC6903410 — "SLS-front" (free leg forward, pistol-like) at peak knee flexion: knee 82.6° (F) / 87.5° (M), hip 47.7° / 40.8°, trunk flexion about 18.7°. This is the shallow end; a full pistol goes far deeper.
- **[Isometric squat angle]** Isometric squat EMG across knee angles, 15 men on a locked Smith machine: https://pmc.ncbi.nlm.nih.gov/articles/PMC8783452 — the three vasti peak at 90° of knee flexion. Supports the wall sit's 90°, which the catalog's "thighs approximately parallel" already sets.
- **[Hébert-Losier 2012]** Hébert-Losier K, Schneiders AG, García JA, Sullivan SJ, Simoneau GG. *Influence of knee flexion angle and age on triceps surae muscle activity during heel raises.* JSCR 26(11):3124–3133. https://pubmed.ncbi.nlm.nih.gov/22190157/ — straight-knee heel raises favour the gastrocnemius. Soleus stays similar across knee angles.
- **[Calf raise app norms 2025]** As in `docs/form/hinges.md`: the median body rise in a heel raise is 9.3 cm.
- **[Tib raise]** No peer-reviewed study of the standing tib raise turned up. Its dorsiflexion range (about 20° active from neutral) is the common clinical norm and is marked unsourced in its table.
- **[Lu raise]** Catalyst Athletics exercise library, *Overhead Lateral Raise* (Lu raise). https://catalystathletics.com/exercise/865/Overhead-Lateral-Raise/ — arms straight, raised in the frontal plane from the sides to overhead, light plates. Origin is attributed to Lu Xiaojun (not peer reviewed).
- **[Halo]** Elite FTS exercise index, *Plate halos.* https://www.elitefts.com/education/exercise-index/plate-halos ; Harvard Health, *Coming full circle.* https://www.health.harvard.edu/exercise-and-fitness/coming-full-circle — plate held at 3 and 9 o'clock in front of the face, circled tightly around the head, 8–10 a direction, 2.5–5 kg to learn.
- **[Burpee]** NASM exercise library, *Squat thrust burpee.* https://www.nasm.org/resource-center/exercise-library/squat-thrust-burpees ; CrossFit, *The Burpee.* https://www.crossfit.com/essentials/the-burpee ; Wikipedia, *Burpee (exercise)*: the four-count squat thrust (squat, kick back to plank, return to squat, stand) is the original. The modern form adds a push-up and a jump with a clap overhead.
- **[One-arm push-up]** StrongFirst, *Placement of the free hand in the one-arm push-up.* https://www.strongfirst.com/placement-free-hand-one-arm-push/ ; Dummies (Paleo fitness), *The one-arm push-up.* https://www.dummies.com/article/home-auto-hobbies/food-drink/recipes/paleo-diet-recipes/intermediate-push-for-paleo-fitness-the-one-arm-push-up-203890 — feet about 1.5–2× shoulder width apart, working hand under the sternum, free hand behind the back or on the thigh, working elbow about 45° from the torso.
- **[HSPU]** No kinematic study of the handstand push-up turned up. The handstand review: Kochanowicz A et al. *Biomechanical analyses of the handstand: a systematic review.* https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12745452/ — neck flexion impairs the hold; the wrist, elbow, shoulder and hip control balance. The depiction follows the catalog's photos: back to the wall, heels on the wall, head to the floor.
- **[Reverse hyper]** Rogue, *Rogue Z Hyper*: 45 in (1.14 m) tall, 51.5 × 43 in footprint, pad 35 × 24 × 3 in, 10.5 in plate sleeves each side of the swing arm. https://www.roguefitness.com/rogue-z-hyper ; Rogue *RH-2*: 52.5 × 40 in footprint. https://www.roguefitness.com/rogue-reverse-hyper-2 ; Westside *Scout Hyper*: 46.5 in to the pad top. https://www.roguefitness.com/westside-scout-hyper ; Gym Gear *Pro Series PL Reverse Hyper Extension* spec sheet: 131 × 79.7 × 115.3 cm, side lever, 100 kg capacity. https://gymgear.com/cdn/shop/files/Pro_Series_PL_Reverse_Hyper_Extension.pdf ; Life Fitness *Glute Ham / Reverse Hyper combo*, 4 × 20 kg plates per arm. https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/glute-ham-reverse-hyper-combo
- **[Ball leg curl EMG]** *Hamstring activity during the Nordic curl and the ball leg curl in female athletes.* ISBS Proceedings. https://ojs.ub.uni-konstanz.de/cpa/article/view/142/102 — the ball leg curl works biceps femoris and semitendinosus alike, at lower overall activity than the Nordic curl.
- **[Reverse Nordic]** Stronger By Science, *Reverse Nordic curls.* https://www.strongerbyscience.com/reverse-nordic-curls/ — the knee extension moment rises as the trunk leans back, and hip flexion takes load off. Rectus femoris is worked lengthened. No peer-reviewed kinematics; coaching source.
- **[Schoenfeld 2015]** Rep duration 0.5–8 s gives similar hypertrophy. https://pubmed.ncbi.nlm.nih.gov/25601394/ — the basis for `hypertrophyTempo` (1.5 s up, 0.4 s pause, 2 s down) used across this group, as in the existing form docs.

## Equipment

The group file lists nothing as `missing`: the catalog files the reverse hypers as "Bodyweight only", and the wall exercises name no support. Three things are still missing, and four existing props need anchors or features before the group can be built.

### Missing 1: a wall (`wall-panel`), 7 exercises

Used by `bodyweight-wall-sit`, `bodyweight-wall-squat`, `single-leg-wall-sit`, `single-leg-wall-squat`, `scapular-wall-slide`, `standing-tib-raise` and `handstand-push-up`. Each catalog entry says "a wall". The reference photos show a plain white panel about 1.2 m wide and 2.2 m tall, set between the uprights of a power rack. The figure's back, pelvis, head and heels (wall slide), the backs of the forearms (wall slide), and the heels (handstand) touch it.

- **Recommended model:** a free-standing flat slab, not a rack accessory: 1.40 m wide (X) × 2.40 m tall (Y) × 0.08 m deep, its working face at z = 0 with normal +Z. The lifter stands in front of it facing +Z, back to the wall. One `surfaces.face` anchor (origin [0, 1.2, 0], normal [0, 0, 1], up [0, 1, 0]) and one box collider. 2.4 m covers the handstand's heels at about 1.9 m. `mat_frame` for the slab and `mat_pad` for the face (semantic materials only). No moving parts. Leave out the photos' rack: the reps never touch it and it crowds the camera.
- **Engine gap:** no helper puts the back on a vertical surface. Use `restOnPlane` (`src/solver.ts`) with the wall's plane for the trunk anchors `upperBack`, `sacrum`, and `occiput` (head, wall slide only), and list them as `rest` contacts with `normal: [0, 0, 1]`. Wall forces are solved like any other `rest` contact (shoe friction 0.8 per the decisions doc), which lets a wall sit lean its weight on the wall the way a lifter does.
- **Sources:** catalog photos (`bodyweight-wall-sit` a/b, `standing-tib-raise` a–c, `handstand-push-up` a–c). Dimensions unsourced: sized to clear a 1.78 m lifter's handstand and wall slide.

### Missing 2: reverse hyper, center pendulum (`reverse-hyper`), 1 exercise

`single-leg-center-pendulum-reverse-hyperextension`. A tall padded table: the lifter lies prone on it, hips at the pad's rear edge, holding handles at its front. Below the rear edge a swing arm hangs from a pivot, with plate sleeves at its lower end and a strap (or a roller pair) at about the ankle. The legs hang down, and hip extension swings the arm back and up.

- **Footprint and height:** Rogue Z Hyper 1.31 × 1.09 m (51.5 × 43 in), 1.14 m tall (45 in); RH-2 1.33 × 1.02 m; Westside Scout 1.18 m (46.5 in) to the pad top. Use **pad top 1.14 m**, footprint 1.30 × 1.05 m.
- **Pad:** 0.89 m wide (35 in, X) × 0.61 m deep (24 in, Z) × 0.076 m thick (3 in), level, with a raised lip at the far end (Rogue: "extended back lip"). The lifter lies on it facing +Z (head toward the handles), so the pad's rear edge (−Z) is at the hip crease. Pad from z = 0 to z = +0.61.
- **Handles:** a pair of grips at the front of the frame, about ±0.30 m from the midline, 0.10–0.15 m below the pad top, 0.45–0.55 m beyond the pad's front edge (catalog: "a setting that allows you to hold with mostly straight elbows"). Unsourced; 32 mm tube.
- **Pendulum:** pivot about 0.08 m below the pad top at the rear edge (y ≈ 0.99, z ≈ 0). Swing arm 0.80 m from pivot to strap, about 0.95 m to the sleeve centre; plate sleeves 10.5 in (0.27 m) each side of the arm (Rogue), axis along X. The strap is a loop at the arm's end that the lower shin passes through, just above the ankle. Unsourced lengths, chosen so the hanging leg (hip about 0.98 m high, ankle about 0.10 m) sits in the strap with the arm vertical.
- **Moving parts:** `arm` rotates about X at the pivot. Rep range: from 10–20° forward of vertical (leg under the pad) to 50–60° back (thigh near level with the pad, hip extended 0 to +10°). Unsourced, matched to the catalog's "drive your leg backward and upward" and a Rogue owner's note that the roller "kicks the person forward at almost close to parallel".
- **Where the lifter is:** prone on the pad, hips at its rear edge, arms forward to the handles. The free leg (catalog) "angle[d] out to the side" onto a side step (some models) or hanging. Contacts: chest and belly on the pad (`supported`, `passive` lumbar and thoracic), hands on the handles, the working shin in the strap (a contact on the driven `arm` node), the free foot on a side step or hanging.
- **Load:** plates on the arm's sleeves: a horn load (`hornLoad`, `src/lever-force.ts`) plus the arm's own weight (10–15 kg, unsourced). For the catalog's "Bodyweight only" the base is the leg with an empty arm.

### Missing 3: reverse hyper, side plate-loaded lever (`reverse-hyper-lever`), 1 exercise

`single-leg-side-plate-loaded-reverse-hyperextension`. The same table, but the resistance is a lever beside the pad that turns about an axle at hip height, with a horn for plates and a roller pad behind the ankle (Gym Gear Pro Series PL: 1.31 × 0.80 × 1.15 m, 100 kg capacity; Life Fitness Glute Ham/Reverse Hyper combo: 4 × 20 kg plates per arm).

- **A distinct model:** same pad and handles (pad top 1.15 m), but the arm is a side lever: axle along X on the lifter's left at about the hip joint's height (y ≈ 1.05, z ≈ 0); a roller pad (0.08 m diameter, 0.25 m long) on a crank 0.85 m from the axle that sits behind the working leg's lower calf ("slightly above your heel"); a plate horn (0.25 m) about 0.40 m from the axle. A stopper sets the bottom with the arm 10–15° forward of vertical ("allow the machine's lever arm to tap the stopper lightly"). All unsourced.
- **Moving parts:** `lever` about X, from the stopper to about 60° back.
- **Free leg:** "hanging down a little in front of the roller pad" when training the far leg, out to the side when training the near one. Train the left leg (nearer the lever) and let the right foot hang 0.05–0.10 m in front of the roller's line.
- **Load:** `hornLoad` on the lever, like the plate-loaded preacher curl.

Both reverse hypers can be one parametric Blender build with a `style: "pendulum" | "lever"` switch, since the pad, frame and handles are shared.

### Existing props that need anchors or features

| Prop | Needed by | What is missing | Recommendation |
|---|---|---|---|
| `prop-plate-*` held in the hands (iron discs, r 0.08–0.225 m) | plate front, overhead and Lu raises, halo, shrug, both pinches, counterbalanced skater squat | No `handles`, and no grip holes. A plate held by its rim (front raise, halo, skater), by its grip holes (shrug, Lu raise) or pinched flat (pinches) has no grasp anchor and no grip style. | Add handle anchors to each plate GLB: `rim_3` and `rim_9` (on the rim at ±Z in the plate's frame, axis tangent to the rim (Y), radius half the thickness, grip `"pinch"`), and `face_top` (a flat pinch across the disc at 12 o'clock, axis X, for the pinch holds). Add a grip style `"pinch"`: fingers straight on one face, thumb on the other, gap the plate's thickness. Grip holes need a new tri-grip 20 kg plate GLB (three 0.13 × 0.04 m slots centred on r 0.13 m); until then the rim grasp stands in. |
| `prop-plate-*` lying flat | `deficit-push-up` (hand platforms), `weighted-push-up` (plate on the back) | Plates are placed only in hands or on bar sleeves | Deficit: three 10 kg plates per hand, flat (axis along Y), centres at x = ±0.36, top at y = 0.094 (3 × 0.030 m + 2 mm gaps), static. Their top is the palm's surface (`palmOnFloor`/`braceHandOnSurface` at that height). Weighted: one 20 kg plate placed from body anchors in `propState`, its axis along the back's normal, centred on `upperBack` (as the squat bar sits on the traps). Catalog: vest *or* plate; the photo shows a vest. No vest GLB exists, so use the plate, which the catalog allows. |
| `prop-medicine-ball` (r 0.144 m) | close-grip MB push-up, both slams | No handles. Two palms pressing a sphere is not a grasp the engine has. | As a platform (push-up): a fixed obstacle with two `braceHandOnSurface` targets on its top at x = ±0.06, palm normals tilted 25–30° inward. Held (slams): add a `"ball"` grasp (two palms at ±X on the sphere, fingers spread, palms facing) and place the ball at the palms' midpoint with `carryProp`. |
| `prop-stability-ball` (r 0.325 m, 65 cm) | both ball leg curls | Static only. In a leg curl the ball rolls 0.25–0.35 m along Z under the heels. | Make the ball's z an `extra` (or derive it from the heels each frame) with the matching roll about X (Δz / r rad) for the visuals. Heels and lower calves rest on it as `rest` contacts with a normal through the ball's centre. |
| `adjustable-bench` at 85–90° | `assisted-pistol-squat` (photo: both hands on the top of the upright backrest), `standing-on-ground-single-leg-bodyweight-calf-raise` (photo: one hand on the top of the upright backrest) | Exists | `adjustableBenchMachine({ backAngleDeg: 90 })` (85 if the factory stops short) 0.35–0.45 m in front of the lifter (pistol) or 0.35 m to the side (calf raise). Hands `braceHandOnSurface` on the backrest's top edge. |
| `smith-machine` | `assisted-skater-squat` (photo: both hands overhand on a locked Smith bar) | Exists | Carriage locked (no extra), bar at about 1.25 m (unsourced, from the photo). Lifter 0.20–0.30 m behind the bar ("position yourself a little behind the object"). |
| `power-rack` + band tether | `sissy-squat` (photo: a band anchored to the rack at about 1.0 m, held in both hands while leaning back) | Exists | Band anchored to a front upright at y ≈ 1.05 m, the lifter 0.9–1.0 m behind it. A D-handle (`cableAttachment`) stands in for the band's end in both hands; the band pulls toward the anchor: `{ anchor: "grip_L", with: "grip_R", pulley: anchor }`. Catalog alternatives: a locked Smith bar at chest height, or a rack post. |
| `adjustable-bench` flat + `prop-dumbbell` | `arm-supported-weighted-wrist-radial-deviation` | Exists | Sit on the flat bench, forearms on the thighs. Grasp the dumbbell off-centre: little finger against one head (catalog), about 0.03 m off the handle's centre. |

Exercise mats appear in the photos; they are cosmetic (6 mm) and not needed.

### Existing machines: state per family

| Family | Machine or prop | State |
|---|---|---|
| Assisted single-leg squats | `adjustable-bench` | Backrest 85–90°, seat level; its top edge (read the factory's anchors, about 1.2 m) is the handhold. |
| Assisted single-leg squats | `smith-machine` | Carriage locked, bar at 1.25 m. No `support.rail`: the bar is a fixed `hold` contact that can pull and push. |
| Sissy squat | `power-rack` | Any hook setting; the band's anchor on the front upright at 1.05 m. |
| Calf raises | `power-rack` upright or `adjustable-bench` | One hand braced on a fixed surface at 1.0–1.2 m (catalog: "hand rail, wall, power rack"). |
| Wrist radial deviation | `adjustable-bench` | Back flat (0°), seat at the factory's height (about 0.43 m: horizontal thighs, feet flat). |
| Deficit push-up | `aerobic-step` is **not** suitable | One 0.92 m step under both hands lies under the chest, which must drop below the hands. Use two plate stacks. |

## Families

22 families. Each family's "base" is its first variant unless stated. Joint angles are hints for the start and end keys in the engine's conventions, both sides unless `_L`/`_R` is given. In single-side exercises the **left** leg or arm works and the right is free, so a spec can copy the existing split-squat convention (`smith-machine-split-squat.ts` puts the front foot on the left).

Tempo, whole group unless a row says otherwise: `hypertrophyTempo` (1.5 s lift, 0.4 s pause, 2.0 s lower) with the `controlled-lowering` check. Every catalog entry asks for a controlled descent, "not extremely slow" (Schoenfeld 2015).

### Family: Push-ups (14 exercises; nearest existing builder or spec: `src/exercises/push-up.ts`, which should become `_push-up.ts`)

**Movement.** Tall plank to chest-to-floor and back. Hands flat (or fists, or on a ball or plates), feet on the toes about hip width apart (`plantBothToes`, x ±0.12, z −1.12), or on the knees. The body stays a rigid line from shoulders to knees: only the elbows, shoulders and shoulder blades move.

| Key | Root | Hip / knee / ankle | Spine | Shoulder girdle and arm |
|---|---|---|---|---|
| Top (start) | `root.y` 0.44, `root.z` −0.25, `root.pitch` 72 | `hip.flex` 0, `hip.abd` 2, `knee.flex` 3, `ankle.dorsi` 12, `toes.ext` 52 | `lumbar.flex` 0, `thoracic.flex` 0, `neck.flex` 2 | `clavicle.elev` 8, `clavicle.prot` 0 (protracted toward neutral), `shoulder.elev` 70, `shoulder.plane` 80, `shoulder.twist` 5, `elbow.flex` 5, `forearm.pron` 50, `wrist.flex` −78 (extended), `wrist.dev` −10 |
| Bottom (end) | `root.y` 0.15, `root.z` −0.15, `root.pitch` 90 | as top, `toes.ext` 70 | as top | `clavicle.prot` −12 (retracted), `shoulder.elev` 45, `shoulder.plane` 10, `shoulder.twist` 0, `elbow.flex` 145, `wrist.flex` −45 |

These are the shipped push-up's hints; that spec passes. Hands at x ±0.31, z +0.25, fingers turned 10° out (`FINGERS` (0.18, 0, 0.984)). The chest (`chestFront`) travels about 0.30 m straight down, rotating the body about the toes from 72° to 90° pitch. The toes stay planted and the toe joint extends 52° to 70°.

**Engine notes.**
- `support: { kind: "planted", contacts: [palmContact L/R, footContact L/R] }`. Required contacts: palms, forefeet and toes at y = 0.
- No grasps: `grips: "flat-floor"`, `palmOnFloor` per hand. `effort: true` with locks on knees, hips, lumbar, thoracic and neck, as the shipped spec.
- Load: `upperBack` share 1, `grip: "rest"` (the shipped spec's line): a weight on the back. Bodyweight variants log 0.
- Kneeling variants: replace `footContact` with a knee contact: `{ kind: "rest", anchors: ["kneeFront_L"] }` (and R), with the feet off the floor (`knee.flex` 100–120, `hip.flex` 0). `kneeling` posture hints are upright; use a custom hint: `root.pitch` 55 top / 85 bottom, `root.y` 0.36 top / 0.14 bottom (unsourced, from the figure: knee to shoulder 0.95 m, shoulder at arm's length 0.62 m over the hand).
- Fist push-up: a closed hand with no grasp throws today. **Engine gap:** add a `"fist"` grip preset (fingers fully curled, thumb outside) with `knuckles_L/R` as the contact anchors, so a `rest` contact on the proximal knuckles is legal without a grasp.
- Medicine-ball and deficit push-ups put the hands on a raised surface: `braceHandOnSurface` on the ball (a sphere, palm normals tilted inward) or on the plate tops (y 0.094).
- Two-key rep for 10 of 14. `pause-push-up` adds `hold` at the bottom. `hand-release-push-up` and `plyometric-push-up` need waypoints (below). `single-arm-push-up` drops `mirrored` and needs a trunk roll.

**Form points** (catalog unless stated; these are the shipped push-up's checks plus what each variant adds):

| Point | Form (measurable) | Source |
|---|---|---|
| Lockout | "Finish with your elbows fully straightened": elbow ≤ 10° at the top | Catalog |
| Depth | "lower your chest ... until it lightly touches the ground": `chestFront` 0 to 2 cm above the floor at the bottom (diamond: above the hands' backs, 3–6 cm; ball: 0–2 cm above the ball's top; deficit: at least 1 cm below the platform's top) | Catalog |
| Elbow flare (standard, pause, plyo, hand-release, weighted, deficit, kneeling) | "upper arms forming approximately 45-75-degree angles with the torso (when viewed from above) at the bottom": `elbowFlareDeg` 45–75 | Catalog |
| Elbow flare (knuckle) | "approximately 30-60-degree angles" | Catalog |
| Elbow flare (wide, kneeling wide) | "at least 60-degree angles": ≥ 60 | Catalog |
| Elbow flare (close, diamond, MB, kneeling close) | "keep your elbows reasonably tucked": 10–40° (the number is unsourced; Cogley's narrow base is the diamond) | Catalog; Cogley 2005 |
| Body line | "a straight line from your thighs through your torso at the bottom": hip ≤ 5 cm off the shoulder–knee line, every frame | Catalog |
| Legs | "your legs straight": knee ≤ 12° every frame (kneeling: knees bent, but `hip.flex` within ±8° of 0: "a straight line from your thighs through your hips to your torso") | Catalog |
| No shrug | "Without shrugging your shoulders up toward your ears": `clavicle.elev` ≤ 16° every frame | Catalog |
| Blades retract | "allow your shoulder blades to pull back together as you lower yourself": `clavicle.prot` at least 8° more retracted at the bottom than the top | Catalog |
| Neck | "Keep your neck near a neutral position": `checkNeutralNeck` | Catalog |
| Back | "back in a mostly flat position with your hips held up (but not excessively hiked up)": `checkFlatBack` 8° | Catalog |
| Hands under shoulders | "elbows ... a little outside and underneath your shoulders" (deficit, hand-release, pause, plyo, weighted): at the top the wrist is within 5 cm (Z) of the shoulder joint | Catalog |
| Pause | "pause in this bottom position ... for a brief period of time (e.g., 1-2 seconds)": `hold` ≥ 1 s at the bottom | Catalog |
| Load on the hands | 64% (regular), 49% (knees), 55% (hands raised 30 cm) of body mass, peak | Wurm/Ebben 2011; Suprak 2011 (69% top, 75% bottom) |

**Muscles.** Catalog: chest primary (standard, wide, knuckle, pause, plyo, hand-release, weighted, deficit, kneeling, kneeling wide, single-arm); triceps primary (diamond, MB); triceps and chest (close, kneeling close). Secondary: front delts, serratus (and triceps or chest). Measured: narrow base raises both pectoralis major and triceps EMG over standard; wide lowers both (Cogley 2005, Marcolin 2015). Clap/plyometric and one-arm push-ups load the abdominals and obliques most and compress the spine most (Freeman 2006): expect the obliques and rectus abdominis to work hard in `single-arm-push-up`. Serratus leads the "plus" at lockout.

**Clipping and realism risks.**
- Chest into the floor: the touch is a 0–2 cm band, never a sink. Keep `keepAbove(chestFront, 0)`.
- Elbows behind the torso in the tucked variants: at 145° elbow and 10–25° flare the elbow passes within 2–4 cm of the ribs. Use `keepApart` on `upperarm_X`/`chest`.
- Diamond: the hands sit under the sternum, so the chest lands on the backs of the hands. That is the intended contact (catalog "lightly touches your hands"), not a clip. Allow a 1–2 cm hand-to-chest contact and require it at the bottom. Elbow flexion at the bottom runs to 145–150°, at the joint's limit (150°): expect `joint at limit` warnings; let the chest stop 3–6 cm above the hands' backs if it can't.
- Deficit: the chest dips below the plates' top, so the upper arms pass beside the plate stacks' inner edges (x ≈ ±0.20). With 45–75° flare the elbows rise above the plates; check the forearms against the stacks' rims.
- Ball: the forearms nearly touch the ball's sides at the bottom; the ball must stay put (static obstacle).
- Kneeling: the kneecaps carry the body; keep the knee anchor 0–1 cm into the floor. Crossed ankles (catalog optional): leave uncrossed (simpler, allowed).
- Fist push-up: the hand sits 4–5 cm higher on the knuckles, which raises the shoulders and shortens the depth by that much. Wrists stay straight (`wrist.flex` 0, `forearm.pron` 0: palms face each other).

**Variants.**

| slug | What differs from the base (exact settings) | Default load (80 kg lifter) | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `wide-grip-push-up` | Hands x ±0.40 (catalog "about twice shoulder width"); fingers 15° out; flare ≥ 60° | 0 total | base | — | — |
| `close-grip-push-up` | Hands x ±0.20 (under the shoulders, "shoulder-width apart"); elbows tucked 10–40° | 0 total | base | — | Catalog lists shoulder flexion as primary action; consistent with tucked elbows |
| `diamond-push-up` | Palm centres x ±0.055, z +0.15 (under the lower chest), hands turned in 45° (index fingers and thumbs touching); elbows tucked; chest to the backs of the hands | 0 total | base | — | Elbow at its 150° limit at the bottom (see risks) |
| `knuckle-push-up` | Fists on the proximal knuckles, palms facing in (`forearm.pron` 0, `wrist.flex` 0), hands x ±0.24, z +0.25; flare 30–60° | 0 total | base | — | Needs the `"fist"` grip (engine gap) |
| `pause-push-up` | Base, `hold` 1.5 s at the bottom (catalog 1–2 s) | 0 total | 1.5 up, 1.5 pause at bottom, 2.0 down | — | — |
| `weighted-push-up` | Base + one 20 kg plate on `upperBack` (axis along the back's normal, centred between the shoulder blades); load `upperBack` share 1 | 20 total | base | — | Catalog prefers a vest; the photo shows a vest. No vest GLB, so the plate (catalog's own alternative) |
| `deficit-push-up` | Hands on two stacks of three 10 kg plates (top y 0.094) centred at x ±0.36, palms at x ±0.32, z +0.25; bottom: `chestFront` ≥ 1 cm below 0.094 | 0 total | base | — | Catalog suggests "about 4in (10cm)"; the stacks give 9.4 cm. Photo uses bumper plates (thicker; not modelled) |
| `close-grip-medicine-ball-push-up` | Ball (r 0.144) centred under the shoulders at z ≈ +0.22, y 0.144; palms on its top at x ±0.06, tilted 25–30° in; chest to the ball (ball top y 0.288); elbows tucked; top `root.y` about 0.58, bottom about 0.36 (unsourced) | 0 total | base | — | Ball must hold still (catalog "Rather than rolling, the ball should remain stationary"): static prop |
| `hand-release-push-up` | Waypoints: (0) top; (1) chest and thighs resting on the floor (contacts add `chestFront`, `thighFront_L/R`), elbow ~145°; (2) hands lifted 3–5 cm by "driving your elbows up toward the ceiling" (shoulder extension and blade retraction, `clavicle.prot` −20 to −25); (3) hands back down; (4) top. Hands mildly outside shoulder width, x ±0.31 | 0 total | 1.5 s down, 0.4 s lift hands, 0.4 s hold, 0.4 s replace, 1.5 s up | — | Contacts change mid-rep (palms lift, chest/thighs rest): needs per-waypoint contacts, which `WaypointSpec` has no field for (**engine gap**, see "Not feasible") |
| `plyometric-push-up` | Base hands; bottom `chestFront` 2.5 cm ("about one inch") above the floor; explosive push, hands leave the floor 5–10 cm after full elbow lockout, land with elbows slightly bent (10–20°) | 0 total | 0.8 s down, 0.35 s up, ~0.3 s airborne | — | Airborne phase (feet-only support) can't balance statically. See "Not feasible" for the depiction |
| `single-arm-push-up` | No catalog text. Working (left) palm under the sternum, x +0.06, z +0.15; feet wide, x ±0.35 (1.5–2× shoulder width); free (right) hand behind the back on the lumbar (shoulder extension ~45°, internal rotation, `elbow.flex` 90) or on the right thigh; working elbow 30–45° from the torso; trunk rolls 5–12° to put the left shoulder over the hand (`root.roll` +5 to +12, unsourced); bottom `chestFront` 5–10 cm above the floor | 0 total | 2.0 s down, 1.5 s up | Left arm works; right arm behind the back; both feet planted | Sources: StrongFirst, Dummies. No measured depth; chest 5–10 cm is unsourced |
| `kneeling-push-up` | Kneeling (knees x ±0.10 on `kneeFront`, `knee.flex` 110, feet off the floor), hands x ±0.31 under/outside shoulders; `hip.flex` 0; flare 45–75° | 0 total | base | — | — |
| `kneeling-close-grip-push-up` | Kneeling; hands x ±0.20; elbows tucked 10–40° | 0 total | base | — | — |
| `kneeling-wide-grip-push-up` | Kneeling; hands x ±0.40; flare ≥ 60° | 0 total | base | — | — |

### Family: Inverted presses (2 exercises; nearest: `push-up.ts` for the contacts, none for the pose)

**Movement.**
- `pike-push-up`: an inverted V. Hands slightly outside shoulder width (x ±0.24, z 0), feet walked in toward the hands on the balls of the feet with the heels raised (catalog step 5), knees straight, hips flexed as far as the hamstrings allow. The head travels down and slightly forward toward a point 0.15–0.25 m ahead of the hands' line ("lower your head toward the ground"; the photos show the head landing ahead of the hands, a tripod). Hips stay at the same height above the head ("hips finishing at about the same height above your head").
  - Top: `root.pitch` about 125–135 (torso pointing down-forward, 35–55° below horizontal), `hip.flex` 95–110, `knee.flex` 0–5, `ankle.dorsi` −10 to −20 (heels up), `toes.ext` 50, `shoulder.elev` 150–160, `shoulder.plane` 80–90, `elbow.flex` 5, `wrist.flex` −75 to −85, `lumbar.flex` 0–10. Feet about 0.9–1.0 m behind the hands (unsourced, from the photos: hands to toes about 0.95 m).
  - Bottom: `elbow.flex` 100–115, `shoulder.elev` 140–150 (the upper arm stays near overhead relative to the torso), head 0–3 cm from the floor, `root.pitch` 140–150, hips 0.10–0.15 m lower than at the top (they descend with the head).
- `handstand-push-up` (no catalog text; photos): a wall-supported handstand, back to the wall, facing away from it, hands 0.15–0.25 m from the wall's foot, heels on the wall, body straight (`hip.flex` 0–10, `knee.flex` 0). Lowered until the crown of the head touches the floor (photo frame a). The head lands 0.10–0.15 m in front of the hands' line (a tripod) and the hips stay over the hands.
  - Top: `root.pitch` 180 (inverted), `shoulder.elev` 170–180, `elbow.flex` 0–5, hands x ±0.25 (slightly outside shoulder width), `wrist.flex` −85 to −90.
  - Bottom: `elbow.flex` 110–125, `shoulder.elev` 150–160, head on the floor, `root.y` lowered by about 0.30 m.

**Engine notes.** Both `planted`: pike = palms + forefeet; HSPU = palms + heels on the wall (`heel_L/R` against the wall plane, normal +Z) + the head touching at the bottom only. Two-key rep. `root.pitch` 180 sits at the Euler wrap: check the solver's root parameterisation before relying on it (the hints convert pitch with yaw and roll; at ±180 the yaw and roll axes swap). **HSPU needs the `wall-panel`.** Load 0.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Pike shape | "as close to forming an inverted 'V' shape ... as your flexibility permits": hip flexion ≥ 90° at the top, knees ≤ 8° | Catalog |
| Heels up | "lift your heels off the ground in a calf raise-like motion ... Maintain this foot position": heels ≥ 3 cm off the floor every frame | Catalog |
| Hips stay high | "hips finishing at about the same height above your head at the bottom of the rep as at the top": (hip y − head y) at the bottom within 10 cm of the top | Catalog |
| Hip angle constant | "Continue maintaining the same degree of bend in your hips": hip flexion changes ≤ 10° | Catalog |
| Depth | "once your head lightly taps the ground or just before": `headTop` 0–3 cm above the floor at the bottom | Catalog; HSPU photo |
| Elbow flare | "allow your elbows to flare out mildly": upper arm 20–45° from the torso seen from the head end (unsourced number for "mildly") | Catalog |
| Neck | "keeping your neck near a neutral position": `neck.flex` −10 to +15 | Catalog; handstand review (neck flexion impairs balance) |
| Lockout | "until you have fully straightened your elbows": ≤ 10° | Catalog |
| HSPU body line | Heels on the wall, hips and knees straight (hip within 15°, knees ≤ 8°) | HSPU photos; no catalog text |

**Muscles.** Catalog: front delts primary; triceps, side delts (HSPU) or chest (pike), upper traps, serratus secondary. No EMG study of either found. HSPU carries nearly the whole bodyweight on the hands (~100%); the pike about 60–80% depending on the feet (unsourced estimate).

**Clipping and realism risks.** Head into the floor at the bottom (stop at a touch). Pike: the thighs and belly fold onto each other at 110°+ hip flexion only if the lumbar rounds; hold `lumbar.flex` ≤ 15. HSPU: the heels slide down the wall as the body lowers (a sliding contact along Y is fine); the back of the pelvis must clear the wall by 5–15 cm.

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `pike-push-up` | Base above | 0 total | base | — | — |
| `handstand-push-up` | Inverted against the `wall-panel` (above) | 0 total | 2.0 s down, 1.5 s up | — | No catalog instructions; built from the photos. Needs the wall and pitch 180 |

### Family: Supine floor bridges (6 exercises; nearest: none — `POSTURE_HINTS.supineFloor` for the bottom)

**Movement.** Lying on the back, knees bent, feet (or heels) on the floor, arms on the floor by the sides. The hips lift until thighs and torso are in one line, then lower until the buttocks lightly touch the floor. The shoulder blades, head and feet stay put; the pelvis travels about 0.20–0.25 m up.

Geometry (unsourced, solved from the figure's 0.436 m thigh and 0.438 m shank, shoulder blades about 0.10 m off the floor):

| Key | Root | Working hip / knee / ankle | Spine and arms |
|---|---|---|---|
| Bottom (start) | `root.y` 0.115, `root.pitch` −88 (`supineFloor`) | `hip.flex` 50–60, `knee.flex` 95–105, `ankle.dorsi` 5–15, heels 0.40–0.45 m ahead of the hip joints (Z) | `lumbar.flex` 0, `thoracic.flex` 0, `neck.flex` 0–5 (head resting), `shoulder.elev` 10–15, `shoulder.plane` −90 to −70 (arms along the sides, palms down: `forearm.pron` 80) |
| Top (end) | `root.pitch` −112 to −118 (hips above the shoulders), hip joint 0.30–0.34 m high | `hip.flex` −5 to +5, `knee.flex` 85–100, `ankle.dorsi` −5 to −15 | `lumbar.flex` −5 to 0 (no hyperextension), shoulders and head unchanged |

Stance: feet "shoulder-width apart" (glute bridge) or "near hip-width" (single-leg): heels at x ±0.18 or ±0.11. Toes forward or out up to 15°.

**Engine notes.** `support: { kind: "planted", contacts }` with: both soles (`footContact`), the upper back (`{ kind: "rest", anchors: ["upperBack"] }`, normal +Y), the back of the head (`occiput`), and both forearms/hands (`palmContact` with `palmFlat` down, light). At the bottom the pelvis also rests (`pelvisBottom` or `sacrum`, a contact that fades as it lifts). **Engine gap:** no helper plants the upper back on the floor; use `restOnPlane` with y = 0 for `upperBack` and `occiput`. Two-key rep, `effort: true`; `steady` the feet. Loads 0 (bodyweight). The marching bridge needs waypoints. `support.passive`: none (the hips are the work).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Full extension | "you should be able to draw a straight line from your knee through your hip to your shoulder": hip within ±5° of 0 at the top, hip ≤ 3 cm off the knee–shoulder line | Catalog |
| No lumbar arch | "avoid excessively arching your lower back ... the bottom of your ribs should remain pointing down": `lumbar.flex` ≥ −8° every frame | Catalog |
| Bottom | "until you can lightly contact the ground with your buttocks": `pelvisBottom` 0–2 cm above the floor at the bottom | Catalog |
| Knees | "bend your knees to at least 90 degrees" (glute, marching, single-leg): knee ≥ 90° at the start | Catalog |
| Hamstring bridge knees | "moderately bend your knees ... only the back of your heels will be in contact": knee 25–50° (number unsourced), soles off the floor (`ballIn` ≥ 2 cm up), heels down | Catalog |
| Pelvis level (single-leg, marching) | "Strive to keep your right and left hip bones fully level": pelvis roll within ±5° every frame | Catalog |
| Frog pump feet | "soles of your feet flat against each other ... outer aspect of your feet ... firmly in contact": soles 0–2 cm apart, `ballOut` on the floor | Catalog |
| Hold | "you can hold the full glute squeeze at the top for a moment": 0.4 s pause at the top (optional) | Catalog |

**Muscles.** Catalog: gluteus maximus primary (glute, frog, marching, single-leg glute bridges); hamstrings and glutes primary with knee flexion secondary (hamstring bridges); quads secondary (marching). Measured: the single-leg bridge works the gluteus maximus and medius well above the TFL (Selkowitz 2013); bending the bridging knee more (135°) shifts work from hamstrings to glutes and straighter knees cramp the hamstrings (Lehecka 2017), which is why the hamstring bridge's straighter knee reads as hamstrings. Erectors work isometrically but must not lead.

**Clipping and realism risks.** Heels must not slide toward the hips as the pelvis rises (feet `steady`). Hands and forearms stay flat on the floor beside the hips: the pelvis passes 3–6 cm from the wrists. Frog pump: the knees fall out to `hip.abd` 40–45°, at the joint's 45° limit (expect limit warnings; real lifters stop where the hips feel "stuck", catalog). Hip external rotation in the frog pump (`hip.rot` toward its −35° end) also sits at the limit. Single-leg: the raised thigh's knee passes over the belly; keep the shin clear of the chest.

**Variants.**

| slug | Differs (exact settings) | Load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| `bodyweight-glute-bridge` | Base. Heels x ±0.18, toes 0–15° out, knee 95–100 at the bottom | 0 total | base, optional 0.4 s top pause | — | No photos; catalog text only |
| `single-leg-bodyweight-glute-bridge` | Left foot at x +0.11; right leg held marched up: right `hip.flex` 90–100, `knee.flex` 90 (photo) for the whole set; left hip extends to 0 | 0 total | base | Left works; right thigh held vertical, knee 90° | Catalog allows the free knee straight and aligned with the other thigh; the photo shows it marched |
| `bodyweight-marching-glute-bridge` | Waypoints: (0) bottom; (1) bridge top; (2) left march: left `hip.flex` 90–100, `knee.flex` 90, foot 0.30–0.40 m up, pelvis level and still up; (3) back to the bridge top; (4) right march; (5) bridge top; back to (0) | 0 total | 1.5 s up, 1.0 s each march up and down, 2.0 s down | Alternates, both sides | Rep = one full cycle (catalog) |
| `bodyweight-frog-pump` | Soles together at x 0, 0.30–0.40 m ahead of the hips; `hip.abd` 35–45, `hip.rot` −25 to −35 (external), `knee.flex` 90–110, `ankle.inv` 15–25 (outer edges down); chin tucked, head lifted (`neck.flex` 25–35); top `hip.flex` 0 to +10 (catalog allows "stuck" short of full) | 0 total | base | — | Hip abduction and rotation at the engine's limits |
| `hamstring-bridge` | Heels only on the floor at x ±0.18, 0.75–0.85 m ahead of the hips; `knee.flex` 25–50, `ankle.dorsi` 0–10, soles off the floor | 0 total | base | — | Knee angle unsourced ("moderately bend") |
| `single-leg-hamstring-bridge` | As `hamstring-bridge`, left heel at x +0.11; right leg free: marched (`hip.flex` 90, `knee.flex` 90) | 0 total | base | Left works; right held up | Catalog allows the free leg straight and aligned instead; no photos |

### Family: Stability ball leg curls (2 exercises; nearest: none)

**Movement.** Supine, arms on the floor by the sides. Heels and lower calves on the far half of a 65 cm ball (centre y 0.325), knees straight, soles facing forward (+Z). First bridge the hips up to a straight line from the shoulders through the hips to the heels (setup, not part of the loop), then curl: drive the heels toward the buttocks, rolling the ball 0.25–0.35 m toward the hips until the soles lie flat on the ball, keeping the hips extended (thigh–torso line straight); straighten back. The hips stay up for the whole set.

| Key | Root | Hip / knee / ankle | Ball |
|---|---|---|---|
| Straight (start) | `root.pitch` −105 to −112, pelvis 0.25–0.30 m up | `hip.flex` −5 to +5, `knee.flex` 0–5, `ankle.dorsi` −10 to 0 (heel on the ball, sole forward) | centre z ≈ hip + 1.00–1.05, heels on its top-far quadrant (y 0.55–0.62) |
| Curled (end) | `root.pitch` −125 to −135, pelvis 0.40–0.48 m up | `hip.flex` −5 to +5, `knee.flex` 90–110, `ankle.dorsi` −20 to −35 (soles flat on the ball) | centre z ≈ hip + 0.65–0.75 |

All geometry unsourced (from the figure and the 0.325 m ball); the catalog gives "knee bent by at least 90 degrees" and "sole of your foot is flat on the ball".

**Engine notes.** `planted`: upper back and head on the floor, forearms and palms on the floor, heels/soles on the ball (`rest`, normal through the ball's centre, which turns as the ball rolls). The ball's z is an `extra` (seed 1.0 at the start, 0.70 at the end via a weak key goal) and the prop's state is placed from it with roll Δz/0.325 about X. The ball sits on the floor (centre y 0.325) and is a moving obstacle. Two-key rep, the hips extended throughout as a goal. Load 0.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Hips extended throughout | "you should still be able to draw a straight line from your thigh through your hip to your torso": hip within ±8° of 0 every frame | Catalog |
| Depth | "People can typically drive their heel back until their knee is bent by at least 90 degrees": knee ≥ 90° at the end | Catalog |
| Lockout | "finish with your knees fully straightened": knee ≤ 8° at the start | Catalog |
| Feet | "the sole of your foot should be facing forward" at the start; "sole of your foot is flat on the ball" at the end | Catalog |
| Lumbar | "Avoid arching your lower back excessively": `lumbar.flex` ≥ −8° | Catalog |

**Muscles.** Catalog: hamstrings (all heads), sartorius, gracilis primary; glutes, calves secondary. Measured: biceps femoris and semitendinosus work alike, below the Nordic curl ([Ball leg curl EMG]). The glutes hold the hip isometrically.

**Clipping and realism risks.** Calves sink into the ball (keep the ball's collider as a contact allowance of 2–3 cm for soft tissue only). The heels must not slide over the ball's top toward the lifter (start them on the far half). The free leg in the single-leg version must clear the ball: marched up high (catalog "marched up high enough that it will not contact the ball").

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `stability-ball-leg-curl` | Both heels on the ball, close together (x ±0.06) | 0 total | base | — | — |
| `single-leg-stability-ball-leg-curl` | Left heel at x +0.03 on the ball's centreline; right leg marched: `hip.flex` 90–110, knee 0–90 (photo: knee bent about 90°, foot up) | 0 total | base | Left works; right thigh up | Free knee bent or straight both allowed |

### Family: Floor hip isolation (2 exercises; nearest: none)

**Movement.**
- `bodyweight-donkey-kick` (quadruped, no photos): palms under the shoulders (x ±0.20), knees under the hips (x ±0.10), toes tucked (catalog "palms, knees, and toes"), back flat. Upper arms and thighs vertical. Start: `root.pitch` 85–90, hip joint about 0.49 m up (knee pad 0.05 + thigh 0.436), shoulder about 0.65 m up; both `hip.flex` 90, `knee.flex` 90–95, `ankle.dorsi` 0–20 with `toes.ext` 50–60 (right foot), `shoulder.elev` 85–90, `shoulder.plane` 90, `elbow.flex` 0–5, `wrist.flex` −80 to −90. End: left `hip.flex` −5 to +5 (thigh about level: "thigh is approximately parallel to the ground"), left `knee.flex` 85–95 held, left sole facing the ceiling. The trunk does not move.
- `side-lying-bodyweight-clamshell` (photos): lying on the right side, left (working) side up. Head on the right hand with the right upper arm out along the floor overhead (`shoulder.elev` 150–170, elbow bent 120–140), left hand on the floor in front of the chest (catalog option). Hips flexed 45–60° ("thighs ... near a 45-60-degree angle with your torso"), knees 90°, the knees and feet stacked. Start: left knee on the right knee (`hip_L.abd` 0, `hip_L.rot` 0). End: left knee lifted, feet still touching: left `hip.rot` −25 to −35 (external; the engine's limit is −35) with `hip_L.abd` 15–25; the knee rises 0.15–0.25 m. Pelvis stacked vertically (no roll back): `root.roll` +88 to +92 and steady, `root.yaw` steady.

**Engine notes.**
- Donkey kick: `planted` with `palmContact` L/R, a right knee contact (`kneeFront_R`), right toes (`forefoot_R`, `toe_R`), and the left knee contact fading as it lifts (start only). One-sided: drop `mirrored`. Two-key rep. Load 0.
- Clamshell: `planted` (or `lying` with the floor as the pad). Contacts: the right side of the pelvis and thigh (`thighOuter_R` plus a pelvis-side point), the right shoulder and upper arm, the head on the right hand, both feet's inner edges together. **Engine gap:** no anchor on the side of the pelvis or ribcage; add `hipSide_L/R` (greater trochanter) and `ribSide_L/R`. Hints use `root.roll` 90 (right ear down). Two-key rep. Load 0.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Donkey: knee angle held | "keeping it bent by about 90 degrees": left knee 80–100° every frame | Catalog |
| Donkey: top | "thigh is approximately parallel to the ground": left thigh within ±10° of level at the top | Catalog |
| Donkey: no arch | "avoid excessively arching or twisting": `lumbar.flex` ≥ −8°, `lumbar.twist` and pelvis roll within ±5° | Catalog |
| Donkey: setup | "upper arms and thighs ... approximately perpendicular to the ground": both within ±10° of vertical at the start | Catalog |
| Clam: thighs | "thighs ... form near a 45-60-degree angle with your torso": hip flexion 45–60° (up to 90 allowed) | Catalog |
| Clam: knees 90 | "Bend your knees by approximately 90 degrees": 80–100° | Catalog |
| Clam: feet together | "keeping the inner aspect of your feet in contact": medial malleoli 0–3 cm apart every frame | Catalog |
| Clam: no roll | "avoid rolling your hips backward" (the belt-buckle laser stays level): pelvis yaw and roll change ≤ 5° | Catalog |

**Muscles.** Catalog: gluteus maximus (both); piriformis and hip external rotators primary, abductors secondary (clamshell). Measured: clam gluteus maximus 34 ± 27% MVIC (DiStefano 2009), high glute-to-TFL index (115, Selkowitz 2013); quadruped hip extension with the knee bent index 50 (Selkowitz 2013).

**Clipping and realism risks.** Donkey: the working foot swings up behind the body; the knee passes the other calf at 2–4 cm early in the lift. Clamshell: the top thigh slides along the bottom one at the start (allowed contact); the head must sit on the hand, not through it; the shoulder under the body compresses (allow 3–4 cm pad-like contact).

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `bodyweight-donkey-kick` | Quadruped, left leg kicks | 0 total | base, optional 0.4 s top hold ("pause in this top position briefly") | Left works; right knee and toes on the floor | No photos; catalog only |
| `side-lying-bodyweight-clamshell` | Side-lying on the right, left knee opens | 0 total | base | Left (top) works; right leg on the floor | — |

### Family: Reverse hyperextensions (2 exercises; nearest: `seated-plate-loaded-machine-triceps-dip.ts` / preacher curl for a horn-loaded lever; none for the pose)

**Movement.** Prone on the pad (`root.pitch` 88–92, trunk level), hip creases at the pad's rear edge, hands on the front handles with nearly straight elbows (`shoulder.elev` 150–170, `elbow.flex` 5–20). The working (left) leg hangs and swings back and up in an arc, knee near straight; the trunk stays on the pad.

| Key | Working hip / knee | Lever |
|---|---|---|
| Bottom (start) | `hip_L.flex` 80–100 (leg about vertical; catalog: "close to pointing straight down", or a little past), `knee_L.flex` 5–20 | arm 0–15° forward of vertical |
| Top (end) | `hip_L.flex` −5 to −15 (thigh at or a little above the pad's line), `knee_L.flex` 0–15 | arm 50–65° back |

Free (right) leg: pendulum model, "angle[d] out to the side" onto a step: `hip_R.flex` 60–80, `hip_R.abd` 25–35, `knee_R.flex` 20–40; lever model, "hanging down a little in front of the roller pad": `hip_R.flex` 100–110, knee 5–15.

**Engine notes.** `supported` (pelvis and trunk on the pad), `passive: ["lumbar", "thoracic"]` partly — the catalog allows some lumbar motion ("It is normal for some lower back motion"), so leave lumbar active within a range. Grasps: `machine.grasp(side, "handle_L/R")`, neutral. The lever angle follows the ankle's place on the strap or roller (`handOnLever`-style, but for the shin: **engine gap**, a lever driven by a leg contact rather than a hand). Load: horn load on the lever. Pendulum: "controlled swinging" — a two-key rep at a slightly brisk tempo is honest; the swing past vertical is the start key. Default load is the catalog's "Bodyweight only" (empty arm).

**Form points.**

| Point | Form | Source |
|---|---|---|
| Hips on the edge | "Position the top of your hip bones just on the edge of the pad": hip joint 0–8 cm behind the pad's rear edge | Catalog |
| Torso on the pad | "keep your torso fully in contact with the pad": chest and belly contacts every frame | Catalog |
| Range | "Drive your leg backward and upward in an arcing motion as you squeeze your glute": hip extends at least 75° from bottom to top | Catalog |
| Top | "your lower back should not fully arch at the top": `lumbar.flex` ≥ −15° at the top | Catalog |
| Neck | "keep ... your neck near a neutral position, like when you are ... looking straight ahead": `checkNeutralNeck` | Catalog |
| Strap/roller snug | "Keep the strap snugly against your lower leg": the shin contact within 2 cm every frame | Catalog |
| Bottom | Leg "close to pointing straight down" (pendulum) / arm taps the stopper (lever) | Catalog |

**Muscles.** Catalog: gluteus maximus primary; hamstrings, lower back (erectors), adductors secondary. No EMG study found for the single-leg reverse hyper.

**Clipping and realism risks.** The working thigh swings past the pad's rear edge: the pad must stop at the hip crease or the thigh clips it at the bottom. The free leg must stay out of the pendulum's arc (pendulum) or the lever's path (lever: train the near leg). The strap is a loop around the shin, so the shin is inside its geometry: give the strap a contact allowance on the shin.

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `single-leg-center-pendulum-reverse-hyperextension` | `reverse-hyper` (pendulum, strap); free right leg out to the side on a step | 0 (catalog "Bodyweight only"); with plates 20 total is typical (unsourced) | 1.2 s up, 0.2 s top, 1.2 s down: a controlled swing (catalog "controlled swinging motion") | Left works | Catalog's resistance label says "Bodyweight only" but its text loads plates; the machine is missing from the library |
| `single-leg-side-plate-loaded-reverse-hyperextension` | `reverse-hyper-lever` (side lever, roller above the heel); free right leg hangs in front of the roller | 0 (catalog); with plates 20 total (unsourced) | base | Left (near the lever) works | Same label conflict; machine missing |

### Family: Prone shoulder raises (4 exercises; nearest: none — `POSTURE_HINTS.pronePlank` turned to lying)

**Movement.** Lying face down on the floor (`root.pitch` 88–90, `root.y` about 0.11, legs straight, `knee.flex` 0–5, `ankle.dorsi` −40 to −45 with the insteps or toes on the floor), forehead just off the floor with the chin tucked (`neck.flex` −5 to +10). The arms are set in a letter (I, Y, T) and lift straight off the floor, then lower until the hands lightly touch. The chest stays down; only the shoulder girdle moves. With the shoulder joint about 0.12 m above the floor and a 0.60 m arm, an arm resting on the floor points 10–12° below the shoulder's line, so a lift to level raises the hands 0.10–0.12 m.

| Variant | Start (hands on the floor) | End (lifted) | Hand orientation |
|---|---|---|---|
| I | `shoulder.elev` 166–170, `shoulder.plane` 90 (overhead), hands x ±0.20 ("approximately shoulder-width") | `shoulder.elev` 178–180 plus `clavicle.elev` 8–15 and `clavicle.prot` −5 to −10; hands 5–12 cm up | Palms facing each other, thumbs up: `forearm.pron` 0, `shoulder.twist` 0 |
| Y | `shoulder.elev` 125–135 (in line with the lower trapezius; Ekstrom's 125°), `shoulder.plane` +12 to +15 | same elevation, `shoulder.plane` −5 to −10 (horizontal extension), `clavicle.prot` −15 to −20 | "palms face at an angle toward each other and a little forward", thumbs up: external rotation, `shoulder.twist` −30 to −50 |
| T | `shoulder.elev` 88–92, `shoulder.plane` +12 | `shoulder.plane` −10 to −20, `clavicle.prot` −20 to −28 (blades squeezed) | "palms face forward", thumbs up: `shoulder.twist` −60 to −90 (Cools' "with external rotation") |
| Blackburn | I start, palms down (`shoulder.twist` internal 0 to +20) | Waypoints: (0) I, arms lifted; (1) T, arms lifted, palms down; (2) arms 20–30° from the sides, palms turned up (`shoulder.twist` +60 to +90, internal); (3) "handcuff": `shoulder.elev` 30–45 in extension (`shoulder.plane` −90 to −110), `elbow.flex` 90–110, hands one on the other over the sacrum, palms up; then back through (2), (1) to (0) (pingpong) | The arms stay off the floor through every waypoint ("keep your arms lifted off the ground throughout your set") |

Elbows straight (0–5°) in I, Y, T and the first three Blackburn waypoints.

**Engine notes.** `support: { kind: "lying" }` would need a pad; on the floor use `planted` with contacts on the chest (`chestFront`), belly, pelvis front (`pelvisFront`), thighs (`thighFront_L/R`) and the insteps or toes, all normal +Y, plus `support.passive: ["lumbar", "thoracic"]` (the floor carries the trunk). I, Y, T are two-key reps; the Blackburn needs 4 waypoints, pingpong. No grasps, `grips: "relaxed"` (open hands) or `"flat-floor"` for the touch. **Engine risk:** the I-raise ends at `shoulder.elev` 180, the joint's limit; the lift has to come from the shoulder blades (`clavicle.elev`, retraction) as it does in a person, so expect a limit warning. Loads 0.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Chest stays down | "keeping your chest in contact with the ground ... If you notice your chest lifting up ... you most likely are dynamically extending your lumbar spine": `chestFront` 0–1.5 cm above the floor every frame; `lumbar.flex` changes ≤ 5° | Catalog |
| Head | "head lifted slightly off the ground ... tucked chin ... face directed toward the ground": `forehead` 1–5 cm above the floor, `neck.flex` −5 to +10 | Catalog |
| Letter held | I: hands x ±0.17–0.25; Y: arm 120–140° from the trunk's long axis; T: 80–100° — every frame | Catalog |
| Range | "Lift your arms ... through your available shoulder range of motion ... Most people will not be able to lift their arms particularly high": hands ≥ 5 cm above the floor at the top | Catalog |
| Touch down | "until your hands lightly contact the ground": hands 0–1 cm above the floor at the bottom (I, Y, T) | Catalog |
| Thumbs up | "If you make a thumbs-up gesture ... your thumb should be pointing up toward the ceiling" (I, Y, T): the thumb axis within 30° of vertical | Catalog |
| Blackburn: handcuff | "bring your hands together behind your back until one hand is on top of the other": wrists 0–8 cm apart at waypoint 3 | Catalog |
| Elbows straight | "With straight elbows" (I, Y, T): ≤ 10° | Catalog |

**Muscles.** Catalog: upper back (trapezius, all three parts) primary; side delts, front delts, upper traps, serratus secondary (I, Y); rear delts primary in the T; rhomboids primary in the T and Blackburn. Measured: the prone Y (about 125° abduction) gives the highest lower-trapezius EMG of the common exercises, 97% MVIC (Ekstrom 2003); prone horizontal abduction with external rotation (the T, thumbs up) the highest middle trapezius (Ekstrom 2003), with lower trapezius about 80% and upper under 50% (Cools 2007). External rotation raises lower- and middle-trapezius activity (the thumbs-up cue). Expect upper trapezius to work but trail the lower and middle in the Y and T.

**Clipping and realism risks.** Hands and forearms into the floor at the bottom (a touch, not a sink); the nose and forehead into the floor (keep the head lifted); in the Blackburn the hands pass close over the buttocks and the elbows over the ribs (keep 2+ cm); the shoulder blades crowd the neck at full retraction.

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `prone-i-raise` | I | 0 total | base | — | Catalog pattern "Front Delt Accessory" but primary muscle upper back |
| `prone-y-raise` | Y | 0 total | base | — | — |
| `prone-t-raise` | T | 0 total | base | — | — |
| `prone-blackburn` | 4-waypoint arm sweep | 0 total | about 1.0 s per segment, pingpong (6 s a cycle) | — | Needs waypoints |

### Family: Standing plate raises (4 exercises; nearest: `cable-front-raise.ts`, `standing-dumbbell-lateral-raise.ts`)

**Movement.** Standing upright, feet hip width (x ±0.11–0.13), knees straight, trunk still, a plate held in both hands (or one plate in each hand for the Lu raise). Only the shoulders (and shoulder blades) move.

| Variant | Start | End | Grip |
|---|---|---|---|
| Front raise | Plate vertical in the frontal plane in front of the thighs (its centre at about hip-crease height, 0.85–0.90 m); `shoulder.elev` 10–15, `shoulder.plane` 90–95, `elbow.flex` 0–5, `forearm.pron` 0 (palms facing each other) | `shoulder.elev` 85–95 ("arms approximately parallel to the ground"), plate centre at shoulder height (≈1.40 m), 0.60–0.65 m ahead of the shoulders | Hands on the rim at 3 and 9 o'clock: 10 kg plate (r 0.16) → grip centres 0.30 m apart (x ±0.15), "narrower than shoulder width" as the catalog warns. The photos use a large plate |
| Overhead raise | as the front raise | `shoulder.elev` 165–175, plate above the head, its centre 0.10–0.20 m ahead of the head's line ("the plate should move in an arcing motion ... forward and upward before sweeping backward and upward") | as the front raise |
| Lu raise | One plate in each hand by its side in front of the thighs, palms facing in, `elbow.flex` 10–20 ("slightly bent") | Waypoints: (0) bottom; (1) arms out to the sides at shoulder height, `shoulder.elev` 85–95, `shoulder.plane` 0–20 ("snow angel ... outward rather than forward"), palms down; (2) overhead, `shoulder.elev` 165–175, `shoulder.plane` 10–30, palms turned forward ("angle your palms forward"), "biceps by your ears"; back through (1) with "palms down" to (0) | Fingers through the plate's grip holes (catalog). **No grip-hole plates in the library**; use a 2.5 kg plate (r 0.095) held by its rim as the stand-in |
| Halo | Plate vertical in front of the face, held at 3 and 9 o'clock, `elbow.flex` 90–110, the plate 0.20–0.25 m in front of the nose | Waypoints (cycle): (0) in front of the face; (1) beside the right ear (left arm across the face, right elbow up); (2) behind the head, plate vertical at the occiput, both elbows pointing forward-up (`shoulder.elev` 150–165, `elbow.flex` 120–135); (3) beside the left ear; back to (0). Then the same the other way for a full rep pair | Rim grasp, 10 kg plate. Plate 5–12 cm from the head ("Keep the weight as close to your head as possible") |

**Engine notes.** `standing`, `plantBothFeet`, `effort: true`, the trunk and legs `steady` (as the standing cable family). Grasps: both hands on the plate's rim handles (`rim_3`, `rim_9` — **to add**, see Equipment), `keepGraspSpan` for the two hands on one prop, `carryProp`. Lu raise: two plates, one per hand. Loads: one plate, two grips sharing it (`support.bars: [["grip_L", "grip_R"]]` so the hands can squeeze the plate between them). Front and overhead raises: two keys. Lu raise and halo: waypoints.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Elbows straight (front, overhead) | "Keep your elbows straight throughout the set": ≤ 10° every frame | Catalog |
| Elbows slightly bent (Lu) | "keeping your elbows slightly bent ... avoid bending your elbows any further": 5–25° every frame | Catalog |
| Height (front) | "until your arms are approximately parallel to the ground": upper arm 80–95° from hanging at the top | Catalog |
| Height (overhead, Lu) | "close to being fully vertical" / "fully overhead with your biceps by your ears": 160–180° | Catalog |
| No lean back (overhead) | "keep your lower back near a neutral position ... Excessive lower back can be demonstrated by your ribs flaring": `lumbar.flex` ≥ −5° every frame, trunk lean change ≤ 3° | Catalog |
| Body still | "All the movement should occur from shoulder motion while you keep your legs and torso stationary": hip and knee change ≤ 3°, root sway ≤ 2 cm | Catalog |
| Bottom (front, overhead, Lu) | "lowering the plate ... until it is directly in front of your legs": plate within 10 cm of the thighs at the bottom | Catalog |
| Plane (Lu) | "making a snow angel ... outward rather than forward": `shoulder.plane` ≤ 25° at waypoint 1 | Catalog |
| Close to the head (halo) | plate surface 3–12 cm from the head at waypoints 1–3 | [Halo] |
| Trunk still (halo) | no side bend or twist: `lumbar.bend`, `lumbar.twist` within ±5° | [Halo] |

**Muscles.** Catalog: front delts primary (front, overhead); side delts and supraspinatus primary (Lu); halo has no primary (secondary: side and front delts, upper traps, upper back, serratus). Secondary: side delts (front), plus upper traps and serratus (overhead, Lu). No plate-specific EMG study found; front-raise and lateral-raise EMG in `docs/form/shoulders-core.md` (Coratella 2020) carries over. Upper traps and serratus rise above 90° of elevation (upward rotation).

**Clipping and realism risks.** The plate's lower rim passes 3–8 cm in front of the thighs at the bottom of the front and overhead raises (keep it off the thighs). Overhead: the plate passes 10–20 cm in front of the face and ends over the head (keep ≥ 5 cm from the forehead and `headTop`). Halo: the plate circles 5–12 cm from the head and ears and the forearms pass over the head — the tightest clearances in the group; the plate behind the head must clear the occiput and neck. Lu raise: the plates swing past the thighs and hips at the bottom (the hands are by the sides, plates 2–4 cm from the thigh).

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `plate-front-raise` | Front raise, 10 kg plate | 10 total | base | — | Catalog suggests a bumper ≥ 20 kg diameter for a wider grip; only iron plates exist (10 kg r 0.16, 20 kg r 0.225). With a 20 kg plate the grip is 0.45 m but the load doubles |
| `plate-overhead-raise` | Overhead raise, 5 kg plate (r 0.115: grip 0.23 m apart) or 10 kg | 5 total | base | — | Same grip-width note |
| `plate-lu-raise` | Lu raise, two plates | 2.5 perSide | 1.5 s up (0.75 s per segment), 0.4 s top, 2.0 s down | — | Grip holes not modelled; catalog pattern lists it bilateral |
| `plate-halo` | Halo, 10 kg plate | 10 total | 1.0 s per quarter circle, 4 s a circle; one circle each way per rep pair | Both directions alternate (catalog "asymmetrical") | No catalog instructions; built from [Halo] sources |

### Family: Plates at the sides (3 exercises; nearest: `smith-machine-shrug.ts`)

**Movement.** Standing upright, feet hip width, arms hanging straight by the sides holding plates against the outsides of the thighs.
- `plate-shrug`: a 20 kg plate in each hand by its grip holes (stand-in: the rim at 12 o'clock), palms facing the thighs. Start: `clavicle.elev` −5 to −10 (depressed: "a little lower than where they are normally situated while standing at rest"). End: `clavicle.elev` 25–35 ("straight up toward your earlobes"; 35 is the joint's limit). `elbow.flex` 0–15, `shoulder.elev` 5–10, `shoulder.plane` −10 to 0 (beside the thigh).
- `dual-plate-pinch` and `single-arm-single-plate-pinch`: isometric holds. The left hand pinches the top of the plate(s): palm down over the top edge, fingers straight on the outer face, thumb on the inner face (between the plate and the thigh). Plates 2 × 10 kg (0.03 m each, flat faces out, held together) or one plate; the arm straight down by the side (`shoulder.elev` 5–10, `elbow.flex` 0–5, `wrist.dev` 0 to −10), the plate's face 3–6 cm off the thigh. The right hand hangs free.

**Engine notes.** `standing`, `plantBothFeet` (x ±0.11). Grasps: plate handles (`face_top` pinch, or `rim_12` for the shrug), new grip `"pinch"` (**engine gap**). Loads at `grip_L/R`, `grip: "hang"`. Shrug: two-key, `hypertrophyTempo` with a top pause; pinches: `isometric: true` (start = end), 1-pose hold. Pinches are one-sided: `mirrored` off, left hand loaded only; the trunk must not lean away from the load more than 3°.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Shrug height | "Shrug your shoulders straight up toward your earlobes through the full range of motion": `clavicle.elev` rises ≥ 25° bottom to top | Catalog |
| Bottom stretch | "your shoulders should ideally be positioned a little lower than where they are normally situated": `clavicle.elev` ≤ 0 at the bottom | Catalog |
| No upright row | "You should not turn this shrug into an upright row": elbow ≤ 15° every frame | Catalog |
| Upright, neck neutral | "standing upright with straight legs, and look straight ahead": trunk lean ≤ 5°, knees ≤ 5°, `checkNeutralNeck` | Catalog |
| Pinch fingers flat | "Keep your fingers fully straightened ... avoid letting them curl": finger flexion near 0 (a grip-style property, not a check the solver can fail) | Catalog |
| Plates together | "Keep the plates completely pressed into each other": the two plate props share one state | Catalog |
| Arm by the side | "hold the plates with your working arm by your side": hand within 10 cm (X) of the thigh, elbow ≤ 10° | Catalog |

**Muscles.** Catalog: upper traps and levator scapulae primary, forearms and upper back secondary (shrug); hand intrinsics and finger flexors (pinches: "forearms"). Shrug EMG and the Smith shrug's form are in `docs/form/hinges.md`. The engine models finger flexors only as the "forearms" group: a pinch should read forearms leading, shoulders nearly idle.

**Clipping and realism risks.** Plates against the outer thighs: the plate's inner face sits 2–5 cm off the thigh at the bottom and slides up past the hip in the shrug (radius 0.225 m: the plate's top is about 0.20 m above the hand, at the hip crease). Keep the plate out of the forearm for the pinch (the forearm runs down into the plate's top edge).

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `plate-shrug` | Two-hand shrug, 20 kg plate each hand | 20 perSide | 1.5 s up, 0.4 s top, 2.0 s down | — | Catalog prefers grip-hole plates; not modelled (rim stand-in) |
| `dual-plate-pinch` | Isometric, two 10 kg plates pinched together in the left hand | 20 total | hold (`isometric`); show a 3 s hold in the loop | Left hand; right arm relaxed | Catalog marks it unilateral |
| `single-arm-single-plate-pinch` | Isometric, one 15 kg plate (0.034 m thick) pinched in the left hand | 15 total | hold | Left hand; right arm relaxed | No photos; default load unsourced |

### Family: Ankle raises (3 exercises; nearest: `standing-dumbbell-calf-raise.ts`)

**Movement.**
- Calf raises (flat ground): standing tall, knees straight, the balls of the feet on the floor; rise through the ankles' full plantarflexion and lower until the heels touch. Start: `ankle.dorsi` 0–5, heels down. End: `ankle.dorsi` −35 to −40, `toes.ext` 40–50, the body 7–9 cm higher (median 9.3 cm, [Calf raise app norms 2025]). One hand rests on a support for balance (catalog), the other hangs.
- Single-leg: the right foot lifted by bending the right knee (`knee_R.flex` 70–90, `hip_R.flex` 0–10, foot behind); all weight on the left. The left hand rests on the support (photo: the top of an upright bench backrest to the lifter's left).
- `standing-tib-raise`: back against the wall (sacrum and upper back touching), feet walked forward so the heels are about 0.40 m from the wall (unsourced, from the photos; catalog lets the distance set the difficulty), knees straight, the body a straight line leaning back 15–22° (`root.pitch` −15 to −22). Start: soles flat, `ankle.dorsi` −15 to −22 (the shank tilted back over a flat foot). End: the forefoot lifted on the heels, `ankle.dorsi` 0 to +8 (about 20–25° of motion, unsourced), toes 8–12 cm up. Hips and knees stay straight.

**Engine notes.** Calf raises: `standing` with `support.contacts` on the balls of the feet as in the shipped calf raise (the weight rides there at the top); hand: `braceHandOnSurface` on the bench backrest's top edge (or a rack upright), as a `rest`/`hold` contact so the balance can lean on it lightly. Tib raise: `planted` with heels (`heel_L/R`, normal +Y) and the wall (`upperBack`, `sacrum`, normal +Z); the forefoot contact fades as it lifts. Two-key reps. Loads 0.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Full raise | "Raise your heels into the air through the available range of motion": plantarflexion ≥ 30° at the top, body rise ≥ 7 cm | Catalog; calf raise norms |
| Heels touch | "After your heels touch the ground" / "Gently tap the ground with your heel at the bottom": heels 0–1 cm off the floor at the bottom | Catalog |
| Knees straight | "keeping your knees straight": ≤ 10° every frame (working leg) | Catalog |
| Upright | "your trunk upright": trunk lean ≤ 5° | Catalog |
| Hand contact | "Maintain this hand contact throughout the set": hand on the support every frame | Catalog |
| Free foot (single-leg) | "lift the foot up off the ground by bending that knee ... Keep this foot in this position": right foot ≥ 10 cm up every frame | Catalog |
| Tib: heels down | "While keeping your heels on the ground": heels 0–1 cm every frame | Catalog |
| Tib: only ankles move | "As only your ankles move, continue keeping your knees straight while your buttocks and back remain in contact with the wall": knees ≤ 5°, hips within ±5°, `sacrum` and `upperBack` on the wall every frame | Catalog |
| Tib: range | "lift up the rest of your feet off the ground through your available ankle range of motion": forefoot ≥ 6 cm up at the top (unsourced threshold) | Catalog |

**Muscles.** Catalog: gastrocnemius (both heads) and soleus primary (calf raises); tibialis anterior, extensor digitorum and hallucis longus, peroneus tertius (tib raise). Measured: straight-knee heel raises favour the gastrocnemius, soleus roughly constant (Hébert-Losier 2012).

**Clipping and realism risks.** Toes into the floor at the top (the toe joint bends, the toes stay flat). Tib raise: the heels slide forward if the friction runs out; the hands must stay off the thighs; the wall contact at the sacrum and upper back is a band, not a sink.

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `standing-on-ground-bodyweight-calf-raise` | Both feet, stance x ±0.12, toes out 5–10°; right hand on a support at the side | 0 total | base | — | Catalog: a hand on a surface; photos: no support, hands at the sides. Follow the catalog (bench backrest to the right) |
| `standing-on-ground-single-leg-bodyweight-calf-raise` | Left foot only at x +0.08; right knee bent 70–90° with the foot behind; left hand on the bench backrest top (photo) | 0 total | base, heel tap at the bottom | Left works; right foot held up | — |
| `standing-tib-raise` | Wall lean; dorsiflexion | 0 total | base | — | Needs the `wall-panel` |

### Family: Wall squats and sits (4 exercises; nearest: none — needs `wall-panel`)

**Movement.** Back, pelvis and (setup) heels against the wall, then the feet walked out "about two 'foot lengths' in front of the wall": heels about 0.50 m from the wall's face. Feet "near shoulder width" (bilateral: x ±0.18) or "near hip width ... toes facing straight ahead" (single-leg: x ±0.10). The back slides down the wall as the hips and knees bend until the thighs are about level. The trunk stays vertical against the wall throughout.

| Key | Root | Hip / knee / ankle (working legs) |
|---|---|---|
| Top (knees straight) | `root.pitch` 0 (trunk vertical on the wall), hip joint about 0.10 m in front of the wall and 0.84–0.87 m up | `hip.flex` 25–32 (the straight legs slope forward to the feet), `knee.flex` 0–5, `ankle.dorsi` −25 to −32 |
| Bottom (thighs level) | `root.pitch` 0, hip joint about 0.51 m up (shank 0.438 + ankle 0.0735), 0.10 m from the wall | `hip.flex` 88–95, `knee.flex` 88–95, `ankle.dorsi` −3 to +5 (shins about vertical: knee over ankle) |

Geometry unsourced (from the figure: with the heel 0.50 m out the ankle sits about 0.55 m from the wall and the knee lands right over it when the thigh is level). Free leg in the single-leg versions: right knee straight, right thigh level in the sit (`hip_R.flex` 85–95, `knee_R.flex` 0–5); in the single-leg wall squat, the right leg "march[ed] up ... keeping its knee straightened" through the whole rep (`hip_R.flex` 45–90, `knee_R.flex` 0–5; the photo shows it near level at the bottom). Arms: by the sides or crossed on the shoulders (catalog); the photos show hands clasped at the chest. Don't let them rest on the legs.

**Engine notes.** `planted` (or `standing` with extra contacts): both soles (`footContact`), the wall at `sacrum` and `upperBack` (normal +Z, `rest`, friction 0.8 lets the wall carry part of the weight, which is how a wall sit feels). Sits: `isometric: true` at the bottom key; the descent and rise are setup the catalog describes but the loop is the hold. Squats: two keys. Loads 0. Single-leg: `mirrored` off, pelvis roll held level.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Depth (sit, single-leg sit, single-leg squat) | "until your thighs are approximately parallel to the ground": thigh within ±10° of level at the bottom | Catalog |
| Depth (wall squat) | "approximately parallel to the ground or somewhat below ... Avoid descending beyond the point where you can still keep your pelvis in contact with the wall": thigh 0–20° below level, `sacrum` on the wall | Catalog |
| Back on the wall | "continue keeping your back and pelvis in contact with the wall": `sacrum` and `upperBack` within 1.5 cm of the wall every frame | Catalog |
| Feet flat | "Keep the soles of your feet fully in contact with the ground": `checkFeetPlanted` | Catalog |
| Knees over feet | "Keep your knees aligned with your feet rather than letting either knee cave inward": knee within 4 cm (X) of the foot's line | Catalog |
| Top (squats) | "until you have returned to the starting position with ... your knees straightened": knee ≤ 8° at the top | Catalog |
| Hips level (single-leg) | "Keep the top of your hip bones level": pelvis roll within ±5° | Catalog |
| Quad angle | Quadriceps activity peaks near 90° of knee flexion in isometric squats | [Isometric squat angle] |

**Muscles.** Catalog: quads (all four) primary; hip extension secondary. "relatively low loading of your gluteus maximus and hip adductors" (catalog description): the wall carries the trunk, the shins stay vertical, so the hip moment is small and the knee moment large. Expect quads to lead clearly, glutes quiet.

**Clipping and realism risks.** The pelvis and shoulder blades into the wall (a 1–2 cm soft-tissue band only); the heels sliding (keep friction in the balance); the arms off the thighs; the free leg's heel into the floor in the single-leg sit (it is held straight and level).

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `bodyweight-wall-sit` | Isometric at the bottom, feet x ±0.18 | 0 total | hold (`isometric`) | — | — |
| `bodyweight-wall-squat` | Two keys top ↔ bottom, feet x ±0.18 | 0 total | base | — | — |
| `single-leg-wall-sit` | Isometric at the bottom on the left foot (x +0.10); right knee straight, thigh level | 0 total | hold | Left works; right leg held straight out | — |
| `single-leg-wall-squat` | Two keys on the left foot; right leg held straight and lifted (hip 45–90°) the whole rep | 0 total | base | Left works; right leg held out | — |

### Family: Bodyweight squat (1 exercise; nearest: `barbell-back-squat.ts`, `_squat.ts`)

**Movement.** Feet "near shoulder width apart ... toes pointing somewhat out": heels x ±0.20, toes out 15–30° (Lorenzetti 2018: about 20° with shoulder-width feet). Arms raised "out in front of you until they are approximately parallel to the ground": `shoulder.elev` 85–95, `shoulder.plane` 90, `elbow.flex` 0–10, kept there. Sit the hips back and down to at least near-parallel; knees track over the second or third toe and travel past the toes.

| Key | Values |
|---|---|
| Top (start) | `POSTURE_HINTS.standing`, arms forward |
| Bottom | `hip.flex` 110–120, `knee.flex` 113–125, `ankle.dorsi` 28–33 (Glassbrook 2019 full depth), trunk 25–40° off vertical (less than Fry's loaded 44° because the arms counterbalance; unsourced), hip at or a little below the knee, `lumbar.flex` within ±5 of the top |

**Engine notes.** `standing`, `plantBothFeet`, `effort: true` like the back squat but no bar: no grasps, `grips: "relaxed"`. Arms held forward (an angle range). Two-key rep. Load 0. Use `trunkLeanAtBottom` and `hipKneeMomentRatio` from `_squat.ts`.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Depth | "People can often descend at least until their thighs are fairly close to being parallel": hip ≤ 5 cm above the knee at the bottom | Catalog; Glassbrook 2019 |
| Heels down | "Keep the entire sole of each foot ... firmly planted": `checkFeetPlanted` | Catalog |
| Knees track | "keep each knee aligned with the second toe ... or the third toe": knee within 4 cm of the foot's line | Catalog |
| Knees forward | "it is normal for them to track forward over your feet": knees may pass the toes (about 6 cm, Illmeier 2023) | Catalog; Illmeier 2023 |
| Back flat, chest up | "keep your back flat and chest up": `checkFlatBack`, lean 25–45° | Catalog; Fry 1993 |
| Arms | "approximately parallel to the ground": upper arm 80–100° from hanging, every frame | Catalog |
| Lockout | "fully upright position": hip and knee ≤ 8° at the top | Catalog |

**Muscles.** Catalog: glutes, quads, adductors (adductor magnus) primary. The back squat's measured EMG (`src/measured.ts`) applies with less erector work. Front delts hold the arms out (isometric, low).

**Clipping and realism risks.** Thighs into the belly at full depth (hip 120°); forearms stay clear of the knees (the arms are above them).

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `bodyweight-squat` | Base | 0 total | base | — | Photos show the hands clasped at the chest; catalog says arms out straight. Follow the catalog |

### Family: Split-stance lunges (6 exercises; nearest: `smith-machine-split-squat.ts`)

**Movement.** A staggered stance, the left foot in front: front heel z +0.27, rear (right) ball z −0.52, feet x ±0.10 (hip width; "step ... in a straight line rather than stepping closer in toward the midline"). The rear heel is up, the rear foot on its ball and toes. Lower straight down until the rear kneecap gently taps the floor with the front thigh near level; the trunk stays upright (except the glute-dominant version). Arms: the photos show the hands clasped in front of the chest (`shoulder.elev` 20–30, `shoulder.plane` 90, `elbow.flex` 115–130); the catalog lets the arms go anywhere.

| Key | Root | Front (left) leg | Rear (right) leg |
|---|---|---|---|
| Top of the split squat | `root.y` 0.90, `root.pitch` 0–3 | `hip.flex` 25–35, `knee.flex` 5–15 ("a slight bend in your front knee"), `ankle.dorsi` 5–10 | `hip.flex` −15 to −20, `knee.flex` 15–25, `ankle.dorsi` −20, `toes.ext` 40–55 |
| Bottom | `root.y` 0.50–0.53, `root.pitch` 0–8 | `hip.flex` 88–95, `knee.flex` 88–95, `ankle.dorsi` 15–25 | `hip.flex` −5 to +5, `knee.flex` 90–100, `ankle.dorsi` −25, `toes.ext` 55–65, kneecap 0.2–1.5 cm above the floor |

Those are the Smith split squat's solved hints and checks; they pass. Forward, reverse and walking lunges add a stepping phase from and to a hip-width stance (feet together at z 0).

**Engine notes.** `standing` with `support.stance: "staggered"` and `mirrored(body, w, { legs: false })`; `support.contacts` with both feet (rear on its forefoot and toes, `plantFootOnToeBreak`). Front-foot share free (least effort). Two-key rep for the split squat; isometric for the hold; waypoints for the stepping lunges, where a foot leaves the floor mid-rep. **Engine gap:** `WaypointSpec` has no per-waypoint contacts or required-contact windows, so a swinging foot either fails `required` or carries load in the air. Add `contacts`/`required` per waypoint (or a time window per contact). Loads 0.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Depth | "until you are able to tap the ground gently with the kneecap of your rear leg": `kneeFront_R` 0.2–1.5 cm above the floor at the bottom (the Smith split squat's check) | Catalog |
| Front thigh | "your front leg's thigh should be close to parallel to the ground": within ±12° of level | Catalog |
| Front foot flat | "the entirety (heel, inside of forefoot, and outside of forefoot) of your front foot in contact": front heel ≤ 1 cm up every frame | Catalog |
| Rear forefoot | "While the forefoot of your rear leg will stay in contact": rear ball on the floor every frame (except the stepping swing) | Catalog |
| Trunk upright | "Keep your torso in an upright position": lean ≤ 12° (all but glute-dominant) | Catalog |
| Trunk inclined (glute-dominant) | "start hinging at your front leg's hip to incline your torso forward while keeping your lower back near a neutral position": lean 25–45° at the bottom, `lumbar.flex` within ±8 of the top | Catalog; Farrokhi 2008 |
| Hips level | "the top of your hip bones level": pelvis roll within ±5° | Catalog |
| Knees over feet | "Keep your knees aligned with your feet": within 4 cm (X) | Catalog |
| Hold (lunge hold) | "until your rear leg's kneecap is just barely above the ground ... remain completely stationary": kneecap 1–3 cm up, held | Catalog |
| Step straight | "Strive to step ... in a straight line": feet stay at x ±0.08–0.14 | Catalog |
| Rear knee tap | "gently tapping it will not cause the scale to read more than about two pounds (one kilogram)": no impact; the kneecap stops above the floor | Catalog |

**Muscles.** Catalog: glutes, quads, adductors (adductor magnus) primary for all six. Measured: the split squat's rear knee carries more moment than the front (1.71 vs 1.14 N·m/kg) and the front hip more than the rear (Schellenberg 2015); the forward lunge loads the hip extensors more than the reverse lunge, the reverse lunge loads the knee least (Comfort 2015); a forward trunk lean raises gluteus maximus and hamstring work (Farrokhi 2008).

**Clipping and realism risks.** The rear knee into the floor (a tap, not a sink); the front thigh into the belly is not a risk upright, but in the glute-dominant lean the trunk folds toward the front thigh (keep 3+ cm); the clasped hands against the chest; the swinging foot clipping the standing ankle when stepping through (walking lunge) — swing it 0.10 m wide of the stance foot.

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `bodyweight-split-squat` | Base, two keys, feet fixed | 0 total | base | Left leg in front; switch sides between sets | — |
| `bodyweight-lunge-hold` | Isometric at the bottom, rear kneecap 1–3 cm up | 0 total | hold | Left in front | — |
| `bodyweight-reverse-lunge` | Waypoints: (0) stand, feet together x ±0.10 z 0; (1) right foot lifts and steps back, its ball landing 0.75–0.85 m behind the left heel; (2) bottom; (3) up and step forward to (0); then the same with the left leg stepping back | 0 total | 0.6 s step, 1.2 s down, 1.2 s up with step | Alternates sides (catalog "Repeat ... with your opposite side") | Catalog files it under "Squat" too |
| `bodyweight-glute-dominant-reverse-lunge` | As the reverse lunge, a slightly longer step (0.85–0.95 m) and a forward trunk lean of 25–45° at the bottom; front `hip.flex` 110–125 | 0 total | as reverse lunge | Alternates | — |
| `bodyweight-forward-lunge` | Waypoints: (0) stand; (1) left foot steps forward, heel landing 0.80–0.90 m ahead of the right toe, rear heel lifting; (2) bottom; (3) push back to (0); then the right foot | 0 total | 0.6 s step, 1.2 s down, 1.2 s push back | Alternates | — |
| `bodyweight-walking-lunge` | Locomotion: the forward lunge without returning — the rear foot steps through to become the new front foot. See "Not feasible" | 0 total | 1.2 s down, 1.4 s up-and-step-through | Alternates | — |

### Family: Frontal-plane lunges (2 exercises; nearest: none)

**Movement.** Wide stance, the weight shifted onto one leg that squats while the other stays straight. Arms held out in front parallel to the floor (both catalog entries; `shoulder.elev` 85–95, `shoulder.plane` 90, `elbow.flex` 0–10) as a counterbalance.
- Cossack: feet fixed at "further apart than one and a half times your shoulder width": heels x ±0.38 (0.76 m apart, unsourced within the catalog's range), toes out 20–30°. Centre: both knees straight, trunk upright. Left bottom: `knee_L.flex` 120–140, `hip_L.flex` 100–120, `hip_L.abd` 30–40, `ankle_L.dorsi` 25–35 (heel down), knee over the middle of the foot; right leg straight (`knee_R.flex` 0–5), right sole flat (or heel down, toes up: catalog allows both; flat is simpler); trunk leaning 20–35° forward; the pelvis about 0.30–0.40 m lower and 0.25–0.30 m to the left.
- Lateral lunge: start feet hip width (x ±0.10), toes forward. Step left out to the same wide stance (ankles about 0.75 m apart, toes forward), sit back on the left: `knee_L.flex` 90–105 (thigh near parallel), `hip_L.flex` 90–110, `ankle_L.dorsi` 15–25; right knee straight, both soles flat; push back to feet together.

**Engine notes.** `standing`, `mirrored` off, both soles planted. Both alternate sides: Cossack is a 4-waypoint cycle (centre → left → centre → right), feet fixed; lateral lunge steps (waypoints with the stepping foot lifting: the per-waypoint contact gap above). Loads 0.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Stance | "further apart than one and a half times your shoulder width": ankles ≥ 0.60 m apart | Catalog |
| Knee over the foot | "drive your bending knee out toward that side's foot until your knee is stacked over the middle of your foot": knee within 4 cm (X) of the mid-foot | Catalog |
| Other knee straight | "while keeping your other knee straight": ≤ 8° | Catalog |
| Working sole flat | "keep the sole of the foot to which you shifted your weight fully in contact": `checkFeetPlanted` on the working foot | Catalog |
| Depth (lateral lunge) | "descend until the stepping leg's thigh is close to being parallel": within ±15° of level | Catalog |
| Back neutral, chest up | `checkFlatBack`; trunk lean 15–40° | Catalog |
| Arms | "keep your arms outstretched parallel to the ground": 80–100° every frame | Catalog |
| Finish centred (Cossack) | "torso is upright, symmetrically situated between your feet": pelvis x within ±3 cm of the middle at the centre waypoint | Catalog |

**Muscles.** Catalog: glutes, quads, adductors primary (Cossack adds the adductor stretch on the straight leg). DiStefano 2009 measured the sideways lunge among the glute exercises (gluteus maximus below the single-limb squat).

**Clipping and realism risks.** The working thigh against the belly at deep hip flexion with abduction (fine when the knee goes out); the straight leg's inner thigh over-stretches at `hip.abd` near 45° (limit) on the Cossack; the arms are clear.

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `bodyweight-cossack-squat` | Fixed wide stance, side to side | 0 total | 2.0 s down each side, 1.5 s up, cycle | Alternates (asymmetrical) | Optional pause at the bottom |
| `bodyweight-lateral-lunge` | Steps out and back | 0 total | 0.6 s step + 1.4 s down, 1.5 s up + step back | Alternates | Catalog says "approximately width apart" (missing word): read as hip width |

### Family: Single-leg squats (5 exercises; nearest: none for the pose; the split squat's rear-knee tap check)

**Movement.** All on the left foot, full sole flat, knee over the second–third toe, hips level, trunk inclining from the hip as the squat deepens.

- Skater squats (bodyweight, counterbalanced, assisted): right knee bent past 90° (`knee_R.flex` 100–120), right thigh pointing down (`hip_R.flex` 0–15), the foot behind. Squat until the right kneecap taps the floor 0.10–0.20 m behind the left heel. Bottom: `hip_L.flex` 85–105, `knee_L.flex` 100–115, `ankle_L.dorsi` 25–35, trunk 30–45° forward, `root.y` about 0.50–0.55. Top: upright, `knee_L.flex` 0–5.
- Shrimp squat: as the skater, but the right hand holds the right foot against the buttock (`knee_R.flex` 140–150, at the joint's 150° limit) and the left arm is held forward level. Bottom: trunk 35–50° forward, the right knee taps the floor.
- Assisted pistol: the right leg held forward with the thigh level ("lifting that thigh up until it is parallel ... with your knee as straight as your hamstring flexibility permits"): `hip_R.flex` 85–95, `knee_R.flex` 0–25. Descend to full depth: `knee_L.flex` 130–145, `hip_L.flex` 110–125, `ankle_L.dorsi` 30–40 (heel down), trunk 30–50° forward, some lumbar flexion allowed ("The vast majority of people can only move through a full range of motion ... if they let their backs round"). The right heel stays 3+ cm off the floor.

Arms: skater: both arms forward level. Counterbalanced: a plate held out at shoulder height in both hands, elbows straight. Assisted skater: both hands on a locked Smith bar (overhand); the shoulders rise from about 70° at the top to 110–130° at the bottom. Assisted pistol: both hands on the top of an upright bench backrest in front (photo).

**Engine notes.** `standing` with the left foot only (`support.contacts: [footContact("L")]`) and the right knee touching at the bottom (a contact that fades). Assisted: a `hold` contact (Smith bar) or `rest` palms (bench top); balance solves how much the arms carry ("adjust how much assistance you use"); an assisted rep should keep the arms' share low (balance aid, ≤ 15% of bodyweight, unsourced). Shrimp: **engine gap** — the right hand holds the right foot: a grasp on a body part does not exist. Pin `grip_R` near `instep_R`/`toesTop_R` with a goal and give the hand a `"relaxed"` grip, or add a body-part grasp. Counterbalanced: plate rim grasps (Equipment). Loads: counterbalanced plate at the grips; others 0. Two-key reps.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Knee tap (skater, shrimp) | "until you can gently tap the ground with your free leg's knee": `kneeFront_R` 0.2–1.5 cm above the floor at the bottom | Catalog |
| Free foot (skater) | "bend your knee enough that your foot will not contact the ground before your knee": right toes ≥ 3 cm up at the bottom | Catalog |
| Free leg (pistol) | "keep this leg close to parallel to the ground without letting its foot touch": right thigh within ±15° of level, heel ≥ 3 cm up | Catalog |
| Depth (pistol) | "descending until your knee is fully bent with your hamstrings contacting your calves" (maximum); left knee ≥ 120° | Catalog; SLS variants (82–88° is a shallow single-leg squat) |
| Foot flat | "Keep the entirety ... of your working leg's foot firmly in contact": `checkFeetPlanted` (left) | Catalog |
| Knee tracking | "knee track straight forward in line with your second and third toes": within 4 cm (X) | Catalog |
| Hips level | "keep the tops of your hip bones level": pelvis roll within ±5° | Catalog |
| Trunk | "your torso should naturally transition to a somewhat inclined position ... back near a neutral position": lean 20–50°, `lumbar.flex` change ≤ 10° (pistol ≤ 20°) | Catalog |
| Arms level (skater, counterbalanced, shrimp's free arm) | "Keep your arms parallel to the ground throughout": 80–100° every frame | Catalog |
| Assistance (assisted) | "Aim to use your hands merely for balance assistance": hand force ≤ 15% bodyweight (unsourced threshold) | Catalog |

**Muscles.** Catalog: glutes, quads, adductors primary; abductors secondary (gluteus medius statically). Measured: the single-limb squat gives the highest gluteus maximus (59% MVIC) and high gluteus medius among rehab exercises (DiStefano 2009).

**Clipping and realism risks.** Skater/shrimp: the free shin and foot behind pass close to the working calf and heel (keep the free knee 0.10+ m behind and the foot 0.05 m to the right); the free knee taps, never sinks. Shrimp: the right hand on the right foot behind the buttock, the forearm against the glute. Pistol: the free heel scraping the floor at depth, the belly onto the working thigh (hip 120°+), the hands on the bench top as the body sinks (arms rise above the head if the bench is tall: lower or tilt the backrest). Assisted skater: the Smith bar must sit above the knee's path.

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `bodyweight-skater-squat` | Arms forward level | 0 total | base | Left works; right knee bent behind | — |
| `counterbalanced-skater-squat` | A 5 kg plate (r 0.115) held at 3 and 9 o'clock, straight arms at shoulder height | 5 total | base | Left works | Catalog allows plate, kettlebell, dumbbell or medicine ball; photo shows a plate |
| `assisted-skater-squat` | Both hands on a locked Smith bar at 1.25 m, the lifter 0.20–0.30 m behind it | 0 total | base | Left works | Catalog lists straps, a rack bar, a Smith bar, a door frame; photo: Smith bar |
| `assisted-pistol-squat` | Free leg forward level; both hands on an upright bench backrest's top, the bench 0.40 m in front | 0 total | 2.0 s down, 1.5 s up | Left works | Photo: adjustable bench; catalog: rack posts, rings, straps |
| `shrimp-squat` | Right hand holds the right foot at the buttock; left arm forward level | 0 total | base | Left works; right foot held | Needs a body-part grasp (engine gap) |

### Family: Knee-dominant lean-backs (2 exercises; nearest: none)

**Movement.** Hips locked straight (thighs and trunk in one line), the body pivots backward about the knees.
- `reverse-nordic-curl`: kneeling, knees x ±0.10, shins and insteps on the floor (`ankle.dorsi` −40 to −45: "the same position ... at the top of a calf raise"), arms crossed on the chest (photo; catalog: by the sides, crossed, or overhead). Start: upright (`root.pitch` 0, `hip.flex` 0, `knee.flex` 85–95). End: leaned back as one unit: `root.pitch` −30 to −45, `hip.flex` −5 to +5, `knee.flex` 120–135, `lumbar.flex` within ±5. The catalog's maximum is the upper back on the floor; 30–45° is a trained lifter's working range (unsourced).
- `sissy-squat`: standing, feet hip width (x ±0.10), holding the band (photo) at chest height in both hands. Rise onto the balls of the feet as the knees drive forward and the trunk leans back, hips straight. Bottom: `knee.flex` 110–130 (catalog maximum about 150, hamstrings on calves), `ankle.dorsi` 25–40 with the heels 5–10 cm up, `hip.flex` −5 to +5, `root.pitch` −25 to −40, knees 0.30–0.40 m ahead of the toes, `root.y` falling about 0.40–0.50 m. Top: standing, heels down.

**Engine notes.** Reverse Nordic: `planted` with knee (`kneeFront`), shin (`shinFront`) and instep (`instep`) contacts, normal +Y, all fixed. Sissy: `standing` with `support.contacts` on the balls of both feet (heels lift) and the band as a load toward its anchor (a `pulley` at the rack anchor, light). The arms "merely for balance assistance". Two-key reps, slow lowering. Loads 0.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Hips locked | "you should be able to draw a straight line from your thigh through your hip to your torso" / "from your knee through your hip to your shoulder": hip within ±8° of 0 every frame | Catalog |
| No arch | "avoid letting your lower back excessively arch": `lumbar.flex` ≥ −8° | Catalog |
| Knees only (reverse Nordic) | "The motion should exclusively come from your knees": hip and lumbar change ≤ 5° | Catalog |
| Heels up (sissy) | "bear your weight through the balls of your feet while allowing your heels to lift": heels ≥ 3 cm up at the bottom | Catalog |
| Knees forward, stacked at the top (sissy) | "Your knees should track backward until they finish vertically stacked under your hips": knee within 4 cm (Z) of the hip at the top | Catalog |
| Depth | Reverse Nordic: knee ≥ 115° at the bottom (unsourced); sissy: ≥ 100° (unsourced) | Catalog: "through the range of motion that your strength and mobility permit" |
| Slow descent (sissy) | "using a fairly slow tempo is generally recommended": lowering ≥ 2.5 s | Catalog |

**Muscles.** Catalog: quads (all four, including rectus femoris, which is stretched across both joints) primary. The knee extension moment grows as the trunk leans back and falls if the hips flex ([Reverse Nordic]). Expect quads leading, glutes quietly bracing, abdominals holding the line.

**Clipping and realism risks.** Reverse Nordic: the heels under the buttocks at depth (the buttocks come within 10–15 cm of the heels at 135°); the shins and insteps sink into the floor (they carry the load: a 1 cm band). Sissy: the calves and the backs of the thighs close in at 130°+; the band crosses in front of the face if the anchor is high.

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `reverse-nordic-curl` | Kneeling lean-back, arms crossed | 0 total | 2.5 s down, 1.5 s up | — | Catalog: arms anywhere; photo: crossed |
| `sissy-squat` | Standing, band held at chest height | 0 total | 3.0 s down, 1.5 s up | — | Catalog lists many holds; photo: band on a rack |

### Family: Single-leg hinge (1 exercise; nearest: `dumbbell-romanian-deadlift.ts`)

**Movement.** Stand on the left foot (hip width setup), arms hanging. Hinge at the left hip, the left knee softly bent (10–25°, shin about vertical), the right leg swinging back in line with the trunk ("see-saw"), until the trunk is near level or the hamstrings stop it. Bottom: `hip_L.flex` 80–95, `knee_L.flex` 10–25, trunk 70–85° forward, right leg `hip_R.flex` 0 to +10 (in line with the trunk), `knee_R.flex` 0–15, right foot 0.70–0.90 m up; arms hanging straight down (`shoulder.elev` 80–95 relative to the trunk). Pelvis level (no opening of the free hip: pelvis roll and yaw within ±5°). Neck neutral.

**Engine notes.** `standing` on the left foot, `mirrored` off, `effort: true`, the hinge's checks from `docs/form/hinges.md` (soft knees, hip hinge, shin vertical). Two-key rep. Load 0. A hand on a support is optional (catalog); leave it out.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Hinge | "begin hinging at the hip ... sitting your buttocks back": hip moves ≥ 60° and more than twice the knee | Catalog; hinges.md |
| Soft knee | "you should not keep your knee fully straightened ... appropriately mild degree of knee bend": 8–25° | Catalog; Lee 2018 (RDL 15° taught) |
| Shin vertical | "your shin should remain in a fairly vertical position": within ±10° | Catalog |
| Hips level | "keep the tops of your hip bones level": pelvis roll within ±5° | Catalog |
| Arms down | "Keep your arms directed down toward the ground": within 15° of vertical | Catalog |
| Back neutral | `checkFlatBack`, `checkNeutralNeck` | Catalog |
| Sole planted | "working leg's sole fully in contact": `checkFeetPlanted` (left) | Catalog |

**Muscles.** Catalog lists only stretched muscles: gluteus maximus, hamstrings, adductor magnus. Measured: single-limb deadlift gluteus maximus 59% MVIC (DiStefano 2009).

**Clipping and realism risks.** The hanging hands brush the standing shin at the bottom (keep 5+ cm in front); the free foot stays behind, not out to the side.

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `single-leg-bodyweight-romanian-deadlift` | Base | 0 total | 2.0 s down, 1.5 s up, 0.4 s top | Left stance; right leg swings back | No photos; catalog only |

### Family: Wall slide (1 exercise; nearest: none — needs `wall-panel`)

**Movement.** Heels, buttocks, upper back and back of the head on the wall. Arms in a "W": upper arms out to the sides, elbows bent about 90°, the backs of the forearms turned toward the wall (shoulder external rotation). Slide the arms up the wall into a "Y", the elbows extending naturally, then back down.

| Key | Arm |
|---|---|
| Bottom (start) | `shoulder.elev` 35–50 ("elbows positioned fairly close to your sides"), `shoulder.plane` −5 to +5 (in the wall's plane), `shoulder.twist` −70 to −90 (external), `elbow.flex` 90–110, `clavicle.elev` 0–5 |
| Top (end) | `shoulder.elev` 140–160 (Hardwick measured to 140°; catalog: lower than overhead "most likely"), `shoulder.plane` 0–15, `shoulder.twist` −60 to −80, `elbow.flex` 30–60, `clavicle.elev` 10–20 |

Body: `POSTURE_HINTS.standing` with the heels 0.03–0.08 m from the wall, `root.pitch` 0, `neck.flex` 0 (occiput on the wall). The setup's 90/90 at 90° elevation is a pass-through point.

**Engine notes.** `standing`, contacts on the wall: `sacrum`, `upperBack`, `occiput`, and the elbows and backs of the forearms/wrists (`elbowTip_L/R`; **no back-of-forearm or back-of-wrist anchor** — add `forearmBack_L/R`). Two-key rep. Load 0.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Body on the wall | "Keep all of these body regions in contact with the wall throughout": `occiput`, `upperBack`, `sacrum`, heels within 2 cm of the wall every frame | Catalog |
| Elbows on the wall | "the backs of your elbows should be in contact with the wall or very close": `elbowTip` within 3 cm every frame | Catalog |
| Forearms toward the wall | "position the backs of your forearms and wrists as close to contacting the wall as you can": shoulder external rotation ≥ 60° | Catalog |
| Range | "Slide your arms up the wall through your available shoulder range": elevation rises ≥ 90° bottom to top | Catalog; Hardwick 2006 |
| Bottom | "until your elbows are positioned fairly close to your sides": elevation ≤ 50° at the bottom | Catalog |

**Muscles.** Catalog: upper back (infraspinatus, teres minor, trapezius) primary; rear delts, upper traps, serratus secondary. Measured: serratus anterior rises with elevation from 90° to 140°, like scaption; upper trapezius higher than scaption at 120° (Hardwick 2006). Expect external rotators and lower/middle trapezius working, upper trapezius rising near the top.

**Clipping and realism risks.** The forearms and hands slide on the wall (a 1–3 cm band, not into it); at full external rotation the hands pass the ears (keep 5+ cm); the shoulder's external rotation near the engine's −100° limit only if the plane goes behind the trunk.

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `scapular-wall-slide` | Base | 0 total | base | — | — |

### Family: Medicine ball slams (2 exercises; nearest: none)

**Movement.** Ball in both hands in front of the thighs, palms on its sides, fingers spread, feet near shoulder width (x ±0.18). Sweep the ball overhead with mildly bent elbows (a front raise that ends overhead), heels optionally up; then explosively slam it down while hinging the hips and bending the knees, arms sweeping down (shoulder extension) to finish "ready to jump", elbows straight, arms following through behind the trunk. Let the ball stop, squat to pick it up.

| Waypoint | Values (all unsourced except where the catalog sets them) |
|---|---|
| (0) Hold | Standing, ball centre 0.15 m in front of the thighs at 0.80 m, `shoulder.elev` 15–25, `elbow.flex` 10–20 |
| (1) Overhead | `shoulder.elev` 165–175 ("biceps close to your ears"), `elbow.flex` 10–20 ("mildly bent"), `lumbar.flex` ≥ −10 (no rib flare), heels up 0–5 cm (optional), ball centre about 0.35 m above `headTop` |
| (2) Slam finish | `hip.flex` 70–90, `knee.flex` 50–70, `ankle.dorsi` 15–25, trunk 45–65° forward, `shoulder.elev` 0–20 behind the trunk (follow-through), `elbow.flex` 0–5. The ball, released at about knee height, hits the floor 0.30–0.50 m in front of the toes |
| (3) Pick up | Squat or hinge to the ball on the floor: `hip.flex` 90–110, `knee.flex` 90–120, both hands on the ball's sides |

Step-into: at (1) the right knee also marches up (`hip_R.flex` 80–95, `knee_R.flex` 90); at (2) the right foot has stepped down 0.25–0.40 m ahead into a staggered stance ("Finish ... with your feet in a staggered stance"); alternate the stepping leg each rep.

**Engine notes.** Waypoints (cycle). `standing`. **Engine gaps:** (a) no `"ball"` grasp (two palms on a sphere); (b) the ball leaves the hands mid-rep and flies to the floor, but a grasp is checked every frame and props are either carried or static; (c) the slam is ballistic (accelerations far past the 1 Hz low-pass), so the muscle numbers mean little. Recommended depiction: keep the ball in the hands through (2), with the ball touching the floor at the end of the slam (ball bottom 0–2 cm above y 0, 0.30 m in front of the toes), drop the follow-through behind the trunk, and pick it up from there in (3). Load: the ball at the grips, 8 kg. Tempo: 0.7 s up, 0.4 s slam, 0.5 s pause, 1.2 s pick up.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Overhead | "Quickly lift the ball up until it is directly overhead with mildly bent elbows": elevation ≥ 160°, elbows 5–25° at (1) | Catalog |
| No arch | "avoid arching your lower back excessively": `lumbar.flex` ≥ −10° at (1) | Catalog |
| Hinge and knees | "sitting your buttocks back as you hinge at your hips and bend your knees ... look like you are ready to jump up": hip ≥ 60°, knee ≥ 40° at (2) | Catalog |
| Elbows straight at the finish | "Finish the slam with your elbows fully straightened": ≤ 10° at (2) | Catalog |
| Chest up | "avoid collapsing your chest or rounding your shoulders forward": `thoracic.flex` ≤ 15° at (2) | Catalog |
| Pick up with the legs | "Use your lower body to pick up the ball in a squat or hip hinge movement rather than excessively rounding": `lumbar.flex` ≤ 20° at (3) | Catalog |
| Staggered finish (step-into) | "your feet in a staggered stance": stepping foot 0.20–0.45 m ahead at (2) | Catalog |

**Muscles.** Catalog: latissimus dorsi, teres major, rear delts (shoulder extension) primary; hip and trunk flexion secondary. No EMG study of the slam found.

**Clipping and realism risks.** The ball overhead passes over the head (keep 10+ cm from `headTop`); on the way down the ball passes between the knees' line and the face — the arms sweep in front of the face (keep the ball 15+ cm ahead of the face); the ball on the floor must sit in front of the toes, not on them.

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `overhead-medicine-ball-slam` | Base | 8 total | see above | — | Ballistic; ball release not supported |
| `step-into-overhead-medicine-ball-slam` | Knee march at (1), step into a stagger at (2), alternate legs | 8 total | see above | Alternates the stepping leg | Same |

### Family: Burpee (1 exercise; nearest: `push-up.ts` + `bodyweight-squat`)

**Movement** (no catalog text; NASM squat-thrust burpee, CrossFit standard): (0) stand; (1) squat and place the palms on the floor just outside the feet (`hip.flex` 110–125, `knee.flex` 120–140, palms x ±0.22, 0.30 m ahead of the toes); (2) jump the feet back to a tall plank (the push-up's top pose); (3) lower the chest to the floor (the push-up's bottom); (4) push back to the plank; (5) jump the feet back to the squat (1); (6) stand and jump with the hands overhead (`shoulder.elev` 170, a clap above the head; on the toes as the jump's take-off).

**Engine notes.** Waypoints (cycle, 7). Contacts change: feet only (0, 6) → feet and palms (1–5); the jumps are airborne. Same per-waypoint contact gap as the stepping lunges, plus no flight phase. See "Not feasible". Load 0.

**Form points** (from [Burpee] sources; no catalog cues): chest touches the floor in (3); a straight body line in (2) and (4) (hip ≤ 5 cm off the shoulder–ankle line); full hip and knee extension at (6); arms overhead at (6), elevation ≥ 160°.

**Muscles.** Catalog: chest primary; triceps, front delts, serratus secondary; knee and hip extension secondary.

**Clipping and realism risks.** The knees into the chest/arms in the squat (1, 5); the feet passing between the hands when jumping in.

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `burpee` | Base | 0 total | ~0.4–0.6 s per waypoint, ~3.5 s a cycle | — | No catalog instructions; whether the push-up is included varies by source (Wikipedia: the original four-count has none). Include it: the catalog's primary muscle is the chest |

### Family: Stomach vacuum (1 exercise; nearest: none)

**Movement.** Stand upright, feet hip width, arms anywhere. Exhale fully, draw the navel toward the spine, hold 10–15 s. No joint moves.

**Engine notes.** Nothing to animate in the skeleton: the only change is the belly's surface drawing in 3–6 cm, and the figure has no abdominal wall shape key. The transversus abdominis isn't in the muscle model. A static standing pose (`isometric: true`) would pass QA but show nothing.

**Form points.** "fully exhale"; "suck your belly button in toward your spine"; "Statically hold ... (e.g., 10-15 seconds)" (catalog). None measurable on the skeleton.

**Muscles.** Catalog: transversus abdominis (intra-abdominal compression), not modelled.

**Clipping and realism risks.** None.

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `stomach-vacuum` | — | 0 total | hold | — | Recommend leaving out (see below) |

### Family: Wrist radial deviation (1 exercise; nearest: `_bench.ts` for the seat)

**Movement.** Seated on a flat bench (thighs level, feet flat, x ±0.15), elbows bent about 80–100° with the forearms resting along the thighs, the wrists 5–10 cm past the knees, palms facing each other (`forearm.pron` 0: "index fingers' knuckles ... vertically stacked above your little fingers' knuckles"). Each hand holds a dumbbell by one end (the little finger against the lower head), so the other head sits up in front of the thumb. Start: the weight tilts the hands down, `wrist.dev` −20 to −25 (ulnar: "angle your knuckles at least mildly downward"). End: `wrist.dev` +5 to +15 (radial: "Tilt your hands up toward the thumb-side ... through the full range of motion in which your weight provides resistance"; an off-centre dumbbell stops resisting near neutral). Elbows and forearms stay on the thighs.

**Engine notes.** `seated` on the bench; the forearms rest on the thighs, so add `rest` contacts `forearmMid_L/R` on the thighs (normal up). Grasps: `graspProp` on the dumbbell's handle with an `at` offset of about −0.03 m (toward the lower head), neutral grip. Two-key rep. Load: the dumbbell at the grips, `perSide`. **Catalog conflicts:** the resistance option says "Bodyweight only" though every instruction loads an implement, and it lists no primary muscles or joint actions. Use the dumbbell setup (the second "Setting up", which the catalog mislabels "asymmetrically weighted").

**Form points.**

| Point | Form | Source |
|---|---|---|
| Forearms supported | "keep the rest of your body stationary ... keeping your forearms and elbows resting on your thighs": `forearmMid` within 2 cm of the thigh every frame | Catalog |
| Palms in | "palms facing in toward each other": forearm rotation within ±15° of neutral | Catalog |
| Wrist only | elbow and shoulder change ≤ 3° | Catalog |
| Range | wrist deviation moves ≥ 25° from bottom to top | Catalog ("through a range of motion comfortable to your wrists") |

**Muscles.** None in the catalog's fields; its description names extensor carpi radialis longus and brevis, flexor carpi radialis, extensor pollicis brevis, abductor pollicis longus: the engine's "forearms" group.

**Clipping and realism risks.** The dumbbell's lower head against the thigh or knee (the hand sits 5–10 cm past the knee to clear it); the upper head toward the face when radially deviated (no risk at 15°).

**Variants.**

| slug | Differs | Load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| `arm-supported-weighted-wrist-radial-deviation` | Base, both hands | 10 perSide (unsourced) | base | — | Catalog "Bodyweight only" vs dumbbells; no muscles listed |

## Not feasible as a two-pose rep

| slug | Why | Recommended depiction |
|---|---|---|
| `bodyweight-walking-lunge` | Locomotion: the body travels forward about 0.8 m a step, and the stepping foot is airborne | Lunge in place as a 4-waypoint cycle: (0) bottom, left in front; (1) rise to stand on the left, right foot swinging through 0.10 m wide; (2) right foot lands 0.80–0.90 m ahead; (3) bottom, right in front. Then re-centre the root each cycle (the loop resets the travel). Needs per-waypoint contacts |
| `bodyweight-forward-lunge`, `bodyweight-reverse-lunge`, `bodyweight-glute-dominant-reverse-lunge`, `bodyweight-lateral-lunge` | A foot leaves the floor mid-rep, then alternates | Waypoints as listed in each family's variants table. Until `WaypointSpec` supports per-waypoint contacts, fall back to the split-squat two-key rep (forward, reverse, glute-dominant: from the stagger) or a Cossack-style fixed wide stance (lateral lunge), and note the fallback in the spec |
| `bodyweight-cossack-squat` | Alternates sides | 4-waypoint cycle (centre → left → centre → right), feet fixed: buildable once waypoints ship |
| `bodyweight-marching-glute-bridge` | Alternating knee lifts on top of a held bridge | 4-waypoint cycle: (0) bridge top; (1) left knee up (hip 90, knee 90); (2) bridge top; (3) right knee up. Contacts: the lifted foot drops out (per-waypoint contacts) |
| `prone-blackburn` | A sequence of positions (T, then rotating thumbs, then Y, then sweeping down) | 4-waypoint cycle: T (90°, thumbs up) → Y (120–135°) → sweep down to the sides (hands by the hips, palms up) → T. Each position 1–2 s, no hold |
| `plate-lu-raise` | Lateral raise that continues to overhead with a rotation | 3-waypoint pingpong: sides → shoulder height (90°, palms down) → overhead (170°, palms in). Two keys loses the overhead finish |
| `plate-halo` | Circular path around the head | 4-waypoint cycle around the head: front of the face → right ear → behind the head (neck height) → left ear; alternate direction each set |
| `hand-release-push-up` | The hands leave the floor at the bottom | 3 waypoints: top → chest on the floor → hands lift 3–5 cm (shoulder.elev rises, palms drop out of the contacts) → top. Needs per-waypoint contacts; fallback: the pause push-up with a 0.6 s bottom pause |
| `plyometric-push-up` | Ballistic, airborne | Show the push-up at full speed with the hands leaving the floor by 5–10 cm at the top (needs a flight phase). Fallback: a fast concentric (0.4 s) and a 2 s lowering with no flight. Recommend leaving out until airborne phases exist |
| `overhead-medicine-ball-slam`, `step-into-overhead-medicine-ball-slam` | Ballistic, the ball is thrown | 4 waypoints (hold → overhead → slam finish with the ball held on the floor → pick up), the ball never leaving the hands; see the family. The step-into variant also steps (per-waypoint contacts) |
| `burpee` | Multi-stage, airborne, contacts change | 7-waypoint cycle in the family. Needs per-waypoint contacts and a flight phase; fallback: replace the jumps with steps (step each foot back, step them in, stand with a calf raise and arms overhead). Recommend shipping the step-back version |
| `stomach-vacuum` | No visible joint motion; the muscle (transversus abdominis) isn't modelled | Recommend leaving out. If it must exist: a static standing hold that only moves the breath (thoracic.ext 2–3°) with a caption |
| `single-leg-center-pendulum-reverse-hyperextension` | The pendulum swings past vertical behind the pad; the leg drives a lever | Two keys (legs hanging, legs level) with the lever angle as an extra driven by the foot strap's position; needs a lever coupled to a leg contact |
| `bodyweight-wall-sit`, `single-leg-wall-sit`, `bodyweight-lunge-hold`, `dual-plate-pinch`, `single-arm-single-plate-pinch` | Isometric holds, not reps | `isometric: true` at the hold pose (buildable). The pinches need plate handles and a pinch grip; the wall sits need the wall-panel |

## Coverage check

| # | slug | Family |
|---|---|---|
| 1 | `close-grip-medicine-ball-push-up` | Push-ups |
| 2 | `close-grip-push-up` | Push-ups |
| 3 | `deficit-push-up` | Push-ups |
| 4 | `diamond-push-up` | Push-ups |
| 5 | `hand-release-push-up` | Push-ups |
| 6 | `kneeling-close-grip-push-up` | Push-ups |
| 7 | `kneeling-push-up` | Push-ups |
| 8 | `kneeling-wide-grip-push-up` | Push-ups |
| 9 | `knuckle-push-up` | Push-ups |
| 10 | `pause-push-up` | Push-ups |
| 11 | `plyometric-push-up` | Push-ups |
| 12 | `single-arm-push-up` | Push-ups |
| 13 | `weighted-push-up` | Push-ups |
| 14 | `wide-grip-push-up` | Push-ups |
| 15 | `handstand-push-up` | Inverted presses |
| 16 | `pike-push-up` | Inverted presses |
| 17 | `bodyweight-frog-pump` | Supine floor bridges |
| 18 | `bodyweight-glute-bridge` | Supine floor bridges |
| 19 | `bodyweight-marching-glute-bridge` | Supine floor bridges |
| 20 | `single-leg-bodyweight-glute-bridge` | Supine floor bridges |
| 21 | `hamstring-bridge` | Supine floor bridges |
| 22 | `single-leg-hamstring-bridge` | Supine floor bridges |
| 23 | `single-leg-stability-ball-leg-curl` | Stability ball leg curls |
| 24 | `stability-ball-leg-curl` | Stability ball leg curls |
| 25 | `bodyweight-donkey-kick` | Floor hip isolation |
| 26 | `side-lying-bodyweight-clamshell` | Floor hip isolation |
| 27 | `single-leg-center-pendulum-reverse-hyperextension` | Reverse hyperextensions |
| 28 | `single-leg-side-plate-loaded-reverse-hyperextension` | Reverse hyperextensions |
| 29 | `prone-i-raise` | Prone shoulder raises |
| 30 | `prone-blackburn` | Prone shoulder raises |
| 31 | `prone-t-raise` | Prone shoulder raises |
| 32 | `prone-y-raise` | Prone shoulder raises |
| 33 | `plate-front-raise` | Standing plate raises |
| 34 | `plate-overhead-raise` | Standing plate raises |
| 35 | `plate-lu-raise` | Standing plate raises |
| 36 | `plate-halo` | Standing plate raises |
| 37 | `dual-plate-pinch` | Plates at the sides |
| 38 | `single-arm-single-plate-pinch` | Plates at the sides |
| 39 | `plate-shrug` | Plates at the sides |
| 40 | `standing-on-ground-bodyweight-calf-raise` | Ankle raises |
| 41 | `standing-on-ground-single-leg-bodyweight-calf-raise` | Ankle raises |
| 42 | `standing-tib-raise` | Ankle raises |
| 43 | `bodyweight-wall-sit` | Wall squats and sits |
| 44 | `bodyweight-wall-squat` | Wall squats and sits |
| 45 | `single-leg-wall-sit` | Wall squats and sits |
| 46 | `single-leg-wall-squat` | Wall squats and sits |
| 47 | `bodyweight-squat` | Bodyweight squat |
| 48 | `bodyweight-forward-lunge` | Split-stance lunges |
| 49 | `bodyweight-glute-dominant-reverse-lunge` | Split-stance lunges |
| 50 | `bodyweight-lunge-hold` | Split-stance lunges |
| 51 | `bodyweight-split-squat` | Split-stance lunges |
| 52 | `bodyweight-walking-lunge` | Split-stance lunges |
| 53 | `bodyweight-reverse-lunge` | Split-stance lunges |
| 54 | `bodyweight-cossack-squat` | Frontal-plane lunges |
| 55 | `bodyweight-lateral-lunge` | Frontal-plane lunges |
| 56 | `counterbalanced-skater-squat` | Single-leg squats |
| 57 | `assisted-pistol-squat` | Single-leg squats |
| 58 | `assisted-skater-squat` | Single-leg squats |
| 59 | `bodyweight-skater-squat` | Single-leg squats |
| 60 | `shrimp-squat` | Single-leg squats |
| 61 | `reverse-nordic-curl` | Knee-dominant lean-backs |
| 62 | `sissy-squat` | Knee-dominant lean-backs |
| 63 | `single-leg-bodyweight-romanian-deadlift` | Single-leg hinge |
| 64 | `scapular-wall-slide` | Wall slide |
| 65 | `overhead-medicine-ball-slam` | Medicine ball slams |
| 66 | `step-into-overhead-medicine-ball-slam` | Medicine ball slams |
| 67 | `burpee` | Burpee |
| 68 | `stomach-vacuum` | Stomach vacuum |
| 69 | `arm-supported-weighted-wrist-radial-deviation` | Wrist radial deviation |

69 slugs listed, 22 families; every slug in the group file appears exactly once.
