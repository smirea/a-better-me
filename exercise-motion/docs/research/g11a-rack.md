# Power rack: barbell squats, rack pulls, good mornings, lunges, pin presses, rollouts

47 exercises, all tier 1 on the built `power-rack` with `prop-barbell` or `prop-safety-squat-bar` and plates; nothing in the group file is `missing`. They fall into 16 families. Half the group (21) is back, front, box, pin and safety-bar squats that one squat builder grown from `src/exercises/barbell-back-squat.ts` can produce. The rest are good mornings, rack pulls, static and stepping lunges, overhead pin presses, a floor press, a Z press, three barbell rollouts, a calf raise, a Nordic curl and a squat walkout. The equipment exists, but the engine has gaps:

1. **The rack's safeties stop at 1.5 m.** The midpoint and lockout pin presses need them at about 1.67 m and 1.93 m.
2. **A bar that sets down on pins or a box, or rests in the elbow crooks.** In 13 exercises the bar comes to a dead stop on the safeties (3 rack pulls, 2 pin squats, 3 pin presses, the pin good morning) or the lifter sits on a box (4 box squats), while the load list stays constant. The Zercher squat carries the bar where no anchor exists.
3. **Props that don't exist yet:** lifting straps (strap front squat), a squat pad (Nordic anchor), and the small plates a Nordic anchor needs: `loadedBar` always picks the largest plates.
4. **Stepping and walking lunges move a foot off the floor and back,** which needs waypoints with per-waypoint contacts. The walking lunge also travels.

Numbers marked *(derived)* come from the 1.78 m rig's standing joint positions measured with `fk(makePose(POSTURE_HINTS.standing))`: hip 0.947 m, knee 0.512 m, ankle 0.075 m, shoulder joint 1.436 m, traps anchor 1.477 m, upperBack anchor 1.387 m, frontRack 1.442 m (z +0.075), forehead 1.687 m, head top 1.777 m, shoulder joint to grip with a straight arm ≈ 0.68 m. Kneeling (`POSTURE_HINTS.kneeling`) puts the hip at 0.50 m, the knee at 0.067 m and the ankle at 0.067 m; `supineFloor` puts the shoulder joints at y 0.122, 0.49 m toward −Z from the root, with the head toward −Z. Numbers marked *unsourced* are my estimate. Web search was available; every sourced number has a URL below.

## Sources

- **[Fry 1993]** Fry AC, Aro TA, Bauer JA, Kraemer WJ. A comparison of methods for determining kinematic properties of three barbell squat exercises. *J Hum Mov Stud* 24:83–95. As quoted in Illmeier & Rechberger 2023, https://pmc.ncbi.nlm.nih.gov/articles/PMC10143703/ — high-bar trunk 46 ± 5° above horizontal at the bottom; already the basis of `trunkLeanAtBottom` in `barbell-back-squat.ts`.
- **[Glassbrook 2017]** Glassbrook DJ, Helms ER, Brown SR, Storey AG. A review of the biomechanical differences between the high-bar and low-bar back-squat. *J Strength Cond Res* 31(9):2618–34. https://pubmed.ncbi.nlm.nih.gov/28570490/ — high bar: more knee flexion, less hip flexion, more upright, deeper. Low bar: more hip flexion and forward lean, more erector, adductor and glute EMG; high bar more quadriceps EMG.
- **[Glassbrook 2019]** Glassbrook DJ et al. The high-bar and low-bar back-squats: a biomechanical analysis. *JSCR* 33:S1–S18. https://openrepository.aut.ac.nz/handle/10292/12171 — hip 111–121°, knee 113–124°, ankle 30–33° at full depth (see `docs/form/squats.md`).
- **[HB-LB EMG 2020]** Muscle activation varies between high-bar and low-bar back squat (2020). https://pubmed.ncbi.nlm.nih.gov/32551198/ — the low bar works the trunk muscles harder in both phases.
- **[Wretenberg 1996]** Wretenberg P, Feng Y, Arborelius UP. High- and low-bar squatting techniques during weight-training. *MSSE* 28(2):218–24. https://pubmed.ncbi.nlm.nih.gov/8775157/ — hip to knee moment ratios, as used by `hipKneeMomentRatio`.
- **[Lorenzetti 2018]** Lorenzetti S et al. How to squat? *BMC Sports Sci Med Rehabil* 10:14. https://pmc.ncbi.nlm.nih.gov/articles/PMC6050697/ — shoulder-width stance with about 20° of toe-out.
- **[Gullett 2009]** Gullett JC, Tillman MD, Gutierrez GM, Chow JW. A biomechanical comparison of back and front squats in healthy trained individuals. *JSCR* 23(1):284–92. https://pubmed.ncbi.nlm.nih.gov/19002072/ — the front squat recruits the muscles as well as the back squat, with lower knee compressive force and knee extensor moment.
- **[Yavuz 2015]** Yavuz HU, Erdağ D, Amca AM, Aritan S. Kinematic and EMG activities during front and back squat variations in maximum loads. *J Sports Sci* 33(10):1058–66. https://pubmed.ncbi.nlm.nih.gov/25630691/ — the back squat shows significantly more trunk lean; knee kinematics don't differ.
- **[Swinton 2012]** Swinton PA, Lloyd R, Keogh JW, Agouris I, Stewart AD. A biomechanical comparison of the traditional squat, powerlifting squat, and box squat. *JSCR* 26(7):1805–16. https://rgu-repository.worktribe.com/output/248374/ — the box squat (wide stance) keeps the shin more vertical and moves the centre of mass back. The peak spine and ankle moments are lowest in the box squat; the hip moments are largest in the wide-stance squats.
- **[McBride 2010]** McBride JM et al. Comparison of kinetic variables and muscle activity during a squat vs. a box squat. *JSCR* 24(12):3195–9. https://pubmed.ncbi.nlm.nih.gov/21132859/ — peak force and power are similar; muscle activity is generally higher in the free squat than the box squat.
- **[SSB 2024]** Safety-squat bar vs traditional barbell back squat. *JSCR* (2024). https://www.pubmed.gov/38595263/ — 1RM about 123 kg on the barbell against 117 kg on the safety squat bar; more hip flexion with the barbell, more knee flexion with the SSB.
- **[Vantrease 2021]** Vantrease WC et al. Muscle activation of the safety squat bar vs barbell back squat (abstract). https://eld.bl.uk/catalog/100159211381_0x000001; summarised with the other SSB studies at https://www.strongerbyscience.com/safety-bar-squats/ — a main effect of bar on EMG, with the barbell higher for hamstrings and vastus lateralis in the summary. Coaching summary, not primary data.
- **[Hatfield coaching]** Hatfield squat setup: https://powerliftingtechnique.com/hatfield-squat/ and https://www.artofmanliness.com/strength/fitness/how-to-hatfield-squat/ — a safety squat bar on the back, hands on a second bar or handles on the rack at about navel to waist height, for balance and an upright torso. Coaching sources; no study.
- **[Vigotsky 2015]** Vigotsky AD, Harper EN, Ryan DR, Contreras B. Effects of load on good morning kinematics and EMG activity. *PeerJ* 3:e708. https://peerj.com/articles/708 — from 50 to 90% 1RM knee flexion rises with load while hip, lumbar and ankle angles stay about the same; hamstring and erector EMG rise with load. It quotes McGill 2009: an unloaded good morning flexes the hip about 55° and the lumbar spine about 20°.
- **[NSCA Coach 11.4]** Exercise progressions after posterior chain injury. https://dxpprod.nsca.com/globalassets/education/articles/coaches/11.4/nsca-coach-_-issue-11.4.3-exercise-progressions-for-resuming-strength-training-following-posterior-chain-muscle-injury.pdf — the good morning progresses the torso toward parallel to the floor.
- **[Lee 2018]** Lee S et al. Conventional and Romanian deadlift EMG, kinetics and kinematics. *J Exerc Sci Fit*. https://pmc.ncbi.nlm.nih.gov/articles/PMC6323186/ — the RDL's hip 80 ± 16°, knee 34 ± 13°; the hamstrings' passive end range used by `barbell-romanian-deadlift.ts`.
- **[Escamilla 2000]** Escamilla RF et al. A three-dimensional biomechanical analysis of sumo and conventional style deadlifts. *MSSE* 32(7):1265–75. https://pubmed.ncbi.nlm.nih.gov/10912892/ — conventional deadlift kinematics: a hip-width stance, the bar over the midfoot, the hips leading the lift.
- **[Rippetoe 2006]** Rippetoe M. A biomechanical analysis of the deadlift. *CrossFit Journal* 51. https://library.crossfit.com/free/pdf/51-2006_AnalysisofDeadlift.pdf — the rack pull's pins sit just below the knee at about the tibial tuberosity; the bar stays over the midfoot and the shoulder blades over the bar. Practitioner article.
- **[Schellenberg 2015]** Schellenberg F, Taylor WR, Lorenzetti S. Exercise specific loading conditions and movements of squats, lunges, goodmornings and deadlifts. *ISBS Proceedings*. https://isbs2015.sciencesconf.org/57232/2015_ISBS_Biomechanical_analysis_of_different_strength_exercises_Revision.pdf — lunge step 70–85% of leg length; front and rear knee and hip moments.
- **[Lunge moments]** Single-leg squat, forward and reverse lunge comparison, *J Athl Train* 50(10):1011 (2015). https://pmc.ncbi.nlm.nih.gov/articles/PMC4641539 — and Biomechanical comparison of forward and lateral lunges at varying step lengths, https://pubmed.ncbi.nlm.nih.gov/23584319/: the forward lunge loads the hip more than the reverse lunge; the reverse lunge has the lower knee moment.
- **[Farrokhi 2008]** Farrokhi S et al. Trunk position influences the kinematics, kinetics, and muscle activity of the lead lower extremity during the forward lunge exercise. *JOSPT* 38(7):403–9. https://pubmed.ncbi.nlm.nih.gov/18591759/ — leaning the trunk forward in a lunge raises the hip extensor impulse and activity; an upright trunk doesn't change the knee's.
- **[Step length 2023]** Effects of step lengths on biomechanical characteristics of lower extremity during split squat movement. *Front Bioeng Biotechnol* 11:1277493. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10667687/ — a longer step works the hip extensors more and changes the knee extensors little; a step equal to leg length suits strength training.
- **[Helme 2020]** Helme M et al. Is the rear foot elevated split squat unilateral? *JSCR*. https://pubmed.ncbi.nlm.nih.gov/32796420/ — the front foot carries 84 ± 4% of the vertical force (see `docs/form/squats.md`).
- **[Saeterbakken 2013]** Saeterbakken AH, Fimland MS. Effects of body position and loading modality on muscle activity and strength in shoulder presses. *JSCR* 27(7):1824–31. https://pubmed.ncbi.nlm.nih.gov/23096062/ — seated presses show about 25% less posterior deltoid EMG than standing ones; the standing barbell press has a higher 1RM than the standing dumbbell press.
- **[Lyfta, partial-range bench]** https://www.lyfta.app/articles/floor-press-vs-bench-press — reports a 10RM study in which upper-half range presses produced the highest triceps EMG. A secondary blog source; I could not find the original paper, so it is unverified.
- **[Sconce 2021]** Sconce E et al. Agreement between methods and terminology used to assess the kinematics of the Nordic hamstring exercise. *J Sports Sci*. https://www.pubmed.gov/34459716/ (full text https://core.ac.uk/download/477903746.pdf) — the break-point angle is 41 ± 8.1° measured from horizontal.
- **[Nordic BPA EMG 2024]** Nordic break-point and biceps femoris EMG. https://pmc.ncbi.nlm.nih.gov/articles/PMC11401651/ — biceps femoris EMG falls after the break point.
- **[Nordic shank slope 2021]** Lower-leg slope and the Nordic. https://pmc.ncbi.nlm.nih.gov/articles/PMC8057708 — raising the shank's slope moves the break point to a smaller knee flexion angle.
- **[Nordic EMG]** https://pmc.ncbi.nlm.nih.gov/articles/PMC8219264 and Hirose et al. https://pmc.ncbi.nlm.nih.gov/articles/PMC12225368/ — the Nordic drives the hamstrings very hard. Whether biceps femoris or semitendinosus leads depends on the knee angle and the variation; at shallow knee flexion biceps femoris rises.
- **[Escamilla 2010]** Escamilla RF et al. Core muscle activation during Swiss ball and traditional abdominal exercises. *JOSPT* 40(5):265–76. https://pubmed.ncbi.nlm.nih.gov/20436242/ — the roll-out and the pike produce more rectus abdominis activity than most exercises tested.
- **[Marchetti]** Isometric ab-wheel roll-out at different shoulder angles. https://www.scielo.br/j/medical/a/BK4tJ3s4p95tKh86MKPTy4P/?lang=en — rectus abdominis activity rises significantly from shoulder flexion 0° to 90° to 150°.
- **[Rogue bumpers]** Rogue KG plates. https://www.roguefitness.com/rogue-kg-competition-plates-iwf and https://www.roguefitness.com/kg-rogue-bumpers — 20 kg bumper: 450 mm across, 54–55 mm (training/competition) to 82.6 mm (HG) thick.
- **[DeForest 2014; Natera]** Split squat front-leg share (about 70%, 65–75%), as quoted with sources in `docs/form/squats.md`.
- **[Link-chain model 2025]** Decoding the contribution of shoulder and elbow mechanics to barbell kinematics in bench and overhead press. *J Funct Morphol Kinesiol* 10:322. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12372072/ — elbow extensors contribute little early in a press and dominate near full extension.
- **[Schoenfeld 2015]** Schoenfeld BJ, Ogborn DI, Krieger JW. Effect of repetition duration during resistance training on muscle hypertrophy. *Sports Med* 45(4):577–85. https://pubmed.ncbi.nlm.nih.gov/25601394/ — reps of 0.5–8 s grow muscle alike.
- **[Form refs]** This repo's `exercise-motion/docs/form/squats.md` (back, Smith and split squats), `hinges.md` (RDL, Smith good morning, calf raise), `presses.md` and `shoulders-core.md`.

