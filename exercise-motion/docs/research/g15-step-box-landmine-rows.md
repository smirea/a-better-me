# Aerobic step, plyo box, landmine, T-bar row, plate-loaded row machine

The group has 58 exercises in 16 families. Each family can be one shared builder.

- **Step and box (29 exercises).** On the `aerobic-step` and `plyo-box`: calf and tibialis raises on a step edge, step-downs, step-ups, front-foot-elevated split squats, single-leg squats down to a target, and a deficit kettlebell deadlift. The machines exist. The hard parts are the fixed 0.15 m step, three multi-stage reps (step-up, accentuated eccentric calf raise, reverse lunge), and goblet holds the props can't grip yet.
- **Landmine (19 exercises).** Rows, hinges, squats, presses, rotations and the jammer. The `landmine` exists but no spec uses it. The engine still lacks the pieces a landmine rep needs: a handle on the barbell's sleeve and tip, plates on one sleeve only, a bar held between a ball-joint pivot and the hand, and a load from a lever about a ball joint. Three landmine attachments are missing too: a double-D row handle, a horizontal-handle row attachment and a Viking press handle. The jammer machine doesn't exist at all.
- **Plate-loaded rows (8 exercises).** On the built `t-bar-row` and `row-machine`, close to the two specs that exist. They need handles the GLBs lack (semi-neutral T-bar handles, longer overhand handles for wide grips) and two arms-straight Kelso shrugs.
- **Seal rows (2 exercises).** On an `adjustable-bench` raised on stacked `aerobic-step`s.

**Web tools.** I had web search, which returns result summaries, and no page fetcher. A number cited to a URL comes from the search summary of that source. Numbers marked **estimate** are my own, from the reference photos, the GLB dimensions in `src/machines/anchors.json` and the 1.78 m rig: thigh and shank about 0.43 m each, standing hip height 0.9475 m, shoulder to grip about 0.62 m. Treat them as starting hints, not measurements.

## Sources

- **[Catalog]** The app catalog, read through `bun exercise-motion/scripts/exercise-brief.ts --concise`, with its reference photos (`app-ios/Assets/ExerciseImages/<catalogId>_*.webp`; 27 of the 58 have photos). It defines every variant. Nine exercises have **no catalog instructions**: `single-leg-landmine-romanian-deadlift`, `landmine-anti-rotation`, `landmine-rotation`, `landmine-hack-squat`, `half-kneeling-single-arm-landmine-press`, `jammer-push-press`, `jammer-strict-press`, `landmine-push-press` and `landmine-viking-press`.
- **[Alfredson protocol]** Eccentric heel drops off a step, 3 × 15 with the knee straight and 3 × 15 with it bent, lowering "as far as possible", returning on the other leg. https://pmc.ncbi.nlm.nih.gov/articles/PMC6356409/table/nutrients-11-00076-t0A2 and https://pmc.ncbi.nlm.nih.gov/articles/PMC6429908 — the accentuated-eccentric calf raises are this exercise.
- **[Weinert-Aplin 2015]** Heel-drop motion capture, *J Sports Sci Med*. https://pmc.ncbi.nlm.nih.gov/articles/PMC4424477 — a bent knee gives a more dorsiflexed ankle at the bottom and lowers the peak plantarflexion moment. Relevant to the calf "jump", which starts with the knee bent.
- **[Hébert-Losier 2012]** Influence of knee flexion angle and age on triceps surae muscle activity during heel raises. *J Strength Cond Res*. https://pubmed.ncbi.nlm.nih.gov/22190157/ — straight knee for the gastrocnemius, bent for the soleus, though the differences are small (4–5%).
- **[Signorile 2002]** Selective recruitment of the triceps surae with changes in knee angle. *J Strength Cond Res* 16(3):433–439. https://pubmed.ncbi.nlm.nih.gov/12173959/ — medial gastrocnemius works most with the leg straight, soleus at 90° of knee flexion.
- **[Calf raise norms 2025]** and **[Kassiano 2023]**, as already cited in `docs/form/hinges.md`. About 39° of plantarflexion at the top, with the body rising about 8 cm on flat ground. Training the calf at long muscle lengths (heel below the step) grows the gastrocnemius more.
- **[Ugbolue 2021]** Electromyographic assessment of the lower leg muscles during concentric and eccentric phases of standing heel raise. *Healthcare*. https://doaj.org/article/3a459031033e4aa7b25b35240765b52c — six lower-leg muscles including the tibialis anterior. It is the nearest EMG study to the tib raise; I found none of the tib raise itself.
- **[Mahidol step]** Lower-extremity joint contributions during forward step-up, lateral step-up and forward step-down. https://repository.li.mahidol.ac.th/handle/123456789/30105 — 19 adults; step height set per subject so the working knee reaches 45°. EMG of glutes, vasti, hamstrings and gastrocnemius.
- **[Step-down GMed]** Step-down against forward lunge and side-step lunge. https://pmc.ncbi.nlm.nih.gov/articles/PMC3537460 — the step-down works the gluteus medius harder than either lunge.
- **[Gluteal step-up 2015]** https://pmc.ncbi.nlm.nih.gov/articles/PMC4275195 — gluteus maximus at about 29 ± 19% MVIC in the forward step-up and 31% in the lateral step-up, far below prone hip extension. From the search summary; I did not read the full text.
- **[Loaded step-up variations]** Electromyographical analysis of lower extremity muscle activation during variations of the loaded step up exercise. *ISBS Proceedings*. https://ojs.ub.uni-konstanz.de/cpa/article/view/4475 — 15 trained women at 6RM on a 45.7 cm box, four variations including the lateral step-up.
- **[Marquette step-up]** https://epublications.marquette.edu/exsci_fac/52 — box height set so the knee is at 90° with the foot on the box; reports vastus lateralis and gluteus maximus for step-ups and single-leg squats.
- **[SLS nonstance 2021]** Hip-muscle EMG in single-leg squats with three positions of the free leg, including straight out in front (pistol-like). *J Athl Train* 57(2). https://pmc.ncbi.nlm.nih.gov/articles/PMC8876880 — free-leg position changes gluteus maximus work, mainly on the way down.
- **[SLS kinematics]** https://pmc.ncbi.nlm.nih.gov/articles/PMC6903410 — at peak knee flexion in single-leg squats: trunk flexion 19–24°, hip flexion 41–66°, knee flexion 75–88°. The free leg held behind gave the most trunk and hip flexion and the least knee flexion.
- **[Helme 2020]**, **[Schellenberg 2015]**, **[DeForest 2014]**, **[Natera]** — split-squat load sharing and step length, as already cited in `docs/form/squats.md`.
- **[Step length 2023]** Effects of step lengths on biomechanical characteristics of the lower extremity during split squat movement. *Front Bioeng Biotechnol*. https://www.frontiersin.org/articles/10.3389/fbioe.2023.1277493/full — a longer step raises hip extensor demand and has little effect on the knee extensors.
- **[Rogacion 2024]** Conventional, 4 in (10 cm) block and 4 in deficit deadlifts at 70% 1RM, 20 trained lifters. *IJESAB* 14(4). https://digitalcommons.wku.edu/ijesab/vol14/iss4/68 — the deficit start has significantly more initial ankle, knee, hip and trunk flexion (p < 0.001).
- **[Lee 2018]** Romanian deadlift kinematics: hip flexion 80 ± 16°, knee flexion 34 ± 13° at the bottom. Already cited in `docs/form/hinges.md`. https://pmc.ncbi.nlm.nih.gov/articles/PMC6323186/
- **[Lehman 2004]**, **[Fenwick 2009]**, **[Gill, SBS]**, **[Padovan 2025]**, **[Schoenfeld 2015]**, **[ACSM 2009]** — rows and tempo, as already cited in `docs/form/pulls.md`. The flare bands used below (0–30° mostly shoulder extension, about 45° balanced, 60–90° mostly horizontal extension) are Gill's.
- **[Saeterbakken 2013]** Effects of body position and loading modality on muscle activity and strength in shoulder presses. https://pubmed.ncbi.nlm.nih.gov/23096062/ — the least stable press (standing, dumbbells) gave the highest deltoid EMG. It is the nearest study to the landmine press; I found none of the landmine press itself.
- **[LF Iso T-Bar]** Hammer Strength Iso-Lateral T-Bar Row (chest-supported): 70 × 60 × 39 in (178 × 152 × 99 cm), 109 kg, 100 kg maximum per arm, 10 kg starting resistance per arm. https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/iso-lateral-t-bar-row
- **[Titan CS T-Bar]** Titan chest-supported T-bar row: 50 in high, 43 in wide, 84 in deep (1.27 × 1.09 × 2.13 m); pad fits users from 4'11" to 6'6". https://titan.fitness/products/chest-supported-t-bar-row-machine-adjustable — the canonical `t-bar-row` (1.20 × 0.92 × 2.77 m) is of this kind.
- **[LF Iso Row]** Hammer Strength Plate-Loaded Iso-Lateral Row. https://www.lifefitness.com/en-eu/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-row — the machine the catalog's alternative names ("Iso-Lateral Machine Row") point at.
- **[Seal benches]** Pad heights: Eleiko 570–870 mm (product sheet) or 675–945 mm (listing), https://cdn.shopify.com/s/files/1/0262/8157/4456/files/3085629-03_product-sheet-eleiko-seal-row-bench-black-skai-black.pdf; BLK BOX 655–880 mm, https://www.blkboxfitness.com/products/blk-box-adjustable-seal-row-bench; Rogue 44.5 in (1.13 m) to the top of the pad, https://roguefitness.com/rogue-seal-row-bench
- **[Rogue landmine]** Sleeve tube 10 in long, 2 in inside diameter (Monster Landmine 2.0), https://www.roguefitness.com/apo/rogue-monster-landmine-2-0 — and the Post Landmine, https://support.roguefitness.com/hc/en-us/articles/47332107298708-Product-Guide-Rogue-Post-Landmine. The canonical sleeve (0.28 m) matches. No pivot height was published.
- **[Viking handles]** Bells of Steel: 407 mm wide, 686 mm long, https://bellsofsteel.us/products/viking-press; Titan Skinny Grip: 26 × 16 in, https://titan.fitness/products/skinny-neutral-grip-viking-press-landmine-handle; Mirafit: 68.5 cm wide, 45 mm handles, https://www.mirafit.co.uk/mirafit-viking-landmine-press.html
- **[Jammer arms]** Rogue Monster Lite lever arm kit: 48 in (1.22 m) standard or 35 in short arms of 3 × 3 in tube, 1.25 in (32 mm) handles, 55 lb per arm and trolley. https://www.roguefitness.com/apo/monster-lite-lt-1-50-cal-trolley-2-0-and-lever-arm-kit — Sorinex fixed jammer arms, 50 in long: https://cdn.shopify.com/s/files/1/2559/4942/files/FixedJammerArmsSpecSheet.pdf — Mirafit (Adam Bishop) jammer arm guide: https://mirafit.co.uk/blog/adam-bishops-jammer-arm-masterclass/
- **[HK landmine press]** Human Kinetics, half-kneeling landmine one-arm press: the bar is in the hand on the same side as the down knee. https://shop.humankinetics.com/blogs/excerpt/half-kneeling-landmine-one-arm-press — Rep Fitness, landmine press: sleeve 6–8 in in front of the knee, torso upright, ribs down. https://repfitness.com/blogs/training/how-to-landmine-press
- **[Landmine push press]** Rep Fitness (above): a shallow dip of "a few inches" at the knees and hips, then drive. Trainwell, single-arm landmine push press: https://www.trainwell.net/exercises/single-arm-landmine-push-press
- **[Landmine hack squat]** MuscleWiki: face away from the landmine, bar end resting on one shoulder against the base of the neck, leaning slightly back into the bar. https://musclewiki.com/fa-ir/exercise/landmine-hack-squat — TrainHeroic: shoulder-width stance, deep squat, "press through your feet and into the plates". https://www.trainheroic.com/blog/8-landmine-exercises-for-athletic-performance — Onnit: feet a little in front, torso very vertical. https://onnit.com/academy/how-to-do-the-landmine-squat-hack-squats-goblet-squats-and-more — StrengthLog: https://www.strengthlog.com/landmine-hack-squat/
- **[Landmine rotation]** Catalyst Athletics, Anti-Rotation Landmine: hips, knees and feet stay still and only the upper body moves. https://catalystathletics.com/exercise/504/Anti-Rotation-Landmine — Bodybuilding.com, landmine 180s: arms extended, the bar swept in a rainbow arc from hip to hip, turning trunk and hips. https://bodybuilding.com/exercises/landmine-180s — Muscle & Strength, landmine rotation: https://www.muscleandstrength.com/exercises/landmine-rotation
- **[Meadows row]** Muscle & Strength: staggered stance side-on to the bar, overhand grip on the thick sleeve, no big stagger, torso still. https://www.muscleandstrength.com/exercises/meadows-row — Rep Fitness, landmine row: https://repfitness.com/blogs/training/how-to-do-a-landmine-row-technique-variations-and-benefits
- **[SL landmine RDL]** TrainHeroic: https://www.trainheroic.com/blog/single-leg-romanian-deadlift/ — Coach: https://coachweb.com/exercises/leg-exercises/4168/must-do-move-single-leg-landmine-deadlift. Stand perpendicular to the bar, hold its end in one hand, hinge on one leg with the hips square. Neither source names which hand goes with which leg; holding the hand opposite the standing leg is the common practice, and it is unsourced here.

**Searched for and not found:** EMG of the landmine press, landmine row, Meadows row, T-bar row (chest-supported or not), seal row, Kelso shrug, tibialis raise, skater or shrimp squat, and front-foot-elevated split squat. Also not found: the pivot height of any landmine, the jammer arms' pivot height, a chest-pad angle for any chest-supported T-bar row, and an authoritative (NSCA/ACSM/ACE) description of any landmine exercise. Normative scapular retraction range in cm or degrees turned up nothing either.

## Equipment

The group file lists **no missing canonical machines**: every exercise maps to `aerobic-step`, `plyo-box`, `landmine`, `t-bar-row`, `row-machine` or `adjustable-bench`. Several exercises still need attachments, handles or a machine the library lacks. They are listed after the existing machines.

### Existing machines: state each family needs

