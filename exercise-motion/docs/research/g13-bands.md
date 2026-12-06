# Resistance bands (alone and with bench, rack, station, GHD)

40 exercises whose resistance (or assistance) is an elastic band, sometimes on top of a barbell, sometimes with an adjustable bench, power rack, dip/pull-up station or GHD that are all built. Nothing is listed as missing in the group file, and no shipped spec draws a band yet: `tether-band` exists only as `TetherDef { kind: "band" }` (`src/equipment.ts`), drawn by the engine with no GLB. They fall into 21 families: standing on the band for arm and shoulder raises (5), the bent-over band row (1), pull-aparts (3), the band chest fly (1), the band pushdown (1), the Pallof press (1), the banded push-up (1), banded barbell deadlifts (2), the banded back squat (1), the banded bench press (1), band and thigh-banded squats (2), Spanish squats (3), thigh-banded bridges and the hip thrust (4), side-lying band hip work (2), the donkey kick (1), lateral band walks (2), ankle eversion (2), the terminal knee extension (1), the band-assisted glute-ham raise (1), the band-assisted reverse Nordic (1) and band-assisted pull-ups and chin-ups (4). What is hard: (1) the engine's loads have a constant magnitude, but a band's pull rises steeply with stretch, which is the whole point of the 4 banded barbell lifts and changes where every band exercise is hardest; (2) a band whose both ends sit on the body (thigh and ankle loops, pull-aparts, the push-up band, the foot loop for eversion) is an internal force pair whose direction moves with the body, and a load today can only pull toward a fixed world point or along a fixed direction; (3) no body anchor sits where a mini band sits (just above the knee, top of the calf) or where a side-lying lifter touches the floor (the greater trochanter); (4) the rack has no band pegs or low crossmember; (5) two of the group are locomotion (lateral walks) and one is an isometric hold. Nine exercises have no catalog instructions; each is sourced below.

Angles follow `AUTHORING.md` and `src/body.ts`: `shoulder.elev` 0 hanging; `shoulder.plane` 0 out to the side, 90 forward, −90 back; `shoulder.twist` + internal; `forearm.pron` + overhand, 0 neutral, − underhand; `clavicle.prot` − retracted; `clavicle.elev` + shrug; `root.pitch` + forward lean, −80..−90 supine, +80..+90 prone; `root.roll` + right ear down. Rig: thigh 0.436 m, shank 0.438 m, upper arm 0.331 m, forearm 0.26 m, grip 0.092 m past the wrist; standing `root.y` 0.947; shoulder breadth 0.405 m. Figure faces +Z, its left is +X. A loop band's pull is written below in kgf (the unit the band studies and the catalog's `weight` field use).

## Sources

- **[Uchida 2016]** Uchida MC, Nishida MM, Sampaio RA, Moritani T, Arai H. Thera-band® elastic band tension: reference values for physical activity. *J Phys Ther Sci* 28(4):1266–71. https://pmc.ncbi.nlm.nih.gov/articles/PMC4868225/ — measured tension of 8 Thera-Band colours at 25–250% elongation (0.3 m resting): e.g. black 1.27 / 2.18 / 3.28 / 4.32 / 5.23 / 6.33 kgf at 25 / 50 / 100 / 150 / 200 / 250%; gold 2.58 / 3.87 / 5.66 / 6.81 / 7.55 / 8.93 kgf. The curve is steep to 50% and near linear after; manufacturer values are 13–44% too high. The basis for the elastic-load model below.
- **[Rogue Monster Bands]** Rogue Fitness product guide. https://support.roguefitness.com/hc/en-us/articles/47613794152084-Product-Guide-Rogue-Monster-Bands — the "long resistance band": a 41 in (1.04 m) closed loop (0.52 m doubled flat), widths 0.5–4 in (13–102 mm), 0.18–0.25 in thick; rated 30 lb (#2, 13.6 kgf) to 200 lb (#7, 91 kgf) at about 2× resting length; ratings are "reasonable estimates".
- **[Rogue Loop Bands]** Rogue Fitness product guide. https://support.roguefitness.com/hc/en-us/articles/47613970768660-Product-Guide-Rogue-Loop-Bands — the "short resistance band" (mini band): 9 in × 2 in (0.23 m loop, 0.46 m circumference, 51 mm wide) latex loop. Perform Better's First Place Mini Band is 9 × 2 in, the XL 12 × 2 in: https://www.performbetter.com/First-Place-Mini-Band-XL
- **[Andersen 2010]** Andersen LL, Andersen CH, Mortensen OS, et al. Muscle activation and perceived loading during rehabilitation exercises: comparison of dumbbells and elastic resistance. *Phys Ther* 90(4):538–49. https://typeset.io/pdf/muscle-activation-and-perceived-loading-during-27ul3la1jl.pdf — at 3RM, prime-mover EMG with elastic tubing (64–86% MVC) equals dumbbells (59–87%) in lateral raise, wrist and shoulder exercises: band raises and curls load the same muscles as their dumbbell versions.
- **[Fukunaga 2022]** Fukunaga T, Fedge C, Tyler T, et al. Band pull-apart exercise: effects of movement direction and hand position on shoulder muscle activity. *Int J Sports Phys Ther* 17(3):400–8. https://pmc.ncbi.nlm.nih.gov/articles/PMC8975561/ — horizontal pull-apart, %MVC peak: posterior deltoid 33 (palm up) / 38 (neutral) / 48 (palm down); middle trapezius 56 / 56 / 62; upper trapezius 45 / 53 / 60; infraspinatus 43 / 35 / 31; lower trapezius 52 / 40 / 37. Palm down leads posterior deltoid and upper trapezius, palm up leads infraspinatus and lower trapezius. 3 s concentric, 3 s eccentric; band started with no slack and no tension.
- **[Calatayud 2015]** Calatayud J, Borreani S, Colado JC, et al. Bench press and push-up at comparable levels of muscle activity results in similar strength gains. *J Strength Cond Res* 29(1):246–53. https://pubmed.ncbi.nlm.nih.gov/24983847/ — a push-up with an elastic band across the back reaches the same pectoralis major and anterior deltoid EMG as a 6RM bench press.
- **[Wallace 2006]** Wallace BJ, Winchester JB, McGuigan MR. Effects of elastic bands on force and power characteristics during the back squat exercise. *J Strength Cond Res* 20(2):268–72. https://read.qxmd.com/read/16686552 — bands supplying ~20% or ~35% of the load at the top of a back squat, with free weight the rest.
- **[Galpin 2015]** Galpin AJ, Malyszek KK, Davis KA, et al. Acute effects of elastic bands on kinetic characteristics during the deadlift at moderate and heavy loads. *J Strength Cond Res* 29(12):3271–8. https://read.qxmd.com/read/26079737 — banded deadlifts at 60 and 85% 1RM; band tension matched at the top.
- **[Andersen V 2020]** Andersen V, Pedersen H, Fimland MS, et al. Acute effects of elastic bands as resistance or assistance on EMG, kinetics, and kinematics during deadlift. *Front Sports Act Living* 2:598284. https://www.frontiersin.org/articles/10.3389/fspor.2020.598284 — band-resisted deadlift (bands anchored to the floor) raised force in the upper half and lowered it in the lower half versus free weight at equal 2RM; mean 2RM free 148 kg, resisted 115 kg bar + bands.
- **[Contreras 2015]** Contreras B, Vigotsky AD, Schoenfeld BJ, Beardsley C, Cronin J. A comparison of gluteus maximus, biceps femoris, and vastus lateralis EMG activity in the back squat and barbell hip thrust exercises. *J Appl Biomech* 31(6):452–8. https://pubmed.ncbi.nlm.nih.gov/26214739/ — hip thrust upper gluteus maximus mean 69.5% vs 29.4% MVIC in the squat; more biceps femoris; vastus lateralis equal.
- **[Cambridge 2012]** Cambridge ED, Sidorkewicz N, Ikeda DM, McGill SM. Progressive hip rehabilitation: the effects of resistance band placement on gluteal activation during two common exercises. *Clin Biomech* 27(7):719–24. https://pubmed.ncbi.nlm.nih.gov/22464817/ — monster and sumo walks with the band at the knees, ankles and feet: gluteus medius rises as the band moves distally (≈25% higher at ankles or feet than knees), TFL rises knees→ankles, gluteus maximus rises only with the band at the feet.
- **[Selkowitz 2013]** Selkowitz DM, Beneck GJ, Powers CM. Which exercises target the gluteal muscles while minimizing activation of the tensor fascia lata? Electromyographic assessment using fine-wire electrodes. *J Orthop Sports Phys Ther* 43(2):54–64. https://pubmed.ncbi.nlm.nih.gov/23160432/ — gluteal-to-TFL index: clam 115, sidestep 64, unilateral bridge 59, quadruped hip extension (knee flexed and extended) 50: the clam, the band sidestep and the donkey kick favour the glutes over TFL.
- **[Distefano 2009]** Distefano LJ, Blackburn JT, Marshall SW, Padua DA. Gluteal muscle activation during common therapeutic exercises. *J Orthop Sports Phys Ther* 39(7):532–40. https://brookbushinstitute.com/article/gluteal-muscle-activation-during-common-therapeutic-exercises — 12 exercises with surface EMG: side-lying hip abduction leads gluteus medius (≈81% MVIC); the clam (30° and 60° hip flexion) is lower (≈38–40%); the lateral band walk ≈61%. Values from the reviews that tabulate this paper; the full text was not reachable.
- **[Boren 2011]** Boren K, Conrey C, Le Coguic J, et al. Electromyographic analysis of gluteus medius and gluteus maximus during rehabilitation exercises. *Int J Sports Phys Ther* 6(3):206–23. https://pmc.ncbi.nlm.nih.gov/articles/PMC3201064/ — side-lying hip abduction in the top five gluteus medius exercises; clam lower.
- **[McAllister 2014]** McAllister MJ, Hammond KG, Schilling BK, et al. Muscle activation during various hamstring exercises. *J Strength Cond Res* 28(6):1573–80. https://digitalcommons.memphis.edu/facpubs/9934 — the glute-ham raise and RDL activate the hamstrings most; semitendinosus far more than biceps femoris.
- **[Youdas 2010]** Youdas JW, Amundson CL, Cicero KS, et al. Surface electromyographic activation patterns and elbow joint motion during a pull-up, chin-up, or Perfect-Pullup rotational exercise. *J Strength Cond Res* 24(12):3404–14. https://pubmed.ncbi.nlm.nih.gov/21068680/ — latissimus dorsi 117–130%, biceps 78–96%, infraspinatus 71–79%, lower trapezius 45–56%, pectoralis major 44–57%, erector spinae 39–41%, external oblique 31–35% (peak-normalized); chin-up more biceps and pectoralis major, pull-up more lower trapezius.
- **[McAllister 2013]** McAllister MJ, Schilling BK, Hammond KG, Weiss LW, Chandler AJ. Effect of grip width on electromyographic activity during the upright row. *J Strength Cond Res* 27(1):181–7. https://pubmed.ncbi.nlm.nih.gov/22362088/ — wider grip raises deltoid and trapezius and lowers biceps.
- **[Escamilla 2000]** Escamilla RF, Francisco AC, Fleisig GS, et al. A three-dimensional biomechanical analysis of sumo and conventional style deadlifts. *Med Sci Sports Exerc* 32(7):1265–75. https://pubmed.ncbi.nlm.nih.gov/10912892/ — sumo thighs 11–16° more horizontal at lift-off and knee passing; conventional hips and knees ~12° more extended at those points; sumo trunk more upright.
- **[Lee 2018]** (as cited in `docs/form/hinges.md`) conventional deadlift knee flexion at lift-off 85°. https://pmc.ncbi.nlm.nih.gov/articles/PMC6323186/
- **[JMU sumo]** James Madison University Exercise Technique: sumo deadlift. https://educ.jmu.edu/~strength/Exercise_Technique/sumo_deadlift.htm — wide stance, toes out, grip inside the knees 12–18 in (0.30–0.46 m) apart. Stance ~2× shoulder width and toes ~45° out: https://en.wikipedia.org/wiki/Sumo_deadlift and https://barbell-logic.com/how-to-sumo-deadlift/
- **[ACE curl]** American Council on Exercise, Standing Biceps Curl (band or cable). https://www.acefitness.org/resources/everyone/exercise-library/322/standing-bicep-curl/ — centre of the band under the feet, palms up, elbows in at the sides, lower slowly.
- **[ACE fly]** ACE, Standing Chest Fly. https://www.acefitness.org/resources/everyone/exercise-library/160/standing-chest-fly/ — anchors slightly above shoulder height, arms out to the sides, slight elbow bend. Band version anchored behind at chest height, facing away: https://fitwill.app/exercise/0913/band-middle-fly/ and Performance Health (Thera-Band): https://www.performancehealthacademy.com/exercises/thera-band-chest-flies.html
- **[Band raises and shrug]** Healthline, front raise standing on the band, palms in, slight elbow bend, to shoulder height: https://www.healthline.com/health/shoulder-band-exercise ; Bodybuilding.com, lateral raise with bands: https://bodybuilding.com/exercises/lateral-raise-with-bands ; Fitwill, lateral raise "keep the shoulders pressed down, away from the ears": https://fitwill.app/exercise/9140/resistance-band-lateral-raise/ ; BetterMe, band shrug standing on the band feet shoulder-width, hold the top ~1 s: https://betterme.world/articles/resistance-band-shoulder-exercises/
- **[Band row]** Sweat, resistance band bent-over row: https://sweat.com/exercises/resistance-band-bent-over-row.md ; Prehab Guys bent-over row with band: https://library.theprehabguys.com/vimeo-video/bent-over-row-with-band/ — band under both feet, hip hinge held, elbows driven back to the sides.
- **[Band squat]** University of Illinois Extension, banded squat: https://eat-move-save.extension.illinois.edu/move/exercise/banded-squat ; ACE rubber-band workout PDF: https://www.acefitness.org/getfit/RubrBndWkout.pdf — stand on the band shoulder width, ends held at the front of the shoulders, squat to thighs parallel.
- **[Spanish squat]** Catalyst Athletics, Spanish Squat: https://catalystathletics.com/exercise/747/Spanish-Squat — band behind the knees anchored to a rack, shins and trunk as near vertical as possible, to about 90° knee. Basas C et al. 2023, patellar tendon strain in the Spanish squat, *Int J Sports Phys Ther*: https://pmc.ncbi.nlm.nih.gov/articles/PMC10693482/
- **[Peroneus 2010]** *J Strength Cond Res* 2010 (PubMed 20072056), EMG of peroneus longus in biomechanically matched versus conventional non-weight-bearing eversion: https://pubmed.ncbi.nlm.nih.gov/20072056/ ; Thera-Band on the ball of the foot pushed outward for peroneus longus training, *J Sports Sci Med* 2023: https://www.jssm.org/jssm-22-397.xml-abst — PL is the target; matched-function exercises beat plain eversion. No study isolates band eversion's angles; angles below are anatomical.
- **[Reverse Nordic]** Stronger by Science, reverse Nordic curls: https://www.strongerbyscience.com/reverse-nordic-curls/ ; Alonso-Fernandez D et al. 2018, rectus femoris architecture after reverse Nordic training: https://pubmed.ncbi.nlm.nih.gov/30293403/ — the knee moment rises as the trunk leans back; rectus femoris works long with the hip extended.
- **[TKE]** Medial and lateral quadriceps muscle activity during weight-bearing terminal knee extension with elastic resistance (Creighton): https://researchworks.creighton.edu/esploro/outputs/journalArticle/Medial-and-Lateral-Quadriceps-Muscle-Activity/991005987768502656 ; Jakobsen MD et al. 2012, *Int J Sports Phys Ther*, knee extension with elastic tubing: EMG peaks toward 0° (full extension), against near 90° on a machine: https://read.qxmd.com/read/23316424
- **[Pallof]** No peer-reviewed EMG study of the Pallof press was found; a 4-subject methodology pilot exists: https://digitalcommons.wku.edu/ijesab/vol8/iss9/12 . Muscles below follow the catalog.
- **[Assisted pull-up]** NASM, band-assisted pull-up: https://www.nasm.org/resource-center/exercise-library/band-assisted-pull-up . No EMG study compares band-assisted with unassisted pull-ups; Dickie 2017 (*J Hum Kinet* 58:5–17, https://pmc.ncbi.nlm.nih.gov/articles/PMC5548150) found lat, biceps and posterior deltoid unchanged across pull-up variants.