No study measures a rack pull at a given pin height, a Zercher, Hatfield or Z press, a pin press, a floor press against the bench press directly, a front-foot-elevated split squat, or a barbell (rather than wheel) rollout. The nearest studies above stand in, and the numbers they don't give are marked *(derived)* or *unsourced*.

## Equipment

Nothing in this group is listed as `missing`: every exercise resolves to `power-rack` plus `prop-barbell` or `prop-safety-squat-bar` and `prop-plates`. What follows is the state each family needs and what the existing pieces can't do.

### `power-rack` (all 47)

Built: uprights at x = ±0.60, front uprights at z ≈ +0.35, J-hooks on the front uprights' inner faces (`hookY`, the cradle under a racked bar, clamped 0.35–1.85 m, lip 0.052 m), safeties running front to back at x = ±0.5345 through the whole depth (`safetyY`, the arms' top surface, clamped 0.2–1.5 m), pull-up bar at 2.21 m. The lifter stands inside facing +Z with the hooks in front of him, as in `barbell-back-squat.ts`. Use `rackHeightsFor(standingUnderside, bottomUnderside)` for every rep that unracks a bar. For a rep that sets the bar on the safeties, set `safetyY = bar centre at the dead stop − 0.0145` (the shaft's radius).

| Family | hookY (m) | safetyY (m) | Note |
|---|---|---|---|
| Back, box, SSB squats | `rackHeightsFor` from the solved bar | `rackHeightsFor` | as `barbell-back-squat.ts` (standing underside ≈ 1.45, bottom ≈ 0.97) |
| Pin squats | as back squat | bar underside at the bottom: about 0.98 (pin squat), 1.02–1.06 (bottoms-up) *(derived from the back squat's 0.972)* | the bar rests on them |
| Front and Zercher squats | front rack: standing underside ≈ 1.43 *(derived: frontRack 1.442)*; Zercher: about 1.05 ("slightly below the height of your elbows", elbow 1.105) | under the bottom | |
| Good mornings | as back squat | free: about 0.9 (never touched); pin GM: about 0.97 *(derived)* | |
| Rack pulls | unused (bar starts on the pins) | mid-shin 0.265, below-knee 0.415, above-knee 0.565 *(derived, see family)* | |
| Lunges, split squats, calf raise | as back squat | under the bottom | the lunges step out of the rack; see the camera notes |
| Overhead pin presses | unused | low 1.44, midpoint 1.66, lockout 1.92 *(derived)* | **midpoint and lockout are above the 1.5 m clamp** |
| Z press | unused | about 0.52 *(derived: seated shoulder joint ≈ 0.59)* | |
| Floor press | about 0.72 (bar underside; the lockout bar ≈ 0.78 is 5 cm above it, as the catalog asks) *(derived)* | unused, or 0.2 | the lifter lies on the floor, head toward −Z |
| Hatfield squat | J-hooks hold the hand bar at about 1.03 (bar top at navel, 1.06–1.10 m) | under the bottom | needs a second bar |
| Nordic, rollouts, walkout | unused | unused | rack only frames the scene (Nordic: bar on the floor against the rear posts) |

**Engine gap 1: safeties above 1.5 m.** The midpoint pin press needs the bar at forehead height (about 1.69 m, safety 1.66) and the lockout pin press needs pins "higher than the top of your head" (1.78 m) and at least 5 cm below lockout (about 2.12 m), so about 1.92. Raise `normalize`'s safety clamp to 2.0 and the `safety_L/R` rails' `maxTravel` from 0.8 to 1.3 (2.0 m) in `power-rack.ts` and `build_machines.py`; the rack is 2.3 m tall and the pull-up bar sits at 2.21, so 2.0 fits. The catalog's photos (`24d5…`, `1a05…88ab…`) show short cantilevered spotter arms off the front uprights with the lifter just outside the rack. Standing inside on the through-safeties is the same lift and needs no new geometry.

**Engine gap 2: a bar that sets down mid-rep.** The rack pulls, pin squats, pin presses, the pin good morning and the Z press's pickup start or pause with the bar's weight on the safeties ("allow the weight from the bar to transmit into the pins"). `loads` are constant shares, so the muscles would read the full load through the dead stop. Two ways to fix it: (a) a load `share` that can be a function of rep progress (`share: (s) => …`) fading to 0 over the last 2 cm before the bar touches; or (b) a `rest` contact between the prop and the safeties, which balance solves like the feet, so the pins carry what the hands no longer do. (b) fits the engine's "contacts are solved, never asserted" rule better. Until then, the dead stop reads as an isometric hold at full load; say so in the spec's notes.

### Props

- **`prop-barbell`** (20 kg, shaft radius 0.0145, collars at ±0.655, plates from `platesFor`): every barbell exercise. Back-carried bars are placed from body anchors in `propState` (`barOnBack` in `barbell-back-squat.ts`); hand-carried bars use `carryProp`.
- **`prop-safety-squat-bar`** (25 kg; yoke on the traps, `grip_L/R` handles at (±0.16, −0.095, +0.31) in its frame, 0.022 m radius, angled 11° nose-down, `neutral` grip): 8 exercises. The handles sit in front of the chest; place the yoke from the traps like a straight bar and hold the handles with `holdGrasp(…, { style: "neutral" })`.
- **Plates** (`prop-plate-25/20` radius 0.225, `-15` 0.20, `-10` 0.16, `-5` 0.115): `loadedBar` always fills from the heaviest plate (`platesFor`). Two exercises want small plates: the rollouts (any plate is fine; the catalog says the diameter doesn't matter short of full extension) and the Nordic anchor (see that family). **Engine gap 3:** add an optional plate list to `loadedBar` (for example `loadedBar(id, glb, kg, { plates: [10] })`).
- **Box for box squats.** The catalog accepts a plyo box, squat box, aerobic step, bumper stack or bench, and the photos (`2175…`, `1a25…f6a7…`) show a flat bench. Use `adjustableBenchMachine({ backAngleDeg: 0 })`: seat top 0.445 m, 0.59 m wide, long axis along Z with its seat end (+Z) toward the lifter, as the catalog says ("position it with the shorter side facing the side of the rack where you will place the barbell"). A 0.445 m seat puts the 1.78 m lifter's hip joint about 0.10 m above the seat, so at 0.54 m: 3 cm above the knee joint, "fairly close to parallel" *(derived)*. The plyo box's lowest face is 0.51 m (too high) and the aerobic step is 0.15 m (too low), so the bench is the only built box that gives parallel.
- **Front-foot step (FFE split squat).** The catalog wants 8–10 cm, "a thick bumper plate (which can be the ideal option)" or an unrisered aerobic step. Two `prop-plate-25` lying flat (axis along Y, 0.045 m each) make a 9 cm, 0.45 m round step; or use `aerobic-step` (0.15 m, built) and note the extra height. Recommend the two plates: they match the photos (`1a25…be85…` shows a bumper plate under the front foot) and the catalog's height. Real bumpers are 55–83 mm thick [Rogue bumpers], so one HG bumper would also do if a bumper GLB is ever built.
- **Hatfield hand bar.** A second, unloaded `prop-barbell` resting on the J-hooks (hookY ≈ 1.03) in front of the lifter, static. The hands `hold` it.
- **Missing props (engine gap 4):** lifting straps (strap front squat) and a squat pad (Nordic anchor, optional on the Zercher). See those families for the depiction until they exist.
- **Missing anchor (engine gap 5):** `elbowCrook_L/R`, the front of the elbow where a Zercher bar sits: the elbow joint plus about 3 cm along the forearm and 3 cm out its flexor surface *(unsourced)*. `forearmMid` is 13 cm too far down the forearm and would double the bar's moment on the elbow flexors.

## Families

Default loads are for the engine's 80 kg trained lifter doing a controlled set of about 10, scaled from the library's own back squat (60 kg total, at which the model's quads already read 88%, `docs/form/squats.md`), so they are deliberately lighter than a real 10RM. "Tempo" is the engine's `{ lower, bottom, raise, top }` in seconds, where `lower` runs from the start key to the end key.

### Family: Back squat, bar on the back (4 exercises; nearest builder: `src/exercises/barbell-back-squat.ts`, helpers `src/exercises/_squat.ts`)

**Movement.** The bar sits on the upper back, both hands holding it overhand just outside the shoulders. The lifter squats from standing tall to thighs at or a little below parallel and back, the soles flat, the knees over the second or third toe, the back flat. What changes between the variants is where the bar sits on the back, the grip, and the tempo. Start from `barbell-back-squat.ts` as it stands: it is the high-bar squat already, and passes Fry's trunk-lean and the hip-to-knee moment ratio checks.

| | Start (standing) | End (bottom), high bar | End, low bar |
|---|---|---|---|
| root.pitch | 16 | 42 | 48–55 *(unsourced, direction from Glassbrook 2017)* |
| hip.flex | 15 | 120–124 (joint limit 125) | 120–125 |
| hip.abd / hip.rot | 16 / 8 | 28 / 20 | 30 / 22 |
| knee.flex | 6 | 113–124 | 100–110 (shallower knee, Glassbrook 2017) |
| ankle.dorsi | 4 | 28 | 20–25 |
| lumbar.flex / thoracic.flex | −4 / −4 (locked) | −4 / −4 | −4 / −4 |
| Trunk lean (hip→shoulder line off vertical) | ~5 | 34–53 (Fry 1993; rep 35) | 45–60 *(unsourced)* |
| Arms | `ARM` in `barbell-back-squat.ts` | same | grip wider, `shoulder.plane` about −45, `shoulder.twist` about −85, `elbow.flex` 120–130 *(unsourced)* |

- Stance: heels at x = ±0.24 (48 cm apart), toes out about 20–30° (`plantBothFeet(body, 0.24, −0.04, 0.52, …)` in the existing spec; Lorenzetti 2018: shoulder width, about 20°).
- Bar path: over the midfoot (ankle z ≈ +0.01 to +0.05) within ±3 cm through the rep; it falls 0.48 m, from shaft underside 1.45 to 0.97 m (existing spec).
- High bar: shaft on the traps (anchor `traps`, y 1.477, z −0.088 standing) plus `BAR_SEAT`, grip at ±0.39. Low bar: shaft 5–7 cm lower, on the rear delts just under the spine of the scapula: seat it from the `upperBack` anchor (y 1.387 standing, 9 cm below `traps`), or from `traps` minus 0.06 m along the thoracic segment's down axis. *(The 5–7 cm is a coaching figure, unsourced; the anchor offset is derived.)* The low-bar grip goes wider, ±0.42–0.48.

**Engine notes.** `support: { kind: "standing" }`, eight sole anchors `required` at y = 0. Grasps `graspProp(side, "bar", propHandles("prop-barbell").grip)` held by `holdGrasp(…, { at: ±GRIP, style: "overhand" })`. Load `{ anchor: "traps", share: 1 }` (low bar: `upperBack`). `effort: true`. A two-key rep. The rack uses `rackHeightsFor(1.45, 0.972)` for high bar; recompute for low bar (standing underside about 1.39). **Low-bar risk:** the existing high-bar bottom already has the hip at 124° against a 125° limit (the existing form doc says so), so the rig cannot lean further from the hip. For the low bar, widen the stance to ±0.27 with toes out 30° and hip.abd 30° to buy sagittal room, and stop the descent at parallel (hip joint level with the knee, ±2 cm) rather than below it: low-bar squatters typically go less deep (Glassbrook 2017). If the lean check still fails, leave it failing and report the hip range.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Upright at the top | "Stand upright by straightening your knees and hips": knee ≤ 12°, hip ≤ 18° | catalog; existing `upright-top` |
| Depth | "Descend at least until the thighs are fairly close to being parallel to the ground": hip joint ≤ 6 cm above the knee joint (low bar: −2 to +4 cm) | catalog; existing `parallel` |
| Trunk lean | High bar 34–53° off vertical at the bottom; low bar more than high bar, 45–60° *(magnitude unsourced)* | Fry 1993; Glassbrook 2017 |
| Hips share the work | Hip/knee extensor moment ratio 0.85–1.7 at the bottom; low bar toward the top of that range | Wretenberg 1996; Lorenzetti 2018 |
| Knees over toes | "Keep each knee aligned with the second or third toe": ≤ 4 cm off the foot line every frame | catalog |
| Soles planted | heel, ball and toe within 12 mm of the floor every frame | catalog |
| Bar on the back | "maintain this bar position throughout your set": shaft within 8 mm of its seat every frame. Low bar: seated on the rear delts, below the scapular spine, 5–9 cm below the traps anchor | catalog |
| Back flat, neck neutral | lumbar change ≤ 8°; neck within 18° | catalog; `checkFlatBack`, `checkNeutralNeck` |
| Pause (pause squat) | "pause in that position, remaining completely stationary … about two seconds": `bottom` phase ≥ 1.8 s, hip and bar move < 1 cm during it | catalog |
| Slow descent (tempo squat) | "Aim for your descent to take a few seconds … clearly slower than your standard squat": `lower` 3–4 s, `raise` ≤ 1.2 s ("explosively") | catalog |

**Muscles.** Catalog: glutes, quads, adductors primary; lower back secondary. Measured: quads lead in the high bar; the low bar raises erector, adductor and glute activity (Glassbrook 2017) and trunk muscle activity (HB-LB EMG 2020). The model's quads already over-read (88% at 60 kg, `docs/form/squats.md`), which is a known engine limit ("A squat whose quads read right" in the decisions doc).

**Clipping and realism risks.** Forearms against the bar's plates are far away; the risks are the wrists folding past −70° to reach a wide low-bar grip (`wrist.flex` limit −70), the elbows driving back into the rack's rear uprights (they are 0.35 m behind, fine), and the bar sinking into the neck if it is seated off `traps` toward the head. The thighs meet the belly at the bottom of a deep high-bar squat; keep `hip.abd` 25–30° so the belly sits between them. Low bar: the bar under the scapular spine passes close to the upper arms' backs; check `upperArmBack` clearance (≥ 1 cm).

**Variants.**

| slug | Settings vs. `barbell-back-squat.ts` | Load | Tempo | Unilateral | Notes |
|---|---|---|---|---|---|
| high-bar-back-squat | Identical to the existing spec (bar on the traps shelf "above the scapular spine", grip ±0.39) | 60 total | default `{1.8, 0.3, 1.5, 0.35}` | — | Effectively a duplicate of `barbell-back-squat`; share one builder and keep both ids |
| low-bar-back-squat | Bar 6 cm lower (rear delts, below the scapular spine), grip ±0.45, heels ±0.27, toes out 30°, depth to parallel, lean 45–60° | 70 total | default | — | "starting to sit your buttocks back" (no "slightly"): more hip, less knee. Hip joint limit may block the lean (see engine notes) |
| pause-back-squat | High bar | 50 total | `{1.8, 2.0, 1.5, 0.35}` | — | Check stillness through the pause |
| tempo-back-squat | High bar | 50 total | `{3.5, 1.0, 1.0, 0.4}` | — | Catalog: pause "typically included … but not required"; I chose 1 s. A brisk 1 s lift lowers slower than it lifts, as asked. A new check replaces `controlled-lowering`: lower ≥ 3 s, raise ≤ 1.2 s |

### Family: Pin squats, bar set down on the safeties (2 exercises; nearest builder: `barbell-back-squat.ts`)

**Movement.** A high-bar back squat whose bottom is set by the safeties: the bar comes down onto them and stops dead. **Pin squat:** start standing, lower in a controlled way until the bar touches the pins, "allow the weight from the bar to transmit into the pins … about two seconds", stay braced, stand. **Bottoms-up (Anderson) squat:** the rep *starts* at the bottom under a bar resting on the pins, "mildly above" the lifter's full depth; drive up, stand, lower back onto the pins, then "relax in the bottom position for at least a couple of seconds" with the bar no longer loading the back. So the start key is the bottom for the bottoms-up squat and the top for the pin squat.

- Pin height: pin squat "slightly above the lowest point at which the bar descends during your typical back squat": bar underside 0.98–1.00 (the back squat's bottom is 0.972), so the hip ends 2–4 cm above parallel. Bottoms-up: "mildly above": underside 1.02–1.06, hip 5–9 cm above the knee *(derived)*.
- Bottom angles (pin squat): hip 112–118, knee 105–112, ankle 24–27, lean 34–50°. Bottoms-up bottom: hip 105–112, knee 95–105.
- Bottoms-up "relax": the back stays flat and the bar stays touching the traps, but the shoulders unweight: hold the hands on the bar (the catalog: "pull down on the bar" as the first step of each rep).

**Engine notes.** Same as the back squat, plus `safetyY` = the bar underside at the stop, and the shaft's underside should touch the safety arms (gap ≤ 5 mm) at the bottom. The bar on the pins is engine gap 2: until a rest contact exists, the dead stop reads as a held squat. For the bottoms-up squat, a two-key rep with `start` = bottom and tempo `{lower: 1.5 (lift), bottom: 0.4 (top), raise: 2.0 (lower), top: 2.5 (on the pins)}`; label the phases `["Drive up", "Top", "Lower", "On pins"]` with `phaseLabels`. Pin squat: `{1.8, 2.0, 1.5, 0.35}`.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Bar reaches the pins | shaft underside within 5 mm of the safety arms at the bottom frame, and never below them | catalog ("squatted deep enough for the bar to contact the pins"; "avoid crashing the bar into the pins") |
| Dead stop | bar still (< 5 mm) for ≥ 1.8 s (pin), ≥ 2.0 s (bottoms-up) | catalog |
| Depth set by pins | hip 2–4 cm (pin) or 5–9 cm (bottoms-up) above the knee | catalog ("slightly above" / "mildly above" the full-depth point) |
| Set-up quality at the bottom (bottoms-up) | back flat (lumbar ≤ 8° change), heels down, knees ≤ 4 cm off the foot line in the start pose | catalog step 2.2 |
| Soles, knees, back, neck | as the back squat | catalog |

**Muscles.** As the back squat. No study measures pin or Anderson squats' muscle activity; removing the stretch-shortening cycle by pausing is the documented effect (see the pause and concentric-only work summarised at https://barbend.com/anderson-squat, coaching).

**Clipping and realism risks.** The plates hang outside the safeties (collar at ±0.655 against arms at ±0.53), so the shaft lands on the arms between them. The safety arms run at x = ±0.53, 0.30 m outside the knees: no leg contact. The safeties run the full rack depth, so the bar lands on them anywhere front to back.

**Variants.**

| slug | Settings | Load | Tempo | Unilateral | Notes |
|---|---|---|---|---|---|
| barbell-pin-squat | safetyY ≈ 0.98; start standing | 50 total | `{1.8, 2.0, 1.5, 0.35}` | — | |
| bottoms-up-pin-squat | safetyY ≈ 1.04; start at the bottom, bar on the pins | 50 total | `{1.5, 0.4, 2.0, 2.5}` from the bottom | — | Catalog photos show the lifter under the bar on the pins. "Relax" with the bar not loading the back needs engine gap 2 |

### Family: Box squats (5 exercises; nearest builder: `barbell-back-squat.ts` + `adjustableBenchMachine`)

**Movement.** A back squat to a box set behind the lifter. In the four "box squat" variants the lifter "sit[s] onto the box in a controlled manner", lets "about half of your weight … deload into the box", pauses about 1 s with the same trunk lean, then stands without rocking. **Back squat to a box** only taps it: "lightly contact the box with your buttocks … not actually sitting on the box", then reverses immediately. Box squats use a stance at least as wide as the squat and sit back with a more vertical shin (Swinton 2012).

- Box: flat bench, seat top 0.445 m, long axis along Z, seat end toward the lifter (see Equipment). Place it so the seat's front edge is about 0.30 m behind the heels: the bottom pose puts the `pelvisBottom` anchor 0.25–0.35 m behind the heel line *(derived)*.
- Bottom: hip joint 0.53–0.56 m (3–5 cm above the knee joint), shin lean ≤ 15° forward (Swinton 2012: "more vertical shin"), trunk lean 40–55° off vertical (more than the free squat's 35°; the catalog: "your torso should maintain the same degree of forward lean that you had right before reaching the box"), hip.flex 110–120, knee.flex 90–100, ankle.dorsi 10–16 *(derived)*.
- Stance: box squat "near shoulder width … or mildly wider", heels ±0.26, toes out 25°. Wide stance: "at least 150% of your shoulder width with your toes pointing about 30–45 degrees out": biacromial 0.405 → heels at least ±0.30; use ±0.33, toes 35°, hip.abd 35–40.

**Engine notes.** Standing, but with `support.contacts: [footContact("L"), footContact("R"), { kind: "rest", anchors: ["pelvisBottom", "thighBack_L", "thighBack_R"] }]` so balance can shift load onto the box at the bottom. A contact that lifts off stops carrying, so it fades in and out with the pose. The catalog's "about half of your weight" is checkable as the box contact's share at the bottom: 0.35–0.65 of (bodyweight + bar) *(the 0.35–0.65 band is mine; the catalog says "within the vicinity of" half)*. Do not list the pelvis in `required` (it is off the box for most of the rep); use a form check on the bottom frame instead. The back squat to a box lists no box contact at all: the box only bounds the depth, and the gap at the bottom is 0–1 cm. Tempo for the sitting variants `{1.8, 1.0, 1.5, 0.35}`; touch `{1.8, 0.1, 1.5, 0.35}`. SSB variant: the safety squat bar on the traps, hands on its handles (see the SSB family). Add the bench to `obstacles`/machines so the solver keeps the calves and heels clear of its end.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Sits on the box | `pelvisBottom` within 1 cm of the seat top at the bottom; box carries 35–65% of bodyweight + bar | catalog step 6 (the "scale" cue) |
| Doesn't rock back | trunk lean changes ≤ 5° from the frame the buttocks touch to the end of the pause | catalog step 5.1–5.2 |
| Pause | box contact held ≥ 0.9 s | catalog ("approximately one second") |
| Touch only (to-a-box) | buttocks gap 0–1 cm at the bottom; box contact force 0 | catalog |
| Shin | shin ≤ 15° off vertical at the bottom (box squats); to-a-box follows the free squat (knees may pass the toes) | Swinton 2012 |
| Wide stance | heel spacing ≥ 1.5 × biacromial (≥ 0.61 m), toes out 30–45° | catalog |
| Soles, knees, back, neck, bar on back | as the back squat | catalog |

**Muscles.** Catalog: glutes, quads, adductors; lower back (SSB: plus upper back). Measured: box squats show similar peak force and power to the free squat with generally lower muscle activity (McBride 2010); wide-stance squats produce the largest hip moments (Swinton 2012), so glutes and adductors should read higher than in the back squat.

**Clipping and realism risks.** Calves and heels against the bench's end and its legs as the hips sit back; buttocks sinking into the pad (allow ≤ 3 cm, the pad allowance). Wide stance: thighs pass close to the safety arms? No: knees at about ±0.40, arms at ±0.53. In the wide stance, the inner thighs against the bench's sides: the bench is 0.59 wide, so the thighs (at ±0.20–0.30 near the hips) straddle its edge; check `thighBack`/`thighInner` against the bench pad.

**Variants.**

| slug | Settings | Load | Tempo | Unilateral | Notes |
|---|---|---|---|---|---|
| barbell-box-squat | Bar "on your upper back" (high-bar seat), heels ±0.26, sit with half the weight, 1 s | 60 total | `{1.8, 1.0, 1.5, 0.35}` | — | |
| high-bar-box-squat | As above, bar explicitly on the traps shelf above the scapular spine | 60 total | same | — | Same pose as `barbell-box-squat`; the catalog differs only in naming the bar seat |
| wide-stance-barbell-box-squat | Heels ±0.33, toes out 35°, hip.abd 35–40 | 60 total | same | — | |
| barbell-back-squat-to-a-box | Free-squat stance (heels ±0.24, toes slightly out), touch only, no pause | 60 total | `{1.8, 0.1, 1.5, 0.35}` | — | Catalog photos show a bench box; depth like the free squat but the bench bounds it |
| safety-squat-bar-box-squat | SSB on the traps, hands on its handles (neutral), heels ±0.26 | 60 total (SSB 25 kg) | `{1.8, 1.0, 1.5, 0.35}` | — | J-hooks "near upper-chest height" |

### Family: Safety squat bar squats (2 exercises; nearest builder: `barbell-back-squat.ts`)

**Movement.** The safety squat bar's padded yoke sits on the traps with its handles reaching forward and down in front of the shoulders. **SSB squat:** the hands hold the handles, palms facing in, elbows bent and pointing down and forward. Squat as the high-bar back squat, but more upright with more knee flexion (SSB 2024: less hip flexion and more knee flexion than the barbell). **Hatfield squat** (no catalog instructions; [Hatfield coaching]): same bar, but the hands leave the SSB handles and hold a second bar or the rack's handles in front at about navel height. The hands steady the lifter and can help the ascent, so the lifter squats deep (below parallel) with an upright torso.

| | Start | Bottom, SSB squat | Bottom, Hatfield |
|---|---|---|---|
| hip.flex | 10 | 110–120 | 115–124 |
| knee.flex | 5 | 115–125 | 125–135 *(unsourced: hands let him sit deeper)* |
| ankle.dorsi | 3 | 28–32 | 30–34 |
| Trunk lean | ~3 | 25–40° *(unsourced, direction from SSB 2024)* | 15–30° *(unsourced)* |
| Arms | `shoulder.elev` 30–40, `shoulder.plane` 70–90, `elbow.flex` 110–130, `forearm.pron` 0 (neutral) holding the SSB handles | same | `shoulder.elev` 40–60 standing → 70–100 at the bottom, `shoulder.plane` 85–90, `elbow.flex` 20–60, `forearm.pron` +80 (overhand on the bar) |

- SSB handles are at (±0.16, −0.095, +0.31) in the bar frame: with the yoke on the traps (z ≈ −0.08) they sit 0.23 m in front of the chest at about 1.38 m standing *(derived)*, which is where the hands go.
- Hatfield hand bar: `prop-barbell`, unloaded, on the J-hooks with its top at 1.05–1.10 m (belly 1.107 standing), z ≈ +0.35; hands overhand at ±0.25.

**Engine notes.** SSB squat: load on `traps` (`share: 1` of the total), body-carried prop placed from the traps like `barOnBack`; grasps on the SSB's `grip_L`/`grip_R` with `holdGrasp(…, { style: "neutral" })` and `keepGraspSpan`. Hatfield: the SSB is carried on the back with no hands on it (its handles hang free), and each hand holds the static bar with `support.contacts` adding `{ kind: "hold", anchors: ["grip_L"] }` and the same for the right hand, beside the two feet. `hold` lets the hands pull or push as balance needs. Give the hands a grasp on the static prop (`graspProp(side, "handbar", propHandles("prop-barbell").grip)`) so the fingers wrap. With effort posing, least effort will use the arms to unload the legs; cap that with a form check on the hands' share. Coaching says they assist, not lift: keep it under 15% of bodyweight + bar *(unsourced)*.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Handles held, palms in | neutral grasp on both handles every frame | catalog (SSB squat setup 4.1) |
| Bar on the upper back | yoke within 8 mm of its seat every frame; not on the neck | catalog |
| Depth | hip joint ≤ 6 cm above the knee (SSB); below parallel, hip 0–8 cm below the knee (Hatfield) | catalog; [Hatfield coaching] |
| More upright than the barbell squat | trunk lean at the bottom less than the barbell rep's 35°: 25–40° (SSB), 15–30° (Hatfield) | SSB 2024; [Hatfield coaching] |
| Hands only steady (Hatfield) | hand force ≤ 15% of bodyweight + bar | [Hatfield coaching] ("balance"), threshold unsourced |
| Soles, knees, back, neck | as the back squat | catalog |

**Muscles.** Catalog: glutes, quads, adductors; lower back (SSB squat: plus upper back). Measured: the barbell squat shows more hamstring and vastus lateralis EMG than the SSB in one study summary [Vantrease 2021]; the 1RM is about 5% lower on the SSB (SSB 2024). The SSB's load sits ahead of the traps and pitches the lifter forward, which is why the upper back is listed: expect the thoracic erectors to read higher than in the barbell squat.

**Clipping and realism risks.** The SSB handles and the hands sit just in front of the chest and chin: at the bottom the thighs rise toward the forearms; keep ≥ 3 cm between forearms and thighs. Hatfield: the forearms or upper arms pass under the SSB's handles (which point forward at chest height) as the arms reach for the front bar: check `forearmMid`/`elbowTip` against the SSB handle colliders every frame. The front bar must be clear of the knees at the bottom (knees reach z ≈ +0.20; bar at +0.35).

**Variants.**

| slug | Settings | Load | Tempo | Unilateral | Notes |
|---|---|---|---|---|---|
| safety-squat-bar-squat | SSB on the traps, hands on its handles, heels ±0.24 "shoulder-width", toes slightly out | 60 total (incl. 25 kg bar) | default | — | Photos `2135…` show the handles held in front of the chest |
| hatfield-squat | SSB on the traps, hands overhand on a static bar on the J-hooks at navel height, below-parallel depth | 70 total | default (`{2.0, 0.3, 1.5, 0.35}`) | — | **No catalog instructions or photos.** Sourced from [Hatfield coaching]; needs a second barbell prop and `hold` contacts |

### Family: Front-loaded squats (8 exercises; nearest builder: `barbell-back-squat.ts`)

**Movement.** The bar rests on the front delts and outer collarbones "just in front of the base of your neck", upper arms parallel to the floor with the elbows pointing forward ("The bony prominence on the back of each elbow should now be pointing straight forward"). The torso stays "mostly upright" while the lifter squats to near parallel, breaking at the knees and hips together. The grip is what differs: full hand clean grip, fingertip clean grip, cross-arm, straps, or no hands (zombie). The Zercher squat holds the bar in the elbow crooks instead and belongs here because its torso and leg motion are the front squat's.

| | Start (standing) | Bottom |
|---|---|---|
| root.pitch | 3–5 | 18–28 |
| hip.flex | 3 | 105–118 |
| hip.abd / hip.rot | 14 / 8 | 25 / 18 |
| knee.flex | 5 | 120–130 |
| ankle.dorsi | 3 | 30–35 |
| Trunk lean | 0–5 | 15–30° *(magnitude unsourced; less than the back squat's: Yavuz 2015, Gullett 2009)* |
| Clean grip arms | `shoulder.elev` 85–100, `shoulder.plane` 80–90, `shoulder.twist` −40 to −70 (external), `elbow.flex` 140–150 (limit 150), `forearm.pron` +80, `wrist.flex` −75 to −85 | same; the upper arms stay level with the floor |
| Fingertip grip | as clean grip with `elbow.flex` 135–145, `wrist.flex` −60 to −75 | same |
| Cross-arm | `shoulder.elev` 90, `shoulder.plane` 110–130 (across the body), `elbow.flex` 120–135, `forearm.pron` +70, `wrist.flex` −20 to 0, each hand on top of the bar near the opposite shoulder | same |
| Strap | `shoulder.elev` 90, `shoulder.plane` 85–90, `elbow.flex` 120–140, `forearm.pron` 0 (palms facing in), hands 5–10 cm above the bar | same |
| Zombie | `shoulder.elev` 90, `shoulder.plane` 90, `elbow.flex` 0–5, hands open, palms down or facing in, arms parallel to the floor | same |
| Zercher | `shoulder.elev` 30–50, `shoulder.plane` 85–90, `elbow.flex` 100–125, `forearm.pron` −30 to 0, hands near the chin | upper arms down beside the ribs, elbows between the knees |

- Bar position (front rack): shaft centre at the `frontRack` anchors' midpoint plus the shaft radius forward and up: about (0, 1.46, +0.09) standing *(derived: frontRack_L at 1.442, z +0.075)*. Over the midfoot within ±3 cm every frame.
- Grip width (clean grip): "slightly outside shoulder width": hands at ±0.22–0.25 (shoulder joints at ±0.19).
- Zercher: the bar sits in both elbow crooks against the belly or lower chest at about 1.00–1.10 m standing, z ≈ +0.15–0.18; stance "shoulder-width apart or wider", heels ±0.26–0.30, toes 25–30°.

**Engine notes.** Body-carried bar placed from the two `frontRack` anchors in `propState`; load `{ anchor: "frontRack_L", share: 0.5 }` and the same on the right (or one load at their midpoint, as the back squat uses `traps`). Standing support, eight sole anchors. Grasps by grip:
- Full hand clean and fingertip clean: `graspProp` on the bar with `holdGrasp(…, { at: ±0.235, style: "overhand", wrist: … })`. The fingertip grip has no preset: use the `hook` or `bar` preset with the wrist further extended and accept a tighter wrap than a real fingertip grip *(engine gap: a "fingers-only" grip with an open palm)*. The full hand grip needs `elbow.flex` at its 150° limit; if the solve pins it there, report it.
- Cross-arm: the palms rest on top of the bar, crossed, with no wrap. There is no grasp for a flat palm on a carried prop; `braceHandOnSurface` targets machine surfaces. **Engine gap:** a `palmOn(prop, point)` contact. Until then, use `graspProp` with an `open` hand placed on top of the bar at x = ∓0.12 (the left hand on the right side) and accept it as a grasp.
- Strap: needs lifting straps (engine gap 4). Depiction until then: two `band`-style tethers from the bar at ±0.24 to each fist, the hands holding a tiny strap-end handle in a `neutral` grip.
- Zombie: no grasp; `grips: "relaxed"` (or `open`). Hold the arms level with a goal: the hands at shoulder height ±3 cm.
- Zercher: no grasp; hands relaxed and near each other ("you can clasp your hands together or leave them unclasped"; unclasped avoids a hand-to-hand contact the engine has no primitive for). The bar is placed from the elbow crooks: engine gap 5 (`elbowCrook_L/R`). Load at the crooks, `share: 0.5` each.
Pause front squat tempo `{1.8, 2.0, 1.5, 0.35}`.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Bar on the front of the shoulders | shaft within 1 cm of the frontRack seat every frame, never touching the neck (gap to the neck capsule ≥ 1 cm) | catalog setup 4 |
| Elbows up | upper arms within 15° of horizontal every frame ("avoid dropping your elbows") | catalog ("lift your elbows up until your upper arms are parallel to the ground"; "Throughout the set, avoid dropping your elbows") |
| Mostly upright | trunk lean ≤ 30° at the bottom and less than the back squat's | catalog ("maintain a mostly upright torso"); Yavuz 2015 |
| Depth | hip joint ≤ 6 cm above the knee | catalog |
| Knees, soles, back, neck | as the back squat | catalog |
| Zombie arms | arms parallel to the floor, elbows straight (≤ 10°) every frame | catalog ("While keeping your arms parallel to the ground") |
| Zercher bar close | bar ≤ 5 cm from the torso surface every frame | catalog ("Keep the bar close to your torso with your bent elbows hooked under it") |
| Pause (pause front squat) | ≥ 1.8 s still at the bottom | catalog |

**Muscles.** Catalog: glutes, quads, adductors; lower back and upper back secondary (the upper back holds the elbows up). Measured: as many muscles recruited as the back squat with a lower knee moment (Gullett 2009); front squats show more upright trunks with the same knee kinematics (Yavuz 2015); the front squat works the erectors more and the hamstrings less (summaries of Gullett 2009). Zercher: no study.

**Clipping and realism risks.** The thighs come up to the elbows at the bottom of a deep front squat: elbows at about 1.0 m hip-relative, so keep the elbows high and the knees out (hip.abd 25). The fingers wrap a bar pressed into the throat: the shaft must clear the neck and chin by ≥ 1 cm. Cross-arm: the forearms cross in front of the face, so the hands and forearms clear the chin and mouth. Zombie: nothing holds the bar, so if the shoulders protract the bar has nothing to sit on: hold `clavicle.prot` 5–15 (shoulders forward, making the shelf). Zercher: the elbows pass between the knees and the bar passes the thighs at the bottom; elbows inside the knees, ≥ 2 cm.

**Variants.**

| slug | Settings | Load | Tempo | Unilateral | Notes |
|---|---|---|---|---|---|
| front-squat | Clean grip as the default; the catalog says the grip is the lifter's choice of the four | 50 total | default | — | Photos `28e5…` show a clean grip |
| full-hand-clean-grip-front-squat | Fingers wrapped round the bar at the bases of the fingers, hands ±0.23, elbow 145–150, wrist −80 | 50 total | default | — | The elbow limit is the risk |
| fingertip-clean-grip-front-squat | Only the fingertips (middle phalanges) under the bar, hands ±0.25, elbow 135–145, wrist −65 to −75 | 50 total | default | — | No fingertip preset (engine gap) |
| cross-arm-grip-front-squat | Forearms crossed, palms on top of the bar near the opposite shoulders, thumbs near touching | 40 total | default | — | Palm-on-prop contact missing (engine gap) |
| strap-front-squat | Straps looped round the bar at ±0.24, hands holding the straps 5–10 cm above the bar, palms in | 45 total | default | — | Straps missing (engine gap 4) |
| zombie-front-squat | Arms straight out in front, parallel to the floor, palms down (or in), no grip | 30 total | default | — | Light: nothing but the shoulder shelf holds the bar |
| pause-front-squat | Clean grip (full hand or fingertip, the catalog allows either), 2 s pause | 45 total | `{1.8, 2.0, 1.5, 0.35}` | — | |
| zercher-squat | Bar in the elbow crooks, hands relaxed near the chin, heels ±0.28, toes out 25–30° | 50 total | default | — | `elbowCrook` anchor missing (engine gap 5). Catalog's J-hooks "slightly below the height of your elbows": hookY ≈ 1.05 |

### Family: Good mornings (5 exercises; nearest builders: `smith-machine-good-morning.ts` for the checks, `barbell-back-squat.ts` for the free bar on the back)

**Movement.** With the bar on the upper back (barbell: hands just outside the shoulders; SSB: hands on its handles), the lifter hinges at the hips, sending the buttocks back while the knees bend only mildly and the shins stay about vertical, until the hamstrings reach their end range ("can no longer sit your buttocks any farther back"), then drives the hips forward to stand. The bar falls in an arc down and slightly forward and stays over the midfoot. Unlike the Smith good morning, a free bar lets the hips travel back as far as balance allows, so the torso goes much closer to horizontal than the Smith rep's 45°.

| | Start | Bottom |
|---|---|---|
| root.pitch | 5–10 | 70–80 |
| hip.flex | 5 | 80–95 (the RDL's passive end range; Lee 2018 via `barbell-romanian-deadlift.ts`) |
| knee.flex | 5–8 | 15–28 (Vigotsky 2015: knee flexion rises with load; `softKnees` 4–28) |
| ankle.dorsi | 3 | 0–6 (shins about vertical) |
| lumbar.flex / thoracic.flex | −4 / −4 | −4 / −4 (≤ 8° change) |
| Torso (hip joint → shoulder joint) off vertical | 3–8 | 60–75 *(derived: hip flexion minus the thigh's backward tilt of about 20°)* |
| Bar (shaft centre) height | ≈ 1.49 | ≈ 0.98–1.05 *(derived)* |
| Arms | back-squat `ARM` | same; shoulder blades held down (`clavicle.elev` −10 to 6, as the Smith GM) |

- Stance: shoulder width, heels ±0.20–0.22, toes about straight ("approximately a shoulder-width stance"). Wide: "clearly outside shoulder-width … feet rotated mildly to moderately": heels ±0.30–0.34, toes out 20–30°, hip.abd 25–30. A wider stance abducts the hips and buys some hip flexion before the hamstrings stop it *(unsourced; no study compares good-morning stances)*.
- Pin good morning: the bar comes to rest on the safeties at the bottom, at or "slightly above the lowest point"; `safetyY` ≈ 0.97 *(derived)*, held about 1 s.

**Engine notes.** Standing support; eight sole anchors. Load on `traps` (`share: 1`); body-carried bar from `barOnBack`; grasps as the back squat (barbell) or neutral on the SSB handles. `effort: true` with `keyGoals.end` holding hip.flex 80–95 and torso ≥ 60°. Balance will want the hips back and the bar over the midfoot by itself. Use `hypertrophyTempo("toStart")` (2 s down, 1.5 s up, 0.4 s at the top) and `checkControlledLowering`, as the Smith GM does. Pin GM: `{2.0, 1.0, 1.5, 0.4}` with the dead stop at the bottom (engine gap 2). Watch for `overstretch` on the hamstrings past hip 95° (the RDL hit it at a bar 14 cm below the knee); if it fires, stop at the depth the model allows and say so, as the RDL form doc does.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Bar on the back | yoke or shaft within 8 mm of its seat every frame | catalog |
| Soft knees, vertical shins | knee 4–28° every frame, never locked; shins ≤ 10° off vertical | catalog ("your shins should remain in a vertical position … you should not keep your knees fully straightened"); Vigotsky 2015 |
| Hip hinge | hip moves ≥ 70° and at least 3 × the knee's change | catalog ("Most of the motion should come from your hips") |
| Depth | torso ≥ 60° off vertical, toward parallel, as far as the hamstrings allow | catalog; NSCA Coach 11.4 |
| Bar over the midfoot | shaft within 5 cm (horizontal) of the midfoot every frame | balance; Rep Fitness note in `docs/form/hinges.md` |
| Stacked at the top | "draw a straight line from your shoulders through your hips to the middle of your feet"; hips not ahead of the shoulders | catalog (wide SSB variant step 5.2–5.3); `stackedTop` |
| Back and neck | lumbar change ≤ 8°, neck within 18° | catalog |
| Pin (pin GM) | shaft touches the safeties at the bottom (≤ 5 mm), still ≥ 0.9 s | catalog ("dead stop … such as for a second") |
| Tempo | lift 1–2 s, lower ≥ lift and 1.5–3 s | catalog ("in a controlled manner"); Schoenfeld 2015 |

**Muscles.** Catalog: hamstrings, glutes, adductors primary; lower back secondary (SSB: plus upper back). Measured: hamstrings and erectors rise with load, the thoracic erectors work hardest in the unloaded good morning (Vigotsky 2015, quoting McGill 2009). Add the good morning's tiers to `src/measured.ts` from Vigotsky 2015.

**Clipping and realism risks.** The plates against the rack's posts: inside the rack the sleeves pass between the front and rear posts (z ≈ ±0.35), so with 0.225 m plates the bar has about ±0.10 m of fore-aft room, and a good morning's bar drifts 5–10 cm between standing and the bottom. Stand the lifter so the bar's path is centred on the rack's middle (bar at z ≈ −0.05 standing, +0.05 at the bottom), or walk him out in front of the rack as the photos do (`1a35…eda0…` frame 3). The pin good morning has to stay inside. Wide stance: thighs against the safety arms? Feet at ±0.34 put the knees at ±0.36, well inside ±0.53. The head drops toward the knees? No: the torso stays above 15° from horizontal. The SSB's handles come down toward the thighs at the bottom: the handles sit 0.31 m forward of the yoke, so with the torso at 70° they hang near the knees. Check their clearance.

**Variants.**

| slug | Settings | Load | Tempo | Unilateral | Notes |
|---|---|---|---|---|---|
| barbell-good-morning | Barbell, high-bar seat, grip ±0.39, heels ±0.21, toes straight | 35 total | `hypertrophyTempo("toStart")` | — | Photos `1a35…eda0…` show the lifter walked out of the rack, torso near 60–70° at the bottom |
| wide-stance-barbell-good-morning | Heels ±0.32, toes out 25°, hip.abd 25–30 | 35 total | same | — | |
| safety-squat-bar-good-morning | SSB, hands on its handles (neutral), heels ±0.21 | 40 total (25 kg bar) | same | — | J-hooks "just below the height of your collarbone" |
| wide-stance-safety-squat-bar-good-morning | SSB, heels ±0.32, toes out 25° | 40 total | same | — | Catalog adds the stacked-top check |
| pin-good-morning | Barbell; bar set on the safeties at the bottom for about 1 s | 40 total | `{2.0, 1.0, 1.5, 0.4}` | — | Dead stop on pins: engine gap 2 |

### Family: Rack pulls (3 exercises; nearest builder: `barbell-romanian-deadlift.ts`)

**Movement.** A conventional deadlift's top portion from a bar resting on the safeties. Hip-width stance, the bar over the midfoot touching or within a centimetre of the shins (thighs, for above-the-knee), a shoulder-width overhand grip with straight arms, shoulders packed down. The lifter takes the slack out, drives up and "thrust[s] your hips forward" to stand tall with the glutes squeezed, no lean back. He lowers by hinging back with vertical shins until the bar is past the knees, then bends the knees to set the bar back on the pins for a dead stop of about a second, "rather than simply tapping the pins". The rep starts on the pins.

| | Start: mid-shin (bar 0.28) | Start: below the knee (bar 0.43) | Start: above the knee (bar 0.58) | Top (all) |
|---|---|---|---|---|
| hip.flex | 105–115 | 90–100 | 60–70 | 0–5 |
| knee.flex | 55–65 | 25–35 | 12–20 | 0–5 |
| ankle.dorsi | 12–18 | 3–8 (shins vertical) | 0–5 | 0–3 |
| Torso off vertical | 50–60 | 55–62 | 42–50 | 0–5 |
| Arms | straight (`elbow.flex` ≤ 8), `shoulder.elev` 10–25 forward, `forearm.pron` +80, `clavicle.elev` −10 to 0 (packed) | same | same | same; bar against the thighs |

All *(derived)*: bar centre 0.28 is the catalog's "middle of your shins" (shin mid at about 0.29 m), 0.43 is "a little below the height of your knees" (knee joint 0.51, tibial tuberosity about 0.45: Rippetoe 2006), 0.58 is "just above the height of your knees" with "the bar … touching your lower thighs". The shoulders sit about 0.68 m above the grip, over or slightly in front of the bar.

- Stance: heels ±0.12–0.14 (hip width), toes straight or out ≤ 15°. Grip: hands at ±0.21–0.23 (shoulder width, outside the thighs).
- `safetyY` = bar centre − 0.0145: 0.265 / 0.415 / 0.565.

**Engine notes.** Standing support; eight sole anchors. Hand-carried bar (`carryProp` from both grasps, `keepGraspSpan`), loads on `grip_L`/`grip_R` (`share: 0.5` each, `grip: "hang"`), `support.bars: [["grip_L", "grip_R"]]`, and `support.leans` on the thighs at lockout as the RDL does (above-the-knee: from the start). Start key = on the pins. Tempo `{1.5 (lift), 0.4 (top), 2.0 (lower), 1.0 (dead stop)}`, `phaseLabels: ["Pull", "Lockout", "Lower", "On pins"]`. The dead stop on the pins is engine gap 2. Use the RDL's bar-path goal (over the midfoot every frame) and `close-to-legs`.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Bar over the midfoot, close to the legs | shaft within 5 cm horizontally of the midfoot and ≤ 3 cm from the shins/thighs every frame | catalog ("the bar is over the middle of your feet", "with the bar close to your shins"); Escamilla 2000 |
| Straight arms, packed shoulders | elbow ≤ 8° every frame; clavicle elevation ≤ 5° | catalog ("straight elbows, and your shoulders packed down") |
| Torso holds its angle off the pins | torso angle changes ≤ 8° over the first 20% of the lift ("rather than inclining further toward horizontal, which could occur if your hips shoot up") | catalog step 3.1 |
| Lockout | hip ≤ 5°, knee ≤ 5°, trunk ≤ 5° behind vertical (no lean back), shoulders over the hips | catalog step 4.2–4.3 |
| Shins vertical on the way down | shin ≤ 10° off vertical until the bar passes the knees | catalog step 5.1 |
| Back and neck | lumbar change ≤ 8°, neck within 18° | catalog |
| Dead stop | bar on the safeties (≤ 5 mm), still ≥ 0.9 s | catalog step 6 |

**Muscles.** Catalog: below-the-knee and mid-shin: hamstrings, glutes, adductors primary; mid-shin adds quads (secondary); above-the-knee lists no primary group and the glutes (both regions) as details, with forearms, lower back, upper traps and upper back secondary. Measured: no rack-pull study; the conventional deadlift's hip extensors lead, with knee extensor work only off the floor (Escamilla 2000). Expect the quads to read only in the mid-shin pull, and the upper traps and forearms to work hardest in the heaviest above-the-knee pull.

**Clipping and realism risks.** The bar against the knees and shins: it must slide past the patellae at ≤ 3 cm without sinking in (the RDL uses a "close to legs" goal plus `keepApart`). Plates (r 0.225) on a bar at 0.28 sit 5.5 cm off the floor: fine. The hands outside the thighs (±0.22 against the thighs at about ±0.13): the forearms brush the outer thighs at lockout. The safety arms are under the plates' inner edge? No: arms at ±0.53, plates from ±0.675.

**Variants.**

| slug | Settings | Load | Tempo | Unilateral | Notes |
|---|---|---|---|---|---|
| mid-shin-rack-pull | Bar centre 0.28 (safetyY 0.265) | 100 total | `{1.5, 0.4, 2.0, 1.0}` | — | No photos. Lifts the knees most (quads listed) |
| below-the-knee-rack-pull | Bar centre 0.43 (safetyY 0.415) | 110 total | same | — | Photos `2335…28a0…` show the bar just under the knees |
| above-the-knee-rack-pull | Bar centre 0.58 (safetyY 0.565), bar touching the thighs at the start | 120 total | same | — | No photos. Catalog lists no primary group; glutes are the detail muscles |

Drop the loads if `overload` fires on grip or lower back; the model's RDL runs at 60 kg.

### Family: Static split squats, bar on the back (3 exercises; nearest builder: `smith-machine-split-squat.ts` for the stance and checks, `barbell-back-squat.ts` for the free bar)

**Movement.** A fixed split stance with a free bar on the back: both feet stay planted, the front sole flat, the rear on its forefoot (toe-break). The lifter lowers until the rear kneecap taps the floor with the front thigh close to parallel, torso upright, hips level, then rises to a slightly bent front knee. Repeat on one side for the set. The front-foot-elevated version puts the whole front sole on a 8–10 cm step, so the rear knee can drop below the front foot's level.

| | Top (split stance) | Bottom |
|---|---|---|
| Front hip.flex / knee.flex / ankle.dorsi | 20–30 / 5–20 / 3–8 | 85–100 / 90–105 / 18–28 |
| Rear hip.flex / knee.flex / ankle | −5 to −15 / 10–25 / forefoot planted, heel up | −10 to −20 / 90–105 / forefoot planted, toes.ext 50–65 |
| Trunk lean | 0–10 | 5–15 (upright; `docs/form/squats.md` Smith split squat) |
| Rear knee height | — | 0–3 cm above the floor (FFE: 0–3 cm, or the hip's end range first) |

- Stance: feet hip width, x = ±0.10; front heel z = +0.27, rear ball z = −0.52 (a 0.79 m step from heel to ball, about 85% of the 0.95 m leg; as `smith-machine-split-squat.ts`; Schellenberg 2015: 70–85% of leg length; Step length 2023: about one leg length). FFE: front heel on the plates at z ≈ +0.30, rear ball at −0.55; the step's top at 0.09.
- Bar: high-bar seat (barbell, grip ±0.39) or SSB with neutral handles.

**Engine notes.** Standing with `support.stance: "staggered"` and `support.contacts: [footContact(front), { kind: "rest", anchors: ["forefoot_<rear>", "toe_<rear>"] }]`; `mirrored(body, w, { legs: false })`. `plantFootOnToeBreak` for the rear foot (check `forefoot_*`, not `ballIn_*`). Load on `traps` (`share: 1`). The front foot's share is the "most of your weight" cue in squats.md: 65–75% (front leg's share; DeForest 2014, Natera); the Smith rep could only reach 52–55% because of its rails, but a free bar has no rails, so balance has to find the share. Write it as `within(frontShare, 0.62, 0.78)`. FFE: the front foot on two flat `prop-plate-25` at y 0.09 (`required` with `surfaceY: 0.09`), rear foot on the floor. Two-key rep, one side; author the left leg forward. Tempo default (`{1.8, 0.3, 1.5, 0.35}`).

**Form points.**

| Point | Form | Source |
|---|---|---|
| Rear knee taps the floor | rear `kneeFront` 0–3 cm above the floor at the bottom (FFE: below the front foot's level, 0–9 cm, or as far as the front hip allows) | catalog ("tap the ground gently with the kneecap of your rear leg"; FFE step 4) |
| Front thigh near parallel | front hip joint ≤ 6 cm above the front knee joint | catalog ("your front leg's thigh should be close to parallel") |
| Front sole planted | heel, ball and toe within 12 mm of the floor (or the step) every frame | catalog |
| Torso upright | trunk lean ≤ 15° every frame | catalog |
| Hips level | pelvic list ≤ 5° every frame | catalog ("the top of your hip bones level") |
| Knees over feet | each knee ≤ 4 cm off its foot line | catalog |
| Soft front knee at the top | front knee 3–25° at the top | catalog ("finish the ascent with a slight bend") |
| Feet hip width, not in line | lateral heel-to-ball spacing 0.16–0.26 m | catalog ("step backward in a straight line rather than … closer in toward the midline") |

**Muscles.** Catalog: glutes, quads, adductors; no secondary. Measured: the front leg carries about 70% (DeForest 2014, Helme 2020 via squats.md); the rear knee's extensor moment exceeds the front's while the front hip carries more (Schellenberg 2015); a longer step shifts work to the hip extensors (Step length 2023).

**Clipping and realism risks.** The rear knee meeting the floor: a tap is ≤ 3 cm, never through. The front thigh and the belly at the bottom. The plates against the rack's posts: inside the rack the sleeves pass between the front and rear posts (z ≈ ±0.35), and with plates of radius 0.225 the bar has only about ±0.10 m of fore-aft room. A split stance centred under the bar is fine, but a bar that drifts forward as the lifter lowers is not. The photos (`1a25…6106…`) show the lifter in front of the rack; put him with the bar ≥ 0.6 m in front of the front posts, or centre the stance so the bar stays within z ±0.08 of the rack's middle. FFE: the front foot's toes past the plates' edge (plates 0.45 m across, foot 0.26 m long: centre the foot).

**Variants.**

| slug | Settings | Load | Tempo | Unilateral | Notes |
|---|---|---|---|---|---|
| barbell-split-squat | Barbell, high-bar seat, front heel +0.27, rear ball −0.52, rear knee to the floor | 40 total | default | Left leg forward works; the rear leg also works (Schellenberg 2015). Mirror for the right | Catalog: "Repeat … until you have finished your set", then switch |
| safety-squat-bar-split-squat | SSB, hands on its handles, otherwise as above | 45 total (25 kg bar) | default | Same | |
| barbell-front-foot-elevated-split-squat | Front foot on two flat 25 kg plates (9 cm), front heel +0.30, rear ball −0.55 | 40 total | default | Same | Catalog: 8–10 cm, "a thick bumper plate … can be the ideal option". The built aerobic step is 15 cm (too high). Rear knee may stop at the hip's end range before the floor |

### Family: Stepping lunges, bar on the back (4 exercises; nearest builder: `smith-machine-split-squat.ts` for the bottom pose; no stepping builder exists)

**Movement.** From standing with the feet hip width apart, one foot steps forward (forward lunge) or back (reverse lunge) about one leg length, the body lowers to the split squat's bottom (rear kneecap taps, front thigh near parallel, torso upright), then the stepping foot returns to the start. The next rep steps with the other leg. The walking lunge steps forward each rep and brings the rear leg through to become the next front leg, so it travels.

Bottom poses are the static split squat's (above). The stepping foot leaves the floor: give it a mid-step waypoint with the foot 5–8 cm up, hip.flex 30–45 (forward) or −10 (back), knee.flex 40–60 *(unsourced)*. Forward lunge: the heel lands first and rolls flat ("initially contact the ground with your front foot's heel prior to lowering the entirety of your sole"), and the rear heel lifts. Reverse lunge: the stepping foot lands on its forefoot. Step: front heel to rear ball 0.79–0.95 m *(Schellenberg 2015; Step length 2023)*.

**Engine notes.** Not a two-key rep: the stepping foot is on the floor at the bottom and in the air between, and the sides alternate. Use `waypoints` with `loopMode: "cycle"`, one stride per side:

1. Standing, feet ±0.10 at z 0 (hold 0.3 s).
2. Stepping foot in the air, half way (0.35 s).
3. Stepping foot down: forward lunge heel strike at z ≈ +0.80 / reverse lunge forefoot at z ≈ −0.80, knees still straight-ish (0.3 s).
4. Bottom: rear kneecap 1–3 cm off the floor (1.2 s down, hold 0.2 s).
5. Rising, stepping foot leaves the floor (1.0 s).
6. Stepping foot back in the air, half way (0.3 s).
7. Standing (0.3 s); then 2–7 mirrored for the other side.

**Engine gap 6: contacts by waypoint.** `required` contacts and `support.contacts` are global, so a foot that lifts off for part of the rep can't be required, and QA's floor and sliding checks would flag the swing. The waypoint type already has per-waypoint `goals`. Add per-waypoint (or per-phase) required contacts, or let `required` take a frame range. Until then, list only the stance foot as required and check the stepping foot with form checks at the bottom waypoints. If even that is too much, author one side only (left foot stepping) and note the alternation.

**Form points.** As the static split squat (rear knee taps, front thigh near parallel, front sole flat, torso upright, hips level, knees over feet), plus:

| Point | Form | Source |
|---|---|---|
| Straight-line step | the stepping foot lands at x = ±0.08–0.13 (hip width), not toward the midline | catalog |
| Long enough step | front heel to rear ball ≥ 0.75 m, so the knee taps without lifting the front heel | catalog ("If you initially took an excessively short step") |
| Back to the start | after each rep the feet are together at hip width within 3 cm of the start (forward and reverse lunge) | catalog step 5 |
| Smooth | step and descent as one movement: no pause between waypoints 3 and 4 | catalog ("steps 3 and 4 as a smooth and continuous movement") |

**Muscles.** Catalog: glutes, quads, adductors. Measured: the forward lunge loads the hip more and the knee less than the single-leg squat, while the reverse lunge has the lowest knee moment ([Lunge moments]); leaning forward in a lunge raises hip extensor work, an upright trunk doesn't change the knee's (Farrokhi 2008).

**Clipping and realism risks.** The swing foot scraping the floor (keep ≥ 3 cm through the swing). The bar's plates against the uprights, as for the split squat: the photos (`1a25…804a…`, `1a25…8086…`) show the lunges done just outside the front of the rack, so place the lifter ≥ 0.9 m in front of the front uprights for the forward lunge (which steps +0.8 m) and ≥ 0.4 m for the reverse lunge. The walking lunge (`1a25…c09b…`) shows no rack at all.

**Variants.**

| slug | Settings | Load | Tempo | Unilateral | Notes |
|---|---|---|---|---|---|
| barbell-reverse-lunge | Barbell, step back 0.80 m onto the forefoot, return; alternate sides | 40 total | waypoints above, ~3.8 s per side | Alternating; the front (stance) leg works most | Needs engine gap 6 for both sides |
| safety-squat-bar-reverse-lunge | SSB, hands on its handles; as above | 45 total | same | Same | No photos |
| barbell-forward-lunge | Barbell, step forward 0.80 m heel first, push back to the start; alternate | 40 total | same | Same | Stand ≥ 0.9 m clear of the rack |
| barbell-walking-lunge | Barbell; step forward, rise, bring the rear foot through to become the next front foot; alternate, travelling | 40 total | see "Not feasible as a two-pose rep" | Same | Locomotion; see below |

### Family: Standing overhead pin presses (3 exercises; nearest builder: `smith-machine-overhead-press.ts` for the arm and checks, standing support from `barbell-back-squat.ts`)

**Movement.** A standing barbell overhead press that starts each rep from a dead stop on the safeties. Feet about shoulder width, knees straight, glutes and quads squeezed, a "proud chest" with a mild lumbar arch that stays locked. Grip overhand, index fingers just outside the shoulders, the bar in the heels of the hands, wrists reasonably straight, forearms about vertical, elbows under and slightly in front of the bar, about 45° of flare. The lifter presses straight up; once the bar passes the head, he brings the head forward until the ears are under the bar, locks the elbows with the bar over the shoulders, hips and midfoot, then lowers the bar back onto the pins and lets go of the tension for about 2 s. The variants differ only in pin height, and so in where the rep starts.

| | Low pins (start) | Midpoint pins (start) | Lockout pins (start) | Lockout (all) |
|---|---|---|---|---|
| Bar (shaft centre) height | 1.46 (collarbone, below the chin) | 1.68 (forehead) | 1.93 (above the head) | ≈ 2.12–2.16 |
| Bar z (from the shoulder joints) | +0.08 to +0.10 (over the collarbone) | +0.04 to +0.08 | 0 to +0.03 | 0 to +0.02 |
| shoulder.elev | 40–55 | 85–100 | 135–150 | 160–172 |
| shoulder.plane | 45–55 (elbows ~45° flared) | 40–50 | 25–40 | 10–30 |
| shoulder.twist | −50 to −65 | −50 to −60 | −40 to −50 | −35 to −45 |
| elbow.flex | 115–130 | 85–100 | 40–60 | 8–14 (finish at 12.5–14°, `docs/decisions/exercise-motion.md` "Free-weight reps keep their muscles off a joint's switching points") |
| wrist.flex | −10 to −20 | −10 to −20 | −5 to −15 | −5 to −15 |
| neck.flex | −15 to −25 (chin tucked back) | −10 to −20 | 0 to −5 | 0 to −5 (head through) |
| lumbar.flex | −6 to −10 (mild arch, locked) | same | same | same |

All *(derived)* from the rig (collarbone ≈ 1.44, forehead 1.69, head top 1.78, shoulder joint 1.436, shoulder-to-grip 0.68) and the catalog's cue positions, matched to `smith-machine-overhead-press.ts` (bottom shoulder.elev 85 / plane 35 / twist −60 / elbow 115; top 160 / 45 / −40 / 8). Grip: hand centres at ±0.27 (1.34 × biacromial, the Smith OHP's; presses.md 1.15–1.5).

**Engine notes.** Standing support, eight sole anchors; heels ±0.22. Hand-carried bar (`carryProp`), loads on both grips (`share: 0.5`, `grip: "press"`), `support.bars: [["grip_L", "grip_R"]]`. The start key is on the pins; tempo `{1.5 (press), 0.4 (lockout), 2.0 (lower), 2.0 (on pins)}` with `phaseLabels: ["Press", "Lockout", "Lower", "On pins"]` and `checkControlledLowering`. The dead stop on the pins is engine gap 2. **Midpoint and lockout pins are above the safeties' 1.5 m clamp: engine gap 1.** The head moves out of the way and back ("tuck your chin back … push your head forward"): drive `neck.flex` with the bar's height rather than leaving it to least effort, which would leave it wherever it is cheapest. Use `effort: true` with the bar path as a `within` on the bar's z (±3 cm of the shoulders' z above the head).

**Form points.**

| Point | Form | Source |
|---|---|---|
| Pins set right | low: bar ≤ 3 cm above the collarbone, below the chin; midpoint: bar within the middle third of the press (forehead height ±5 cm); lockout: pins above the head top and ≥ 5 cm under lockout | catalog setup 1 (each variant) |
| Grip | index fingers just outside the shoulders: 1.15–1.5 × biacromial between the hand centres | catalog; presses.md |
| Forearms vertical, elbows under the bar | forearm ≤ 15° off vertical (front view) at the start; elbows 35–55° of flare | catalog ("close to being flared 45 degrees") |
| Straight bar path | bar's horizontal travel ≤ 5 cm over the press | catalog ("as close to a straight bar path as you can") |
| Lockout stacked | elbow ≤ 14°, bar over the shoulder joints within 3 cm horizontally, over the midfoot within 5 cm | catalog step 5 |
| No extra lean back | lumbar and trunk angles change ≤ 5° through the rep | catalog ("Do not lean back any further … locked in the same position") |
| Knees straight | knee ≤ 5° every frame | catalog |
| Head through | neck tucked (−10° or more) while the bar passes the face; ears under the bar at lockout (neck within 5° of neutral) | catalog step 4 |
| Wrists stacked | wrist extension ≤ 30° | catalog; presses.md (Rippetoe 2011) |
| Dead stop | bar on the safeties ≥ 1.8 s | catalog step 7 |

**Muscles.** Catalog: low and midpoint pin presses: front delts primary; side delts, triceps, upper traps, upper back, serratus secondary. Lockout pin press: triceps primary; side and front delts, upper traps, serratus secondary. Measured: standing presses work the posterior deltoid about 25% more than seated ones (Saeterbakken 2013); the elbow extensors dominate near full extension in press models ([Link-chain model 2025], https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12372072/), which is why the lockout variant lists the triceps first.

**Clipping and realism risks.** The bar and the face or chin on the way up from low pins (the head must tuck back first: ≥ 2 cm clearance to `mouth`, `forehead`); the hands and wrists against the safety arms at the start (the arms are at ±0.53, hands at ±0.27: clear); the forearms against the J-hooks if they are left on the front uprights (move them below 1.2 m or remove). Upper arms against the ears at lockout: keep `clavicle.elev` free (the rig's scapulohumeral rhythm raises it above 90°).

**Variants.**

| slug | Settings | Load | Tempo | Unilateral | Notes |
|---|---|---|---|---|---|
| overhead-low-pin-press | Pins at the collarbone (safetyY 1.44); full press from the bottom | 35 total | `{1.5, 0.4, 2.0, 2.0}` | — | Works today (1.44 < 1.5) |
| overhead-midpoint-pin-press | Pins at forehead height (safetyY 1.66) | 40 total | same | — | Needs engine gap 1. Catalog: "within the middle third of the range" |
| overhead-lockout-pin-press | Pins above the head top (safetyY 1.92); bar starts overhead, elbows about 50°; neck neutral throughout ("you will not have to tuck your chin back") | 50 total | `{1.0, 0.4, 1.5, 2.0}` (5–20 cm of travel) | — | Needs engine gap 1. Primary is triceps |

The catalog photos show cantilevered spotter arms off the front uprights with the lifter outside the rack; the rack's through-safeties carry the same rep with the lifter inside.

### Family: Z press, seated on the floor (1 exercise; nearest builder: `smith-machine-overhead-press.ts`, `seated-dumbbell-overhead-press.ts`)

**Movement.** Seated on the floor inside the rack with the legs straight and apart, heels on the floor, torso upright with a neutral back. The lifter takes the bar from the safeties at about shoulder height, then presses it from the collarbone to lockout overhead and back down to "as close as you can to your collarbone without bumping the pins", without leaning back ("it can be difficult to stop your torso from tipping backward"). Grip and arm path as the standing press.

| | Bottom (start) | Lockout |
|---|---|---|
| Root | seated on the pelvis: `root.y` ≈ 0.10–0.12, `root.pitch` 0 to −5 | same |
| hip.flex | 85–95 | 85–95 |
| hip.abd | 20–35 (legs "fairly wide apart") | same |
| knee.flex | 0–5 ("Your knees should be straight") | same |
| lumbar.flex / thoracic.flex | 0 to −5 (neutral) | same |
| Bar height | ≈ 0.62 (over the collarbone; seated shoulder joint ≈ 0.59) | ≈ 1.27–1.31 |
| Arms | as the low pin press's start | as the lockout |

*(derived: seated shoulder joint = 0.10 m root + 0.49 m hip-to-shoulder)*. Safeties at about 0.52–0.56 (catalog: "slightly below the height of your shoulders when you are seated"), under the bar's lowest point.

**Engine notes.** `support: { kind: "seated", passive: [] }` on the floor (the pelvis's seat surface is the floor at y 0), heels `required` on the floor (`heel_L/R`, `surfaceY: 0`). Load and grasps as the standing press; the bar never touches the pins in the rep (the pickup isn't animated). Tempo `hypertrophyTempo` with the lift `toEnd` if the start is the bottom: `{1.5, 0.4, 2.0, 0.3}`. **Risk:** straight knees with the hip flexed 90° needs hamstring length the model may not have (the RDL hit `overstretch` at hip 92–95° with the knees bent 9–20°). Abduct the hips 25–35°, which slackens the medial hamstrings, and if `overstretch` still fires allow the pelvis to tip back 5° (`root.pitch` −5) rather than bending the knees; report it either way. The catalog asks for knees straight and no leaning back, so either relaxation breaks a cue.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Upright torso | trunk ≤ 5° off vertical every frame, never behind | catalog ("While keeping your torso upright"; "Avoid leaning back at any point") |
| Legs straight, heels down | knee ≤ 5°; heels within 1 cm of the floor every frame | catalog |
| Grip, forearms, elbows, bar path, lockout, head through | as the standing pin presses | catalog |
| Bottom near the collarbone | bar ≤ 5 cm above the collarbone at the bottom, above the safeties | catalog step 6.3 |

**Muscles.** Catalog: front delts primary; side delts, triceps, upper traps, upper back, serratus secondary. Measured: a seated press loads the posterior deltoid less than a standing one (Saeterbakken 2013); no Z-press study. The trunk muscles have to hold the torso up with no backrest and no leg drive, so expect lower back and abs to work more than in a backed press.

**Clipping and realism risks.** The bar and the face (tuck the chin); the thighs and the safeties? The safeties at x ±0.53 at 0.54 m height lie over the thighs only if the legs spread past ±0.5: keep the feet within ±0.45. The bar's plates (radius 0.225) at a bottom bar height of 0.62 clear the floor and the legs.

**Variants.**

| slug | Settings | Load | Tempo | Unilateral | Notes |
|---|---|---|---|---|---|
| barbell-z-press | Seated on the floor, legs straight and apart (hip.abd 30), grip ±0.27, safeties at 0.54 | 30 total | `{1.5, 0.4, 2.0, 0.3}` | — | No photos. Hamstring range risk |

### Family: Floor press (1 exercise; nearest builder: `barbell-bench-press.ts`)

**Movement.** Lying on the floor inside the rack, legs straight, heels on the floor hip to shoulder width apart, head and buttocks down, shoulder blades pulled together with a natural arch. The bar starts over the shoulders at lockout. It lowers toward the middle of the chest, the elbows flaring moderately and the forearms vertical, until the backs of the upper arms and elbows rest on the floor. Pause about 2 s, staying tight, then press up and slightly back over the shoulders.

| | Lockout (start) | Bottom |
|---|---|---|
| Root | `POSTURE_HINTS.supineFloor` (`root.y` 0.115, `root.pitch` −88) | same |
| shoulder.elev | 80–90 (arms vertical) | 45–60 (upper arm on the floor, 45–60° from the torso) |
| shoulder.plane | 70–90 | 0–20 (upper arm out to the side, on the floor) |
| elbow.flex | 8–14 | 80–95 |
| Bar height (shaft centre) | ≈ 0.78–0.80, over the shoulder joints | ≈ 0.33–0.38, over the mid-chest *(derived: elbows on the floor at about 0.04, forearm + hand 0.30–0.34 vertical)* |
| clavicle.prot | −15 to −25 (retracted) | same |
| Knees / hips | 0 / 0 (legs straight) | same |

Grip about 1.5 × biacromial between the hand centres (±0.30), as the catalog ("around 1.5 times your shoulder width") and presses.md.

**Engine notes.** `support: { kind: "lying", passive: ["clavicle_L", "clavicle_R"] }` with the back, head and buttocks on the floor (`required` for `upperBack`, `sacrum`, `heel_L/R` at y 0), as `barbell-bench-press.ts` with the bench replaced by the floor. Hand-carried bar, loads on both grips, `support.bars`. Lifter along Z with the head toward −Z (as `supineFloor`), the mouth under the J-hooks: the rack at z such that its front uprights (J-hooks) are over the lifter's mouth, then the bar travels about 0.15 m toward the feet to over the shoulders, as the catalog's unrack does. The upper arms resting on the floor at the bottom are contacts (`upperArmBack_L/R`, `elbowTip_L/R`): list them in `support.contacts` so they carry the bar during the pause (they fade out as the arms lift), or the pause reads as an isometric. Tempo `{1.8, 2.0, 1.2, 0.5}` (from lockout: lower, pause on the floor, press, hold), with `controlled-lowering` adapted (lift 1–2 s, lower ≥ lift).

**Form points.**

| Point | Form | Source |
|---|---|---|
| Grip | 1.4–1.6 × biacromial between hand centres | catalog; presses.md |
| Upper arms reach the floor | `upperArmBack`/`elbowTip` within 1 cm of the floor at the bottom, not through it | catalog ("until the back of your upper arms and elbows contact the ground") |
| Pause | ≥ 1.8 s still on the floor | catalog ("approximately two seconds … this is not a touch-and-go press") |
| Forearms vertical | forearm ≤ 15° off vertical (side view) every frame | catalog step 3.1 |
| Elbow flare | 45–60° from the torso at the bottom | catalog ("flare out moderately"); presses.md (45–75°) |
| Bar arcs | bar over the mid-chest at the bottom, over the shoulders (±3 cm) at lockout | catalog steps 3.2 and 6.2 |
| Blades back, buttocks and heels down | clavicle retraction held (≤ 5° change); sacrum and heels within 1 cm of the floor | catalog |
| Wrists | extension ≤ 30° | catalog |

**Muscles.** Catalog: chest primary; triceps and front delts secondary. Measured: no direct floor-press study; a partial-range bench study reports the upper-half range working the triceps most ([Lyfta, partial-range bench], unverified secondary source). The floor press's range is the bench press's upper part, so expect the triceps to read relatively higher than in `barbell-bench-press`.

**Clipping and realism risks.** The elbows and upper arms against the floor (contact, not penetration, ≤ 1 cm). The plates against the floor: at the bottom the bar centre is ≈ 0.35, plates' bottom 0.12 above the floor: fine. The hands and bar against the J-hooks on the way down and up: move the bar 0.10–0.15 m footward off the hooks before the first rep and keep it there. The head under the bar at lockout over the shoulders: the bar is 0.18 m footward of the mouth.

**Variants.**

| slug | Settings | Load | Tempo | Unilateral | Notes |
|---|---|---|---|---|---|
| barbell-floor-press | Supine on the floor, grip ±0.30, J-hooks at ≈ 0.72 | 60 total | `{1.8, 2.0, 1.2, 0.5}` | — | Photos `1a05…2a95…` show the lifter lying inside the rack, legs out the front |

### Family: Barbell rollouts (3 exercises; nearest builder: none. The ab wheel prop (`abWheelProp`) is built, but no ab-wheel rollout spec exists yet; `push-up.ts` for planted contacts)

**Movement.** A loaded barbell lies on the floor on round plates. The lifter grips it overhand, at least slightly wider than the shoulders, with the elbows and wrists straight, and rolls it forward and back. **Barbell rollout (kneeling):** start kneeling, thighs vertical, bar under the shoulders, back flattened by a posterior pelvic tilt; roll out by moving the hips and arms forward together, as far as the lower back stays flat (at the most, arms in line with the torso and the chest near the floor); pull back by sweeping the arms down until they point straight down, hips finishing over the knees. **Extended-hip rollout:** first lower the hips until thighs, hips and lower back are in one line (a tall plank on the knees), then roll only by sweeping the arms; the hips never bend. **Plank rollout:** the same arms-only sweep from a tall plank on the toes, "a couple of inches (or a few centimeters)" to as far as the lifter can.

| | Kneeling rollout: start | Kneeling rollout: end | Extended-hip: start | Extended-hip: end | Plank rollout: start | Plank rollout: end |
|---|---|---|---|---|---|---|
| Support | knees (kneeling) + hands on bar | same | same | same | toes + hands | same |
| hip.flex | 40–50 | 0–10 | 0–5 | 0–5 | 0–5 | 0–5 |
| knee.flex | 90 | 90 (thighs lowered with the body) | 90 | 90 | 0–5 | 0–5 |
| lumbar.flex | +5 to +10 (posterior tilt, flat) | +3 to +10 | +3 to +8 | +3 to +8 | +3 to +8 | +3 to +8 |
| shoulder.elev (plane 90) | 40–50 (arms vertical) | 120–150 | 55–65 (arms vertical) | 120–150 | 50–60 (arms vertical) | 70–100 |
| elbow.flex / wrist.flex | 0–5 / 0 | 0–5 / 0 | same | same | same | same |
| Trunk above horizontal | 40–48° | 10–25° | ≈ 55° (knee-to-shoulder line) | 15–25° | ≈ 35° (ankle-to-shoulder line) | 25–35° |
| Bar travel from start | — | 0.50–0.70 m | — | 0.40–0.60 m | — | 0.05–0.30 m |

*(derived: kneeling hip 0.50, knee 0.067; bar centre at the plate radius, 0.16 m with 10 kg plates, so arms vertical put the shoulders ≈ 0.84 m up; knee-to-shoulder length ≈ 0.93 m; ankle-to-shoulder ≈ 1.36 m.)* The full-range end positions are the catalog's limit for strong lifters; the default shows a moderate rollout, as the catalog says most people stop short of full extension. Grip: ±0.25–0.30.

**Engine notes.** `support: { kind: "planted", contacts: [knee contacts or footContact on the toes, and the hands] }`. The knees have no contact helper: use `{ kind: "rest", anchors: ["kneeFront_L", "shinFront_L"] }` per side. For the plank rollout, toe-break feet (`plantBothToes`, `pronePlank` hints with `toes.ext` 60). The hands hold the bar (grasps on `prop-barbell`'s grip, `style: "overhand"`), and the bar rests on the floor through its plates: there is no contact type for "a hand-held prop that rolls on the floor". Model it as the hands' own `rest` contacts with the floor normal: add `{ kind: "rest", anchors: ["grip_L"] }` and `["grip_R"]` with `normal: [0, 1, 0]` (the floor pushes up through the plates and bar, and friction is nil along the roll, so also no horizontal force: **engine gap 7**, a rolling contact that pushes only along its normal). Place the bar from the hands with `carryProp`, and hold it on the floor with a goal: shaft centre y = plate radius ± 3 mm every frame. Plates: 10 kg (radius 0.16) on each side, 40 kg total; needs engine gap 3 (plate choice) or accept `platesFor(10)` = one 10 kg plate per side, which it already picks for 40 kg total. The plates spin on the sleeves, so the shaft follows the hands; no rolling rotation is needed. Loads: none (bodyweight only, `loadKg` 0). Tempo: `hypertrophyTempo("toStart")`: 2 s out, 0.4 s, 1.5 s back.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Lower back flat | lumbar.flex stays ≥ 0 (never arches) every frame; change ≤ 8° | catalog ("Only move the bar as far forward as you can while maintaining a flat lower back"; "avoid letting your lower back arch") |
| Elbows straight | elbow ≤ 8° every frame | catalog |
| Start position | arms vertical (≤ 10° off), hips over the knees with thighs vertical (kneeling rollout) | catalog step 3.2–3.4 |
| Straight line (extended-hip, plank) | knee–hip–shoulder (ankle–hip–shoulder for plank) within 10° of straight every frame; hips don't move relative to that line | catalog ("you will not bend your hips or move them back") |
| Bar on the floor | shaft centre within 5 mm of the plate radius every frame | — (physical) |
| Neck neutral | within 18° | catalog |
| Range | kneeling: shoulder.elev ≥ 110 at the end; plank: bar travels ≥ 5 cm | catalog; [Marchetti] (abs work harder at larger shoulder angles) |

**Muscles.** Catalog: abs primary; lats and obliques secondary. Measured: the roll-out is among the highest rectus abdominis and oblique activators (Escamilla 2010); rectus abdominis rises as the shoulders flex further, 0° to 90° to 150° ([Marchetti]). The lats work to pull the bar back (shoulder extension). Add a `measured.ts` entry: abs lead, obliques clearly work, lats work.

**Clipping and realism risks.** The thighs against the bar or plates at the start (the bar is under the shoulders, 0.4 m ahead of the knees: fine); the chest and face against the bar at full extension; the knees on the floor (`kneeFront` within 1–2 cm, never through). The plank rollout's feet on their toe-break. Hips sagging is the realism failure: the solve will want to drop the hips (cheapest), which the "lower back flat" and straight-line checks must stop.

**Variants.**

| slug | Settings | Load | Tempo | Unilateral | Notes |
|---|---|---|---|---|---|
| barbell-rollout | Kneeling; hips and arms move together; out 0.55 m, back to hips over knees | bodyweight (bar 40 kg on the floor, not lifted) | `hypertrophyTempo("toStart")` | — | Photos `1a45…a8a9…` show kneeling on a mat, 10–15 kg-size plates |
| extended-hip-barbell-rollout | Kneeling tall plank (hips extended) held; arms only; out 0.45 m | bodyweight | same | — | No photos |
| barbell-plank-rollout | Tall plank on the toes; arms only; out 0.15 m (a modest default; catalog: "a couple of inches" for novices up to as far as strength allows) | bodyweight | same | — | No photos |

### Family: Standing barbell calf raise (1 exercise; nearest builder: `standing-dumbbell-calf-raise.ts`)

**Movement.** Bar on the upper back (high-bar seat), feet shoulder width on the floor, knees straight, trunk upright. Rise through the ankles' range, then lower under control until the heels lightly tap the floor.

| | Bottom | Top |
|---|---|---|
| ankle.dorsi | 0–6 | −35 to −40 (plantarflexed) |
| toes.ext | 0 | 35–50 (toe-break) |
| knee.flex / hip.flex | 0–5 / −2 to 3 | same |
| Body rise | — | ≥ 7 cm (median 9.3 cm) |

From `docs/form/hinges.md` (calf raise app norms 2025).

**Engine notes.** As `standing-dumbbell-calf-raise.ts` (`support.contacts` on the balls of the feet, `hypertrophyTempo("toEnd")`, `checkControlledLowering`), with the load on `traps` (`share: 1`) and the bar seated and held as the back squat (`barOnBack`, `ARM`). Heels ±0.20 ("shoulder-width stance"). The J-hooks from `rackHeightsFor` with the standing bar (underside ≈ 1.45). The bar rises with the body: the rack's hooks must sit under the bar's lowest point minus the lip (as usual).

**Form points.** As the dumbbell calf raise in hinges.md: `upright-bottom`, `heels-down` ("tap the ground lightly with your heels"), `full-raise`, `body-rise` ≥ 7 cm, `knees-straight` ("while keeping your knees straight"), `trunk-upright`, `controlled-lowering`; plus `bar-on-back` (within 8 mm of its seat).

**Muscles.** Catalog: calves. Measured: see hinges.md (Kassiano 2023 on long-length training).

**Clipping and realism risks.** None beyond the back squat's bar seat. Inside the rack the sleeves pass between the front and rear posts (z ≈ ±0.35) with the plates' 0.225 m radius, so the bar must stay within z ±0.10 of the rack's middle; a calf raise moves it about 2 cm forward. The bar rises 8–9 cm past the J-hooks: set the hooks from `rackHeightsFor` with the bottom (heels-down) bar.

| slug | Settings | Load | Tempo | Unilateral | Notes |
|---|---|---|---|---|---|
| standing-barbell-calf-raise | Bar on the traps, heels ±0.20, on the floor | 60 total | `hypertrophyTempo("toEnd")` | — | Photos `1a15…4f9a…` show the lifter inside the rack, on the floor |

### Family: Nordic hamstring curl (1 exercise; nearest builder: none; `kneeling-cable-crunch.ts` for a kneeling base)

**Movement.** Kneeling on a pad with the lower legs anchored just above the heels (here under a loaded barbell lying on the floor inside the rack against the posts). Thighs vertical, knees hip width, body straight from knees to shoulders, glutes and abs tight. The lifter leans the whole body forward as one unit, pivoting only at the knees, as slowly as he can control it. At the break point, where the hamstrings can no longer hold him, he falls forward and catches himself with his hands in a push-up. He then pushes back, rocks the hips back toward the heels and walks the hands in to kneel upright again. Only the lowering trains; the return is a repositioning.

| | Upright (start) | Break point | Caught on the hands |
|---|---|---|---|
| knee.flex | 85–90 | 35–50 (the break point is 41 ± 8° above horizontal, Sconce 2021) | 5–20 |
| hip.flex | 0–5 | 0–5 (no bend at the hips) | 0–15 |
| lumbar.flex | 0 to +5 (no arch) | same | same |
| shoulder.elev / elbow.flex | arms by the sides or palms in front of the chest | arms reaching forward: shoulder.elev 70–90, elbow 20–40 | shoulder.elev 80–95, elbow 60–90 (bottom of a push-up) |
| Ankles | plantarflexed ("pointing your feet like when hitting the gas pedal") or toes under the heels | same | same |

**Anchor geometry.** Kneeling puts the Achilles' back surface at about 0.11–0.12 m above the floor *(derived: ankle joint 0.067)*. A barbell on 20 kg plates sits at 0.225, so its underside is at 0.21 m, 9 cm above the ankles. The catalog's own answer is "a squat pad" plus "large-diameter plates … to fit your lower legs under it". With 10 kg plates (radius 0.16) the shaft's underside is at 0.145 m, and with 4 × 10 kg per side (100 kg total, more than the 80 kg lifter, as the catalog asks: "loaded with at least bodyweight") the bare shaft is 3 cm above the Achilles. Close that with a 5 cm mat under the knees only (tilting the shank about 4°, which also moves the break point a little; see [Nordic shank slope 2021]) or with a squat pad round the bar (r ≈ 0.04). That needs engine gap 3 (plate choice) and a pad prop or a flat mat (engine gap 4). The catalog's photos (`1a35…4788…`) show a partner holding the ankles instead, which the engine can't draw.

**Engine notes.** Not a two-key rep: the lowering, the fall and the catch, and the return are three movements. Recommend waypoints, `loopMode: "cycle"`:

1. Upright kneel, arms by the sides or hands in front of the chest (hold 0.5 s).
2. Break point: knee 40–45, body straight (4.0 s: a slow, controlled lowering).
3. Hands on the floor in a push-up bottom (0.5 s: the fall).
4. Pushed up and hips rocked back: hip.flex 80–100, knee.flex 110–130, hands on the floor (1.2 s).
5. Upright kneel (1.0 s).

Support `planted` with contacts: the knees (`kneeFront_L/R` + `shinFront_L/R`, rest), the ankles pushing up into the bar (`{ kind: "rest", anchors: ["ankleCuff_L"], normal: [0, −1, 0] }`: the bar pushes down), and from waypoint 3 the palms (`palmContact`), which fade in and out with the pose. The bar is a static prop (not carried). No loads (`loadKg` 0, bodyweight fraction 0.871). Engine gap 6 applies (the palms are a contact for part of the rep only). A simpler acceptable depiction: a two-key rep from upright (start) to the break point (end), `isometric: false`, tempo `{4.0, 0.3, 2.0, 0.5}`, with the return shown as a controlled concentric. It is wrong to the catalog ("exclusively trains the hamstrings during the lowering phase") but readable; I recommend the waypoints.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Straight line knees–hips–shoulders | hip.flex ≤ 10° and lumbar change ≤ 8° through the lowering | catalog ("draw a straight line from your knees through your hips to your shoulders") |
| All motion from the knees | knee changes ≥ 35° while hip changes ≤ 10° in the lowering | catalog |
| Lower legs still | ankles stay under the bar (gap ≤ 1 cm) every frame; shins on the floor | catalog |
| Slow lowering | lowering phase ≥ 3 s | catalog ("slowly lean"; "in a controlled manner") |
| Reaches a real break point | knee ≤ 50° before the hands catch | Sconce 2021 (41 ± 8°) |
| Catch like a push-up | hands land under the shoulders with elbows bending, arms about 90° to the torso | catalog step 3.1 |
| Thighs vertical at the start | thigh ≤ 5° off vertical | catalog setup 2.2 |

**Muscles.** Catalog: hamstrings primary, calves secondary. Measured: among the highest hamstring activations of any exercise ([Nordic EMG]); biceps femoris activity falls after the break point ([Nordic BPA EMG 2024]); whether biceps femoris or semitendinosus leads depends on knee angle and set-up. The calves work through the anchored ankles (gastrocnemius crosses the knee).

**Clipping and realism risks.** The shins and the floor (contact, not through); the ankles and the bar (contact from below, ≤ 1 cm); the face and the floor at the catch (the hands must land with the head ≥ 10 cm above the floor); the knees on the mat.

| slug | Settings | Load | Tempo | Unilateral | Notes |
|---|---|---|---|---|---|
| nordic-hamstring-curl | Kneeling, ankles under a 100 kg bar on 10 kg plates inside the rack, lower to knee ≈ 42°, catch, return | bodyweight | waypoints above (≈ 7 s) | — | Catalog photos show a partner; catalog support option "Barbell, power rack, and weight plates" used here |

### Family: Squat walkout (1 exercise; nearest builder: `barbell-back-squat.ts` start pose)

**Movement.** With a bar heavier than the lifter's squat max on the back, unrack it with a quarter-squat stand, take a couple of steps back, set the squat stance, and stand braced for a set time, then walk it back in. The working part is the standing hold.

**Engine notes.** Recommend an isometric hold (`isometric: true`): the back squat's standing key (high-bar seat, `ARM`, heels ±0.24, toes out 20–30°, knees 3–6°, root.pitch about 16 as the existing spec's `tall` pose), held still for the loop, with a subtle breath (none in the engine). Load 120–140 kg (walkouts are typically 100–110% of a squat 1RM; the engine lifter's squat 1RM isn't defined, so this is *unsourced*). The catalog lists no muscles and a bodyweight fraction of 0, so QA's muscle-mismatch rules have nothing to compare against: expect a reading led by the erectors, quads and calves holding a heavy upright stand. The full unrack and walkout is locomotion (see below).

**Form points.**

| Point | Form | Source |
|---|---|---|
| Upright and braced | knee ≤ 8°, hip ≤ 18°, lumbar change ≤ 3° over the hold | catalog step 4 |
| Soles planted | heel, ball and toe within 12 mm of the floor | catalog step 4.1 |
| Hips level | pelvic list ≤ 3° | catalog step 3.3 |
| Neck neutral | within 18° | catalog step 4.2 |
| Bar on the back | within 8 mm of its seat | catalog |

**Muscles.** Catalog: none listed. No study.

**Clipping and realism risks.** As the back squat's top. The J-hooks must sit under the bar by their lip, 0.4–0.6 m in front of the lifter.

| slug | Settings | Load | Tempo | Unilateral | Notes |
|---|---|---|---|---|---|
| squat-walkout | Isometric standing hold under the bar | 130 total | `isometric`, about 4 s loop | — | No photos. Catalog has no muscles; see the next section for the walk |

## Not feasible as a two-pose rep

- **barbell-walking-lunge.** Locomotion: each rep advances the body one step (about 0.8 m) and the legs swap roles. Recommended depiction: a two-stride waypoint cycle (left lunge, rise and bring the right foot through, right lunge, rise and bring the left foot through), with the root's z advancing about 1.6 m over the cycle. The loop then jumps back 1.6 m, which reads badly. Better: an engine option to move the whole scene (floor texture) backward at the stride speed so the lifter lunges in place, or `loopMode: "cycle"` with the root's z travel subtracted (a treadmill frame), with no rack in the scene (the photos `1a25…c09b…` show none). Waypoints per stride: standing on the rear-going foot, swing foot mid-air (5–8 cm up), heel strike at +0.8 m, bottom (rear kneecap 1–3 cm), rising with the rear foot leaving the floor, rear foot passing the stance foot. Needs engine gap 6. If neither the scene scroll nor per-waypoint contacts lands, depict it as an alternating forward lunge (same family) and note the difference.
- **barbell-forward-lunge, barbell-reverse-lunge, safety-squat-bar-reverse-lunge.** Not locomotion (each rep returns to the start), but each rep lifts and replaces a foot and alternates sides, so they need the waypoint cycle in the stepping-lunge family and engine gap 6. Fallback: one side only, as a waypoint cycle with the stepping foot as the only unrequired foot.
- **nordic-hamstring-curl.** Multi-stage: slow lowering, fall and catch, push back. Waypoints listed in its family. Fallback: two keys (upright and the break point).
- **squat-walkout.** The exercise is the hold, so an isometric is a faithful depiction. The unrack and walk itself (stand up from a quarter squat under the bar, three steps back, set the feet, hold, walk forward, rerack) is locomotion and is the "Setup and unracking" the engine defers. Leave the walk out.
- **bottoms-up-pin-squat, barbell-pin-squat, rack pulls, overhead pin presses, pin-good-morning, barbell-floor-press, box squats.** Two-pose reps, but with a load that sets down mid-rep: buildable now, with the dead stop reading as a held load until engine gap 2.

Nothing in the group is ballistic or a carry; I recommend leaving none out. If engine gap 6 isn't built, the walking lunge is the one I'd defer.

## Engine and equipment gaps, in one list

1. `power-rack` safeties clamp at 1.5 m: the midpoint (1.66) and lockout (1.92) pin presses need 2.0 m.
2. A carried bar that sets down on the safeties, a box or the floor mid-rep (dead stops, box sits, the Nordic's anchor) has no way to hand its weight to the support: a rest contact between prop and support, or a progress-dependent load share.
3. `loadedBar` always uses the largest plates: the rollouts (any) and the Nordic anchor (10 kg plates) want a plate choice.
4. Props: lifting straps (strap front squat), a squat pad (Nordic anchor; optional Zercher), a flat mat (Nordic knees). A flat bumper plate can be stood in for by two `prop-plate-25` lying flat.
5. Body anchor `elbowCrook_L/R` for the Zercher bar.
6. Per-waypoint (or per-phase) required and support contacts, for the stepping lunges, the walking lunge and the Nordic.
7. A rolling contact (pushes along its normal only, no friction along the roll) for a barbell rolled on its plates.
8. Grips: a fingertip front-rack grip (fingers under the bar, palm open) and a flat palm on top of a carried bar (cross-arm front squat). Hand-to-hand clasping (Zercher, optional) has no primitive; leave the hands unclasped.
9. The rig's hip flexion limit (125°) is already reached by the high-bar squat's bottom, so the low-bar squat cannot lean further from the hips.
10. Straight knees with the hips at 90° (Z press) likely exceed the model's hamstring length, as the RDL's depth did.

## Coverage check

| # | slug | Family |
|---|---|---|
| 1 | barbell-plank-rollout | Barbell rollouts |
| 2 | barbell-rollout | Barbell rollouts |
| 3 | extended-hip-barbell-rollout | Barbell rollouts |
| 4 | standing-barbell-calf-raise | Standing barbell calf raise |
| 5 | nordic-hamstring-curl | Nordic hamstring curl |
| 6 | above-the-knee-rack-pull | Rack pulls |
| 7 | barbell-good-morning | Good mornings |
| 8 | below-the-knee-rack-pull | Rack pulls |
| 9 | mid-shin-rack-pull | Rack pulls |
| 10 | pin-good-morning | Good mornings |
| 11 | safety-squat-bar-good-morning | Good mornings |
| 12 | wide-stance-barbell-good-morning | Good mornings |
| 13 | wide-stance-safety-squat-bar-good-morning | Good mornings |
| 14 | barbell-floor-press | Floor press |
| 15 | squat-walkout | Squat walkout |
| 16 | barbell-forward-lunge | Stepping lunges |
| 17 | barbell-front-foot-elevated-split-squat | Static split squats |
| 18 | barbell-reverse-lunge | Stepping lunges |
| 19 | barbell-split-squat | Static split squats |
| 20 | barbell-walking-lunge | Stepping lunges |
| 21 | safety-squat-bar-reverse-lunge | Stepping lunges |
| 22 | safety-squat-bar-split-squat | Static split squats |
| 23 | barbell-back-squat-to-a-box | Box squats |
| 24 | barbell-box-squat | Box squats |
| 25 | barbell-pin-squat | Pin squats |
| 26 | bottoms-up-pin-squat | Pin squats |
| 27 | cross-arm-grip-front-squat | Front-loaded squats |
| 28 | fingertip-clean-grip-front-squat | Front-loaded squats |
| 29 | front-squat | Front-loaded squats |
| 30 | full-hand-clean-grip-front-squat | Front-loaded squats |
| 31 | hatfield-squat | Safety squat bar squats |
| 32 | high-bar-back-squat | Back squat |
| 33 | high-bar-box-squat | Box squats |
| 34 | low-bar-back-squat | Back squat |
| 35 | pause-back-squat | Back squat |
| 36 | pause-front-squat | Front-loaded squats |
| 37 | safety-squat-bar-box-squat | Box squats |
| 38 | safety-squat-bar-squat | Safety squat bar squats |
| 39 | strap-front-squat | Front-loaded squats |
| 40 | tempo-back-squat | Back squat |
| 41 | wide-stance-barbell-box-squat | Box squats |
| 42 | zercher-squat | Front-loaded squats |
| 43 | zombie-front-squat | Front-loaded squats |
| 44 | barbell-z-press | Z press |
| 45 | overhead-lockout-pin-press | Standing overhead pin presses |
| 46 | overhead-low-pin-press | Standing overhead pin presses |
| 47 | overhead-midpoint-pin-press | Standing overhead pin presses |

Per family: back squat 4, pin squats 2, box squats 5, SSB squats 2, front-loaded squats 8, good mornings 5, rack pulls 3, static split squats 3, stepping lunges 4, overhead pin presses 3, Z press 1, floor press 1, rollouts 3, calf raise 1, Nordic 1, squat walkout 1: 47.