| Machine | What it is (anchors.json) | State this group needs |
|---|---|---|
| `aerobic-step` | 0.92 (X) × 0.15 × 0.38 (Z) deck, top surface at y 0.15, fixed height. Catalog labels: aerobic step(s), deadlift blocks, calf raise block, staircase (substitute). | Placed per spec with `pos`/`yawDeg`, as `dumbbell-bulgarian-split-squat.ts` does. Calf and tib raises: the foot overhangs the −Z or +Z long edge. Step-downs and step-ups: the deck top is the working foot's floor. Knee-tap squats: the deck top is the target. Deficit deadlift: two steps, one under each foot. Seal row: three stacked under each end of the bench. **Catalog conflict:** the catalog's recommended starting height is 10 cm (≤10 cm for the deficit deadlift), and its photos of the lateral step-down show a step on risers, about 0.30 m (**estimate**). The step can't change height; 0.15 m sits between the two and matches a stair (18 cm). |
| `plyo-box` | 0.76 × 0.51 × 0.61 box resting on a face 0.51, 0.61 or 0.76 m tall; `surfaces.top`. | Single-leg box squats: 0.51 m. **Catalog conflict:** both photos show a flat bench (0.445 m), and the catalog says to start "near the height of a flat exercise bench". 0.51 m is the plyo box's lowest face and the catalog's first-listed support. Bottoms-up landmine goblet squat: 0.51 m (the catalog suggests "a plyometric box with a height of 18in (46cm)"); the plate rests on the top face's edge. |
| `landmine` | Pivot at the origin, 0.11 m up. `yaw` (±90°) then `sleeve` pitch (−2…70°); sleeve 0.28 m long, mouth 0.30 m from the pivot toward −Z. The lifter stands at −Z facing +Z. With `barEnd`, the sleeve aims at the bar's free end every frame. | Every landmine family. The bar (2.2 m, `prop-barbell`) runs from inside the sleeve out to the free end, so the free end is about **2.2 m** from the pivot (**estimate**: the bar end seated about 0.03 m from the pivot). The free sleeve with its plates runs from about 1.79 m (collar) to 2.23 m. Pitch at a given hand height *y* is asin((y − 0.11)/r_hand). The yaw is 0 for everything but the rows done side-on to the bar and the rotations. |
| `t-bar-row` | Chest-supported, lifter facing +Z on a 35°-inclined footplate. Lever pivot (0, 0.72, 1.56); `liftDeg` 0–30° off the stop. Handles on the lever: `overhand_L/R` at x ±0.27, 0.14 m long, axis X; `neutral_L/R` at x ±0.11, 0.14 m long, tilted in the sagittal plane. Chest pad 0.28 × 0.42, normal (0, 0.82, −0.57). | Rows: as `chest-supported-overhand-grip-t-bar-row.ts`, with `extras: 1` for the lever, start ≥ 2° (off the stopper), `LEVERAGE` 0.75, heels 0.05 m up the ramp, chest 0.22 m up the pad. Kelso shrug: lever 2–3° at the start, about 6–8° at the top (**estimate**: about 7 cm of scapular retraction at a 1.24 m handle radius). |
| `row-machine` | Seated chest-supported iso-lateral row, lifter facing +Z. Seat top 0.48 (`seatOffset` −0.08…+0.10). Levers pivot low in front at (±0.40, 0.45, 0.36); `pullDeg` −10…50 each. Handles: `neutral_L/R` at x ±0.22, y 1.10 (vertical, 0.20 m); `overhand_L/R` at x ±0.21, y 1.29 (along X, 0.14 m). Chest pad surface at (0, 0.80, −0.10). | Rows: as `neutral-grip-plate-loaded-machine-row.ts` (`SEAT_Z` −0.27, `LEVERAGE` 0.48, load direction (0, 0.34, 0.94), `extras: 1`). Kelso shrug: `pullDeg` from about −3° to about +5° (**estimate**: about 7 cm of handle travel at the handles' 0.86 m radius). |
| `adjustable-bench` | Pad top 0.445 m; 1.38 m long (z −0.88…+0.50), 0.59 m wide. | Seal rows: flat (0°), raised on three stacked `aerobic-step`s under each end, so the pad top sits at 0.445 + 0.45 = **0.895 m**, inside Eleiko's and BLK BOX's 0.57–0.95 m range. The hands hang about 0.10 + 0.62 m below the pad and the dumbbell head reaches 0.08 m lower still, so the low point is about 0.10 m above the floor with the blades protracted (**estimate**). Two steps (0.745 m) put the dumbbells on the floor. Calf and tib raises: the backrest upright (75–85°) beside the step as the balance post, as in the catalog photos; its top edge sits about 1.15 m up (**estimate**). |

### Missing or incomplete equipment

1. **Barbell handles for landmine grips (`prop-barbell`).** Its one handle, `grip`, is the shaft between the collars (x ±0.655, length 1.31). Landmine reps hold three other places, and QA will call each an overhang:
   - the **tip**: both palms cupped under the end of the bar with fingers interlocked, in the goblet squats, chest press and RDL. The single-arm press and reverse lunge hold it in one hand. A **point anchor** `tip` at x 1.10 is needed;
   - the **sleeve**: the Meadows row's overhand grip on the 50 mm sleeve. That needs a `sleeve_L/R` handle of radius 0.025, x 0.70–1.10, which the `bar` preset's 28–50 mm adaptive wrap covers;
   - the **shaft just inside the collar**: the single-arm landmine row ("just behind the bearing"), at x 0.60–0.65. The existing `grip` reaches it.

   Model the bar's far end as the plated sleeve; the near end sits in the landmine.
2. **Plates on one sleeve.** `loadedBar` (`src/machines/free-weights.ts`) splits plates over both sleeves. A landmine bar carries them on the free sleeve only. It needs a `sleeves: "one"` option, or the landmine builder should place `prop-plate-*` itself.
3. **A bar between a pivot and the hand.** `carryProp` puts a prop wholly in the hands. A landmine bar is fixed at one end, so its `propState` is the line from the pivot through the grip. One hand on it (or both hands on the tip) must stay on a sphere of radius r_hand about the pivot: a goal `within(|grip − pivot| − r_hand, −0.005, 0.005)`. Pass `barEnd` to `landmineMachine` so the sleeve follows.
4. **A lever load about a ball joint.** The pivot takes every push along the bar. The hand only has to hold the bar's moment about the pivot, which acts perpendicular to the bar in the vertical plane through it. Its size is F = g·cos(pitch)·(20 kg·1.115 m + plates·r_plates)/r_hand. With r_plates ≈ 1.82 m (20 kg plates against the collar) and r_hand ≈ 2.2 m at the tip, that is **cos(pitch)·(10.1 kg + 0.83 × plates)**. At the collar (r_hand ≈ 1.76 m) it is **cos(pitch)·(12.7 kg + 1.04 × plates)**. `hornLoad` (`src/lever-force.ts`) does this for a single-axis lever. The landmine needs it for a spherical pivot: yaw changes in the rotations and the side-on rows. **Interim:** a fixed `direction` load perpendicular to the bar at mid-arc, with `share` from the formula at mid-arc. That is the T-bar rows' approach. It holds within about 15° over the presses' 35→50° and the rows' 10→22°, but not for the rotations, whose yaw swings ±60°.
5. **Landmine row handles.**
   - `neutral-grip-landmine-t-bar-row`: a **double-D (V) row handle** hooked under the shaft against the collar, handles hanging below the bar, palms facing. `prop-v-bar` has twin neutral grips 0.11 m apart (x ±0.055) and can stand in, mounted with its grips vertical under the shaft. Its cable eye (+Z 0.24) would point along the bar, which is acceptable but not the real part.
   - `overhand-grip-landmine-t-bar-row`: a **landmine row attachment with horizontal handles**, slid onto the sleeve, with handles straight out to the sides. It is **missing**. Model it as a sleeve collar with a crossbar under the bar, grips along X about 0.50–0.60 m apart. **Estimate** from the catalog photo, where the hands sit slightly outside the shoulders. I found no spec sheet.
6. **Viking press handle** (`landmine-viking-press`). **Missing.** It is a frame slid onto the sleeve with two neutral grips: 407 mm wide on Bells of Steel and Titan, 0.69–0.75 m on Mirafit and Body Iron. Grip diameter 28–48 mm, grip length about 0.20 m. Use about 0.45 m between grip centres, near shoulder width, with the grips at right angles to the bar.
7. **Jammer** (`jammer-strict-press`, `jammer-push-press`; catalog resistance label "Jammer", mapped to `landmine`). **Missing machine.** It is two independent lever arms of 3 × 3 in steel, 1.22 m (48 in) long (Rogue standard; Sorinex 50 in). Each is hinged at its low end to a rack upright or a floor frame behind the lifter, with a vertical (neutral) handle 32 mm across and a horn for plates near the free end. The lifter stands between the arms facing away from the pivots, handles at the shoulders, and presses up and forward along each arm's arc. Nodes: `arm_L`, `arm_R`, each turning about a horizontal X axis at its pivot through about 30–70° of rise. Pivot height and spacing: no spec found. **Estimate:** pivots 0.30–0.50 m up and as far apart as the uprights (about 1.0–1.2 m), converging toward shoulder width at the handles. **Interim depiction:** two `landmine` instances at x ±0.30 with `yawDeg` fixed and two bars. That reads as a two-arm landmine, not a jammer, so I recommend building the machine.
8. **T-bar row handles.** The catalog names three handle sets: parallel (neutral), outer straight (overhand, underhand, wide), and inner "angled outward and backward" (semi-neutral). The GLB has the first two only.
   - Add `semi_L/R` at about x ±0.16 with each axis turned 45° from the neutral handles' toward X: palms facing "in toward each other and backward". **Estimate**; no spec sheet found.
   - The outer handles (x 0.20–0.34) let a hand's centre sit at most about 0.29 m out without overhang. The "wide" cue ("index fingers where the little fingers were") needs about 0.33–0.36 m. Extend `overhand_L/R` to 0.20 m (x 0.20–0.40), or accept the catalog's "if your handles are not long enough … use as wide a grip as your handles permit".
9. **Row machine handles.** `overhand_L/R` (x 0.14–0.28) puts the hands about 0.42 m apart, about shoulder width (fine for `overhand-grip-plate-loaded-machine-row`). "Hands clearly outside shoulder width" needs about 0.55–0.65 m. Extend the overhand grips out to the levers (x 0.12–0.34) so a hand can sit at about ±0.29. **Estimate.**
10. **Goblet holds.** `prop-kettlebell` has one handle (`grip`, the top bar, `hook`). A goblet hold takes the two **horns** (the handle's vertical sides) with palms facing in, the bell against the sternum. Add `horn_L/R` handles: vertical axis, at x ±0.063, radius 0.016, about 0.08 m long. A dumbbell goblet (palms cupping the top head) is the catalog's alternative; the kettlebell is its first choice, so use the kettlebell.
11. **Seal row bench.** `equipment-map.ts` already names a `seal-row-bench` (Tier 2). The catalog's support for these two rows is "flat bench and aerobic steps", so stacking three steps under each bench end fits the catalog. The stack must keep clear of the arms: put the steps under the bench's legs, not under the shoulders (see the seal-row family).

## Families

Shared conventions for the tables below:

- Loads are for an 80 kg trained lifter doing about 10 reps. Every load is an **estimate**: no source gives 10RM norms for these lifts.
- For landmine work, `total` means the bar (20 kg) plus its plates. The force at the hands is far smaller; each landmine family gives it.
- "Mirror" means: build one side, then produce the other with `mirrored`. The stance or working leg is the **right** leg, as in `dumbbell-bulgarian-split-squat.ts`.
- Tempos follow `_tempo.ts`: `{lower, bottom, raise, top}` in seconds.

### Family: Calf and tibialis raises on a step edge (7 exercises; nearest existing builder or spec: `src/exercises/standing-dumbbell-calf-raise.ts`)

**Movement.**

- **Calf raises.** The balls of the feet (the metatarsal heads, the toe break) sit on the step's long edge, 0.15 m up, and the heels overhang.
  - Bottom: `ankle.dorsi` +15 to +20 ("allow your heel to fully lower below the ball of your foot"), knees straight, trunk upright.
  - Top: `ankle.dorsi` −35 to −40. [Calf raise norms] give about 39° of plantarflexion.
  - The ankle joint rises about 0.15 × (sin 35° + sin 18°) ≈ **0.13 m** (**estimate**). `root.y` goes from about 0.943 + 0.15 − 0.05 = 1.04 to about 1.17.
  - `toes.ext` is about −15 to −20 at the bottom (toes flat on the deck, foot tipped heel-down) and about +35 to +40 at the top (**estimate**).
  - Two-leg raises: feet hip-width, centres about 0.18 m apart, toes straight ahead.
  - Single-leg raises: the free knee bends about 60–90° with the foot behind and off the step ("lift your other foot off the step by bending that knee").
- **Calf "jump".** Starts with the working knee "slightly" bent, about 10–20°, and the heel down (+15). It ends with the knee "fully straightened" and the ankle at −35. The raise is fast; the lowering is controlled.
- **Accentuated eccentric raises.** Raise on both feet, lift one foot off at the top, lower on one foot, put the other foot back at the bottom ([Alfredson protocol]). That is a four-pose cycle:
  1. bottom on two feet;
  2. top on two feet;
  3. top on one foot, the other knee bent about 45° with its foot about 5 cm above the deck;
  4. bottom on one foot.
- **Tib raise.** The **heels** rest on the edge and the forefoot overhangs toward the front, knees straight ("Motion should occur exclusively at your ankle").
  - Bottom: `ankle.dorsi` −30 to −35, toes below the heels.
  - Top: `ankle.dorsi` −5 to +5, "balls of your feet … approximately level with your heels or above them".
  - The catalog's bodyweight fraction of 0.25 implies the lifter leans back against a support; the setup only names a hand on "the nearby surface". I depict a hand brace with the body upright.
- **Balance hand.** One hand on the top edge of an upright `adjustable-bench` backrest beside the step, as in the catalog photos: backrest 80°, top edge about 1.15 m up (**estimate**), elbow about 20–40° bent. On weighted raises the dumbbell is in the working-side hand ("On the side of your body you are about to train, pick up one dumbbell") and the free hand braces.

**Engine notes.**

- **Support.** Planted, with contacts: `plantFootOnToeBreak` for each working forefoot on the deck (`surfaceY` 0.15, edge at the step's −Z face), plus `braceHandOnSurface` on the backrest top.
  - Tib raise: heel contacts instead. `restOnPlane` on the heel point at y 0.15 with the edge under the heel's front. There is no heel-on-edge helper, so use a goal: heel point z within 0–4 cm behind the edge.
- **Free foot.** In single-leg raises the non-working foot is passive with a `keepApart` from the step (≥3 cm).
- **Load.**
  - Bodyweight share 0.9 on the forefoot or forefeet; the hand only touches (share ≤0.05).
  - Dumbbell: `carryProp` of `prop-dumbbell` in the working hand, `grip: "hang"`, held at the side as in `atSides`.
- **Extras.** None.
- **Poses and tempo.**
  - Two keys for 5 of the 7.
  - The two accentuated eccentric raises need four waypoints (`loopMode: "cycle"`) because the support changes mid-rep. The catalog offers an alternative: "complete one set where you perform the lowering phase of each rep exclusively with one side". Waypoints 1→2 and 3→4 stay the same.
  - **Gap.** The rig's contacts are set per spec, not per waypoint. If they can't change, depict the free foot hovering about 1 cm above the deck at waypoints 1–2 and lifted at 3–4, with all the load on the working side. That is honest about the eccentric and wrong only about the two-foot raise.
- **Calf jump.** Same keys, with `raise` about 0.5 s.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Heel below the step at the bottom | `ankle.dorsi` ≥ +12 at the bottom; heel ≥ 3 cm below the deck top. "Strive to lower your heel as far as you can below the ball of your foot to stretch your calf." | Catalog; [Kassiano 2023] |
| Full rise | `ankle.dorsi` ≤ −30 at the top; ankle joint rise ≥ 10 cm. "Once you have lifted your heel as high upward as your ankle mobility permits…" | Catalog; [Calf raise norms] |
| Knees straight (raises) | Working knee ≤ 10° throughout, as in `standing-dumbbell-calf-raise.ts`. "while keeping your knees straight and your trunk upright." | Catalog |
| Knee bent then straight (calf jump) | Knee 10–20° at the bottom, ≤ 5° at the top. "While simultaneously straightening your knee quickly…" | Catalog |
| Trunk upright | Trunk ≤ 10° from vertical. | Catalog |
| Ball of the foot stays on the edge | The toe break stays within 1 cm of the deck; it doesn't slide. "as you keep the ball of your foot planted on the step." | Catalog |
| Hand for balance only | Hand share ≤ 5% of bodyweight. "avoid pushing down in a manner that can help you lift yourself upward." | Catalog |
| Tib: heels stay down | Heel within 1 cm of the deck; knees ≤ 5°; hips and knees still. "Motion should occur exclusively at your ankle." | Catalog |
| Tib: range | Bottom: ball of foot ≥ 4 cm below the heel. Top: ball of foot at or above heel level. | Catalog |
| No bounce | Lowering ≥ 1.5 s. "avoid quickly dropping down and trying to bounce out of the bottom." | Catalog; [Alfredson protocol] |

**Muscles.**

- Catalog: calves (medial and lateral gastrocnemius, soleus) for the six raises; tibialis anterior, extensor digitorum longus, extensor hallucis longus and fibularis tertius for the tib raise.
- Straight knees favour the gastrocnemius; the bent-knee start of the calf jump shifts work toward the soleus ([Signorile 2002], [Hébert-Losier 2012]).
- [Ugbolue 2021] has EMG for six lower-leg muscles, tibialis anterior included, in the heel raise. I found no tib raise EMG.

**Clipping and realism risks.**

- The heel overhang is the whole point. The foot mesh must not sink into the deck at the bottom (a dorsiflexed foot pivots on the edge). Check the edge contact point against the toe break, not the forefoot centre.
- A dumbbell held at the side must clear the step's end. The step is 0.92 m long, so put the lifter at one end with the dumbbell side hanging past it, or check the head clears the deck by ≥ 3 cm at the bottom.
- The free foot in single-leg raises must clear the deck: hook it behind the working ankle without crossing through the shin.
- Tib raise: the forefoot overhangs the +Z edge, and the toes must not clip the step's front face at the bottom (−35°).

**Variants.**

| slug | what differs | default load | tempo | unilateral handling | conflicts |
|---|---|---|---|---|---|
| `standing-on-step-bodyweight-calf-raise` | Both feet, no weight. | 0 (bodyweight) | lower 2, bottom 1, raise 1, top 0.5 | Bilateral | — |
| `standing-on-step-single-leg-bodyweight-calf-raise` | One foot; free knee bent, foot behind. | 0 | lower 2, bottom 1, raise 1, top 0.5 | Right leg works; mirror | — |
| `standing-on-step-single-leg-dumbbell-calf-raise` | As above, with a dumbbell in the working-side hand. | 20 `perSide` | lower 2, bottom 1 ("optionally pause … 1–2 seconds"), raise 1, top 0.3 | Right; mirror | — |
| `single-leg-dumbbell-calf-jump` | Knee 15° and heel down at the bottom; explosive knee and ankle extension; no top pause. | 15 `perSide` | lower 1.5, bottom 0.3, raise 0.5, top 0 | Right; mirror | Catalog calls it a "jump", but the ball of the foot stays on the step: depict no flight. |
| `standing-accentuated-eccentric-bodyweight-calf-raise` | Up on two feet, down on one; four waypoints. | 0 | waypoints: raise 1, lift foot 0.4, lower 3, replace foot 0.4 | The catalog alternates sides each rep. Depict the one-side-per-set alternative it allows, right side lowering; mirror. | Support changes mid-rep (see Engine notes). |
| `standing-accentuated-eccentric-dumbbell-calf-raise` | As above, holding one dumbbell. | 20 `perSide` | as above | As above. The dumbbell stays in one hand, so with alternating sides the hand and working leg would sometimes differ; one side per set avoids that. | As above. |
| `heels-elevated-tib-raise` | Heels on the edge, forefoot overhangs forward, ankle goes from −32 to 0. | 0 | lower 1.5, bottom 0.5, raise 1, top 0.5 | Bilateral | Bodyweight fraction 0.25 suggests leaning on a wall; the instructions only say hand on a surface. I follow the instructions. |

### Family: Step-downs (8 exercises; nearest existing builder or spec: `src/exercises/dumbbell-bulgarian-split-squat.ts` for step placement and single-leg stance, `src/exercises/_squat.ts` for lean checks)

**Movement.** One foot stands flat on the 0.15 m deck. The working knee bends until the other heel taps the floor, then the lifter stands back up. The free leg keeps its knee straight with the ankle dorsiflexed ("pull your toes and the ball of your foot upward … heel being closer to the ground") and hovers over the edge.

- **Forward.**
  - The working foot's toes are at the front edge. The free heel taps the floor 5–15 cm in front of the edge.
  - The working knee drives forward over the foot with the torso upright.
  - Bottom: free leg about 10–15° forward of vertical, hip drop about **0.17–0.19 m**. Working knee 70–80°, ankle `dorsi` 30–35 (at the engine's +35 limit), hip 40–55, trunk lean ≤ 15° (**estimates**; see [SLS kinematics] for comparable single-leg squats).
  - Arms: bodyweight "Raise your arms out in front of you until they are approximately parallel to the ground" (`shoulder.elev` 90, plane 90). Goblet holds the weight at the chest.
- **Lateral.**
  - Stand side-on with the free foot hanging beside the step's long edge. The free heel taps beside the step.
  - "Sit your buttocks back to initiate the descent."
  - Bottom: hip drop about **0.16–0.18 m**, working knee 65–75°, hip 55–70, ankle 25–30, trunk lean 20–30°. The pelvis drops ≤ 5° on the free side.
  - Top: "the tops of your hip bones and shoulders level"; feet level, "both … knees … straight".
- **Reverse.**
  - The heels are at the back edge, and the free foot hangs behind and taps with its heel just behind the step.
  - Bottom: working knee 75–90°, hip 65–80, ankle 25–30, trunk lean 25–35°, hip drop about 0.18–0.20 m.
  - The binding constraint is the free hip. With the pelvis tipped forward, the free leg can only reach about 0–5° behind vertical before `hip.flex` hits its −20 limit. So keep the free leg near vertical with a small knee bend (≤ 10°) and let the trunk lean come from the working hip.
- **Widths and load path.**
  - Working foot under the hip, toes straight. "Position them approximately hip-width apart" at the start, then all weight goes to the working foot.
  - Dumbbells hang at the sides; goblet at the sternum, elbows tucked "slightly in front of your sides".

**Engine notes.**

- **Support.** Standing on one foot: `plantFootFlat` on the deck at y 0.15, share 1.
- **Free foot.** Passive. Goals: heel ≥ 3 cm above the floor at the top; heel 0–1 cm above the floor at the bottom (the "tap" carries no load).
- **Placement.** Step at `stepAt` as in the Bulgarian split squat:
  - Forward: the toes' edge on the step's +Z face.
  - Reverse: the heels' edge on the −Z face.
  - Lateral: `yawDeg` 90 so the long edge faces the free leg.
- **Hands.**
  - Dumbbells: `carryProp` ×2, `grip: "hang"`.
  - Goblet: `holdGrasp` on `prop-kettlebell` **horn handles**. These are **missing** (Equipment item 10); the existing `grip` handle would make a hook hold, not a goblet.
  - Bodyweight forward step-down: arms forward, `lockAngle` on the shoulders.
- **Poses.** Two keys (top, bottom tap) and no extras.
- **Gaps.**
  - The ankle sits at the engine's +35° limit in forward step-downs. Real lifters reach about 35–40° there, so expect a slightly lower depth or more trunk lean.
  - The 0.15 m deck is fixed, against the catalog's 10 cm start and a staircase's 18 cm.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Free heel taps, doesn't land | Free heel 0–1 cm above the floor at the bottom; share 0. "until you can gently tap the ground with the heel of your other foot … not cause the scale to read more than about two pounds." | Catalog |
| Free knee straight, foot dorsiflexed | Free knee ≤ 10°; free `ankle.dorsi` ≥ +5. | Catalog |
| Knee over the foot | Working knee within 4 cm of the line from the hip to the second toe, seen from the front, as in the Bulgarian split squat's check. | Catalog ("drive your knee forward over your foot"); [Step-down GMed] |
| Hips level | Pelvic obliquity ≤ 6° at the bottom. "the tops of your hip bones and shoulders level." | Catalog |
| Torso (forward) | Trunk lean ≤ 15°. "while keeping your torso upright." | Catalog |
| Torso (lateral and reverse) | Trunk lean 15–35°, back neutral (`lumbar.flex` ≤ 15). "Sit your buttocks back." | Catalog |
| Full stand | Working knee ≤ 8° at the top. | Catalog |
| Controlled | Lowering ≥ 2 s. | Catalog ("in a controlled manner") |

**Muscles.**

- Catalog: quadriceps primary for the forward step-down (glutes, adductors, abductors secondary). Glutes, quads and adductors primary for lateral and reverse, with abductors secondary.
- The step-down loads the gluteus medius more than a forward or side-step lunge ([Step-down GMed]).
- The forward step-down is knee-dominant, a lateral or forward step-up more hip-dominant ([Mahidol step]).

**Clipping and realism risks.**

- The working heel must stay fully on the deck: in the reverse variant it sits right at the edge.
- The free foot must not clip the step's face as it swings down. Its toe passes within a few cm of the vertical face in the forward and reverse variants.
- Dumbbells: on lateral step-downs, the free-side dumbbell hangs beside the step at the bottom. With the hand at about y 0.55 (**estimate**), its head reaches about 0.47 and clears the 0.15 deck.
- A goblet kettlebell must not intersect the thighs at the bottom of the reverse step-down, where the trunk leans 30°. Keep the elbows in front.

**Variants.**

| slug | what differs | default load | tempo | unilateral handling | conflicts |
|---|---|---|---|---|---|
| `bodyweight-forward-step-down` | Forward; arms held out in front. | 0 | lower 2, bottom 0.2, raise 1.5, top 0.5 | Right leg stands on the step; mirror | Catalog starts at 10 cm; the deck is 15 cm. |
| `goblet-forward-step-down` | Forward; goblet. | 16 `total` | as above | as above | Needs kettlebell horn handles. |
| `bodyweight-lateral-step-down` | Lateral; arms forward for balance (**estimate**: the catalog photo shows the arms forward). | 0 | lower 2, bottom 0.2, raise 1.5, top 0.5 | as above | Photo shows a step on risers (about 0.30 m, **estimate**). |
| `dumbbell-lateral-step-down` | Lateral; two dumbbells at the sides. | 16 `perSide` | as above | as above | — |
| `goblet-lateral-step-down` | Lateral; goblet. | 16 `total` | as above | as above | Horn handles. |
| `bodyweight-reverse-step-down` | Reverse; arms forward (**estimate**). | 0 | as above | as above | — |
| `dumbbell-reverse-step-down` | Reverse; dumbbells. | 16 `perSide` | as above | as above | — |
| `goblet-reverse-step-down` | Reverse; goblet. | 16 `total` | as above | as above | Horn handles. |

### Family: Step-ups (3 exercises; nearest existing builder or spec: `src/exercises/dumbbell-bulgarian-split-squat.ts` for the step, `src/exercises/smith-machine-split-squat.ts` for split-stance loading)

**Movement.**

- **Start.** The lead foot is flat on the deck ("make sure that your lead leg's heel is not hanging off the step") and the trail foot is on the floor about 0.25–0.35 m behind the step's near edge, feet hip-width (0.15–0.20 m centres).
  - "Shift your weight into your lead foot as you mildly lean your torso forward from hinging at your hip": trunk lean 10–20°.
  - Lead hip 40–55, lead knee 40–55, lead ankle `dorsi` 10–20; trail leg nearly straight (knee ≤ 10), trail heel up (`ankle.dorsi` −10 to −20) (**estimates** for a 0.15 m deck).
- **End.** Standing tall on the deck: lead knee ≤ 5°, hip ≤ 5°, trunk upright, the trail foot brought up beside the lead foot.
  - The catalog ("Repeat steps 3-5 … switching which foot starts elevated") says the trail foot steps down first and the same lead leg goes again.
  - `root.y` rises 0.15 plus the hip extension, from about 0.90 to 1.09 (**estimate**).
- **Load path.** All weight through the lead foot by the end of the shift.

**Engine notes.**

- **Ideal: three waypoints, pingpong.**
  1. Start: lead foot on the deck, trail foot on the floor, weight shifted.
  2. Mid-drive: lead knee about 15°, trail foot in the air with knee 60–80° and foot ≥ 5 cm above the deck edge.
  3. Top: trail foot set on the deck.
- **Gap.** The trail foot leaves its contact between waypoints 1 and 2. If contacts can't change mid-rep, use a **two-key simplification**: the end is standing on the lead leg with the trail foot hovering beside it, 1 cm above the deck and carrying no load.
- **Hands.**
  - Dumbbells: `carryProp` ×2 hanging.
  - Goblet: kettlebell horns (missing handles).
  - Bodyweight: arms at the sides (the catalog doesn't say; **estimate**).
- **Extras.** None.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Whole lead foot on the step | Lead heel ≥ 2 cm inside the deck's far edge; sole flat (≤ 12 mm gap). "Make sure that your lead leg's heel is not hanging off the step." | Catalog |
| Hinge from the hip, not the back | Trunk lean 10–20° at the start, with `lumbar.flex` ≤ 15. "mildly lean your torso forward from hinging at your hip … rather than excessively rounding your lower back." | Catalog |
| Drive with the lead leg | Trail share ≤ 0.2 once the lift starts (lead leg does the work). | Catalog ("Shift your weight into your lead foot"); [Loaded step-up variations] |
| Full stand at the top | Lead knee ≤ 5°, hip ≤ 5°, trunk ≤ 5°. | Catalog |
| Knee tracks over the foot | Lead knee within 4 cm of the hip–second-toe line seen from the front. | Catalog; [Marquette step-up] |

**Muscles.**

- Catalog: glutes, quadriceps and adductors primary; abductors secondary.
- The forward step-up is relatively hip-dominant ([Mahidol step]).
- Gluteus maximus reaches about 29% MVIC in the forward step-up ([Gluteal step-up 2015], from the summary).

**Clipping and realism risks.**

- The trail toes must clear the deck's near edge as the foot swings up. In the two-key version, keep the hovering foot ≥ 1 cm above the deck.
- Dumbbells: the trail-side dumbbell must clear the deck at the start, with its head about 0.08 m below the hand and the hand about 0.65 m up. It clears.
- On a 0.15 m step the lean is small; don't exaggerate it.

**Variants.**

| slug | what differs | default load | tempo | unilateral handling | conflicts |
|---|---|---|---|---|---|
| `bodyweight-step-up` | No load. | 0 | raise 1.2, top 0.5, lower 1.5, bottom 0.3 | Right leg leads; mirror | Catalog starts at 10 cm; deck is 15 cm. |
| `dumbbell-step-up` | Two dumbbells at the sides. | 20 `perSide` | as above | as above | — |
| `goblet-step-up` | Goblet at the chest. | 24 `total` | as above | as above | Horn handles. |

### Family: Front-foot-elevated split squats (6 exercises; nearest existing builder or spec: `src/exercises/dumbbell-bulgarian-split-squat.ts` with the step moved to the front foot, and `src/exercises/smith-machine-split-squat.ts`)

**Movement.**

- **Setup.** The front foot is flat on the deck "aligned with the middle of your step". The rear forefoot is on the floor after "a fairly long step backward", in a straight line, feet hip-width (centres about 0.15–0.20 m apart).
  - Step length: front heel to rear toes about 0.85–1.0 m (**estimate**, so the rear knee can reach the floor while the front shin stays near vertical).
- **Top.** Front knee "mildly bent" (10–15°), rear leg straight with its heel up.
- **Bottom.**
  - "until you are able to tap the ground gently with the kneecap of your rear leg"; "your front leg's thigh should be close to parallel to the ground."
  - Front: knee 95–110, hip 90–105, `ankle.dorsi` 20–30.
  - Rear: hip −5 to −15 (`hip.flex`), knee 95–110, `toes.ext` 45–60.
  - Trunk lean 5–20° ("you can lean your torso mildly forward by hinging at your hip").
  - The rear kneecap is 0–2 cm off the floor (**estimates**; [Step length 2023], [Helme 2020]).
- **Load path.** Mostly the front leg. Front share 0.65–0.8 (**estimate**). The rear foot on the floor bears more than in a Bulgarian split squat; [Natera] and [Helme 2020] cover the rear leg's contribution.
- **Holds.**
  - Dumbbells and kettlebells hang at the sides.
  - Goblet at the chest.
  - Offset variants: one weight in the hand **opposite** the front leg ("With the foot opposite to the side in which you are holding the dumbbell, step up onto the step").

**Engine notes.**

- **Support.** `stance: "staggered"`, both feet planted.
  - Front foot: `plantFootFlat` on the deck at y 0.15, with the step placed under it via `stepAt`, and `yawDeg` 90 so the step's 0.38 m depth runs front to back. A 0.38 m deck takes a 0.27 m foot with margin; the 0.92 m length runs side to side.
  - Rear foot: `plantFootOnToeBreak` on the floor.
- **Load shares.** Front 0.7–0.8, rear the rest (`within` on the share, as the Bulgarian spec does).
- **Knee tap.** A bottom-key goal: rear knee point y within 0–0.02 of the floor.
- **Hands.**
  - Dumbbells: `carryProp` ×2, `grip: "hang"`.
  - Kettlebells: `prop-kettlebell` `grip` (hook), ×2.
  - Goblet: horn handles (missing).
  - Offset: one prop. `keepGraspSpan` doesn't apply; the empty hand hangs relaxed.
- **Poses.** Two keys. No extras.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Rear knee taps | Rear kneecap 0–2 cm above the floor at the bottom, with no share. "imagine that a weight scale is underneath your rear knee … not … more than about two pounds." | Catalog |
| Front thigh near parallel | Front femur within 15° of horizontal at the bottom. | Catalog |
| Front heel down | Front heel ≤ 12 mm off the deck throughout. "you may not be able to tap the ground … unless you also lift the heel." | Catalog |
| Straight-line step | Feet 12–25 cm apart side to side; rear foot not crossed toward the midline. "Strive to step backward in a straight line." | Catalog |
| Mild forward lean | Trunk 5–20°. | Catalog |
| Front knee over the foot | Within 4 cm of the hip–second-toe line seen from the front. | [Schellenberg 2015]; `docs/form/squats.md` |
| Offset: level shoulders | Shoulder line tilt ≤ 5°; trunk side-bend ≤ 5° away from the weight (**estimate**). | Catalog (abductors secondary); no source found |

**Muscles.** Catalog: glutes, quadriceps and adductors primary, forearms secondary when holding weights, abductors secondary for the offset variants. A longer step raises hip-extensor demand ([Step length 2023]). Elevating the front foot deepens the front hip ([Helme 2020] discusses step and depth in split squats).

**Clipping and realism risks.**

- The rear knee must reach the floor without the kneecap sinking into it.
- Dumbbells at the bottom: the hand sits about 0.62 m below the shoulder. With the hip at about 0.55 and the shoulder at about 1.05, the hand is at 0.43 and the dumbbell head reaches about 0.35. It clears the floor and the deck, but on the front-leg side the dumbbell hangs beside the deck. Keep its head ≥ 3 cm outside the deck's side face, or place the deck so the front foot is near one end.
- Kettlebells hang lower than dumbbells: the bell is about 0.20 m below the hand. Check they clear the floor at the bottom (about 0.43 − 0.25 = 0.18 m; it clears).
- The front shin must not clip the deck's front edge.

**Variants.**

| slug | what differs | default load | tempo | unilateral handling | conflicts |
|---|---|---|---|---|---|
| `bodyweight-front-foot-elevated-split-squat` | No load; arms at the sides or hands on the hips (photo). | 0 | lower 2, bottom 0.2, raise 1.5, top 0.5 | Right leg forward; mirror | Catalog step 10 cm; deck 15 cm. |
| `dumbbell-front-foot-elevated-split-squat` | Two dumbbells at the sides. | 22.5 `perSide` | as above | as above | — |
| `goblet-front-foot-elevated-split-squat` | Goblet at the chest. | 28 `total` | as above | as above | Horn handles. |
| `kettlebell-front-foot-elevated-split-squat` | Two kettlebells at the sides. | 24 `perSide` | as above | as above | — |
| `offset-dumbbell-front-foot-elevated-split-squat` | One dumbbell, hand opposite the front leg. | 30 `total` | as above | Right leg forward, dumbbell in the left hand; mirror | — |
| `offset-kettlebell-front-foot-elevated-split-squat` | One kettlebell, hand opposite the front leg. | 28 `total` | as above | as above | — |

### Family: Single-leg squats to a target (4 exercises; nearest existing builder or spec: `src/exercises/_squat.ts` checks, `src/exercises/dumbbell-bulgarian-split-squat.ts` single-leg stance)

**Movement.**

- **Shrimp squat (partial range).**
  - The free knee is "fully" bent (`knee.flex` about 140–150, the engine limit) with its thigh pointing down. The same-side hand holds that foot near the buttock. The other arm is straight forward, parallel to the floor.
  - The lifter descends on the stance leg until the free knee taps a target behind the stance foot, then stands.
  - Target: an `aerobic-step` (deck 0.15 m), behind the lifter. The catalog's start is "mid-shin or a little lower" (mid-shin is about 0.24 m), so the deck is "a little lower": a harder setting.
  - Bottom: the free knee (thigh about 20–30° behind vertical) at y 0.15–0.17, so the stance hip is at about 0.54–0.57. Hip drop about 0.38–0.41 m.
  - Stance knee 100–115, hip 95–110, ankle `dorsi` 30–35 (at the engine limit), trunk lean 35–45° (**estimates**; [SLS kinematics] report 19–24° trunk and 75–88° knee for shallower single-leg squats).
- **Skater squat (partial range).** Like the shrimp, but the free knee is bent more than 90° without the hand holding it, and **both** arms reach forward parallel to the floor. Same target and depth.
- **Single-leg box squat (bodyweight and goblet).**
  - Sit back on one leg onto the box behind, pause, stand. The free leg is lifted forward "with a mostly straight knee".
  - Box: `plyo-box` on its 0.51 m face. The hip joint at the bottom is at about 0.51 + 0.09 = 0.60.
  - Bottom: stance knee 85–95, hip 95–105, trunk lean 30–40°, ankle 15–25. The free leg's hip is at 60–75 (relative to the pelvis) with the knee 10–20°, so its heel stays ≥ 3 cm off the floor.
  - Arms: forward (bodyweight) or goblet.

**Engine notes.**

- **Stance foot.** Planted (`plantFootFlat`, share 1). Target placed with `stepAt` behind the stance foot (shrimp, skater) or the box behind (box squat).
- **Knee tap.** A bottom-key goal: free knee point within 0–2 cm above the deck top, with no load.
- **Box sit.** A bottom-key goal: pelvis or ischium point resting on the box top within 1 cm (`restOnPlane` on the bottom key only). The box takes ≤ 20% share during the pause ("Briefly pause on the box as your body remains visibly stationary"); weight mostly stays on the foot.
  - **Gap.** Can a contact exist in one key only? If not, depict the bottom as hovering ≤ 1 cm above the box.
- **Shrimp hand.** The same-side hand holds the free foot's instep. That is not a closed grasp of a prop, and a closed grip with no grasp throws. Use an **open hand** with a `pin` goal on the palm to the foot's dorsum, and leave the fingers relaxed.
- **Arms.** Forward arms: `lockAngle` on `shoulder.elev` 85–95, plane 90.
- **Goblet.** Kettlebell horn handles (missing).
- **Poses.** Two keys. The box variants need a `bottom` pause of about 0.6 s.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Free knee taps the target | Free knee 0–2 cm above the target at the bottom; no load. "tap your free leg's knee at the end of the … lowering phase." | Catalog |
| Free leg position (shrimp, skater) | Free thigh within 30° of vertical (pointing down); free knee ≥ 90° (skater), ≥ 130° (shrimp). "bending that side's knee greater than 90 degrees while keeping its thigh directed down." | Catalog |
| Arms forward | `shoulder.elev` 80–100 in the forward plane. "Raise your arms up with straight elbows until they are approximately parallel with the ground." | Catalog |
| Stance heel down | Stance heel ≤ 12 mm off the floor. | Catalog; [SLS nonstance 2021] |
| Lean held onto the box | Trunk angle change from just above the box to sitting ≤ 5°. "strive to maintain the same degree of forward lean that you had right before reaching the box." | Catalog |
| No plop | Descent speed in the last 10 cm ≤ the average descent speed. "Try not to speed up your descent right before reaching the box." | Catalog |
| Free foot off the floor (box) | Free heel ≥ 3 cm above the floor throughout. "Keep your free leg's foot off the ground throughout the set." | Catalog |
| Knee over the foot | Stance knee within 4 cm of the hip–second-toe line seen from the front. | [SLS kinematics] (valgus is the classic fault) |

**Muscles.**

- Catalog: glutes and quadriceps primary (adductors primary for the box squats), with abductors (and adductors for shrimp and skater) secondary.
- Free-leg position changes gluteus maximus activity ([SLS nonstance 2021]).
- With the free leg behind, trunk and hip flexion are greater and knee flexion smaller ([SLS kinematics]); that fits the shrimp and skater leaning more than the box squat.

**Clipping and realism risks.**

- The free foot in the shrimp and skater must not touch the target before the knee: "bend your knee enough that your foot will not contact the elevated object before your knee". With the knee at the deck, the foot rises behind. Check the foot stays ≥ 2 cm above the deck.
- Shrimp: the hand-on-foot pin must not pull the shoulder into an extreme. The hand reaches back at about hip height; `shoulder.plane` near −90 (behind) and `shoulder.elev` about 30–50.
- Box squat: the free heel must clear the floor at the bottom, and the hamstrings and glutes must not sink into the box's front edge.
- At 35° the ankle is at the engine limit. If a pose needs more, the trunk will lean further; accept a 45° lean rather than raising the target.

**Variants.**

| slug | what differs | default load | tempo | unilateral handling | conflicts |
|---|---|---|---|---|---|
| `partial-range-of-motion-shrimp-squat` | Free foot held behind by the same-side hand; other arm forward; knee taps a target. | 0 | lower 2.5, bottom 0.2, raise 1.5, top 0.5 | Right leg stands; mirror | The target is a 0.15 m deck, lower than the catalog's mid-shin start. Photo shows a pad on the target (optional). |
| `partial-range-of-motion-skater-squat` | Free knee > 90° unsupported; both arms forward. | 0 | as above | as above | Same target note. |
| `bodyweight-single-leg-box-squat` | Sit back to a 0.51 m box; free leg forward; arms forward; pause. | 0 | lower 2.5, bottom 0.6, raise 1.5, top 0.4 | as above | Photos show a 0.445 m flat bench; plyo box is 0.51 m. Either is in the catalog; the bench is lower and harder. |
| `single-leg-goblet-box-squat` | As above with a goblet kettlebell. | 16 `total` | as above | as above | Horn handles; same box note. |

### Family: Deficit kettlebell deadlift (1 exercise; nearest existing builder or spec: none for kettlebells. Hinge checks in `docs/form/hinges.md`; step placement as in `src/exercises/dumbbell-bulgarian-split-squat.ts`)

**Movement.**

- **Setup.** Two `aerobic-step`s, one under each foot, each turned `yawDeg` 90 so its 0.38 m width runs side to side and its 0.92 m length runs front to back. Step centres at x ±0.32, so the inner faces are at ±0.13 and the kettlebell (about 0.21 m wide) fits between them on the floor. Feet centred at x ±0.20 ("near shoulder width stance"), toes slightly out (10–20°), the bell's handle "between the middle of your feet".
- **Bottom (start).**
  - The handle top is at about 0.22 m. Relative to the soles at 0.15 m, that is 0.07 m above the feet, against about 0.22 m in a floor kettlebell deadlift.
  - Hips about 0.60–0.65 m up, shoulders over the handle.
  - Hip 95–110, knee 70–85, `ankle.dorsi` 20–25, trunk lean 45–55°, spine neutral (`lumbar.flex` ≤ 15) (**estimates**).
  - [Rogacion 2024] finds more ankle, knee, hip and trunk flexion at a deficit start; the catalog says to "keep your lower back flat at the bottom" and use "a deadlift technique rather than squatting the weight up".
- **Top.** Standing tall: hip and knee ≤ 5°, arms straight, the bell hanging at the thighs.
- **Load path.** The kettlebell hangs from both hands (overlapping or side by side on the handle) between the legs.

**Engine notes.**

- **Support.** Standing, both feet `plantFootFlat` at y 0.15 on their steps.
- **Grip.** `carryProp` of `prop-kettlebell` gripped with both hands on its one `grip` handle. The handle is about 0.13 m wide, so two hands fit side by side. Use `keepGraspSpan` for both hands on one handle.
- **Prop size.** `prop-kettlebell` is a 16 kg model and a grasped prop can't be scaled. Competition bells share one size from 8 to 32 kg, so show the 16 kg mesh and set `defaultLoadKg` independently. A heavier cast-iron bell is bigger, so if the prop represents cast iron, add a 32 kg mesh.
- **Poses.** Two keys, no extras. The rep starts from the floor, as in a deadlift: the bottom is the dead stop.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Flat back at the bottom | `lumbar.flex` ≤ 15 at the start; trunk lean 40–60°. "pick a height that allows you to keep your lower back flat at the bottom of the rep." | Catalog; [Rogacion 2024] |
| Hinge, not squat | Hip flexion exceeds knee flexion by ≥ 15° at the bottom (**estimate**). "should still allow you to use a deadlift technique rather than squatting the weight up." | Catalog |
| Feet on the steps | Whole soles on the decks (≤ 12 mm gap); no heel hanging off. "with the soles of your feet completely on the elevated surfaces." | Catalog |
| Handle under mid-foot | Handle within 5 cm of the line between the mid-feet, seen from the side. | Catalog |
| Lockout | Hip and knee ≤ 5° at the top, no lean back (trunk ≤ 5° behind vertical). | `docs/form/hinges.md` |
| Brace | Not measurable as a pose. "take a deep 'belly breath'." | Catalog |

**Muscles.** Catalog: glutes and adductor magnus primary; hamstrings, quadriceps, lower back, upper back and forearms secondary.

**Clipping and realism risks.**

- Hands and kettlebell between the knees. Knee centres at about x ±0.18 at the bottom, the bell's body ±0.105, so clearance is tight. Toes out 15° opens the knees.
- The bell must sit on the floor, not in a step: inner step faces ±0.13 against bell ±0.105.
- The catalog asks for ≤ 10 cm; the step is 15 cm (see Equipment).

**Variants.**

| slug | what differs | default load | tempo | unilateral handling | conflicts |
|---|---|---|---|---|---|
| `deficit-kettlebell-deadlift` | Only variant. | 32 `total` | lift 1.2, top 0.5, lower 2, bottom 0.5 (touch and reset) | Bilateral | Deck 15 cm vs the catalog's ≤ 10 cm. |

### Family: Landmine hinges (2 exercises; nearest existing builder or spec: none for the landmine. Hinge checks in `docs/form/hinges.md`, `src/machines/landmine.ts`)

**Movement.**

- **Landmine Romanian deadlift.**
  - The lifter faces the pivot with the bar's free end between the feet; the plates sit 0.3–0.4 m in front of the hands, toward the pivot. "With straight elbows, firmly grasp the end of the bar with your hand cupped around it and fingers interlocked." Near shoulder-width stance.
  - Top: hands at about y 0.75. The bar end is 2.2 m from the pivot, so the bar pitch is asin(0.64/2.2) ≈ **17°**.
  - Bottom ([Lee 2018]: hip 80 ± 16°, knee 34 ± 13°): hands at about y 0.42, between knee and mid-shin, bar pitch about **8°**.
  - The tip moves 0.07 m toward the lifter during the descent (2.2 cos 17° → 2.2 cos 8°), which matches "Continue keeping your elbows straight with the bar just in front of your legs".
  - Trunk lean at the bottom 60–75°, knee 20–35°, spine neutral.
- **Single-leg landmine Romanian deadlift (no catalog instructions).**
  - The lifter stands side-on to the bar, holding the bar end in one hand ([SL landmine RDL]), and hinges on one leg.
  - The free leg extends behind in line with the trunk: free `hip.flex` 0 to −10 relative to the pelvis, so the pelvis pitches with the trunk.
  - Bottom: trunk 65–80°, stance knee 15–25°, hand at about mid-shin (y 0.35), bar pitch about 6–7°.
  - The hand opposite the stance leg holds the bar (common practice, **unsourced**).
- **Hand force** (Equipment item 4; plates against the collar, 20 kg bar):
  - RDL with 40 kg of plates: at 12° pitch, cos 12° × (10.1 + 0.83 × 40) ≈ **42 kg**.
  - Single-leg with 20 kg: about **26 kg**.

**Engine notes.**

- **Bar.** `landmine` machine at the origin with `barEnd` driven each frame. `prop-barbell` placed from the pivot through the grip point.
- **Grasp.** Both hands on a new `tip` point anchor (Equipment item 1). The palms cup the bar's end with fingers interlocked, which is not a closed wrap around the shaft. Use a `cup` preset if one exists, or open hands with a `pin` of each palm to the tip.
- **Distance goal.** `within(|grip − pivot| − 2.2, −0.005, 0.005)`.
- **Plates.** One sleeve only (Equipment item 2).
- **Load.** Interim: a fixed `direction` perpendicular to the bar at mid-arc (pitch 12°, so about 12° off vertical toward the pivot), with `share` set from the hand force above.
- **Single-leg.** The yaw is not 0: the bar lies along the lifter's side. Set `landmineMachine({yawDeg: 90})` so the bar runs along X, and let the sleeve follow `barEnd`.
- **Support.** Standing; single-leg uses `plantFootFlat` on the stance foot with the free leg passive. Two keys, no extras.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Sit back, bar close | Hands within 8 cm in front of the shins or knees at the bottom (tip moves toward the body). "Rather than thinking about 'bending over,' focusing on 'sitting back' … Avoid letting the bar drift forward." | Catalog |
| Knees mildly bent | Knee 15–40° at the bottom. "While letting your knees mildly bend…" | Catalog; [Lee 2018] |
| Flat back | `lumbar.flex` ≤ 15 throughout; "keep your lower back flat, chest up." | Catalog |
| Elbows straight | Elbow ≤ 10° throughout. | Catalog |
| No lean back at lockout | Trunk ≤ 5° behind vertical at the top. "Avoid leaning back at the top through excessive lower back arching." | Catalog |
| Single-leg: hips square | Pelvic rotation about the vertical ≤ 10°; free leg in line with the trunk (±15°). | [SL landmine RDL] |
| Plates off the floor | Plate rim ≥ 2 cm above the floor at the bottom. "If you notice that full-diameter weight plates … contact the ground before hamstring flexibility determines your … depth, exclusively load" smaller plates. | Catalog |

**Muscles.** Catalog for both: hamstrings, glutes and adductor magnus primary; forearms, lower back and upper back secondary.

**Clipping and realism risks.**

- At 8° pitch the plate centre (r 1.82 m) sits at 0.11 + 1.82 sin 8° = 0.36 m, so a 20 kg plate (radius 0.225) clears the floor by about 0.14 m. Deeper hinges (5°) close that to 0.05 m.
- The plates lie in front of the shins: they must not clip the legs at the bottom, when the tip is closest to the body.
- On the single-leg RDL the bar lies beside the stance leg. The shaft must not cross through that leg.

**Variants.**

| slug | what differs | default load | tempo | unilateral handling | conflicts |
|---|---|---|---|---|---|
| `landmine-romanian-deadlift` | Two hands on the tip, facing the pivot. | 60 `total` (bar + 40 kg plates) | lower 2, bottom 0.3, raise 1.5, top 0.5 | Bilateral | — |
| `single-leg-landmine-romanian-deadlift` | One hand, side-on to the bar, one leg. | 40 `total` | lower 2.5, bottom 0.3, raise 1.5, top 0.5 | Right leg stands, left hand holds; mirror | No catalog instructions. Hand and leg pairing unsourced. |

### Family: Landmine squats (3 exercises; nearest existing builder or spec: `src/exercises/_squat.ts` checks; `docs/form/squats.md`)

**Movement.**

- **Goblet squat.**
  - The lifter faces the pivot with the tip at the chest, resting "on the bases of your palms … with your elbows bent", elbows "tucked slightly in front of your sides". Feet "near shoulder width apart with your toes pointing mildly out" (centres about 0.32–0.38 m, toes out 15–25°).
  - Top: tip at about y 1.30, bar pitch asin(1.19/2.2) ≈ **33°**; the tip is 1.85 m from the pivot horizontally.
  - Bottom ("thighs … fairly close to being parallel"): hip about y 0.50, tip at about y 0.90, pitch ≈ **21°**, horizontal 2.05 m. The tip moves **0.20 m back** toward the lifter, so the lifter sits back into the bar.
  - Bottom joints: knee 110–125, hip 95–115, `ankle.dorsi` 25–33, trunk lean 25–35° (**estimates**; the leverage lets the trunk stay more upright than a free goblet squat).
- **Bottoms-up landmine goblet squat.**
  - Same hold, but each rep starts from the bottom with the plate resting on a box: "Select an object with a height that will allow the bar to start at the bottom of your squat."
  - With the bottom pitch at 21°, the plate's centre is at 0.11 + 1.82 sin 21° = 0.76 m, so a 20 kg plate's lowest point is at 0.535 m. The `plyo-box` on its 0.51 m face fits, matching the catalog's "plyometric box with a height of 18in (46cm)" within 5 cm.
- **Landmine hack squat (no catalog instructions).**
  - The lifter faces **away** from the pivot with the bar end "resting on one shoulder against the base of your neck while leaning slightly back" ([Landmine hack squat], MuscleWiki), feet shoulder-width and a little in front.
  - Top: shoulder at about y 1.45, pitch ≈ 37°.
  - Bottom: shoulder at about y 1.00, pitch ≈ 24°. The bar end moves 0.24 m away from the pivot, which is forward for the lifter.
  - Trunk stays near vertical (−5 to +10°), knees travel forward: knee 110–125, hip 85–100, ankle 25–35 (at the limit).
  - Both hands steady the bar just below the tip (**estimate**).
- **Hand or shoulder force** (40 kg total = 20 kg of plates, mid-pitch 27°): cos 27° × (10.1 + 0.83 × 20) ≈ **24 kg**. Hack squat with 40 kg of plates at 30°: about **37 kg**.

**Engine notes.**

- **Goblet hold.** Palms cradle the tip. Use the `tip` anchor; an open-hand or cup contact as in the landmine RDL, not a closed grasp.
- **Hack squat.** The bar rests on the body: a **gap**.
  - Pin the tip to a shoulder point (upper trapezius, beside the neck) with a `pin` goal, and add a `keepApart` so the shaft clears the head.
  - Hands hold the sleeve (`sleeve` handle, Equipment item 1).
  - The load sits at the shoulder, not the hands. If loads can only attach to grasps, put the load on the hands as a stand-in and say so in the spec.
- **Lever load.** Spherical pivot; interim fixed direction.
- **Bottoms-up.**
  - Place the plyo box under the plate at bottom pitch: the plate's lowest point at about 1.70 m horizontal from the pivot. The box's near edge should be 5 cm beyond that point, centre about 1.45 m.
  - The rep runs bottom → top → bottom, with a 1 s rest at the bottom.
  - The load transfer to the box at the bottom can't be shown: shares are fixed per spec. Keep the load on the hands.
- **Poses.** Two keys each, no extras.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Tip at the chest | Tip within 8 cm of the sternum throughout (goblet). "keeping the end of the bar directly in front of your chest." | Catalog |
| Elbows tucked | Upper arms 10–30° in front of the trunk, close to the sides. | Catalog |
| Feet flat | Whole sole down; ≤ 12 mm heel lift. "Keep the entire sole of each foot … firmly planted." | Catalog |
| Depth | Thigh within 15° of parallel at the bottom (goblet). | Catalog |
| Back neutral | `lumbar.flex` ≤ 15 and `thoracic.flex` ≤ 20. "Avoid rounding your lower back or letting your chest cave down." | Catalog |
| Knees over the toes | Knee within 4 cm of the hip–second-toe line seen from the front. | `docs/form/squats.md` |
| Hack: torso upright | Trunk lean ≤ 10°; feet a little in front of the hips at the top. | [Landmine hack squat] (Onnit, MuscleWiki) |
| Bottoms-up: plate rests on the box | Plate rim within 1 cm of the box top at the bottom. | Catalog |

**Muscles.**

- Goblet and bottoms-up (catalog): glutes, quadriceps and adductors primary; lower back and upper back secondary.
- Hack squat (catalog): quadriceps primary; glutes and adductors secondary.

**Clipping and realism risks.**

- **Goblet: plates between the knees at the bottom.** The plates are 0.4 m ahead of the tip, at about 1.65–1.70 m from the pivot horizontally, 0.75 m up, radius 0.225. The knees, at 1.85–1.95 m and x ±0.20, sit 0.15–0.25 m behind the plates' back face; the plate thickness is ±0.03 at x 0. The knees clear but the plates' path must be checked.
- **Bottoms-up:** the box must not hit the knees: knees at about 1.85–1.90 m from the pivot and 0.45–0.50 m up, box top at 0.51 m. The box's near face must stay ≤ 1.80 m from the pivot.
- **Hack squat:** the bar end must not intersect the neck or head. The shaft runs from the shoulder down and back toward the pivot behind the lifter, so it passes behind the shoulder blade on that side. Check the scapula and the arm.

**Variants.**

| slug | what differs | default load | tempo | unilateral handling | conflicts |
|---|---|---|---|---|---|
| `landmine-goblet-squat` | Facing the pivot, tip at the chest. | 40 `total` | lower 2, bottom 0.3, raise 1.5, top 0.5 | Bilateral | — |
| `bottoms-up-landmine-goblet-squat` | Starts at the bottom with the plate on a 0.51 m box. | 40 `total` | raise 1.5, top 0.5, lower 2, bottom 1 (rest on box) | Bilateral | Catalog suggests 46 cm; the box is 51 cm. |
| `landmine-hack-squat` | Facing away; bar end on one shoulder. | 60 `total` | lower 2, bottom 0.3, raise 1.5, top 0.5 | The bar sits on one shoulder. Depict one side; the catalog's laterality is "bilateral", so no mirror is needed. | No catalog instructions; catalog bodyweight fraction 0 looks wrong for a squat (others in the family are 0.759). |

### Family: Landmine reverse lunge (1 exercise; nearest existing builder or spec: `src/exercises/smith-machine-split-squat.ts`)

**Movement.**

- **Setup.** The lifter stands facing the pivot with the tip "directly next to the side of your body that will be your stepping leg", gripped "with a straight elbow and an overhand grip, resulting in your palm facing backward", with no gap between the end of the bar and the thumb. Hip-width stance.
- **Top.** Hand at about y 0.75, bar pitch about 17°, the bar running forward from the hip to the pivot (yaw about 5° off the midline).
- **Rep.** Step back about 0.75–0.90 m "in a straight line", land on the forefoot, lower "until you can gently tap the ground with your rear leg's kneecap", stand, step back in.
- **Bottom.**
  - Front: knee 90–100, hip 80–95, `ankle.dorsi` 15–25.
  - Rear: hip −5 to −15, knee 90–105, `toes.ext` 45–60.
  - Trunk lean 5–15°.
  - The hand drops to about y 0.30, so the pitch is about 5°.
  - The tip moves back about 0.09 m (2.2 cos 17° → 2.2 cos 5°), with the lifter.
- **Hand force.** 20 kg of plates at about 11°: cos 11° × (10.1 + 0.83 × 20) ≈ **26 kg** in one hand.
- **Load path.** "Shift your weight into your leg that is further away from the bar." The bar is on the stepping-leg side, so the front leg is the far one.

**Engine notes.**

- **Ideal: four waypoints, cycle.**
  1. Standing.
  2. Rear foot landed.
  3. Bottom tap.
  4. Back at waypoint 2, then step back in.
- The rear foot leaves and rejoins its contact, the same **gap** as the step-ups.
- **Simplification:** a two-key split squat from the landed split stance (waypoint 2 to waypoint 3). It loses the step and is not the same exercise; I recommend waiting for per-waypoint contacts.
- **Grip.** One hand on the `sleeve` handle at the tip, closed overhand (Equipment item 1).
- **Lever load.** Spherical; interim fixed direction near vertical (the pitch is small).
- **Support.** `stance: "staggered"` at waypoints 2–4, as the Smith split squat does.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Rear knee taps | Rear kneecap 0–2 cm above the floor; no share. "until you can gently tap the ground with your rear leg's kneecap." | Catalog |
| Front foot flat | Front heel ≤ 12 mm up throughout. "Keep the entirety (heel, inside of forefoot, and outside of forefoot) of your front foot in contact with the ground." | Catalog |
| Rear forefoot | Rear heel up; `toes.ext` 40–65. "contacting the ground with your forefoot (ball of your foot and bottom of your toes)." | Catalog |
| Straight-line step | Feet 12–25 cm apart side to side. | Catalog |
| Arm straight | Working elbow ≤ 10°. | Catalog |
| Plates clear the floor | Plate rim ≥ 2 cm off the floor at the bottom. "If you notice that full-diameter weight plates … contact the ground…" | Catalog |

**Muscles.** Catalog: glutes, quadriceps and adductors primary; forearms secondary.

**Clipping and realism risks.**

- At 5° pitch a 20 kg plate's lowest point is at 0.11 + 1.82 sin 5° − 0.225 ≈ 0.045 m. That clears, but only just; use 15 kg plates (radius 0.20) if a check fails.
- The shaft runs beside the stepping leg's thigh. Keep it ≥ 3 cm clear as the leg steps back.

**Variants.**

| slug | what differs | default load | tempo | unilateral handling | conflicts |
|---|---|---|---|---|---|
| `landmine-reverse-lunge` | Only variant. | 40 `total` | step back 0.8, lower 1.5, bottom 0.2, raise 1.2, step in 0.8 | Bar in the right hand, right leg steps back; mirror | Needs per-waypoint contacts. |

### Family: Landmine presses (5 exercises; nearest existing builder or spec: none for landmine presses. `src/exercises/_dumbbell-press.ts` for press checks)

**Movement.** All face the pivot. Each pose is the hand on a sphere about the pivot: r = 2.2 m at the tip, about 2.05 m at the Viking handle. Shoulder at about y 1.46 standing. Arm reach from shoulder to grip about 0.62 m, or 0.58 m with two hands on the tip (**estimates**).

- **Landmine chest press (two hands).**
  - Start: tip at the chest (y 1.30), pitch ≈ 33°, near shoulder-width stance. "assume a 'proud chest' posture."
  - Press "upward and outward" to straight elbows. End: tip at about y 1.70, pitch ≈ **46°**, the hands moving about 0.33 m forward and 0.40 m up.
  - Elbows from about 120–130° to ≤ 10°.
  - Shoulders: `shoulder.elev` from 20–30 (elbows by the sides) to 60–70 in the forward plane (90).
  - Trunk lean 0–10° forward at lockout.
  - Hand force (20 kg plates, mid-pitch 40°): ≈ **20 kg**.
- **Single-arm landmine press.**
  - Start: tip "slightly in front of that side's shoulder", y about 1.40, pitch ≈ 36°, "elbow … by your side or slightly in front of it". Staggered stance with the non-working foot a small step forward.
  - "Press the bar upward and mildly forward until you have fully straightened your elbow" ("punching upward and outward").
  - End: tip at about y 1.83, pitch ≈ **50°**.
  - Bar yaw about 5° toward the working side.
  - Hand force (10 kg of plates, mid 43°): ≈ 0.73 × (10.1 + 8.3) ≈ **13 kg**.
- **Half-kneeling single-arm landmine press (no catalog instructions).**
  - The knee is down on the pressing side, the opposite foot forward ([HK landmine press]): front knee 85–95, front hip 80–95, rear knee on the floor, rear hip −5 to −10, rear toes tucked.
  - Shoulder at about y 1.01. Start tip y 0.95, pitch ≈ 22°. End tip y 1.47, pitch ≈ **38°**.
  - Trunk upright, ribs down.
- **Landmine push press (no catalog instructions; laterality "asymmetrical").** Depicted as a **single-arm** push press with a square hip-width stance ([Landmine push press], Trainwell). Primary muscles include the triceps, as a push press's lockout does.
  1. Rack: as the single-arm press start.
  2. Dip: knees 15–25°, hips 10–15°, trunk vertical, `root.y` down 0.06–0.10 ("a shallow dip of a few inches").
  3. Drive: legs extend and the heels may rise (`ankle.dorsi` −10 to −20) as the bar leaves the shoulder.
  4. Lockout: as the single-arm press end.
- **Landmine Viking press (no catalog instructions).**
  - A Viking handle slid onto the sleeve gives two neutral grips about 0.45 m apart (Equipment item 6) at r about 2.05 m.
  - Start: grips at shoulder height (y 1.45), pitch ≈ **41°**.
  - End: arms straight, grips at about y 1.83 (pitch ≈ 57°), or about 60° with a 10° forward lean.
  - Within the sleeve's 70° limit. `shoulder.elev` reaches about 130–140 in a plane near 60–90.
  - Hand force (25 kg of plates, mid 50°): 0.64 × (22.3 + 45.5)/2.05 ≈ **21 kg** (both hands).

**Engine notes.**

- **Grip.**
  - Two hands on the `tip` (chest press), a closed overhand palm around the tip for single-arm work. The catalog says to cup it: "Allow the end of the bar to rest on the bases of your palms."
  - New `viking_L/R` handles for the Viking press.
- **Lever load.** Spherical; interim fixed direction perpendicular to the bar at mid-arc (about 40° from vertical, tilted toward the lifter). The single-arm presses also need the small yaw.
- **Support.**
  - Standing; `stance: "staggered"` for the single-arm press.
  - Half-kneeling: planted, with contacts: front foot `plantFootFlat`, rear knee point `restOnPlane` on the floor, rear toes `plantFootOnToeBreak`. Check a knee contact is supported; it is the same need as the split squats' knee tap, but here it carries load (share about 0.3–0.4, **estimate**).
- **Poses.**
  - Two keys for the strict presses.
  - Push press: four waypoints, cycle (rack → dip → drive → lockout → back to rack).
- **Extras.** None; the landmine sleeve follows `barEnd`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Glutes and core braced, no lean back | Trunk ≤ 5° behind vertical throughout; `lumbar.flex` ≥ −10 (no hyperextension). "avoid leaning your torso back via excessive lower back arching." | Catalog |
| Elbow under the bar at the start | Upper arm within 0–30° in front of the trunk ("by your side or slightly in front of it, rather than being behind your side"). | Catalog |
| Full lockout | Elbow ≤ 10° at the top. "until you have fully straightened your elbow." | Catalog |
| Press path | Hand moves both up and forward (forward ≥ 0.2 m, up ≥ 0.3 m for standing presses). "Press the bar upward and outward." | Catalog |
| Staggered stance (single arm) | Non-working foot 10–25 cm ahead. "Take a small step forward on the side you are not training." | Catalog |
| Half-kneeling stack | Front shin within 10° of vertical; rear thigh within 10° of vertical; trunk ≤ 10°. Sleeve 6–8 in (0.15–0.20 m) in front of the knee. | [HK landmine press] |
| Push press dip | Knee 15–25° at the bottom of the dip; trunk ≤ 5°; dip ≤ 0.10 m. | [Landmine push press] |

**Muscles.**

- Catalog: anterior deltoid primary for all five; the push press adds the triceps.
- Secondary: lateral deltoid, triceps, upper trapezius and serratus. The chest presses add the chest; the Viking press adds the upper back.
- No landmine EMG found. [Saeterbakken 2013] shows that less stable presses raise deltoid EMG.

**Clipping and realism risks.**

- The plates (0.3–0.4 m ahead of the tip) pass in front of the face during the press. At pitch 40° the plate centre is at 0.11 + 1.82 sin 40° = 1.28 m up and 1.39 m from the pivot, 0.4–0.5 m ahead of the face. Clear, but check the front edge of the plates against the head at full lockout.
- Single-arm: the bar runs diagonally across in front of the body. The shaft must clear the non-working shoulder.
- Half-kneeling: at start pitch 22° the plates' lowest point is 0.11 + 1.82 sin 22° − 0.225 = 0.57 m. Clear.
- Viking: the handle frame must not clip the face at the start, when the grips are at shoulder height either side of the head.

**Variants.**

| slug | what differs | default load | tempo | unilateral handling | conflicts |
|---|---|---|---|---|---|
| `landmine-chest-press` | Two hands on the tip; tip at the chest. | 40 `total` | lower 2, bottom 0.3, raise 1.2, top 0.4 | Bilateral | — |
| `single-arm-landmine-press` | One hand; staggered stance. | 30 `total` | as above | Right arm presses, left foot forward; mirror | — |
| `half-kneeling-single-arm-landmine-press` | Kneeling on the pressing side's knee. | 30 `total` | as above | Right arm, right knee down; mirror | No catalog instructions. |
| `landmine-push-press` | Single-arm push press; dip and drive. | 35 `total` | dip 0.4, drive 0.3, top 0.4, lower 1.5, bottom 0.3 | Right arm; mirror | No catalog instructions. Catalog laterality is "asymmetrical": single-arm assumed. |
| `landmine-viking-press` | Viking handle, two neutral grips. | 45 `total` | lower 2, bottom 0.3, raise 1.2, top 0.4 | Bilateral | No catalog instructions; handle missing. |

### Family: Jammer presses (2 exercises; nearest existing builder or spec: `src/exercises/plate-loaded-machine-shoulder-press.ts` for lever-arm loading. **The machine is missing**)

**Movement (no catalog instructions; [Jammer arms]).**

- The lifter stands between two lever arms, facing away from their pivots, with the neutral handles at the shoulders: palms facing in, elbows under the handles, feet hip-width.
- **Strict:** press up and forward along the arms' arc to straight elbows.
  - Handles from about y 1.45 to about y 1.85, moving about 0.30 m forward.
  - `shoulder.elev` from 30–45 to 120–140 in a plane of 70–90.
  - Elbows from about 120° to ≤ 10°.
- **Push press:** the same with a dip (knees 15–25°, `root.y` −0.06 to −0.10) and leg drive before the press.
- **Arms.** 1.22 m long (Rogue). The pivot height and spacing aren't published: estimate pivots 0.30–0.50 m up, 1.0–1.2 m apart, with the handles about 0.45–0.55 m apart.

**Engine notes.**

- **Needs a new `jammer` machine.** Two arm nodes, each a single-axis lever with a `pressDeg` extra (L and R), handles `handle_L/R` (vertical, 32 mm across), and horns for plates.
- **Load.** `hornLoad` per arm: the existing single-axis lever code fits, because each arm rotates about one horizontal axis.
- **Interim (not recommended).** Two landmines and two bars side by side.
- **Support.** Standing, both feet; push press needs four waypoints like the landmine push press.

**Form points.** No catalog text, and the sources give no measurable cues beyond lockout. Use the landmine press rows above: no lean back, full lockout, elbows under the handles at the start, dip ≤ 0.10 m.

**Muscles.**

- Catalog: anterior deltoid primary (the push press adds the triceps).
- Secondary: lateral deltoid, triceps, upper trapezius, upper back and serratus.

**Clipping and realism risks.**

- The arms pass beside the head and shoulders. Each arm runs from the pivot behind and below to the handle, so it crosses near the trapezius at the start; check its clearance.
- Plates on the horns sit near the handles and must clear the forearms.

**Variants.**

| slug | what differs | default load | tempo | unilateral handling | conflicts |
|---|---|---|---|---|---|
| `jammer-strict-press` | Strict press. | 20 `perSide` (plates per arm) | lower 2, bottom 0.3, raise 1.2, top 0.4 | Bilateral | No instructions; machine missing; mapped to `landmine` by the equipment map. |
| `jammer-push-press` | Dip and drive. | 30 `perSide` | dip 0.4, drive 0.3, top 0.4, lower 1.5, bottom 0.3 | Bilateral | As above. |

### Family: Landmine rotation and anti-rotation (2 exercises; nearest existing builder or spec: none. `src/machines/landmine.ts` yaw node)

**Movement (no catalog instructions).**

- **Anti-rotation** ([Landmine rotation], Catalyst Athletics: "hips, knees and feet stay still and only the upper body moves").
  - Face the pivot in a shoulder-width stance, arms straight, both hands on the tip at about chest height (y 1.25–1.35, pitch ≈ 35°).
  - Move the bar side to side in a small arc, about ±25–35° of bar yaw. The hands travel about 0.8–1.0 m across, mostly from the shoulders.
  - The trunk rotates ≤ 15° and the pelvis ≤ 5°.
- **Rotation** ([Landmine rotation], Bodybuilding.com landmine 180s: "rainbow arc from hip to hip").
  - Arms straight, both hands on the tip. Sweep from beside one hip (yaw about ±50–60°, pitch ≈ 15–18°) over the top (yaw 0, pitch ≈ 35–40°) to the other hip.
  - The trunk and hips turn 30–45° each way and the back foot pivots.
- **Hand force** (10 kg of plates): at the top, cos 38° × (10.1 + 8.3) ≈ **14.5 kg**; at the hip (17°) ≈ **17.6 kg**.

**Engine notes.**

- **Poses.** `loopMode: "pingpong"` across three waypoints: left extreme, centre (top), right extreme. A two-key spec can't sweep through the top.
- **Lever load.** The yaw changes ±60°, so a fixed `direction` load is wrong for most of the arc. This family needs the spherical lever load (Equipment item 4). Without it, **leave both out**.
- **Spine.** Needs axial rotation. Check that `lumbar` and `thoracic` expose a rotation axis; the summary of the axes I checked lists flexion only. If they don't, the anti-rotation can still be shown (its trunk barely turns), but the rotation can't.
- **Feet.** The back foot pivoting needs a foot contact that rotates: `plantFootOnToeBreak` with heel lift on the trailing side at each extreme.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Arms straight | Elbows ≤ 15° throughout. | [Landmine rotation] (Bodybuilding.com) |
| Anti-rotation: hips still | Pelvic yaw ≤ 5°; feet fixed; knees still. | [Landmine rotation] (Catalyst) |
| Rotation: hips and trunk turn together | Pelvic yaw 20–45° each way; back heel lifts at the extreme. | [Landmine rotation] (Bodybuilding.com) |
| Arc | Rotation: tip from beside the hip (y ≤ 0.85) to the top (y ≥ 1.25). | [Landmine rotation] |
| Back neutral | `lumbar.flex` ≤ 15; no side-bend beyond 15°. | — (estimate) |

**Muscles.** The catalog lists none ("n/a", bodyweight fraction 0). The sources name obliques, rectus abdominis, transverse abdominis and shoulders. I found no EMG.

**Clipping and realism risks.** At the hip the plates (0.3–0.4 m ahead of the tip, toward the pivot) sweep low beside the front leg. At 17° pitch their centre is at about 0.64 m up: a 20 kg plate reaches down to 0.42 m, near the knee. Use 10 kg plates (radius 0.16).

**Variants.**

| slug | what differs | default load | tempo | unilateral handling | conflicts |
|---|---|---|---|---|---|
| `landmine-anti-rotation` | Small arc, hips still. | 30 `total` | each side 1.2, pause 0.3 | Both sides in one rep (pingpong) | No instructions; muscles n/a. |
| `landmine-rotation` | Hip-to-hip arc, hips turn. | 30 `total` | each side 1.5, pause 0.3 | Both sides in one rep | As above. |

### Family: Landmine rows (4 exercises; nearest existing builder or spec: `src/exercises/_rows.ts` helpers, `src/exercises/single-arm-dumbbell-row-elbow-in.ts`)

**Movement.** The hips and knees hold a fixed hinge while the arm or arms row the plated end of the bar upward. "Keep your torso in a fixed hinged position as you maintain the same angle of bend in your hips and knees throughout your set."

- **Neutral-grip and overhand-grip landmine T-bar rows.**
  - The lifter straddles the bar facing **away** from the pivot, "a little behind the weight plates".
  - Hands on a handle "contact[ing] the bearing", at about r 1.75 m from the pivot. The neutral grips are 0.11 m apart (V-bar); the overhand handles are "slightly outside shoulder width", 0.45–0.50 m apart.
  - Hinge: trunk 45–55° from vertical ("slightly more upright torso position"), hips 70–85, knees 20–30.
  - Bottom (arms straight): shaft at about y 0.68, pitch ≈ **19°**.
  - Top: hands up about 0.28 m, pitch ≈ **29°**.
  - Elbows:
    - Neutral grip: "tucked fairly close to your sides", flare 10–25°.
    - Overhand grip: "naturally flare", flare 40–60°.
  - Scapulae from protracted (`clavicle.prot` +10 to +20) to retracted (−15 to −25).
- **Single-arm landmine row.**
  - The lifter stands "directly to one side of the barbell and slightly behind the plates with the landmine's pivot point behind you". Hand on the shaft "just behind the bearing", neutral grip, at r about 1.74.
  - The same hinge, the elbow tucked (flare 10–25°), and the same pitch range.
- **Meadows row.**
  - The lifter stands side-on near the sleeve end with a "moderately staggered stance": the near-bar foot back, the far foot's inner edge "in line with the barbell". Lunge-like hinge: trunk 60–75°, front knee 30–45, rear knee 20–35.
  - Overhand grip on the **end of the sleeve** (r about 2.10). Elbow "upward and out to your side", flare 50–70°.
  - Bottom: hand at about y 0.50, pitch ≈ 11°. Top: hand at about y 0.82, pitch ≈ 20°.
  - The free hand rests on the front knee or thigh. That is common practice, not in the catalog text; the photo is unclear.
- **Hand forces** (plates at about r 1.85, 20 kg bar, **estimates**):
  - T-bar rows with 40 kg of plates at 24°: 0.914 × (22.3 + 74)/1.75 ≈ **50 kg**.
  - Single-arm row with 30 kg: ≈ **41 kg**.
  - Meadows row with 30 kg at r 2.10, 15°: ≈ **36 kg**.

**Engine notes.**

- **Grip.**
  - Neutral T-bar: `prop-v-bar` as the double-D handle, hung under the shaft against the collar (Equipment item 5).
  - Overhand T-bar: a new attachment (missing).
  - Single-arm: the existing `prop-barbell` `grip` at x about 0.62–0.65 (shaft, inside the collar).
  - Meadows: a new `sleeve` handle (radius 0.025).
- **Bar and support.** `landmineMachine({barEnd})`. Standing, both feet `plantFootFlat`; Meadows uses `stance: "staggered"`, and the non-working hand on the knee uses `braceHandOnSurface` (or a `pin` to the thigh).
- **Yaw.**
  - T-bar and single-arm: bar along Z, lifter facing −Z (rotate the figure 180°).
  - Meadows: the bar perpendicular to the lifter's facing direction. Rotate the machine `yawDeg` 90.
- **Load.** Spherical lever; interim fixed direction perpendicular to the bar at 24°, which is nearly vertical with a small tilt.
- **Poses and tempo.** Two keys, `PULL_TEMPO` and `PULL_PHASES`, as the other rows use. Row checks come from `_rows.ts`: `elbowBehind`, `flareDeg`, `forearmTilt`, `bladesTogether`, `bladesApart`, `armsStraight`, `controlledReturn`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Fixed hinge | Trunk angle change ≤ 5°; hip and knee change ≤ 5° between keys. "maintain the same angle of bend in your hips and knees throughout your set." | Catalog |
| Back neutral | `lumbar.flex` ≤ 15. "keeping your lower back flat, chest up." | Catalog; [Fenwick 2009] |
| Arms straight at the bottom | Elbow ≤ 10° at the bottom, with tension (the plates don't rest on the floor). "lift the bar just high enough that you can experience resistance from the weight when your elbows are fully straight." | Catalog |
| Elbow path | Flare: neutral and single-arm 10–25°; overhand T-bar 35–60°; Meadows 50–75° (Gill bands). | Catalog; [Gill, SBS] |
| Full range | Elbows level with or behind the torso at the top (`elbowBehind` ≥ 0). "Pull through your available range of motion." | Catalog |
| Scapulae | Retract at the top (`bladesTogether`), protract at the bottom (`bladesApart`). "pulling your shoulder blades together." | Catalog |
| Staggered stance (Meadows) | Near-bar foot 0.25–0.40 m behind the other. | Catalog |

**Muscles.**

- Catalog for the T-bar and single-arm rows: lats, posterior deltoid, rhomboids, trapezius and teres major primary; biceps, forearms and upper trapezius secondary (the T-bar rows add the lower back).
- Meadows: posterior deltoid, rhomboids and trapezius primary; lats are absent and the lateral deltoid is secondary, which fits its flared elbow.
- [Fenwick 2009] covers lumbar loading in standing bent-over rows. There is no landmine row EMG.

**Clipping and realism risks.**

- **Plates against the chest.** In the T-bar rows the plates are 0.05–0.15 m ahead of the hands (the lifter faces away from the pivot). At the top a 20 kg plate's upper edge reaches about 1.20 m, against the leaning chest at 1.05–1.15 m. The catalog warns of exactly this: full-size plates "can physically constrain the range of motion for your row by contacting your chest". Use **10 kg plates** (radius 0.16).
- **Shaft between the legs.** At the hips, about r 1.30, the shaft is 0.11 + 1.30 sin 29° = 0.74 m up at the top, which is crotch height when hinging. Widen the stance (feet 0.40–0.45 m apart) and check the shaft against the inner thighs and pelvis.
- **Meadows:** the plates hang beside the near-bar (rear) leg. With 20 kg plates at 11° the rim is at 0.11 + 1.83 sin 11° − 0.225 = 0.23 m. That clears the floor; check the knee.
- **Single-arm row:** the plates sit beside the lead shin.

**Variants.**

| slug | what differs | default load | tempo | unilateral handling | conflicts |
|---|---|---|---|---|---|
| `neutral-grip-landmine-t-bar-row` | V-bar under the shaft at the collar; elbows tucked. | 60 `total` (bar + 4 × 10 kg) | `PULL_TEMPO` | Bilateral | `prop-v-bar` stands in for a landmine double-D handle. |
| `overhand-grip-landmine-t-bar-row` | Horizontal-handle attachment, overhand, slightly outside shoulder width; elbows flare. | 60 `total` | `PULL_TEMPO` | Bilateral | Attachment missing. |
| `single-arm-landmine-row` | One hand on the shaft at the collar; beside the bar. | 50 `total` | `PULL_TEMPO` | Right arm; mirror | Photos blurry. |
| `meadows-row` | Side-on, staggered, overhand on the sleeve end; elbow flares. | 50 `total` | `PULL_TEMPO` | Right arm, right (near-bar) foot back; mirror | Needs the sleeve handle. |

### Family: Chest-supported T-bar rows and the T-bar Kelso shrug (5 exercises; nearest existing builder or spec: `src/exercises/chest-supported-overhand-grip-t-bar-row.ts`)

**Movement.**

- **Setup, from the existing spec.** Heels 0.05 m up the 35° footplate, sternum 0.22 m up the pad, knees about 10°, `root.pitch` about 55. Lever from ≥ 2° (off the stopper) at the bottom.
- **Neutral grip.**
  - `neutral_L/R` handles at x ±0.11, palms facing in. Elbows "tucked fairly close to your sides": flare 10–25°.
  - Top: elbows level with or behind the torso, `clavicle.prot` −25 to −10.
  - Lever travel about 3° → 22–26° (**estimate**: the hands rise about 0.40 m at a 1.24 m handle radius on a 0.62 m arm).
- **Semi-neutral grip.** New handles angled "outward and backward". Flare toward "close to 45-degree angles with your torso toward the end of the lifting phase": 38–52°.
- **Underhand grip.**
  - Outer straight handles at x ±0.27, palms facing forward (`forearm.pron` −70 to −90). Elbows tucked, flare 10–25°.
  - The catalog: "this underhand variation can only be practiced on machines whose outer handles are directed straight out" — the canonical machine's are.
- **Wide grip.**
  - Hands "clearly outside shoulder width": centres at x ±0.33–0.36. Elbows "flare out meaningfully": 60–80°.
  - Wide rows stop shorter: lever about 3° → 18–20° (**estimate**).
- **T-bar Kelso shrug.**
  - Elbows straight throughout; only the shoulder blades move.
  - Bottom: lever at about 2–3° after the catalog's setup ("lower it until your elbows are straight … allow the weight to pull your shoulder blades fully apart"): `clavicle.prot` +15 to +25.
  - Top: "Pull your shoulder blades as far back as you can": `clavicle.prot` −20 to −28. The lever reaches about 6–8° (about 7 cm of retraction at a 1.24 m handle radius).
  - Grip: overhand outer handles, as in the catalog photo.

**Engine notes.**

- **Base.** Reuse the overhand spec's skeleton: planted on chest and feet, `extras: 1` (`liftDeg`), `LEVERAGE` 0.75, the lean hint and `extraStart` [3].
- **Handles.**
  - Neutral: `neutral_L/R` (exists).
  - Underhand: `overhand_L/R` (exists) with the forearm supinated.
  - Wide: `overhand_L/R`, extended to 0.20 m (Equipment item 8).
  - Semi-neutral: new `semi_L/R`.
- **Kelso.** Add `lockAngle` on `elbow.flex` ≤ 8. `extraEnd` about [7]. Shoulder elevation and plane stay nearly constant; the motion is all `clavicle.prot`.
- **Tempo.** `PULL_TEMPO` for the rows. Kelso: lower 1.5, bottom 0.5, raise 1, top 1 ("hold the squeeze", **estimate**).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Chest stays on the pad | Chest contact gap ≤ 2 cm throughout; pad at the collarbone ±8 cm (existing check). "Keep your torso in contact with the chest pad throughout the set rather than arching your lower back." | Catalog |
| Feet on the plates | Soles within 12 mm of the footplate (existing check). "most stable when the entirety of the soles of your feet are in contact with the foot plates." | Catalog |
| Flare per grip | Neutral and underhand 10–25°; semi-neutral 38–52°; wide 60–80° (existing overhand: 35–55). | Catalog; [Gill, SBS] |
| Range | Elbows level with or behind the torso at the top. "Pull through your full range of motion." | Catalog |
| Scapulae | `bladesTogether` at the top, `bladesApart` at the bottom. | Catalog |
| Kelso: arms straight | Elbow ≤ 8° at both keys. "while keeping your elbows straight." | Catalog |
| Kelso: protraction and retraction | `clavicle.prot` ≥ +12 at the bottom, ≤ −18 at the top. "your shoulder girdles should resemble a slouched posture … pulled forward beyond their normal resting position." | Catalog |
| Kelso: plates off the floor | Plate rim ≥ 2 cm above the floor. "The weight plates you select should not touch the ground during this exercise." | Catalog |

**Muscles.**

- Catalog for the neutral, semi-neutral and underhand rows: lats, posterior deltoid, rhomboids, trapezius and teres major primary; biceps, forearms and upper trapezius secondary.
- Wide grip: lats move to secondary.
- Kelso shrug: rhomboids and trapezius (upper, middle, lower) primary; forearms secondary.

**Clipping and realism risks.**

- Underhand at the outer handles: the forearms must clear the pad's sides at the top. The handles are at x ±0.27 and the pad is 0.42 wide (x ±0.21).
- Wide grip: on the existing 0.14 m handles, the hands overhang the handle ends; extend the handles or narrow to x ±0.29 (see Equipment).
- Kelso: the handles move only about 7 cm. Make sure the motion is visible: the clavicle and scapula motion must read in the side and back camera views.
- Kelso: the lever's bottom stop must stay ≥ 2° so the lever isn't resting.

**Variants.**

| slug | what differs | default load | tempo | unilateral handling | conflicts |
|---|---|---|---|---|---|
| `chest-supported-neutral-grip-t-bar-row` | Neutral handles; elbows tucked. | 45 `total` (plates on the sleeve) | `PULL_TEMPO` | Bilateral | — |
| `chest-supported-semi-neutral-grip-t-bar-row` | Semi-neutral handles; flare about 45°. | 40 `total` | `PULL_TEMPO` | Bilateral | Handles missing. The catalog says to substitute the neutral or overhand row on machines without them. |
| `chest-supported-underhand-grip-t-bar-row` | Outer handles, palms forward. | 40 `total` | `PULL_TEMPO` | Bilateral | — |
| `chest-supported-wide-grip-t-bar-row` | Outer handles at their ends; wide flare. | 30 `total` | `PULL_TEMPO` | Bilateral | Handles too short for the full cue. |
| `t-bar-kelso-shrug` | Arms straight; scapular retraction only. | 50 `total` | lower 1.5, bottom 0.5, raise 1, top 1 | Bilateral | — |

### Family: Plate-loaded machine rows and the machine Kelso shrug (3 exercises; nearest existing builder or spec: `src/exercises/neutral-grip-plate-loaded-machine-row.ts`)

**Movement.**

- **Setup, from the existing spec.** Seated, chest on the pad, `SEAT_Z` −0.27, `LEVERAGE` 0.48, load direction (0, 0.34, 0.94).
- **Overhand grip.**
  - `overhand_L/R` at x ±0.21 (hands 0.42 m apart), palms down.
  - "adjust the seat to a height that situates your shoulders approximately level with the horizontal handles": the handles are at y 1.29 and a seated shoulder at about 1.08 + `seatOffset`. Raise the seat to +0.10 and check the remaining 0.1 m offset.
  - Elbows "naturally flare": 40–60°. Top: elbows level with or slightly behind the torso.
  - Lever `pullDeg` from about −5 to about 35–40 (**estimate**).
- **Wide grip.**
  - Hands "clearly outside shoulder width": centres at x ±0.29–0.32, needing the longer handles (Equipment item 9).
  - Seat so the "horizontal handles [are] level with the middle of your chest".
  - Flare 60–80°. `pullDeg` to about 30–35.
- **Machine Kelso shrug.**
  - Arms straight, scapulae only.
  - `pullDeg` from about −3 (scapulae protracted, `clavicle.prot` +15 to +25) to about +5 (retracted, −20 to −28): about 7 cm of handle travel on the 0.86 m lever.
  - Grip: overhand handles; the catalog allows "any grip".

**Engine notes.**

- **Base.** Reuse the neutral spec: seated support with the chest-pad rest contact, passive legs, `extras: 1` (`pullDeg`).
- **Overhand.** Swap the grasp to `overhand_L/R` with `forearm.pron` about +80.
- **Wide.** Needs the longer handles.
- **Kelso.** `lockAngle` on the elbows, `extraStart` [−3], `extraEnd` [5].
- **Single-arm reach.** "If your machine does not have an adjustable chest pad … grasp one handle at a time." Not depicted.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Chest on the pad | Chest gap ≤ 2 cm. "Keep your chest in contact with the chest pad throughout the set." | Catalog |
| Arms straight at the start | Elbow ≤ 10° at the bottom. "Reach fully forward with straight elbows." | Catalog |
| Flare per grip | Overhand 40–60°; wide 60–80°. | Catalog; [Gill, SBS] |
| Range | Elbows level with or slightly behind the torso at the top. | Catalog |
| Handle height | Overhand: handles within 8 cm of shoulder height. Wide: within 8 cm of mid-chest. | Catalog |
| Kelso | As the T-bar Kelso: elbows ≤ 8°, `clavicle.prot` ≥ +12 bottom, ≤ −18 top. "As a cue, you can imagine pinching a pencil between your shoulder blades." | Catalog |

**Muscles.**

- Catalog for the overhand row: lats, posterior deltoid, rhomboids, trapezius and teres major primary.
- Wide row: lats secondary.
- Kelso shrug: rhomboids and trapezius primary; forearms secondary.

**Clipping and realism risks.**

- Overhand handles 0.1–0.2 m above the shoulders put the arms in more shoulder flexion than intended. Check `shoulder.elev` at the start is ≤ 100.
- Wide grip: on the existing handles the hands overhang. Extend them.
- Kelso: the motion is small; frame the camera on the upper back.

**Variants.**

| slug | what differs | default load | tempo | unilateral handling | conflicts |
|---|---|---|---|---|---|
| `overhand-grip-plate-loaded-machine-row` | Overhand handles; flare 40–60°. | 20 `perSide` | `PULL_TEMPO` | Bilateral (iso-lateral levers move together) | Handle height vs. shoulder: check. |
| `wide-grip-plate-loaded-machine-row` | Wide overhand; flare 60–80°. | 15 `perSide` | `PULL_TEMPO` | Bilateral | Handles too short. |
| `plate-loaded-row-machine-kelso-shrug` | Arms straight; scapulae only. | 25 `perSide` | lower 1.5, bottom 0.5, raise 1, top 1 | Bilateral | — |

### Family: Dumbbell seal rows (2 exercises; nearest existing builder or spec: `src/exercises/chest-supported-dumbbell-row-elbows-out.ts`)

**Movement.**

- **Setup.** Prone on a **flat** bench raised so the arms hang straight without the dumbbells touching the floor: "Elevate it to the level where you…" can row through the full range. Torso and thighs flat on the pad, chin tucked, head slightly up ("tucking your chin and lifting your head slightly up to keep your face off the bench").
- **Bench height.** Three `aerobic-step`s stacked under each bench end puts the pad at 0.895 m (Equipment). Arms hang from the shoulders about 0.10 m below the pad top; the hand is 0.62 m lower (about 0.18 m up) and the dumbbell head reaches about 0.10 m up (**estimate**).
- **Bottom.** Arms straight down, `shoulder.elev` 85–95 in the forward plane, `clavicle.prot` +10 to +20.
- **Elbows-in.**
  - Elbows "tucked by your sides", flare 0–20°, "forearms close to being perpendicular to the ground". Palms neutral.
  - Pull "toward your hip" in an arc.
  - Top: elbows level with or slightly behind the torso, `clavicle.prot` −15 to −25.
- **Elbows-out.** "flare your elbows about 45 degrees away from your sides" (40–50°), palms "diagonally back and in", as in the existing elbows-out spec.

**Engine notes.**

- **Base.** Reuse `chest-supported-dumbbell-row-elbows-out.ts`, with the bench at `backAngleDeg` 0 and raised: place the bench at y +0.45 with three steps under each end. Contacts:
  - chest and thighs on the pad (`restOnPlane`, prone);
  - feet free, hanging off the end, or the toes resting on the bench's far end (**estimate**: the photos show the legs along the bench).
- **Lifter placement.** The torso must sit so the shoulders are past the bench's head end ("allows your arms to hang straight down toward the floor without being obstructed by the objects you used to elevate it"). With the steps under the bench's legs and the shoulders ≥ 0.15 m beyond the steps' footprint, the arms hang clear.
- **Hands.** `carryProp` ×2, `grip: "hang"`.
- **Poses.** Two keys, `PULL_TEMPO`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Torso stays down | Chest gap ≤ 2 cm throughout. "Keep your torso in contact with the bench throughout the set rather than arching your lower back." | Catalog |
| Arms straight at the bottom | Elbow ≤ 10°. "until your arms are directed down toward the ground with straight elbows." | Catalog |
| Elbows in | Flare ≤ 20° (elbows-in). | Catalog |
| Elbows out | Flare 40–50° (existing check ±8 around 45). "Aim to flare your elbows about 45 degrees." | Catalog |
| Forearms vertical (elbows-in) | `forearmTilt` ≤ 12°. "keeps your forearms close to being perpendicular to the ground." | Catalog |
| Range | Elbows level with or slightly behind the torso. | Catalog |
| Dumbbells off the floor | Dumbbell head ≥ 3 cm above the floor at the bottom. | Catalog |
| Head | Neck neutral; face clear of the pad. | Catalog |

**Muscles.** Catalog for both: lats, posterior deltoid, rhomboids, trapezius and teres major primary; biceps, forearms and upper trapezius secondary.

**Clipping and realism risks.**

- The stacked steps must not stand under the arms: keep them ≥ 0.15 m back from the shoulders.
- The dumbbells must clear the floor (0.10 m estimate) and the steps.
- The face must not sink into the pad.
- Three stacked aerobic steps is a plausible home setup but would look improvised. A `seal-row-bench` machine (already named in `equipment-map.ts`) would look right.

**Variants.**

| slug | what differs | default load | tempo | unilateral handling | conflicts |
|---|---|---|---|---|---|
| `dumbbell-seal-row-elbows-in` | Elbows tucked, pull toward the hips. | 22.5 `perSide` | `PULL_TEMPO` | Bilateral | Catalog support is "flat bench and aerobic steps" (with risers); the photo shows a dedicated seal bench. |
| `dumbbell-seal-row-elbows-out` | Elbows flare 45°. | 17.5 `perSide` | `PULL_TEMPO` | Bilateral | As above. |

## Not feasible as a two-pose rep

These need waypoints, per-waypoint contacts, a missing machine, or an engine feature.

| slug | why | recommendation |
|---|---|---|
| `standing-accentuated-eccentric-bodyweight-calf-raise` | Up on two feet, down on one: four waypoints, and the support changes mid-rep. | Build with waypoints. If contacts can't change per waypoint, hover the free foot 1 cm above the deck. |
| `standing-accentuated-eccentric-dumbbell-calf-raise` | Same. | Same. |
| `bodyweight-step-up`, `dumbbell-step-up`, `goblet-step-up` | The trail foot leaves the floor and lands on the step: three waypoints with a contact change. | Two-key simplification (trail foot hovers beside the lead foot) is acceptable. |
| `landmine-reverse-lunge` | Step back, lunge, step in: four waypoints with a contact change. | **Leave out** until per-waypoint contacts exist; a two-key landmine split squat isn't the same exercise. |
| `landmine-push-press` | Dip, drive, lockout, lower: four waypoints. | Build with waypoints. |
| `jammer-push-press` | Dip and drive, and the jammer is missing. | **Leave out** until a `jammer` machine exists. |
| `jammer-strict-press` | Two-key, but the jammer is missing. | **Leave out** until a `jammer` machine exists. |
| `landmine-rotation` | Hip-to-hip arc through the top: three waypoints, pingpong. The yaw swings ±60°, so it needs the spherical lever load and spine rotation. | **Leave out** until the spherical lever load and spine rotation exist. |
| `landmine-anti-rotation` | Side-to-side arc: three waypoints. Needs the spherical lever load. | **Leave out** until the spherical lever load exists. |
| `bottoms-up-landmine-goblet-squat` | Two keys, but the load moves to the box at the bottom. | Build; keep the load on the hands and note it. |
| `landmine-hack-squat` | Two keys, but the bar rests on the shoulder, not in the hands. | Build with a `pin` and a hand stand-in. |

All 17 landmine exercises (the jammer aside) also need these engine pieces before the first one can be built: the barbell `tip` and `sleeve` handles, one-sleeve plates, the pivot-distance goal and `barEnd` wiring. The rotations also need the spherical lever load. The step and box families can be built today, except that goblet holds need kettlebell horn handles.

## Coverage check

| # | slug | family |
|---|---|---|
| 1 | `single-leg-dumbbell-calf-jump` | Calf and tibialis raises |
| 2 | `standing-accentuated-eccentric-bodyweight-calf-raise` | Calf and tibialis raises |
| 3 | `standing-accentuated-eccentric-dumbbell-calf-raise` | Calf and tibialis raises |
| 4 | `standing-on-step-bodyweight-calf-raise` | Calf and tibialis raises |
| 5 | `standing-on-step-single-leg-bodyweight-calf-raise` | Calf and tibialis raises |
| 6 | `standing-on-step-single-leg-dumbbell-calf-raise` | Calf and tibialis raises |
| 7 | `heels-elevated-tib-raise` | Calf and tibialis raises |
| 8 | `bodyweight-forward-step-down` | Step-downs |
| 9 | `goblet-forward-step-down` | Step-downs |
| 10 | `bodyweight-lateral-step-down` | Step-downs |
| 11 | `dumbbell-lateral-step-down` | Step-downs |
| 12 | `goblet-lateral-step-down` | Step-downs |
| 13 | `bodyweight-reverse-step-down` | Step-downs |
| 14 | `dumbbell-reverse-step-down` | Step-downs |
| 15 | `goblet-reverse-step-down` | Step-downs |
| 16 | `bodyweight-step-up` | Step-ups |
| 17 | `dumbbell-step-up` | Step-ups |
| 18 | `goblet-step-up` | Step-ups |
| 19 | `bodyweight-front-foot-elevated-split-squat` | Front-foot-elevated split squats |
| 20 | `dumbbell-front-foot-elevated-split-squat` | Front-foot-elevated split squats |
| 21 | `goblet-front-foot-elevated-split-squat` | Front-foot-elevated split squats |
| 22 | `kettlebell-front-foot-elevated-split-squat` | Front-foot-elevated split squats |
| 23 | `offset-dumbbell-front-foot-elevated-split-squat` | Front-foot-elevated split squats |
| 24 | `offset-kettlebell-front-foot-elevated-split-squat` | Front-foot-elevated split squats |
| 25 | `partial-range-of-motion-shrimp-squat` | Single-leg squats to a target |
| 26 | `partial-range-of-motion-skater-squat` | Single-leg squats to a target |
| 27 | `bodyweight-single-leg-box-squat` | Single-leg squats to a target |
| 28 | `single-leg-goblet-box-squat` | Single-leg squats to a target |
| 29 | `deficit-kettlebell-deadlift` | Deficit kettlebell deadlift |
| 30 | `landmine-romanian-deadlift` | Landmine hinges |
| 31 | `single-leg-landmine-romanian-deadlift` | Landmine hinges |
| 32 | `landmine-goblet-squat` | Landmine squats |
| 33 | `bottoms-up-landmine-goblet-squat` | Landmine squats |
| 34 | `landmine-hack-squat` | Landmine squats |
| 35 | `landmine-reverse-lunge` | Landmine reverse lunge |
| 36 | `landmine-chest-press` | Landmine presses |
| 37 | `single-arm-landmine-press` | Landmine presses |
| 38 | `half-kneeling-single-arm-landmine-press` | Landmine presses |
| 39 | `landmine-push-press` | Landmine presses |
| 40 | `landmine-viking-press` | Landmine presses |
| 41 | `jammer-strict-press` | Jammer presses |
| 42 | `jammer-push-press` | Jammer presses |
| 43 | `landmine-anti-rotation` | Landmine rotation and anti-rotation |
| 44 | `landmine-rotation` | Landmine rotation and anti-rotation |
| 45 | `neutral-grip-landmine-t-bar-row` | Landmine rows |
| 46 | `overhand-grip-landmine-t-bar-row` | Landmine rows |
| 47 | `single-arm-landmine-row` | Landmine rows |
| 48 | `meadows-row` | Landmine rows |
| 49 | `chest-supported-neutral-grip-t-bar-row` | Chest-supported T-bar rows and Kelso shrug |
| 50 | `chest-supported-semi-neutral-grip-t-bar-row` | Chest-supported T-bar rows and Kelso shrug |
| 51 | `chest-supported-underhand-grip-t-bar-row` | Chest-supported T-bar rows and Kelso shrug |
| 52 | `chest-supported-wide-grip-t-bar-row` | Chest-supported T-bar rows and Kelso shrug |
| 53 | `t-bar-kelso-shrug` | Chest-supported T-bar rows and Kelso shrug |
| 54 | `overhand-grip-plate-loaded-machine-row` | Plate-loaded machine rows and Kelso shrug |
| 55 | `wide-grip-plate-loaded-machine-row` | Plate-loaded machine rows and Kelso shrug |
| 56 | `plate-loaded-row-machine-kelso-shrug` | Plate-loaded machine rows and Kelso shrug |
| 57 | `dumbbell-seal-row-elbows-in` | Dumbbell seal rows |
| 58 | `dumbbell-seal-row-elbows-out` | Dumbbell seal rows |