`docs/form/hinges.md`, `pulls.md`, `squats.md`, `presses.md` and the g02 dossier (`docs/research/g02-bodyweight-other.md`, push-up family) already hold the measured form for the unbanded parents; this dossier only adds what the band changes and quotes them where a variant inherits a check.

## Equipment

No canonical machine is missing (the group file's `missing` is empty for all 40). What the group needs is band modelling, a few body anchors and two small additions to existing machines.

### The band itself (`tether-band`, engine-drawn)

Two physical bands stand behind the catalog labels; one `TetherDef { kind: "band" }` covers both, at two radii.

| Catalog label | Real band | Rest size | Drawn as | Exercises |
|---|---|---|---|---|
| Long resistance band | 41 in (1.04 m) closed latex loop, 13–64 mm wide, 4.6–6.4 mm thick [Rogue Monster Bands] | loop 1.04 m round, 0.52 m when flat and doubled; girth-hitched to a bar it hangs ≈0.45 m | flat strip, draw radius ≈0.012 m (two layers) | 24 |
| Short resistance band | 9 × 2 in mini loop (0.46 m round, 0.23 m flat, 51 mm wide) [Rogue Loop Bands; Perform Better] | 0.46 m circumference | flat strip, radius ≈0.006 m, 51 mm wide | 16 |

**How hard a band pulls.** Tension rises steeply over the first 50% of stretch and then nearly linearly [Uchida 2016]. Normalised to the tension at 100% elongation (twice rest length, which is where Rogue rates its bands), the measured Thera-Band black curve is:

| Elongation | 25% | 50% | 75% | 100% | 125% | 150% | 175% | 200% | 250% |
|---|---|---|---|---|---|---|---|---|---|
| F / F(100%) | 0.39 | 0.66 | 0.84 | 1.00 | 1.16 | 1.32 | 1.45 | 1.59 | 1.93 |

(Computed from [Uchida 2016] Table 1, black: 1.27 … 6.33 kgf over 3.28 kgf; gold is flatter at the top: 1.33 at 200%.) The catalog's own cue, repeated in 6 exercises, is to stay under 3× resting length (200% elongation). Use this table for any band, scaled by its rating.

**Engine gaps the band exposes** (each referenced from the families below):

- **E1, elastic magnitude.** `LoadAttachment` has one constant magnitude (`share` × logged weight). A band's pull varies 2–4× across a rep (a banded deadlift goes from slack at the floor to its peak at lockout). Recommended addition: `band?: { rest: number; from: Vec3 | { anchor: string } }` on a load, with magnitude `share × loggedKg × f(ε) / f(ε_end)`, where `ε = (length − rest) / rest`, `f` is the table above, and `ε_end` is the stretch at the end of the concentric (the key pose where the band is longest). That keeps the catalog's logged `weight` meaning "the band's pull at the top of the rep", and a band shorter than `rest` pulls nothing, like a cable's `rest`. **Until it exists:** a constant load whose magnitude is the band's pull at mid-range (about 70% of its end-range pull), and a form note that the band is easiest at the start.
- **E2, body-to-body bands.** A mini band around both thighs, both ankles or both forefeet, a band between the two hands, and the push-up band across the back pull one body point toward another that moves. A load can pull toward a fixed `pulley` point or along a fixed `direction`, not toward another anchor. Recommended: `toward?: string` (an anchor name) on a load, applied as an equal and opposite pair on both anchors (internal force: it changes joint loads, not the floor reactions). **Until it exists:** where one end is still (the side-lying bottom leg, the kneeling leg of a donkey kick, the feet in the eversions), use `pulley` at that end's world position; where both ends move symmetrically (thigh loops in squats and bridges, pull-aparts), use `direction` straight across (±X) on each side, which is within ~20° of the true line through the whole rep.
- **E3, holding a band.** A closed grip without a grasp throws, and a loop band has no prop to grasp. Recommended: a `prop-band-grip` prop: a 0.06 m long flat-oval handle (radius ≈0.012 m) that is the doubled band where the fist closes, whose eye the band tether starts from. **Until it exists:** `prop-d-handle` (the catalog itself offers D-handles for the pushdown and the Pallof press; tube bands ship with them).
- **E4, drawing a loop.** `TetherDef.attach` takes one anchor; QA holds only the last point to it. A mini band around two limbs is a closed polyline: outer L → front L → front R → outer R → back R → back L → outer L (6–8 points from body anchors each frame). Draw it as one tether whose first and last points are the same anchor, or as two tethers (front strand, back strand). A band over the shoulders (GHR), across the back (push-up) or around a rack upright bends around the body or tube: add the wrap points to the polyline.

### Body anchors to add (`src/body.ts`)

| Anchor | Where (local to joint, metres, before the rig scale `k`) | Why |
|---|---|---|
| `thighLowOuter_L/R`, `thighLowInner_L/R` | `hip_*` [±0.064, −0.37, 0]: the lateral and medial skin 6–7 cm above the knee joint (thigh capsule radius tapers 0.085→0.058 over 0.436 m, so ≈0.062 there) | the catalog's "just above your knees" for every thigh-banded exercise; `thighOuter` (−0.24) is mid-thigh, where the catalog says the band is weaker |
| `calfTop_L/R` | `knee_*` [0, −0.08, −0.055]: back of the upper calf just below the knee (shank radius 0.056 → 0.053) | Spanish squat "top of your calves just below your knees"; band-around-shin pull-up option |
| `hipSide_L/R` | `hip_*` [±0.085, −0.06, −0.01]: the skin over the greater trochanter (unsourced estimate from the pelvis width) | side-lying contact on the floor (clamshell, abduction raise) |
| `upperArmOuter_L/R`, `kneeOuter_L/R`, `ankleOuter_L/R` | lateral skin points on the shoulder, knee and ankle segments | side-lying contacts and the mini band's lateral wrap points |
| `soleMid_L/R` | `ankle_*` [0, −SOLE, 0.05]: under the arch | where a band under the feet leaves the floor; where a pull-up's foot sits in the loop |

### Existing machines: state per family

| Machine | Family | State |
|---|---|---|
| `power-rack` (uprights x ±0.6, z ±0.45, 75 mm square; pull-up bar y 2.21, z 0.59; top crossmembers y 2.26) | Pallof, terminal knee extension, Spanish squats, pushdown, reverse Nordic, banded back squat, banded bench | Used as a band anchor: a long band girth-hitched round one upright at the height the catalog gives, the anchor point being the upright's face toward the lifter: Pallof y 1.25 (chest height), TKE y 0.50 (knee height), Spanish squat y 0.40 (just below knee height), pushdown on the pull-up bar (y 2.21) or a top crossmember. Rack hooks for the banded squat: `rackHeightsFor` exactly as `barbell-back-squat.ts`. |
| `power-rack`, **missing feature** | banded back squat, banded bench press | **No band pegs and no side base rails.** The rack has one floor beam (`base_back`, z −0.45). The catalog's best setup (bands from pegs straight down to each sleeve) needs peg points under the sleeves. Recommended: side base rails at y 0.04 and four `bandPeg_{F,B}_{L,R}` points sticking out 0.10 m from the uprights' outer faces at y 0.10, plus a centre pair at z 0 on the side rails: (±0.74, 0.10, 0). Squat: the bar tracks near z 0 after the walk-out; bench: place the bench so the bar's track lies over the centre pegs. Until then, see each family. |
| `adjustable-bench` (pad top y 0.445, 0.29 m wide; back pad 0.86 m) | hip thrust, feet-elevated bridge, seated eversion, banded bench | Flat (`backAngleDeg: 0`). Hip thrust: bench turned 90° so the lifter lies across it, upper back on the pad's long edge (x ±0.145 in bench space). Feet-elevated bridge: heels on the seat end's top edge (z +0.38, y 0.445; catalog: "near knee height"). Seated eversion: sit on the seat pad (the catalog's "chair"; seat top 0.445 against a 0.43–0.44 horizontal-thigh seat). Banded bench: as `barbell-bench-press.ts`. |
| `dip-pullup-station` (pull-up bar y 2.26, z 0.29, grip 1.2 m; neutral handles x ±0.40, y 2.195, z −0.015, 0.25 m long) | band-assisted pull-ups | Straight bar for chin-up, overhand and wide; neutral handles for the neutral grip. **Conflict:** the catalog asks for "parallel handles that are near shoulder width apart"; the station's are 0.80 m apart centre to centre, about 1.8× shoulder breadth. Either accept a wide neutral grip (and say so in the spec) or add a narrow neutral pair (±0.24) to the station. Hanging from 2.26 m, a 1.78 m figure's soles sit ≈0.1 m off the floor with straight legs (shoulder joint ≈2.26 − 0.68 = 1.58 m hanging vs 1.45 m standing), so the catalog's straight-leg, foot-in-band option fits without touching the floor. |
| `ghd` (hip pad: cylinder r 0.13 at y 1.02, z 0.05, top y 1.15; footplate z −0.744, y ≈1.01; ankle rollers y 1.00 and 1.18 at z −0.67; `foot_carriage` travel −0.15…+0.20 m along Z) | band-assisted GHR | `footTravel` ≈ +0.15 to +0.20 (toward the pad) so the lower thighs, not the knees, rest on the pad's rear curve with the shanks near horizontal between the rollers (geometry, unsourced: knee joint near z −0.02, ankle near z −0.46). Band anchor: over the top of the foot carriage behind the rollers, ≈(0, 1.28, −0.70) (catalog: "around the metal post to which the roller pads attach and … up over the top of the post"; reference frame 3 shows the band running from the chest back to the rollers). |
| `prop-barbell` + plates (bar radius 0.0145; collars at x ±0.655; 20/25 kg plates r 0.225, so a floor bar's centre is at y 0.225) | banded deadlifts, squat, bench | As the parent specs. A band loops round each sleeve just outside the plates (x ≈ ±0.76 for 2 × 20 kg a side). |
| `prop-kettlebell` (16 kg mesh, horns 0.126 m apart) | weighted Spanish squat | Goblet: both hands round the horns, bell against the sternum. |

## Families

Every band below is drawn with `tethers: [{ id, kind: "band", attach }]` and a `tetherState` that returns its polyline each frame (`src/exercise.ts` throws without one). "Pulley" means the `LoadAttachment.pulley` world point the band pulls toward. Default loads are the band's pull at the end of the concentric for an 80 kg trained lifter doing a controlled 10 (the convention E1 proposes); where the catalog's metric is `assistanceWeight` it is the band's upward help at the bottom of the rep. Band loads are estimates from [Uchida 2016] and [Rogue] ratings unless a source is given; there is no measured "10RM band" for any of these.

### Family: Standing on the band, arm and shoulder raises (5 exercises; nearest builder: `src/exercises/_standing-curl.ts`, specs `standing-dumbbell-biceps-curl.ts`, `standing-dumbbell-lateral-raise.ts`, `cable-front-raise.ts`, `smith-machine-shrug.ts`)

**Movement.** Stand on the middle of a long band, feet hip to shoulder width (heels at x ±0.12–0.15), the band under both arches; each hand holds the band end on its own side, so each strand runs from under the same-side arch (`soleMid`) up to the fist. Trunk, hips and knees stay still (`POSTURE_HINTS.standing`); only the arm or the shoulder girdle moves. Sources [ACE curl] (centre of the band under the feet, palms up, elbows in at the sides, lower slowly), [Band raises and shrug] (front raise palms in, slight elbow bend, to shoulder height; lateral raise shoulders kept down; shrug feet shoulder-width, hold the top ≈1 s), [McAllister 2013] for the upright row. None of the five has catalog instructions.

| Exercise | Start | End |
|---|---|---|
| Curl | `shoulder.elev` 8, `shoulder.plane` 80, `elbow.flex` 10, `forearm.pron` −80 | `shoulder.elev` 14, `elbow.flex` 130–140, `forearm.pron` −80 (the shipped dumbbell curl's end) |
| Front raise | `shoulder.elev` 10, `shoulder.plane` 90, `elbow.flex` 10–15, `forearm.pron` +80 (palms back, then down) | `shoulder.elev` 85–90 (hands at shoulder height), `shoulder.plane` 90 |
| Lateral raise | `shoulder.elev` 10–15, `shoulder.plane` 20–30 (scapular plane), `elbow.flex` 15–20, `forearm.pron` +20, `shoulder.twist` 0 | `shoulder.elev` 80–90, `shoulder.plane` 20–30, `clavicle.elev` ≤ 12 |
| Upright row | hands 0.30–0.40 m apart (x ±0.15–0.20; McAllister's middle width, ≈1× biacromial), overhand `forearm.pron` +80, `shoulder.elev` 8, `elbow.flex` 5 | `shoulder.elev` 80–90, `shoulder.plane` 10–30, `shoulder.twist` +40–60 (internal), `elbow.flex` 110–125, wrists at mid-chest (y ≈1.30), elbows at or just below shoulder height |
| Shrug | arms hanging, `elbow.flex` 0–5, `forearm.pron` 0 (neutral, palms in) or +80, `clavicle.elev` 0 | `clavicle.elev` 25–30, arms unchanged, hold ≈1 s |

**Engine notes.** `support: { kind: "standing" }`, `plantBothFeet` (heels at the chosen width), `mirrored`. Grasps: E3 (a `prop-band-grip` per hand, or `prop-d-handle` until it exists); curl, raises and row `grip: "hang"`. Load per hand: `{ anchor: "grip_L", share: 1, grip: "hang", pulley: soleMid_L world point }` (and R). The feet do not move, so the pulley is fixed: this works today except for E1. With E1, the curl's band is longest at the top (hand ≈0.25 m forward, y ≈1.20; strand ≈1.25 m), the raises at the top, the shrug hardly stretches (≈0.08 m of travel: a doubled or heavy band, or the feet wider on the band). Tethers: one band per side from `soleMid` (leaving the floor at the arch's inner edge) to the grip's eye, drawn as one strip from L hand under both feet to R hand (the loop is one band). Two-key rep; the shrug holds 1 s at the top (`hold`).
- A band pulling toward the foot pulls the hand down and back: at the top of a front raise the line from hand (z ≈0.60, y 1.45) to the arch (z ≈0.05, y 0) is 21° off vertical, so the resisting moment is ≈0.94 of a dumbbell's. Use `limbAlongForce` only where the instruction implies it (none here).
- Lateral raise: a common alternative crosses the strands in front of the shins (left foot to right hand) to keep tension at the bottom; do not, since the crossed strands pass through the thighs in a straight-line tether. Keep each strand on its own side.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Curl: elbows at the sides | "Keep the elbows in close to the sides": elbow tip ≤ 6 cm forward of the start every frame (`checkAnchorTravel elbowTip`) | ACE curl |
| Curl: full curl | "bend the elbows to bring the hands up toward the shoulders": `elbow.flex` ≥ 120 at the peak | ACE curl |
| Curl: lowering | "lower slowly": lowering ≥ raising time (`checkControlledLowering`) | ACE curl |
| Front raise height | "lift to shoulder height": `shoulder.elev` 80–95 at the peak | Healthline |
| Front raise elbows | "slight elbow bend": `elbow.flex` 5–20 every frame | Healthline |
| Lateral raise: no shrug | "keep the shoulders pressed down, away from the ears": `clavicle.elev` ≤ 12 every frame (`checkShouldersSet` from `_arms.ts`) | Fitwill |
| Lateral raise height | arms to about horizontal: `shoulder.elev` 75–95 at the peak | Bodybuilding.com |
| Upright row elbows | elbows lead and finish at or just under shoulder height: elbow joint y within −0.08…+0.02 m of the shoulder joint at the peak (unsourced band; widely cued to limit impingement) | — |
| Upright row grip | hands 0.30–0.40 m apart | McAllister 2013 (middle width) |
| Shrug range | shoulders lifted: `clavicle.elev` rises ≥ 20° start to peak; arms straight (`elbow.flex` ≤ 10 every frame) | BetterMe |
| Shrug hold | "hold the top position for about one second": `hold` ≥ 0.8 s | BetterMe |
| Standing still | torso and legs still: `checkFlatBack`, `checkFeetPlanted`, root travel ≤ 3 cm | all |

**Muscles.** Catalog: curl primary biceps (long and short head, brachialis, brachioradialis); front raise primary front delts, secondary side delts; lateral raise primary side delts (lateral deltoid, supraspinatus), secondary front delts, upper traps; upright row primary side delts and upper traps, secondary front delts; shrug primary upper traps (upper trapezius, levator scapulae), secondary forearms, upper back. Measured: elastic and dumbbell versions reach the same prime-mover EMG at 3RM, including the lateral raise [Andersen 2010]; a wider upright-row grip moves work from biceps to deltoid and trapezius [McAllister 2013].

**Clipping and realism risks.** The strand from the arch to the fist runs down the side of the thigh at the bottom of a curl and a shrug (hand at x ±0.20, thigh surface at x ±0.17): lifters let it rest on the thigh; keep the tether a polyline that wraps the thigh's outer surface rather than passing through it. Upright row: the wrists pass 5–8 cm in front of the sternum and the fists near the chin at the top; band strands rise from the feet in front of the knees and the belly. Front raise: band strands sweep up in front of the thighs and pelvis; they never cross the body. Shrug: no clipping; the realism risk is bending the elbows to "pull" the band.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `band-biceps-curl` | curl row above; heels x ±0.12 | 10 kg `perSide` | lower ≥ raise | — | No catalog instructions (ACE). |
| `band-front-raise` | front raise row; both arms together | 6 kg `perSide` | 2 s up, 2 s down | — | No catalog instructions. Grip: sources differ (palms in vs palms down); pick overhand (`forearm.pron` +80), the dumbbell front-raise convention. |
| `band-lateral-raise` | lateral raise row; heels x ±0.10 | 4 kg `perSide` | 2 s up, 2 s down | — | No catalog instructions. Strands uncrossed (see above). |
| `band-upright-row` | upright row row | 8 kg `perSide` | lower ≥ raise | — | No catalog instructions. |
| `band-shrug` | shrug row; heels x ±0.15 (wide on the band for tension) | 30 kg `perSide` | 1 s up, 1 s hold, 1.5 s down | — | No catalog instructions. Needs a heavy band; E1 matters most here (short travel). |

### Family: Bent-over band row (1 exercise; nearest builder: `barbell-romanian-deadlift.ts` for the held hinge, `_rows.ts` for the arm path and checks)

**Movement.** Stand on the middle of a long band, feet hip–shoulder width; hinge at the hips and hold it, then row both band ends to the sides of the waist [Band row]. Hold: `root.pitch` 45–55 (trunk 35–45° above horizontal), `hip.flex` 55–65, `knee.flex` 15–25, `lumbar.flex` 0 ± 5, `neck.flex` 0–10. Start: arms hanging straight down (`shoulder.elev` ≈ the trunk's lean, 45–55, `shoulder.plane` 90, `elbow.flex` 5, `forearm.pron` 0 neutral). End: elbows driven back past the torso: `shoulder.elev` 30–45 with `shoulder.plane` −60 to −90 (extension), `elbow.flex` 95–110, `clavicle.prot` −15 to −20 (retracted), hands beside the lower ribs. The trunk does not move.

**Engine notes.** `support: { kind: "standing" }`, `plantBothFeet`, `mirrored`; `steady` the trunk lean (it is the instruction's "hold this position"). Grasps E3; loads `{ anchor: grip_*, share: 1, grip: "hang", pulley: soleMid_* }`. Two-key rep. `_rows.ts` gives `elbowBehind`, `bladesTogether`, `elbowsReachTorso`.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Hinge held | "perform a hip hinge and hold this position": trunk lean within ±5° of its start every frame (`checkLeanHeld`) | Sweat |
| Flat back | "not so far that your low back rounds": `checkFlatBack` 10° | Gymreapers / Sweat |
| Elbows to the sides | "driving your elbows back towards your back pockets and hands to your sides": elbow behind the trunk's frontal plane at the peak (`elbowBehind` > 0), hands within 8 cm of the trunk's side | Sweat |
| Blades together | retraction at the peak (`bladesTogether`) | `_rows.ts` convention |
| Neck | `checkNeutralNeck` | — |

**Muscles.** Catalog primary lats, rear delts, upper back (latissimus, rhomboids, posterior deltoid, teres major, trapezius); secondary forearms, biceps, upper traps. No band-specific EMG; the bent-over row's are in `docs/form/pulls.md`.

**Clipping and realism risks.** The strands from the arches to the fists run past the knees and shins: at the bottom the hands hang 5–10 cm in front of the knees; at the top the strands pass along the outside of the thighs. Elbows pass the ribs closely at the top (keep the elbow tip ≥ 2 cm out from the trunk collider).

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `bent-over-band-row` | as above, neutral grip | 15 kg `perSide` | `PULL_TEMPO` | — | No catalog instructions. Hinge depth unsourced beyond "far enough … not so far the back rounds"; 35–45° above horizontal is the dumbbell bent-over row's convention. |

### Family: Band pull-aparts (3 exercises; nearest: `standing-dumbbell-lateral-raise.ts` for the standing straight-arm shoulder, `neutral-grip-machine-rear-delt-fly.ts` for horizontal abduction and its checks)

**Movement.** Standing upright, feet shoulder width. Both hands grip one long band in front of the torso, a little wider than shoulder width with the slack out; straight elbows; arms raised forward to about parallel with the ground and held there; pull the hands apart and back until the arms and torso form a T, then return without letting the band slacken (catalog). Start: `shoulder.elev` 85–90, `shoulder.plane` 85–90, `elbow.flex` 0–8, hands x ±0.25–0.30 (catalog "somewhat greater than shoulder width"; shoulder joints at ±0.20), `clavicle.prot` 0 to +5. End: `shoulder.elev` 85–90, `shoulder.plane` −5 to +5 (the T), `clavicle.prot` −15 to −25 (retracted), `clavicle.elev` ≤ 10. The band, straight between the fists at the start, wraps the front of the chest at the T (the reference frames show it lying across the chest below the collarbones). [Fukunaga 2022] started with the band neither slack nor tensed and used 3 s each way.

**Engine notes.** `support: { kind: "standing" }`, `plantBothFeet`, `mirrored`. Grasps E3: each fist closes on the band itself (`prop-band-grip`; D-handles are wrong here, the band is held directly). Load per hand: E2. Today, `{ anchor: grip_L, share: 1, grip: "hang", direction: [−1, 0, 0] }` and `[+1, 0, 0]` for R; the true line from each fist toward the other fist (start) or toward the band's wrap point on the chest (end) is within ≈20° of ±X the whole rep. With E2: `toward: "grip_R"` until the band touches `chestFront`, then toward the chest contact. Tether: one polyline grip_L → (chest wrap points at x ±0.12 on the `chestFront` surface once touching) → grip_R. Two-key rep, `PULL_TEMPO`-like 3 s / 3 s per Fukunaga.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Arms level | "elevate your arms … until they are approximately parallel to the ground. Maintain this position throughout your set": `shoulder.elev` 75–95 every frame | Catalog |
| Straight elbows | "With straight elbows": `elbow.flex` ≤ 12 every frame | Catalog |
| Hands wider than shoulders | "somewhat greater than shoulder width apart": grip span 1.1–1.5 × the shoulder joints' span at the start | Catalog |
| Full T | "until your arms and torso form a 'T-shape'": `shoulder.plane` within ±12° of 0 at the peak (hands in the frontal plane of the shoulders) | Catalog |
| Never slack | "Do not bring your hands so close together that the band becomes slack": grip span at the start ≥ the band's rest length between the fists (0.52 m flat loop minus the two fists ≈ 0.45 m) | Catalog |
| Grip | overhand `forearm.pron` +70…+85; neutral −10…+10 (thumbs up); underhand −70…−85 (palms up), every frame | Catalog title + reference frames |

**Muscles.** Catalog (all three): primary rear delts; secondary side delts, upper traps, upper back. Measured [Fukunaga 2022], horizontal direction, %MVC: palm down: middle trapezius 62, upper trapezius 60, posterior deltoid 48, lower trapezius 37, infraspinatus 31. Neutral: middle trap 56, upper trap 53, lower trap 40, posterior deltoid 38, infraspinatus 35. Palm up: middle trap 56, lower trap 52, upper trap 45, infraspinatus 43, posterior deltoid 33. The middle trapezius leads in all three; the posterior deltoid is highest palm down; palm up shifts work to the external rotators and lower trapezius. Expect `muscle-mismatch` warnings that the trapezius out-works the listed primary (rear delts): that is what was measured; add these numbers to `src/measured.ts`.

**Clipping and realism risks.** Hands and band pass close to the face at the start if the arms drift above horizontal; the band must lie on the chest surface at the T, not pass through the sternum (the polyline needs the chest wrap points). Elbows hyperextending at the T on a rig with `elbow.flex` 0: keep 3–8°.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `band-pull-apart` | overhand, `forearm.pron` +80 | 8 kg `total` (band pull at the T) | 3 s / 3 s | — | — |
| `neutral-grip-band-pull-apart` | neutral, `forearm.pron` 0 (thumbs up, palms facing) | 8 kg `total` | 3 s / 3 s | — | **Catalog conflict:** set-up step 3.1 says "your palms should be directed down toward the ground", copied from the overhand version; step 1 and the reference frames show palms facing each other. Follow step 1 and the frames. |
| `underhand-grip-band-pull-apart` | underhand, `forearm.pron` −80 (palms up) | 7 kg `total` | 3 s / 3 s | — | **Same conflict:** step 3.1 says palms down; step 1 ("underhand grip") and the frames show palms up. Follow step 1. |

### Family: Band chest fly (1 exercise; nearest spec: `horizontal-cable-fly.ts`)

**Movement.** No catalog instructions. Sources [ACE fly], [Fitwill Band Middle Fly], [Performance Health]: anchor the band behind you at about chest height, face away from it, a band end in each hand, step forward until it is taut; arms out to the sides with a slight elbow bend; bring the hands together in front of the chest and return. Start: `shoulder.elev` 80–90, `shoulder.plane` −10 to 0 (arms out to the side, slightly behind), `elbow.flex` 15–25, `forearm.pron` 0 (palms forward). End: `shoulder.plane` 85–95, hands 5–15 cm apart in front of the sternum at chest height, `elbow.flex` 15–25 unchanged, `clavicle.prot` +5 to +15. Staggered stance (one foot 0.3 m ahead) is the common cue for balance against the backward pull; the catalog has none, so a parallel stance with the weight held over the feet is also fine.

**Engine notes.** `support: { kind: "standing" }`; `plantBothFeet` or a split. Anchor: a band girth-hitched round one rack upright at y ≈1.30 and the lifter 0.7–0.9 m in front of it, facing away (+Z). Loads: `{ anchor: grip_*, share: 1, grip: "hang", pulley: anchorPoint }` (fixed, works today but for E1). Grasps E3 (D-handles acceptable: tube bands ship with them). **Geometry problem:** from a single central anchor behind the back, the straight line to hands meeting in front of the sternum passes through the torso. A real band wraps round the sides of the trunk under the armpits. So the tether polyline goes anchor → posterior armpit wrap point (x ±0.17, y ≈1.30, on the thorax's side) → fist; and the load pulls each fist toward that wrap point, which is fixed while the trunk is still: use it as the `pulley`. Alternatively anchor two bands at the rack's two rear uprights (x ±0.6), which is a cable crossover and needs no wrap; the catalog names one band, so prefer the wrap.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Slight elbow bend held | elbow 10–30° every frame, varying ≤ 10° | ACE fly |
| Hands meet in front of the chest | hands within 0.15 m of each other and within 0.10 m of sternum height at the peak | Fitwill / ACE |
| Arms at chest height | `shoulder.elev` 70–95 every frame | ACE |
| Torso still | `checkFlatBack`, root travel ≤ 3 cm | — |

**Muscles.** Catalog: primary chest (sternocostal and clavicular pectoralis major); secondary front delts. No band-specific study; the cable fly's are in `docs/form/presses.md`.

**Clipping and realism risks.** Band strands against the trunk's sides and the backs of the upper arms (draw the wrap); hands colliding with each other at the end (stop 5–15 cm apart); the band behind may graze the back of the head if the anchor is set above shoulder height.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `band-chest-fly` | anchor y 1.30, 0.8 m behind | 8 kg `perSide` | lower ≥ raise | — | No catalog instructions; the catalog's support is "None", which also admits a band wrapped round the upper back with no anchor (the same body path, and the same wrap points). StrengthLog's version is one arm at a time; the catalog says bilateral. |

### Family: Band triceps pushdown (1 exercise; nearest spec: `cable-rope-triceps-pushdown.ts`)

**Movement.** Anchor a long band above head height (pull-up bar or top of a rack), stand directly in front, grasp the ends with a neutral grip, elbows fully bent at the sides; if slack, step back and lean forward at the hips; straighten the elbows, then let them bend back until the forearms touch the biceps (catalog). Start: `elbow.flex` 135–145, `shoulder.elev` 10–20, `shoulder.plane` 70–90, `forearm.pron` 0 (neutral, palms in). End: `elbow.flex` 0–8. Body: `root.pitch` 5–15 (mild forward lean), `hip.flex` 5–15, knees soft.

**Engine notes.** `power-rack`: band girth-hitched on the pull-up bar (y 2.21, z 0.59) or the top front crossmember (y 2.26, z 0.45); the lifter's hands 0.25–0.35 m behind the bar's vertical. Loads `{ anchor: grip_*, share: 1, grip: "hang", pulley: bar point offset ±0.03 m }`. Grasps E3: neutral on the band itself, or D-handles overhand (the catalog allows both; choose neutral, which it describes first). `limbAlongForce` is not needed: the band runs nearly vertical. Two-key rep.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Elbows pinned | "keeping your elbows pinned by your sides": elbow tip ≤ 5 cm from the start position every frame and upper arm ≤ 20° off the trunk line | Catalog |
| Full lockout | "finish with your elbows fully straightened": `elbow.flex` ≤ 10 at the peak | Catalog |
| Full bend | "finish with your elbows fully bent as your forearms are contacting your biceps": `elbow.flex` ≥ 130 at the start | Catalog |
| Body still | "keeping your shoulders, torso, and hips still": root travel ≤ 3 cm, lean within ±5° | Catalog |
| Wrists | "Keep your wrists fairly straight": `checkWristsNeutral` 20° | Catalog |

**Muscles.** Catalog: primary triceps (all three heads). As the cable rope pushdown.

**Clipping and realism risks.** Fists pass in front of the face and chest at full flexion (hands at y ≈1.35–1.45, 0.15 m in front of the chest); band strands pass in front of the face from the bar to the hands. Keep the head slightly back of the band line (the lifter's lean puts the face 10–15 cm behind it).

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `band-triceps-pushdown` | as above | 15 kg `total` | lower ≥ raise ("actively control it rather than letting the band abruptly yank your hands upward") | — | Catalog allows kneeling instead; stand. |

### Family: Banded Pallof press (1 exercise; nearest: none; `_standing-cable.ts` helpers for stance and lean checks)

**Movement.** Band anchored at chest height around a rack upright; stand side-on, shoulders parallel to the band, ≈0.9–1.3 m from it, feet shoulder width, hips and knees slightly bent; hands interlocked just in front of the chest, upper arms at the sides; press straight forward to straight elbows with the arms near parallel to the ground; return. The chest stays facing forward (catalog). Start: `shoulder.elev` 15–25, `shoulder.plane` 80–90, `elbow.flex` 110–125, hands 8–12 cm in front of the sternum, `forearm.pron` 0 (one palm toward the anchor). End: `shoulder.elev` 80–90, `elbow.flex` 0–8, hands ≈0.55 m in front of the sternum. Legs: `hip.flex` 10–15, `knee.flex` 10–15, `ankle.dorsi` 5–10. Trunk twist 0.

**Engine notes.** `support: { kind: "standing" }`, `plantBothFeet` (heels x ±0.18). Anchor: rack upright face at y 1.25; the lifter side-on (`root.yaw` ±90 relative to the line to the anchor, or the rack placed at ±X). Load: one band on two clasped hands: `{ anchor: grip_L, with: grip_R, share: 1, grip: "hang", pulley: anchorPoint }` treats the two fists as one rigid thing, which they are when interlocked. Grasp: **gap** E3 plus a two-hand clasp: the catalog's option of a D-handle fits: grasp `prop-d-handle` with the hand nearer the anchor, the other hand wrapped over it (no grasp type for hand-over-hand exists; brace the far palm on the near hand's back with `braceHandOnSurface`). `mirrored` off (asymmetrical); `steady` trunk yaw (`lumbar.twist` + `thoracic.twist` = 0 ± 5). Two-key rep per side.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Chest faces forward | "The center of your chest should be facing the same direction throughout your entire set": thorax yaw within ±5° of its start every frame | Catalog |
| Band ⟂ chest | "a 90-degree angle between the band and an imaginary laser beam shooting straight forward from the center of your chest" at the start: 80–100° | Catalog |
| Full press | "finish with your elbows fully straightened as your arms are outstretched in front of you close to parallel to the ground": `elbow.flex` ≤ 10, `shoulder.elev` 75–95 at the peak | Catalog |
| Start | "hands … just in front of your chest", "upper arms by your sides": hands ≤ 0.15 m from the sternum, `shoulder.elev` ≤ 30 at the start | Catalog |
| Body still | "the rest of your body remains completely stationary": root travel ≤ 2 cm, `checkFeetPlanted` | Catalog |
| Soft knees | "slightly sit your buttocks backward to bend your hips and knees slightly": `knee.flex` 5–25 every frame | Catalog |

**Muscles.** Catalog: primary obliques (internal and external); secondary chest. No peer-reviewed EMG [Pallof]. The model should show the anti-rotation moment as oblique and trunk-rotator work; the band's moment about the spine is largest at the press's end (hands 0.55 m out × band pull).

**Clipping and realism risks.** Hands clasped (two fists overlapping: the hand colliders must not interpenetrate); the band passes across the near arm's forearm at the start; the far elbow sits against the ribs.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `banded-pallof-press` | anchor on the lifter's left (`repsPerSide`); the right side is the mirror | 12 kg `total` (band pull at the press's end) | 1.5 s out, 1.5 s back, optional 1 s hold at the end | asymmetrical: one side per set; both hands work | Grasp needs E3 + clasp. |

### Family: Banded push-up (1 exercise; nearest spec: `push-up.ts`; joint angles in `docs/research/g02-bodyweight-other.md`, push-up family)

**Movement.** As the push-up (top: `root.y` 0.44, `root.pitch` 72, `shoulder.elev` 70, `shoulder.plane` 80, `elbow.flex` 5; bottom: `root.y` 0.15, `root.pitch` 90, `shoulder.elev` 45, `shoulder.plane` 10, `elbow.flex` 145; hands x ±0.31, mildly outside shoulder width), plus a long band looped across the lower upper back (near the bottom of the shoulder blades), each end held under a palm (band between the base of the palm and the base of the fingers, thumbs outside) (catalog). Resistance is greatest at the top and falls as the chest descends (catalog: "Resistance from the band will progressively decrease as you descend").

**Engine notes.** `support: { kind: "planted", contacts: [palmContact L/R, footContact L/R] }`, `palmOnFloor`, `grips: "flat-floor"`: the band end lies under the palm and needs no grasp. Load: E2 (an internal pair: back pressed toward the hands, hands pulled up). Today, `{ anchor: "upperBack", share: 1, grip: "rest", direction: [0, −1, 0] }`, which is the shipped weighted push-up's load: it loads the arms like the band does (each arm pushes the floor with its share plus the band's pull on that hand) but wrongly adds a little to the feet's floor reaction. Tether: palm_L → over the back of the upper arm near the armpit (`upperArmBack_L`) → across `upperBack` (two layers flat, wrap points at x ±0.12) → `upperArmBack_R` → palm_R. With E1, the band's stretch is the distance palm → back → palm: ≈1.25 m at the top, ≈0.95 m at the bottom.

**Form points.** The push-up family's checks (catalog text here is the same as the standard push-up's): lockout `elbow.flex` ≤ 10; chest 0–2 cm above the floor at the bottom; elbow flare 45–75°; body line hip ≤ 5 cm off the shoulder–knee line; knees ≤ 12°; no shrug (`clavicle.elev` ≤ 16); blades retract ≥ 8° more at the bottom; neck neutral. Plus: band position: "the band should remain on your upper back or just below your upper back. At no point should the band slide up to your neck": the band's back contact stays 0.10–0.25 m below `traps` every frame (a check on the tether's wrap points). "Hands mildly outside shoulder width": hands x span 1.0–1.3 × shoulder joints.

**Muscles.** Catalog: primary chest; secondary triceps, front delts, serratus. Measured: band-resisted push-ups reach the same pectoralis major and anterior deltoid EMG as a 6RM bench press, [Calatayud 2015]; the same group's 2014 study found more core demand in the band push-up.

**Clipping and realism risks.** The band crossing the upper arms' backs and the armpits; the band end must sit under the palm, not through the hand mesh (lay it under the palm heel and knuckle pads as a flat 2-layer strip). As the push-up: chest to floor, elbows past the ribs.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `banded-push-up` | push-up hints; band across `upperBack` | 20 kg `total` (band pull at lockout) | controlled lower, press | — | The logged `weight` for a band is undefined in the catalog; use band pull at lockout. |

### Family: Banded barbell deadlifts (2 exercises; nearest builder: `barbell-romanian-deadlift.ts` for the bar in two hands, `support.leans` at lockout and the hinge checks; there is no floor deadlift spec yet)

**Movement.** A loaded bar on the floor (centre y 0.225 with 20 or 25 kg plates), bands anchored so they pull the bar straight down, tension rising as the bar rises (catalog). Conventional: hip-width stance (heels x ±0.13), toes 0–15° out, bar over the midfoot ≈2.5 cm from the shins, shoulder-width overhand grip (hands x ±0.22–0.25) outside the knees, arms vertical; dead stop on the floor each rep. Start (lift-off): `knee.flex` 75–90 [Lee 2018: 85°], `hip.flex` 100–115, `root.pitch` 55–65 (trunk 25–35° above horizontal), `lumbar.flex` 0 ± 5, `ankle.dorsi` 10–20, `shoulder.elev` 15–25 (arms vertical with the shoulders just ahead of the bar), `clavicle.elev` ≤ 0 (packed). End (lockout): standing tall, `hip.flex` 0 ± 5, `knee.flex` 0–5, `root.pitch` 0 ± 5, bar against the upper thighs. Sumo: stance about 2× shoulder width (heels x ±0.33–0.40), toes 30–45° out, shins near vertical at the start, grip inside the knees 0.30–0.46 m apart (hands x ±0.15–0.22) [JMU sumo; Wikipedia]; thighs 11–16° more horizontal and trunk more upright than conventional [Escamilla 2000]: start `knee.flex` 85–100, `hip.flex` 85–100, `hip.abd` 30–40, `hip.rot` external 25–40, `root.pitch` 40–50. Bar path vertical within ±3 cm over the midfoot.

**Engine notes.** `support: { kind: "standing" }`, `plantBothFeet` (sumo with toe-out), bar in two hands `support.bars: [["grip_L","grip_R"]]`, bar load as the RDL (`{ anchor: grip_L, with: grip_R, share: 1, grip: "hang" }`), `support.leans` at lockout. Bar on the floor at the start: the plates' bottoms at y 0 (a dead stop is the rep's start key). Band, the catalog's equipment-free option 4 (feasible today): "drape a single long band around the centre of the bar and stand with the middle of your feet on top of it": the loop goes round the bar between the hands (x 0) and under both arches; each strand leaves the floor at the arch's inner edge (x ±0.08 conventional, ±0.28 sumo) and rises to the bar's centre. Second load: `{ anchor: grip_L, with: grip_R, share: b, grip: "hang", direction: [0,−1,0] }` where `b` is the band's share of the logged weight (E1: elastic; constant only as an approximation). Pegs (options 2–3) need the rack addition. Bands are slack on the floor with a 41 in band doubled (0.52 m strands vs 0.23 m to the bar): to keep the catalog's "mildly tensed while the weight is on the ground", the depiction should wrap the band twice round the bar (strand rest ≈0.26 m) so it reaches ≈190% stretch at lockout (bar at y ≈0.75). Two-key rep with a pause at the floor (`hold` 0.5–1 s on the start key).

**Form points** (catalog, conventional; the sumo has none and inherits these with its own stance):

| Point | Form | Source |
|---|---|---|
| Bar over midfoot, close | "the bar is over the middle of your feet"; "about one inch (2.5cm) away from the shins": bar centre within ±3 cm (Z) of the midfoot at the start; shin–bar gap 1–4 cm | Catalog |
| Stance | "approximately a hip-width stance": heel span 0.20–0.32 m | Catalog |
| Grip | "shoulder-width overhand grip"; "arms … form approximately 90-degree angles with the bar": hands x span 0.40–0.55 m, upper arms within 10° of vertical at the start | Catalog |
| Flat back | "keep your lower back looking flat": `checkFlatBack` 10° | Catalog |
| Neck | `checkNeutralNeck` | Catalog |
| Torso doesn't tip early | "your torso should remain in a similar position when initiating the pull": trunk angle changes ≤ 8° until the bar reaches mid-shin | Catalog |
| Bar close | "with the bar close to your shins": bar ≤ 4 cm from the shin and thigh surfaces every frame of the lift | Catalog |
| Lockout | "standing fully upright … draw a straight line from your legs through your hips to your back": `hip.flex` −5…+5, `knee.flex` ≤ 6 at the peak; no lean back (`lumbar.flex` ≥ −8) | Catalog |
| Dead stop | "Allow the weight to come to a dead stop on the ground for a moment": plates on the floor ≥ 0.5 s | Catalog |
| Sumo stance | about 2× shoulder width, toes 30–45° out, grip inside the knees 0.30–0.46 m | JMU / Wikipedia |

**Muscles.** Catalog conventional: primary hamstrings, glutes, adductors (adductor magnus, gluteus maximus); secondary forearms, lower back, quads, upper back. Sumo: primary glutes, adductors; secondary hamstrings, forearms, lower back, quads, upper back. Measured: band resistance raises force in the upper half of the pull and lowers it in the lower half versus a free-weight deadlift at the same 2RM [Andersen V 2020; Galpin 2015]. With E1 the model will show the glutes' and erectors' demand moved toward lockout.

**Clipping and realism risks.** Bar and shins (2.5 cm gap at the start, the bar grazes the knees on the way up: real lifters drag it up the thighs); the band strands between the shins (conventional) or inside the knees (sumo, where the knees are pushed out over the toes and the strands run up the middle); plates and floor (the plates rest on y 0, not below); sumo grip hands against the inner knees. Fists closed round the bar's knurl with the band loop between them, not under a hand.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `banded-conventional-deadlift` | conventional, as above | 100 kg `total` on the bar + band ≈25 kg at lockout (band ≈20% of the top load [Wallace 2006 B1; Galpin 2015]) | dead stop ≥ 0.5 s; 1.5–2 s lower | — | The catalog's logged weight is the bar's; the band's share needs E1 to be faithful. Pegs need the rack addition; the "stand on the band" option is feasible today. |
| `banded-sumo-deadlift` | sumo stance and grip | 100 kg `total` + band ≈25 kg at lockout | as conventional | — | No catalog instructions (JMU, Escamilla 2000). The band under the arches pulls inward-down on the bar's centre; with a wide stance the strands splay 15–20° from vertical (acceptable). |

### Family: Banded barbell back squat (1 exercise; nearest spec: `barbell-back-squat.ts`)

**Movement.** The back squat exactly (`barbell-back-squat.ts` hints: top `root.pitch` ≈ its `TOP_PITCH`, `knee.flex` 6; bottom `root.y` 0.50, `root.pitch` 42, `hip.flex` 124, `knee.flex` 124), with one long band per side from a floor anchor to the bar's sleeve, "pulling vertically downward (from the position in which you will be after walking out)" and taut at the bottom (catalog). Band tension highest standing.

**Engine notes.** As the parent (`power-rack`, `rackHeightsFor`, bar on the traps with `holdGrasp`). Bands: **needs** the rack's band pegs (centre pair at (±0.74, 0.10, z of the bar's track)); catalog option 5 ("around the bottom frames of your rack") also needs side base rails, which the rack lacks; option 6 (heavy dumbbells as anchors) works today: two `dumbbellProp`s on the floor at (±0.76, 0, z_bar) as static props (the catalog's "place a pair of weight plates on the sides of each dumbbell" is optional dressing). Load per side: `{ anchor: "traps", share: b/2, grip: "rest", direction: [0,−1,0] }` added to the parent's bar load (E1 for the rise). Tether per side: peg (or dumbbell handle) → sleeve at x ±0.76.

**Form points.** The parent's checks (catalog text is the standard back squat's): soles flat, knees over the second/third toe, back flat, depth thighs near parallel or as mobility allows, neck neutral. Plus: "the two bands should be stretched to the same degree": left and right band lengths within 2 cm every frame; "taut at the bottom of each rep": band length at the bottom ≥ rest length; "pulling vertically downward": band ≤ 10° off vertical at the top.

**Muscles.** Catalog: primary glutes, quads, adductors; secondary lower back. Measured: bands supplying 20–35% of the load at the top raise peak force and power over free weight alone [Wallace 2006].

**Clipping and realism risks.** Bands pass outside the uprights' inner faces (the bar's sleeves at ±0.76 are outside the uprights at ±0.6375 outer face: the band runs just outside the rack's sides, clear of the uprights only if the pegs sit at x ≥ 0.70); the hands at ±0.25–0.3 are far from the bands.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `banded-barbell-back-squat` | parent + 2 bands | 90 kg `total` bar + ≈25 kg band at the top | as parent | — | Needs pegs (or floor dumbbells today). |

### Family: Banded barbell bench press (1 exercise; nearest spec: `barbell-bench-press.ts`)

**Movement.** The parent's bench press (top `root.y` 0.555, `root.pitch` −84, `hip.flex` 12, `knee.flex` 80; bar to the lower chest, elbows 45–75° from the torso at the bottom, forearms near vertical), with bands pulling the bar down, taut at the bottom, tension rising toward lockout (catalog).

**Engine notes.** As the parent (bench inside the rack). Bands, in the catalog's order of preference: pegs (needs the rack addition); heavy dumbbells on the floor under each sleeve (feasible today: two static dumbbell props at (±0.76, 0, z_bar)); or one band looped round each sleeve and under the bench pad, anchored "slightly further away horizontally from the head of the bench compared to your shoulders". The under-the-bench option draws strands that run from the sleeves (x ±0.76, y ≈0.95–1.25) down to the bench's spine (x 0, y 0.23) and so pass through the lifter's flanks and upper arms (at y 0.5 the strand is at x ≈0.25): use the dumbbell anchors. Load per side: `{ anchor: press_L, with: press_R, share: b, grip: "press", direction: [0,−1,0] }` on top of the parent's bar load.

**Form points.** The parent's (catalog text is the standard bench's): five points of contact; blades back; bar to the lower chest; elbows 45–75°; forearms near vertical; lockout over the shoulders; bar arcs back toward the face. Plus "The bands should be set up where they are pulling vertically downward rather than being angled to one side": each band ≤ 10° off vertical at lockout; "taut at the bottom of each rep".

**Muscles.** Catalog: primary chest; secondary triceps, front delts.

**Clipping and realism risks.** Band strands passing the bench's legs and the lifter's feet (the anchors must sit outside the bench's 0.52 m wide rear foot and clear of the lifter's planted feet, which are at x ±0.25–0.35); strands vs the rack's safeties (safeties at x ±0.53 are inside the strands at ±0.76).

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `banded-barbell-bench-press` | parent + 2 bands to floor dumbbells | 70 kg `total` bar + ≈18 kg band at lockout | as parent (touch, no bounce) | — | Pegs need the rack addition. |

### Family: Band and thigh-banded bodyweight squats (2 exercises; nearest spec: `barbell-back-squat.ts` for the squat body; `_squat.ts` helpers)

**Movement.** A free squat to thighs about parallel. Band squat: stand on the middle of a long band, feet shoulder width, the band ends held at the front of the shoulders (hands at `frontRack` height, palms forward or in, elbows down), squat [Band squat]; no catalog instructions. Thigh-banded bodyweight squat: a mini band just above the knees, feet near shoulder width, toes "somewhat out", arms raised forward parallel to the ground as a counterbalance, knees driven out against the band (catalog). Start: standing. Bottom: `knee.flex` 110–125, `hip.flex` 100–115, `root.pitch` 25–40, `ankle.dorsi` 25–30, `hip.abd` 12–20, toes out 15–30°. Thigh-banded arms: `shoulder.elev` 85–90, `shoulder.plane` 90, `elbow.flex` 0–10 throughout.

**Engine notes.** `support: { kind: "standing" }`, `plantBothFeet` with toe-out, `mirrored`, `effort: true` like the back squat. Band squat: grasps E3 at the shoulders (the hands hold the band ends against the front of the shoulders, the band running down in front of the trunk and thighs to the arches); load per hand `{ anchor: grip_*, share: 1, grip: "hang", pulley: soleMid_* }` (fixed, works today). The band strands pass in front of the knees and thighs; at the bottom the thighs push into them (draw them wrapping the knees; the real band does lie on the knees in the hole). Thigh-banded: load E2 at `thighLowOuter_*` pulling inward: today `direction` ±X; tether a closed loop round both lower thighs (E4).

**Form points.**

| Point | Form | Source |
|---|---|---|
| Knees over toes | "keep each knee aligned with the second toe … or the third toe … as you avoid letting the band pull your knees inward": knee joint x within ±3 cm of the 2nd–3rd toe line at the bottom | Catalog (thigh-banded) |
| Feet flat | "Keep the entire sole of each foot … firmly planted": `checkFeetPlanted` | Catalog |
| Flat back, chest up | `checkFlatBack` 10° | Catalog |
| Depth | "at least until their thighs are fairly close to being parallel": thigh within 15° of horizontal at the bottom (band-squat sources say either "not past 90 degrees of knee bend" or "thighs parallel"; use parallel) | Catalog; Illinois Extension |
| Arms forward (thigh-banded) | "Raise your arms out in front of you until they are approximately parallel to the ground": `shoulder.elev` 75–95 every frame | Catalog |
| Hands at the shoulders (band squat) | hands within 0.10 m of `frontRack_*` every frame | ACE / Illinois |

**Muscles.** Catalog band squat: primary glutes, quads; secondary adductors. Thigh-banded: primary glutes, quads; secondary abductors, adductors (gluteus medius, minimus and short rotators work statically). Measured: band at the knees gives the least gluteus medius of knee/ankle/foot placements in band walks [Cambridge 2012]; no squat-specific band study was found.

**Clipping and realism risks.** Band squat: fists against the clavicles and chin; band across the knees and thighs. Thigh-banded: the knees caving under the band's pull (the error the cue prevents), the band loop drawn through the thighs.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `band-squat` | long band under the arches, ends at the front of the shoulders; heels x ±0.16 | 40 kg `total` (band pull standing) | 2 s down, up | — | No catalog instructions. Grasp needs E3. |
| `thigh-banded-bodyweight-squat` | mini band at `thighLowOuter`; arms forward; toes out 20° | 8 kg `total` (band pull at the bottom with knees over toes) | 2 s down, up | — | — |

### Family: Spanish squats (3 exercises; nearest spec: `barbell-back-squat.ts` for the body only; none for the band)

**Movement.** A heavy long band round a rack upright just below knee height (y ≈0.40), the lifter steps into both ends of the loop, which sits on the top of the calves just below the knees, walks back until it is fully taut (≈1.0–1.2 m from the upright), faces the anchor, feet shoulder width, toes straight or slightly out; squats with vertical shins and a vertical torso to thighs about parallel; the band holds the knees from going back (catalog; [Spanish squat]). Start: standing tall. Bottom: `knee.flex` 85–100, `hip.flex` 85–100, `root.pitch` −5 to +10 (pelvis and trunk upright), `ankle.dorsi` −5 to +8 (shins within ±8° of vertical), `lumbar.flex` 0 ± 5. Weighted: kettlebell held in the goblet position at the chest, "upper arms … slightly in front of your sides".

**Engine notes.** The band is not a known force here: it is a strap that pushes the calves forward as much as balance needs (the centre of mass sits ≈0.30 m behind the heels at the bottom: 80 kg × 0.30 m / 0.40 m band height ≈ 60 kgf, which the floor must match by friction: the catalog's "sufficient traction" cue). So model it as a contact, not a load: `support: { kind: "planted", contacts: [footContact L/R, { kind: "rest", anchors: ["calfTop_L","calfTop_R"], normal: unit vector from the calves toward the anchor point }] }`; balance then solves its force, and the feet's friction holds the rest ("Contact forces are solved, never asserted", `AUTHORING.md`). Draw the tether from the upright (wrapping its 75 mm tube) to both `calfTop` points and round the backs of the calves (E4). Needs the `calfTop` anchor. Weighted: `kettlebellProp`, two-hand grasp on the horns, `carryProp`, load `{ anchor: grip_L, with: grip_R, share: 1, grip: "hang" }`. Isometric: `isometric: true` with the hold at the bottom key (descend once, hold, and the loop shows the hold; or a short `hold` at the bottom of a two-key rep).

**Form points.**

| Point | Form | Source |
|---|---|---|
| Vertical shins | "keeping your torso and lower legs in a vertical position": shank within ±8° of vertical every frame | Catalog |
| Vertical torso | "keep your shoulders vertically stacked over your hips, as you resist any forward torso lean": shoulder joint within ±6 cm (Z) of the hip joint every frame | Catalog |
| Depth | "until your thighs are approximately parallel to the ground": thigh within 12° of horizontal at the bottom (isometric: "or as close to this position as your strength permits": ≤ 25°) | Catalog |
| Feet flat | "Keep the soles of your feet fully in contact with the ground": `checkFeetPlanted` | Catalog |
| Knees over feet | "Keep your knees aligned with your feet": knee x within ±3 cm of the foot's long axis | Catalog |
| Band height | "on the top of your calves just below your knees": band contact 3–10 cm below the knee joint | Catalog |
| Hands off the legs | "So long as you do not place them on your legs": hands ≥ 5 cm from the thighs every frame (bodyweight) | Catalog |
| Weight at the chest (weighted) | "hold the weight close to your chest": kettlebell ≤ 8 cm from `sternum` every frame | Catalog |

**Muscles.** Catalog (all three): primary quads (vastus medialis, lateralis, intermedius, rectus femoris); no secondary. "Relatively low loading of your gluteus maximus and hip adductors" (catalog): with the trunk upright and the knees held, the knee moment is large and the hip moment small. Measured: patellar tendon strain in the Spanish squat [Basas 2023]; no EMG ranking found.

**Clipping and realism risks.** The band round the calves passes between the legs at the back of the knees (keep the polyline outside the calf colliders); the buttocks dropping behind the heels makes a figure look as if it will fall: the contact force must actually be there (check `contacts` shows the calf contact carrying ≈60 kgf horizontal at depth). Kettlebell bell against the sternum and the thighs at depth (bell bottom ≈0.22 m below the handle).

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `bodyweight-spanish-squat` | arms crossed on the shoulders (catalog allows "crossed on your shoulders") | bodyweight (metric `reps`) | 2 s down, up | — | Needs `calfTop` anchor; band as a contact. |
| `isometric-bodyweight-spanish-squat` | hold at thighs ≈ parallel; arms crossed | bodyweight (metric `duration`; show a 3–5 s hold in the loop) | descend, hold | — | `isometric`. |
| `weighted-spanish-squat` | kettlebell goblet | 16 kg `total` (the kettlebell mesh's size) | 2 s down, up | — | Catalog allows dumbbell, plate or medicine ball; the group file's prop is the kettlebell. |

### Family: Thigh-banded glute bridges and hip thrust (4 exercises; nearest: none shipped; g01/g02's glute-bridge and hip-thrust families if they land first; `push-up.ts` for planted floor contacts)

**Movement.** A mini band just above the knees; push the knees out to line up with the feet and keep them there; drive the hips up by squeezing the glutes until thighs and torso line up; lower under control until the buttocks lightly touch the ground (catalog, three bridges); the hip thrust lowers "through the full range … your hip mobility comfortably permits". Settings:

| Variant | Shoulders on | Feet | Start (hips down) | Top |
|---|---|---|---|---|
| Glute bridge | floor (`POSTURE_HINTS.supineFloor`) | flat on the floor, shoulder width (heels x ±0.16), knees ≥ 90° | `root.pitch` −88, `hip.flex` 45–55, `knee.flex` 90–100, pelvis on the floor | `hip.flex` −5…+5 (straight knee–hip–shoulder line), `knee.flex` 85–95, `root.pitch` ≈ −65 (line ≈25° above horizontal), upper back and head on the floor |
| Feet-elevated bridge | floor | heels on the flat bench's seat end top edge (y 0.445; catalog: "near knee height"), shoulder width, knees ≥ 90° | `hip.flex` 70–85, `knee.flex` 90–100 | `hip.flex` −5…+5, `root.pitch` ≈ −50, `knee.flex` 85–95 |
| Frog pump | floor, chin tucked, head slightly up (optional) | soles pressed together, knees spread, outer edges of the feet on the floor, heels ≈0.30–0.40 m from the pelvis | `hip.abd` 40–45 (rig limit 45), `hip.rot` external near its limit, `ankle.inv` +20…+30 (soles face each other), `knee.flex` 100–120, `hip.flex` 40–55 | `hip.flex` 0…+15 (mobility-limited: catalog "if you have the mobility"), same knees and feet |
| Hip thrust | upper back on the flat bench's long edge (lifter across the bench; scapulae at the edge, y ≈0.43) | flat, shoulder width, knees ≥ 90° | buttocks near the floor: `root.pitch` ≈ −55 (torso ≈35° above horizontal), `hip.flex` 80–95, `knee.flex` 70–90 | torso horizontal (`root.pitch` −85…−95), `hip.flex` −5…+5, `knee.flex` 85–95 (shins near vertical) |

**Engine notes.** `support: { kind: "planted" }` with `footContact` L/R (feet on the floor or on the bench seat surface: `normal` the seat's) plus a back contact: floor bridges `{ kind: "rest", anchors: ["upperBack", "traps", "occiput"] }`; hip thrust `{ kind: "rest", anchors: ["upperBack"], normal: up }` on the bench edge (use the bench's `back` surface; the bench turned 90° about Y). Pelvis on the floor at the start: a key-only contact (`keyGoals.start`: `pelvisBottom` y ≈ 0.01). Frog pump feet: contacts on the lateral sole (`ballOut`, `heel`) with `ankle.inv` near its limit; the soles pressed together is a goal (forefoot and heel gaps ≤ 1 cm between L and R). Band: E2 at `thighLowOuter_*`; today `direction` ±X inward (the knees move in an arc but stay at constant width, so ±X is exact for the bridges; for the frog pump the knees are 0.5–0.6 m apart and the band pulls inward and slightly up). Loop tether round both lower thighs (E4). `mirrored`; `effort: true`; arms resting on the floor by the sides (`palmOnFloor`, `grips: "flat-floor"`), hip thrust arms crossed on the chest (catalog). Two-key rep; optional top hold.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Knees out over feet | "Push your knees outward … to have them in line with your feet … and maintain this knee position throughout your set": knee joint x within ±3 cm of the same-side heel–toe line every frame | Catalog (bridges, hip thrust) |
| Straight line at the top | "draw a straight line from your knee through your hip to your shoulder": hip ≤ 4 cm off the knee–shoulder line at the peak (hip thrust: "from your thighs through your hips to your torso") | Catalog |
| No lumbar arch | "avoid excessively arching your lower back … ribs should remain pointing down": `lumbar.flex` ≥ −10 at the peak | Catalog |
| Lower to touch | "until you can lightly contact the ground with your buttocks": `pelvisBottom` 0–2 cm above the floor at the start (bridges, frog pump) | Catalog |
| Hip thrust depth | "through the full range of motion your hip mobility comfortably permits without rounding": `hip.flex` ≥ 75 at the start, `checkFlatBack` | Catalog |
| Frog pump soles together | "Keep the soles of your feet pressed together and your knees spread apart": sole gap ≤ 1 cm and knee span ≥ 0.45 m every frame | Catalog |
| Frog pump outer feet | "The outer aspect of your feet … firmly in contact with the ground": `ballOut`/`heel` lateral points on y 0 | Catalog |
| Feet elevated | heels or midsoles on the bench edge every frame | Catalog |
| Head down | bridges: head on the floor; hip thrust: neck neutral | Catalog |

**Muscles.** Catalog: primary glutes (all four); secondary abductors (bridges, frog pump), abductors and quads (hip thrust). The catalog's description: gluteus maximus works dynamically; gluteus medius, minimus and the short external rotators work statically against the band. Measured: hip thrust upper gluteus maximus mean 69.5% MVIC vs 29.4% in the squat, more biceps femoris, equal vastus lateralis [Contreras 2015]; a mini band above the knees did not raise gluteus medius EMG in bridges or hip thrusts and lowered it in the bridge (secondary report, original not found: treat as unconfirmed); band bridge has a high gluteal-to-TFL index (2018 EMG study of 13 exercises, PubMed 30140560).

**Clipping and realism risks.** Heels and buttocks: the heels sit 0.30–0.45 m from the pelvis; the fists by the sides under the hips at the top; the hip thrust's scapulae on the bench edge (the pad must not pass through the back as the trunk rotates over the edge: a rest contact that slides along the edge by 2–4 cm is real); frog-pump feet interpenetrating (soles touching is a contact, not overlap); hip.abd at the rig's 45° limit for the frog pump (QA warns at limits for most of the rep: accept and say why, the catalog asks for "as far apart as is comfortable").

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `thigh-banded-glute-bridge` | floor; feet flat | 8 kg `total` (band pull with knees over feet) | controlled lower, optional 1 s top squeeze | — | — |
| `feet-elevated-thigh-banded-glute-bridge` | heels on `adjustable-bench` seat end (flat), y 0.445 | 8 kg `total` | as above | — | Catalog lists 7 supports (bench, step, box, stairs, couch); the group file picks the flat bench. |
| `thigh-banded-frog-pump` | soles together, knees spread | 6 kg `total` | as above | — | `hip.abd` limit 45° may stop the knees short of the catalog's "as far apart as is comfortable"; accept. |
| `thigh-banded-bodyweight-hip-thrust` | upper back on the bench edge, bench across | 10 kg `total` | as above | — | Bodyweight hip thrust: the logged weight is the band's. |

### Family: Side-lying band hip work (2 exercises; nearest: none; side-lying on the floor is new)

**Movement.** Lie on the side, the working side up, head resting on the bottom arm's hand, top hand on the floor in front of the torso (catalog). Clamshell: mini band just above the knees, hips flexed so the thighs are 45–60° forward of the torso, knees 90°, the inner knees and feet together; lift the top knee away from the bottom knee with the feet kept together, without rolling the hips back. Start `hip.flex` 45–60, `knee.flex` 85–95, `hip.abd` 0, `hip.rot` 0 (both legs); end top leg `hip.rot` external 25–40 with `hip.abd` 10–20 (knee rises ≈0.15–0.22 m), the inner feet still in contact. Side-lying abduction: mini band at the ankles, legs straight in line with the torso; lift the top leg straight up "through your hip's available range" keeping the knee straight and the leg not brought forward; lower until the feet touch or the band slackens. Start both legs `hip.abd` 0, `hip.flex` 0 ± 5, `knee.flex` 0–5; end top `hip.abd` 30–40, `hip.flex` 0 ± 5. Pelvis still: no backward roll.

**Engine notes.** New posture: `root.roll` ±90 (left side down for the right side working: `root.roll` +90 puts the right ear down, so the right side down; check the sign on the rig), `root.y` ≈ hip half-width ≈0.17. `support: { kind: "planted", contacts: [bottom `hipSide`, bottom `thighOuter` / `kneeOuter` / `ankleOuter`, bottom `upperArmOuter` (on the arm under the head), top `palmContact`] }`: needs the lateral anchors (`hipSide`, `kneeOuter`, `ankleOuter`, `upperArmOuter`). The bottom leg is still, so the band's far end is fixed: load on the top leg `{ anchor: thighLowOuter_top (clam) or ankleCuff_top (abduction), share: 1, grip: "rest", pulley: the bottom leg's matching point at the start pose }` (works today). `mirrored` off; unilateral, `repsPerSide`. Tether: a closed loop round both knees (clam) or ankles (abduction), E4.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Hips don't roll back | "avoid rolling your hips backward … Strive to keep the laser beam pointing straight forward, parallel to the ground": pelvis roll and yaw within ±5° of the start every frame | Catalog (both) |
| Clam: thighs 45–60° | "bring your thighs forward so they form near a 45-60-degree angle with your torso": `hip.flex` 40–65 every frame | Catalog |
| Clam: knees 90° | "Bend your knees by approximately 90 degrees": `knee.flex` 80–100 | Catalog |
| Clam: feet together | "keeping the inner aspect of your feet in contact with each other": medial ankle gap ≤ 2 cm every frame | Catalog |
| Clam: return | "until it is low enough to contact the inner aspect of your lower knee": knee gap ≤ 2 cm at the start | Catalog |
| Abduction: knee straight | "keeping that side's knee straight": `knee.flex` ≤ 8 every frame | Catalog |
| Abduction: not forward | "rather than also bringing that leg forward": top `hip.flex` −5…+10 every frame; "a straight line from your thigh through your hip to your torso" | Catalog |
| Rest still | "the rest of your body stationary": bottom leg and trunk move ≤ 2 cm | Catalog |

**Muscles.** Catalog clamshell: primary glutes (gluteus maximus upper and lower, piriformis); secondary abductors. Abduction: primary abductors (gluteus medius, minimus, TFL, piriformis); secondary glutes. Measured: the clam has the highest gluteal-to-TFL index of 11 exercises (115) [Selkowitz 2013] but modest gluteus medius (≈40% MVIC) [Distefano 2009]; side-lying abduction is among the highest gluteus medius exercises (≈81%) [Distefano 2009; Boren 2011].

**Clipping and realism risks.** The bottom shoulder and hip carry the body on the floor (they flatten in reality; the colliders will register a few mm of penetration: use the contacts' allowance, not a widened one); the head on the hand (the hand under the `headSide` with the elbow out); the top knee lifting through the bottom thigh at the start of the clam (they touch); the band loop between the knees passing through the thighs.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `side-lying-banded-clamshell` | thighs 50° forward, knees 90°, band above the knees | 5 kg `total` (band pull at the top) | 1.5 s up, 1.5 s down | top leg works; bottom leg still on the floor | Needs lateral anchors. Catalog pattern is "Glute Max Accessory" with primary glutes; Selkowitz agrees it favours the glutes over TFL. |
| `side-lying-banded-hip-abduction-leg-raise` | legs straight, band at the ankles | 4 kg `total` | 1.5 s up, 1.5 s down | top leg works | Lower "until the band becomes slack or until the inner aspect of your top foot contacts your bottom foot": end the rep at feet touching. |

### Family: Banded donkey kick (1 exercise; nearest: `push-up.ts` for palm contacts; g02's quadruped work if it lands first)

**Movement.** On palms, knees and toes ("on all fours"), elbows straight, knees 90° and hip-width apart, upper arms and thighs vertical, back neutral. A mini band round both lower thighs, the non-working knee kneeling on it. Drive the working knee back and up in an arc keeping it bent ≈90°, until the glute is fully squeezed, commonly with the thigh about parallel to the ground; return until the thighs are aligned (catalog). Start: `root.pitch` ≈ +85…+90 (pelvis level), `hip.flex` 85–95 both, `knee.flex` 85–95, `ankle.dorsi` 10–20 (toes tucked), `shoulder.elev` 80–90 with `shoulder.plane` 90 (arms vertical), `elbow.flex` 0–5, hands under the shoulders. End, working leg: `hip.flex` −5…+5 (thigh horizontal), `knee.flex` 85–95; everything else unchanged.

**Engine notes.** `support: { kind: "planted", contacts: [palmContact L/R, { kind: "rest", anchors: ["kneeFront_<still>"] }, footContact(still) on the toes] }` (the working leg is off the floor). Band: the still knee pins it on the floor, so load on the working leg `{ anchor: thighLowOuter_work (or the back of the lower thigh), share: 1, grip: "rest", pulley: the still knee's floor point }` (fixed; works today). Tether from under the still knee to round the working lower thigh. `mirrored` off; trunk `steady`; `palmOnFloor`, `grips: "flat-floor"`.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Knee bent | "keeping it bent by about 90 degrees": working `knee.flex` 75–105 every frame | Catalog |
| Range | "people can commonly reach the point at which the thigh is approximately parallel to the ground": working thigh within 15° of horizontal at the peak | Catalog |
| No lumbar arch | "avoid excessively arching or twisting": `lumbar.flex` ≥ −10, pelvis roll ≤ 8° every frame | Catalog |
| Knees hip-width | "keep your knees hip-width apart as you avoid letting the band pull your moving leg in": working knee x within ±4 cm of its start | Catalog |
| Rest still | "the rest of your body should remain stationary": trunk and support limbs move ≤ 2 cm | Catalog |
| Arms vertical | "upper arms and thighs … approximately perpendicular to the ground" at the start: within 10° | Catalog |

**Muscles.** Catalog: primary glutes (gluteus maximus lower and upper). Description adds piriformis, adductor magnus and hamstrings. Measured: quadruped hip extension with the knee flexed has a gluteal-to-TFL index of 50 [Selkowitz 2013].

**Clipping and realism risks.** The working heel over the buttock at the top (knee 90° with the thigh horizontal puts the foot up behind, clear); the knee contact on the floor; the band from under the still knee slicing the still thigh (route it round the outside).

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `banded-donkey-kick` | right leg works in the spec; left is the mirror | 5 kg `total` | controlled, optional top hold | one leg per set; the other kneels on the band | — |

### Family: Lateral band walks (2 exercises; nearest: none; standing helpers in `_standing-cable.ts`; see "Not feasible as a two-pose rep")

**Movement.** A mini band round the lower shins just above the ankles (ankle version) or the lower thighs just above the knees (thigh version); feet near shoulder width, toes forward; an athletic stance (hips and knees mildly bent, torso mildly inclined) held all set; knees driven out over the middle of the feet; a short side-step with the lead leg (knee leads, foot stays under the knee), then the trail leg steps in to about shoulder width, never so far that the band slackens (catalog). Stance: `hip.flex` 25–35, `knee.flex` 25–35, `root.pitch` 15–25, `ankle.dorsi` 15–20, trunk neutral; feet x ±0.16 (narrow) → ±0.24 (wide, after the lead step). Steps ≈0.08–0.12 m ("rather short steps"); the step foot clears the floor by 2–4 cm.

**Engine notes.** A locomotion cycle, not two postures: `waypoints` with `waypointMode: "pingpong"` (walks one way leading with one leg, back leading with the other, as the catalog allows) or `"cycle"` with the root translating one step per cycle. Waypoints (lead = left, moving +X): (0) shoulder-width stance; (1) left foot lifted 3 cm, moved +0.10 m, knee over it; (2) left foot planted, stance wide; (3) right foot lifted and moved +0.10 m; (4) = (0) shifted +0.10 m. Support switches between both feet and one foot; `required` contacts per waypoint. Band: E2; today `direction` ±X on `ankleCuff_*` (ankle) or `thighLowOuter_*` (thigh), each leg pulled toward the other, constant (the stance width changes 0.16 m, so E1 matters: ≈+30% band pull at the wide stance). Tether: closed loop (E4).

**Form points.**

| Point | Form | Source |
|---|---|---|
| Knees over midfoot | "you should be able to draw a straight line down from your knee through the middle of your foot": knee joint x within ±3 cm of the midfoot every frame | Catalog |
| Foot under knee | "Your foot should not travel further out to the side than your knee": midfoot x never beyond the knee's x by > 2 cm | Catalog |
| Level | "Keep your hips and shoulders level": pelvis and thorax roll ≤ 5° | Catalog |
| No bobbing | "Maintain the same degree of mild torso inclination rather than bobbing up and down": root height range ≤ 3 cm, trunk lean range ≤ 5° | Catalog |
| Bent stance held | "Maintain this mild bend in your hips and knees throughout": `knee.flex` 15–40 every frame | Catalog |
| Band never slack | trail step returns to ≥ shoulder width: heel span ≥ the band's rest span (≈0.15 m for a 9 in loop at the ankles) | Catalog |

**Muscles.** Catalog: primary abductors (gluteus medius, minimus, TFL, piriformis); secondary glutes. Measured: gluteus medius higher with the band at the ankles than at the knees (≈+25%); TFL also rises; gluteus maximus only rises with the band at the feet [Cambridge 2012]; the band sidestep has a gluteal-to-TFL index of 64 [Selkowitz 2013]; lateral band walk ≈61% MVIC gluteus medius [Distefano 2009].

**Clipping and realism risks.** Feet sliding instead of stepping (each step lifts the foot); the stance leg's knee caving; ankles colliding at the narrow stance; the band loop through the shins.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `ankle-banded-lateral-walk` | band at `ankleCuff` | 6 kg `total` | ≈1 s per step | asymmetrical: lead leg per direction (metric `distanceShortPerSide`) | Waypoint locomotion. |
| `thigh-banded-lateral-walk` | band at `thighLowOuter` | 8 kg `total` | ≈1 s per step | as above | Same. |

### Family: Banded ankle eversion (2 exercises; nearest: none; `_standing-cable.ts` has nothing seated; `sitOnSeat` from `postures.ts` for the seated one)

**Movement.** A mini band round both feet over the balls; knees straight (long sitting on the floor) or legs out in front from a seat with only the heels on the ground; thighs spread until the band is taut, letting it pull the feet into inversion (soles angled in, "lasers" crossing in an X); then turn both feet out against the band through the ankles' range, legs still; return under control (catalog). Start: `ankle.inv` +20…+30 (inverted; rig limit 30), `ankle.dorsi` −10…+5. End: `ankle.inv` −15…−20 (everted; rig limit −20). Legs still: `hip.abd` 10–20 (thighs spread), `hip.rot` fixed, `knee.flex` 0–5 (long sitting) or 10–30 (seated, heels on the floor ≈0.75–0.85 m in front of the seat). Long sitting trunk: `root.pitch` −10…−25 (upright or reclined), hands behind on the floor. Seated: on the flat bench's seat end, hands on the seat edge behind the hips, trunk leaning back 15–25° (reference frames).

**Engine notes.** Long sitting: `support: { kind: "planted", contacts: [pelvisBottom on the floor, heel L/R, palmContact L/R] }` (a seated-on-floor contact; `pelvisBottom` exists). Seated: `support: { kind: "seated", passive: [...] }` on `adjustable-bench` (flat) with `sitOnSeat`, heels on the floor, hands `braceBothHands` on the seat. Band: the feet only rotate, their forefoot points move ≈3–4 cm, so each forefoot is pulled toward the other with `pulley` = the other foot's `ballOut` at mid-range, or `direction` ±X: feasible today. The pull acts on the lateral forefoot: anchor `ballOut_*` (sole) or `forefootTop_*`; the band loops over the dorsum and under the ball. Bilateral (both feet evert together), `mirrored`. Two-key rep. The rig's `ankle.inv` range (−20…30) fits the anatomical eversion range (≈15–20°) and inversion (≈30–35°) closely enough.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Inverted start | "the soles of your feet should be angled in toward the midline": `ankle.inv` ≥ +15 at the start | Catalog |
| Eversion | "rotate your feet outward … through your available ankle motion": `ankle.inv` ≤ −10 at the peak; ≥ 25° total | Catalog |
| Legs still | "avoid letting your thighs rotate via hip motion, which would result in your knee caps moving": `hip.rot` and `hip.abd` change ≤ 3°, kneecap travel ≤ 2 cm every frame | Catalog |
| Heels down | "with only your heels remaining on the ground": heels on y 0 every frame, forefeet off | Catalog |
| Knees straight (long sitting) | "While sitting with your knees straight": `knee.flex` ≤ 8 | Catalog |

**Muscles.** Catalog: primary calves (peroneus longus and brevis). Measured: peroneus longus is the eversion prime mover; exercises matched to its function beat plain non-weight-bearing eversion [Peroneus 2010]; a band on the ball of the foot pushed outward grew peroneus longus [J Sports Sci Med 2023]. The model's lower-leg muscle set must include the fibularis group; if it does not, `muscle-mismatch` will flag the listed primary as idle: report it rather than adjust the model.

**Clipping and realism risks.** The feet colliding at the inverted start (the toes cross toward each other: keep a 2–4 cm gap); the band loop through the forefeet; heels sinking into the floor as the foot rolls (the heel contact must stay a point, the calcaneus rolls on it).

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `long-sitting-banded-ankle-eversion` | floor, knees straight, hands behind | 3 kg `total` | 1.5 s out, 1.5 s back | — (catalog metric `repsPerSide`, laterality bilateral: both feet work at once; log per side) | Metric/laterality mismatch in the catalog (`repsPerSide` vs bilateral). |
| `seated-banded-ankle-eversion` | flat bench seat (the catalog's "chair") | 3 kg `total` | as above | as above | Same. |

### Family: Banded terminal knee extension (1 exercise; nearest: none; standing helpers `_standing-cable.ts`)

**Movement.** A long band round a rack upright at knee height (y ≈0.50), the working leg stepped into it with the band behind the knee; walk back until taut (≈0.8–1.1 m), face the anchor, feet hip width, upright torso. Let the band pull the working knee forward as the heel lifts with the ball of the foot down, the other leg straight and flat; then pull the knee back to full extension with the foot flat and squeeze the quads 1–2 s (catalog). Working leg start (knee forward): `knee.flex` 30–45, `hip.flex` 15–25, `ankle.dorsi` 0–10 with the heel 4–8 cm up, forefoot on the floor. End: `knee.flex` 0–3, `hip.flex` 0 ± 5, foot flat. Other leg straight throughout. Trunk upright `root.pitch` 0 ± 5.

**Engine notes.** `support: { kind: "standing", contacts: [footContact still, forefoot-only contact working] }` with the working heel lifting at the start key. Load: `{ anchor: "kneeBack_<work>", share: 1, grip: "rest", pulley: upright face at y 0.50 }` (fixed, feasible today; E1 makes it heaviest at lockout, where the catalog wants the squeeze). Optional hand on the rack for balance (catalog allows; skip unless balance fails). `mirrored` off; unilateral. Two-key rep, `hold` 1.5 s at the end key.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Heel lifts, ball down | "as your heel lifts up off the ground while you keep the ball of your foot on the ground": working forefoot on y 0 every frame; heel ≥ 2 cm up at the start | Catalog |
| Full extension, foot flat | "until you have fully straightened your knee with your working leg's foot flat": `knee.flex` ≤ 5 and heel on y 0 at the peak | Catalog |
| Squeeze | "for approximately 1-2 seconds": `hold` 1–2 s at the end | Catalog |
| Other leg straight | "keep your other leg's knee straight with its foot fully in contact": `knee.flex` ≤ 8, sole flat, every frame | Catalog |
| Upright torso | "maintain an upright torso position": trunk within ±8° of vertical | Catalog |

**Muscles.** Catalog: primary quads (all four). Measured: with elastic resistance quadriceps EMG peaks toward full extension [Jakobsen 2012]; VMO cannot be isolated; weight-bearing TKE with elastic resistance studied for VMO/VL [TKE].

**Clipping and realism risks.** The band behind the knee slicing the popliteal fossa (wrap the polyline round the back of the knee, outside the colliders); the knees touching as the working knee goes forward.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `banded-terminal-knee-extension` | right leg banded in the spec | 15 kg `total` (band pull at lockout) | 1 s forward, 1 s back, 1.5 s hold | one leg; the other stands straight | Catalog: "may not be especially effective for muscle growth"; still a rep. |

### Family: Band-assisted glute-ham raise (1 exercise; nearest: none built on the GHD; `ghd` factory, `docs/form/hinges.md`)

**Movement.** On the GHD with the lower thighs on the pad's rear, feet flat on the plate, the backs of the lower legs under the top rollers just above the heels; a long band anchored over the top of the foot carriage behind the rollers, its free end pulled over the shoulders (backpack straps) or under the armpits to the chest, held there by both hands. Start upright: shoulders and hips stacked over the knees; lean the thighs and torso forward as one unit only through the knees until the body is horizontal and the knees straight; return to upright by bending the knees, the shoulders and hips rising on an arc about the knees ("9 o'clock to 12 o'clock") (catalog). Start: `knee.flex` 80–95, `hip.flex` 0 ± 5, `root.pitch` 0 ± 5, `ankle.dorsi` −5…+10 (soles flat on the vertical plate), `lumbar.flex` 0 ± 5; arms crossed over the band on the chest (`shoulder.elev` 20–35, `shoulder.plane` 90–110, `elbow.flex` 120–140). Bottom: `knee.flex` 0–10, `hip.flex` 0 ± 5, `root.pitch` 85–90 (horizontal), body line straight.

**Engine notes.** `ghd` with `footTravel` +0.15…+0.20. `support: { kind: "supported", contacts: [lower thigh on the hip pad (`thighFront_*` / `kneeFront_*` rolling on the cylinder: normal from the cylinder's axis), feet on the footplate (`footContact`, normal +Z), the lower legs under the top rollers (`shinBack_*` with normal −Y)] }`; passive none (the knee flexors hold the body). Assistance (logged `assistanceWeight`): `{ anchor: "shoulderTop_L"/"_R", share: 0.5, grip: "rest", pulley: (0, 1.28, −0.70) }`. Its moment about the knees is ≈0.33 m per unit band pull at 45° and ≈0.04 m with the body horizontal (the band then runs along the body), so it helps most mid-range: geometry, not an engine gap; with E1 it is also longest (most stretched) at the bottom. Hands: closed on the band at the chest: no grasp available (E3); use `grips: "relaxed"` palms flat on the chest (`palmFlat` against `chestFront`) holding the band there. Tether: anchor → over the traps (wrap points at `shoulderTop`) → down the chest to the hands. Two-key rep.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Thighs on the pad's back | "allow the lowest point of your thighs to contact the back … of the pad": pad contact 3–10 cm above the knee joint at the start; never on the kneecap | Catalog |
| Straight line | "you should be able to continue drawing a straight line from your knees through your hips to your shoulders": hip ≤ 5 cm off the knee–shoulder line every frame; `hip.flex` −8…+8 | Catalog |
| Upright start | "your shoulders and hips are vertically stacked above your knees": hip and shoulder joints within ±6 cm (Z) of the knee at the start | Catalog |
| Horizontal bottom | "until you have straightened your knees with your whole body in a horizontal position": `knee.flex` ≤ 12 and body within 10° of horizontal at the peak | Catalog |
| Feet on the plate | "keeping your feet firmly against the footplate": `footContact` every frame | Catalog |
| Band off the neck | "it should not be applying any pressure to your neck": band ≥ 5 cm from `occiput`/neck every frame | Catalog |
| Controlled lowering | "actively be in control the entire time": lowering ≥ raising time | Catalog |

**Muscles.** Catalog: primary hamstrings (semitendinosus, semimembranosus, biceps femoris long and short heads, sartorius, gracilis); secondary glutes, calves. Measured: GHR activates the hamstrings as much as any exercise tested, semitendinosus far more than biceps femoris [McAllister 2014].

**Clipping and realism risks.** Knees on the pad (move the carriage, not the body); the pad rolling under the thighs as the body turns (the contact point slides ≈5–8 cm along the cylinder: real); the band over the shoulders passing through the deltoids (wrap points); the shins under the rollers.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `band-assisted-glute-ham-raise` | as above | 20 kg `assistanceWeight` (upward help at mid-range) | 3 s lower, 1.5 s up | — | No hands-on-band grasp (E3). The band's assistance vanishes near horizontal with this anchor; that is the catalog's setup. |

### Family: Band-assisted reverse Nordic curl (1 exercise; nearest: none)

**Movement.** A long band girth-hitched round a pull-up bar (or a rack beam); kneel on a pad where the band starts to pull, knees hip width, tops of the feet flat on the floor (ankles plantarflexed as at the top of a calf raise), torso upright, arms straight along the band; lean the torso back only by bending the knees, the thighs and torso in one straight line, as far as strength and mobility allow (at most until the upper back touches the floor with the knees fully bent); return to upright (catalog). Start: `knee.flex` 85–95 (thighs vertical), `hip.flex` 0 ± 5, `root.pitch` 0 ± 5, `ankle.dorsi` −40…−45 (rig limit −45), shins flat on the floor; arms toward the anchor: with the bar 1.1 m above and ≈1.0 m in front of the shoulders, `shoulder.elev` 130–140, `shoulder.plane` 90, `elbow.flex` 0–5. Bottom: `knee.flex` 130–145 (thigh–torso line 40–55° behind vertical, `root.pitch` −40…−55), `hip.flex` 0 ± 5, arms still along the band (`shoulder.elev` ≈ 95–110 relative to the reclined trunk).

**Engine notes.** `power-rack`: band on the pull-up bar (y 2.21, z 0.59); kneeling ≈1.0–1.2 m in front of the bar's vertical (the knees at z ≈ −0.6 to −0.4 relative to the rack, lifter facing +Z toward it). `support: { kind: "planted", contacts: [kneeFront L/R, shinFront L/R, instep L/R on the floor] }`. Assistance: `{ anchor: grip_L, with: grip_R, share: 1, grip: "hang", pulley: bar centre }` with grasps E3 on the band (one loop, both fists). `limbAlongForce(body, "elbow_*", "grip_*", …)` holds the arms along the band (catalog: "keep your arms aligned with the band throughout"). Two-key rep.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Thigh–torso line | "you should be able to draw a straight line from your thigh through your hip to your torso": `hip.flex` −8…+8 every frame | Catalog |
| Motion only at the knees | "The motion should exclusively come from your knees": `lumbar.flex` ≥ −10 every frame (no arch) | Catalog |
| Arms along the band | "keep your arms aligned with the band throughout": upper arm within 10° of the band line, `elbow.flex` ≤ 10, every frame | Catalog |
| Upright start | "your torso is fully upright": trunk within ±6° of vertical at the start | Catalog |
| Kneeling setup | "knees approximately hip width apart"; "shoelaces … in contact with the ground": instep contacts on the floor every frame | Catalog |

**Muscles.** Catalog: primary quads (all four, rectus femoris included). Measured: the knee moment rises as the body leans back; rectus femoris works lengthened with the hip extended [Reverse Nordic; Alonso-Fernandez 2018].

**Clipping and realism risks.** Heels and buttocks: at full depth the buttocks approach the heels (the catalog's maximum: "upper back lightly contacts the ground with your knees fully bent"; stop at 40–55° lean, before the buttocks touch); the band in front of the face at the start; the knees and shins on the floor (contacts, not penetration).

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `band-assisted-reverse-nordic-curl` | bar anchor as above | 20 kg `assistanceWeight` (help at the bottom) | 3 s back, 2 s up | — | **Reference conflict:** the catalog text anchors on a pull-up bar; the reference frames show the band low on the rack (≈0.5 m) with the hands near the chest. Follow the text (high anchor: arms straight toward the bar). |

### Family: Band-assisted pull-ups and chin-ups (4 exercises; nearest: `hanging-knee-raise.ts` for the dead hang on `dip-pullup-station`; `_pulldown.ts` for the arm path, blade depression and upper-chest finish)

**Movement.** A long band girth-hitched round the centre of the bar; one foot (or a bent knee's upper shin) in the loop's bottom; hang with straight elbows; set the shoulder blades down and a "proud chest" angled slightly up and hold it all set; pull the chest toward the bar, elbows down and back toward the sides, until the upper arms are close to the torso and the forearms near the biceps; lower under control to straight arms; legs still (catalog, all four). Start (dead hang): `shoulder.elev` 165–175, `elbow.flex` 0–8, `clavicle.elev` −5…+5 (depressed from the passive hang), `thoracic.flex` −10…−5 (mild extension), `hip.flex` 0–10, `knee.flex` 0–10 (foot in band, legs straight). End: `elbow.flex` 120–145, `shoulder.elev` 25–45, chin at or above the bar (y ≥ 2.26), upper chest 5–15 cm below and behind the bar. Grip-specific: chin-up underhand `forearm.pron` −80, hands x ±0.20–0.23, end `shoulder.plane` 70–90 (arms finish in front: shoulder extension); overhand `forearm.pron` +80, hands x ±0.24–0.27 ("slightly outside shoulder width"), end `shoulder.plane` 30–60; wide overhand hands x ±0.32–0.36 ("about 50% further apart than your shoulder width"), end `shoulder.plane` 0–30 (adduction); neutral on the station's parallel handles (x ±0.40, palms facing), end `shoulder.plane` 40–70.

**Engine notes.** `dip-pullup-station`; `support: { kind: "hanging" }`; grasps `machine.grasp(side, "pullup")` with `holdGrasp(... { at: ±x, style: "overhand" | "underhand" })`, neutral on `neutral_L/R`. Assistance: the catalog's metric is `assistanceWeight`: `{ anchor: "soleMid_R" (or both feet), share: 1, grip: "rest", pulley: bar centre (0, 2.26, 0.29) }`: fixed point, feasible today except E1 (the band is longest at the bottom, so it helps most at the dead hang, ≈1.6–2× its help at the top). Both feet in the loop (catalog: "You can optionally situate your other leg … within the band") keeps the rep symmetric and lets `mirrored` hold: recommend both, `share: 0.5` each. Tether: bar (girth hitch) → two strands → round both soles. Stretched length bar→sole ≈2.1 m at the dead hang against ≈0.45 m hanging rest: ≈360%, past the catalog's 3× safety cue; a real band does stretch this far in this use, so draw it, but mention it. The bent-knee option (band on `calfTop`/upper shin, knees 90°) shortens it to ≈1.65 m. Two-key rep.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Straight-arm start | "Hang on the bar with your elbows straightened": `elbow.flex` ≤ 10 at the start | Catalog |
| Blades down, proud chest held | "pull your shoulder blades down and mildly arch your middle and upper back … Maintain this 'proud chest' posture throughout": `clavicle.elev` ≤ +8 every frame; `thoracic.flex` ≤ 0 every frame | Catalog |
| Full range | "upper arms being close to the sides of the torso and the elbows being bent enough that the forearms contact the biceps": `elbow.flex` ≥ 120 and elbows within 0.12 m of the trunk's side at the peak | Catalog |
| Chest to the bar | "Pull your chest up toward the bar": upper chest ≤ 0.20 m below the bar at the peak (`_pulldown.ts` upper-chest band) | Catalog |
| Legs still | "Rather than swinging your legs, statically keep them in a similar position": `hip.flex` and `knee.flex` change ≤ 8° | Catalog |
| Controlled lowering | "actively control the entire descent": lowering ≥ raising time | Catalog |
| Grip width | chin-up "about shoulder-width"; overhand "slightly outside"; wide "about 50% further apart than your shoulder width"; neutral "parallel handles … near shoulder width" | Catalog |

**Muscles.** Catalog: primary biceps and lats (latissimus, teres major, biceps, brachialis, brachioradialis); secondary forearms, rear delts (not wide), upper back. Measured unassisted [Youdas 2010]: latissimus 117–130%, biceps 78–96%, infraspinatus 71–79%, lower trapezius 45–56%, pectoralis major 44–57% (peak-normalised); chin-up higher biceps and pectoralis major, pull-up higher lower trapezius. Lat, biceps and posterior deltoid are unchanged across pull-up variants [Dickie 2017]. No study measures band assistance.

**Clipping and realism risks.** Chin past the bar and the face to the bar (stop the chin at or 2–5 cm above the bar, the face behind it); the band strands in front of the face and chest all rep (they hang from the bar's centre: the head passes 5–10 cm behind them; at the top the band runs down the chest's front and may touch it); the feet in the loop crossing the band; the station's back pad (z −0.215 to −0.285, y 0.9–1.4) behind the legs: the hanging body sits at z ≈0.29, clear by ≈0.4 m.

**Variants.**

| Slug | Settings | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `band-assisted-chin-up` | straight bar, underhand, x ±0.22 | 25 kg `assistanceWeight` | 2 s up, 2.5 s down | — | — |
| `neutral-grip-band-assisted-pull-up` | neutral handles x ±0.40 | 25 kg | as above | — | **Equipment conflict:** the station's neutral handles are 0.80 m apart, not "near shoulder width". Accept or add a narrow neutral pair. |
| `overhand-grip-band-assisted-pull-up` | straight bar, overhand, x ±0.25 | 25 kg | as above | — | Reference frames: foot in the band, legs straight, on a functional-trainer bar; matches. |
| `wide-grip-band-assisted-pull-up` | straight bar, overhand, x ±0.34 | 25 kg | as above | — | Catalog lists no rear delts for the wide grip. |

## Not feasible as a two-pose rep

- `ankle-banded-lateral-walk`, `thigh-banded-lateral-walk`: locomotion (metric `distanceShortPerSide`). Depict as a slow two-step side-step cycle with `waypoints` (stance → lead step out → lead planted wide → trail step in → stance), ≈1 s per step, the root translating 0.10 m per cycle; `pingpong` walks back leading with the other leg. Waypoints are listed in the family. Single-leg support during each step needs per-waypoint `required` contacts.
- `isometric-bodyweight-spanish-squat`: an isometric hold (metric `duration`). Depict with `isometric: true` at thighs ≈ parallel, or as the bodyweight Spanish squat's descent with a 3–5 s `hold` at the bottom.

Nothing in the group should be left out. Exercises that are buildable only with an approximation today (until E1/E2/E3 land): every band load is constant (E1); body-to-body bands use a fixed `direction` (E2: thigh-banded squat and bridges, frog pump, hip thrust, lateral walks, pull-aparts, banded push-up); band ends held in a fist need a grasp target (E3: standing-on-band raises, row, curl, shrug, band squat, pull-aparts, chest fly, pushdown, Pallof, reverse Nordic; D-handles stand in where the catalog allows them).

## What the engine and library cannot do today (summary)

| Gap | What it blocks | Recommendation |
|---|---|---|
| E1 elastic load magnitude | every exercise's force curve; the 4 banded barbell lifts' purpose | `band: { rest, from }` on `LoadAttachment`, magnitude scaled by the [Uchida 2016] curve; constant mid-range pull until then |
| E2 load toward a moving anchor | thigh/ankle loops, pull-aparts, push-up band | `toward: anchor` as an internal pair; fixed `direction` ±X until then |
| E3 grasp on a band | 15 exercises with band ends in the fists | `prop-band-grip`; `prop-d-handle` where the catalog allows |
| E4 closed-loop tether | every mini band, wraps over shoulders/back/upright | allow closed polylines (first = last point), several wrap points |
| Body anchors | `thighLowOuter/Inner`, `calfTop`, `hipSide`, `kneeOuter`, `ankleOuter`, `upperArmOuter`, `soleMid` | add to `src/body.ts` |
| Rack band pegs / side base rails | banded back squat and bench (catalog's preferred set-up) | add pegs at (±0.74, 0.10, 0) on side base rails; floor dumbbells as anchors until then |
| Narrow neutral pull-up handles | `neutral-grip-band-assisted-pull-up` matches the catalog's "near shoulder width" | add a ±0.24 neutral pair to `dip-pullup-station`, or accept the 0.80 m handles |
| Two-hand clasp | `banded-pallof-press` | hand-over-hand brace on a D-handle |
| Side-lying floor posture | clamshell, abduction raise | `root.roll` ±90 hints and lateral contacts (new; no shipped spec lies on its side) |

## Coverage check

| # | Slug | Family |
|---|---|---|
| 1 | `band-biceps-curl` | Standing on the band, arm and shoulder raises |
| 2 | `band-front-raise` | Standing on the band, arm and shoulder raises |
| 3 | `band-lateral-raise` | Standing on the band, arm and shoulder raises |
| 4 | `band-upright-row` | Standing on the band, arm and shoulder raises |
| 5 | `band-shrug` | Standing on the band, arm and shoulder raises |
| 6 | `bent-over-band-row` | Bent-over band row |
| 7 | `band-pull-apart` | Band pull-aparts |
| 8 | `neutral-grip-band-pull-apart` | Band pull-aparts |
| 9 | `underhand-grip-band-pull-apart` | Band pull-aparts |
| 10 | `band-chest-fly` | Band chest fly |
| 11 | `band-triceps-pushdown` | Band triceps pushdown |
| 12 | `banded-pallof-press` | Banded Pallof press |
| 13 | `banded-push-up` | Banded push-up |
| 14 | `banded-conventional-deadlift` | Banded barbell deadlifts |
| 15 | `banded-sumo-deadlift` | Banded barbell deadlifts |
| 16 | `banded-barbell-back-squat` | Banded barbell back squat |
| 17 | `banded-barbell-bench-press` | Banded barbell bench press |
| 18 | `band-squat` | Band and thigh-banded bodyweight squats |
| 19 | `thigh-banded-bodyweight-squat` | Band and thigh-banded bodyweight squats |
| 20 | `bodyweight-spanish-squat` | Spanish squats |
| 21 | `isometric-bodyweight-spanish-squat` | Spanish squats |
| 22 | `weighted-spanish-squat` | Spanish squats |
| 23 | `thigh-banded-glute-bridge` | Thigh-banded glute bridges and hip thrust |
| 24 | `feet-elevated-thigh-banded-glute-bridge` | Thigh-banded glute bridges and hip thrust |
| 25 | `thigh-banded-frog-pump` | Thigh-banded glute bridges and hip thrust |
| 26 | `thigh-banded-bodyweight-hip-thrust` | Thigh-banded glute bridges and hip thrust |
| 27 | `side-lying-banded-clamshell` | Side-lying band hip work |
| 28 | `side-lying-banded-hip-abduction-leg-raise` | Side-lying band hip work |
| 29 | `banded-donkey-kick` | Banded donkey kick |
| 30 | `ankle-banded-lateral-walk` | Lateral band walks |
| 31 | `thigh-banded-lateral-walk` | Lateral band walks |
| 32 | `long-sitting-banded-ankle-eversion` | Banded ankle eversion |
| 33 | `seated-banded-ankle-eversion` | Banded ankle eversion |
| 34 | `banded-terminal-knee-extension` | Banded terminal knee extension |
| 35 | `band-assisted-glute-ham-raise` | Band-assisted glute-ham raise |
| 36 | `band-assisted-reverse-nordic-curl` | Band-assisted reverse Nordic curl |
| 37 | `band-assisted-chin-up` | Band-assisted pull-ups and chin-ups |
| 38 | `neutral-grip-band-assisted-pull-up` | Band-assisted pull-ups and chin-ups |
| 39 | `overhand-grip-band-assisted-pull-up` | Band-assisted pull-ups and chin-ups |
| 40 | `wide-grip-band-assisted-pull-up` | Band-assisted pull-ups and chin-ups |
