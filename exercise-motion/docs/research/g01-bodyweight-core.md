# Bodyweight trunk: abs, obliques, planks (front, side, reverse), bird dogs, serratus planks, supermans

72 floor, mat and small-prop trunk exercises in 21 families: supine curls (crunches, sit-ups, the ball crunch, the V-up), supine leg work (reverse crunches, leg raises, bench-anchored candlestick and dragon flags, hollow holds, flutters, the bicycle, dead bugs, windshield wipers), seated Russian twists, prone planks (static, limb-lifting, rollouts on a wheel or ball, serratus protraction), quadruped bird dogs, side planks and side-lying abduction, two standing frontal-plane hip drills, reverse planks, the superman and the Jefferson curl. Nothing in the group needs a machine that is missing; every prop except a plate grip, a bench edge to hold and a foot anchor exists. What is hard is not equipment but the engine's view of the body on the floor: (1) most reps are carried by the trunk, pelvis, forearms, knees or the side of the body resting on the floor, so the specs need `planted` contacts on body anchors that are not hands or feet, and some of those anchors (outer hip, outer knee, ulnar forearm) don't exist; (2) a third of the group alternates sides or traces a cycle (dead bugs, bird dogs, flutters, mountain climbers, Russian twists, stir the pot) and needs `waypoints`; (3) a quarter are isometric holds (`isometric: true`), where the muscle QA reads one static pose; (4) the reverse planks need 65 to 80° of shoulder extension against the engine's 60° limit behind; (5) sit-ups and the V-up tip over their own feet unless something holds the feet or the curl shortens the trunk's moment.

All angles below are in the engine's conventions (`AUTHORING.md`): figure faces +Z with left +X; `root.pitch` + leans forward (prone ≈ +80..+90, supine ≈ −80..−90); `root.roll` + puts the right ear down (lying on the right side); hip.flex + flexes, − extends (limit −20); `lumbar.flex`/`thoracic.flex` + round, − arch; `clavicle.prot` − retracts; `shoulder.plane` 0 side, 90 forward, −90 behind, with elevation behind capped at 60° (`ELEVATION_BY_PLANE`, `src/body.ts`). Distances come from the 1.78 m engine body measured standing (`fk` of `POSTURE_HINTS.standing`): shoulder joints at x = ±0.190, hip joints at x = ±0.088; upper arm 0.331 m, forearm 0.260 m, shoulder to grip centre 0.69 m, shoulder to palm plane ≈ 0.62 m with the wrist extended; thigh 0.435 m, shin 0.437 m, ankle centre 0.075 m above the sole; hip to shoulder 0.49 m; ankle to shoulder ≈ 1.37 m. Numbers derived from these with trigonometry are marked "(derived)"; numbers with neither a source nor a derivation are marked "unsourced".

## Sources

- **[1997] Axler CT, McGill SM.** Low back loads over a variety of abdominal exercises: searching for the safest abdominal challenge. Med Sci Sports Exerc 29(6):804–811. Summarised in McGill 1998, https://pubmed.ncbi.nlm.nih.gov/9672547/ — curl-up has the lowest psoas activity and spine load, the leg raise the highest; no single exercise trains all abdominals.
- **[1997] Andersson EA, Nilsson J, Ma Z, Thorstensson A.** Abdominal and hip flexor muscle activation during various training exercises. Eur J Appl Physiol 75:115–123. https://pubmed.ncbi.nlm.nih.gov/9118976/ — trunk-flexion (curl) sit-ups load the abdominals selectively; hip-flexion sit-ups add iliopsoas and rectus femoris.
- **[1998] Callaghan JP, Gunning JL, McGill SM.** The relationship between lumbar spine load and muscle activity during extensor exercises. Phys Ther 78(1):8–18. https://core.ac.uk/download/144140433.pdf (abstract record; no PubMed link verified) — single-leg extension with the spine still is low-load; contralateral arm plus leg (bird dog) raises extensor demand; full trunk extension (superman-like) gives the highest compression.
- **[2001] Souza GM, Baker LL, Powers CM.** Electromyographic activity of selected trunk muscles during dynamic spine stabilization exercises. Arch Phys Med Rehabil 82:1551–1557. https://pubmed.ncbi.nlm.nih.gov/11689975/ — dying-bug and quadruped progressions: abdominals rise with difficulty in the dying bug; in quadruped the external oblique works more than the rectus abdominis.
- **[2001] ACE / Francis P (San Diego State Univ.).** ACE-sponsored study reveals best and worst abdominal exercises. https://www.acefitness.org/about-ace/press-room/press-releases/246/american-council-on-exercise-ace-sponsored-study-reveals-best-and-worst-abdominal-exercises/ — rectus abdominis ranking: bicycle 1st, captain's chair 2nd, ball crunch 3rd, floor crunch 11th of 13; obliques: captain's chair then bicycle.
- **[2004] Ludewig PM, Hoff MS, Osowski EE, Meschke SA, Rundquist PJ.** Relative balance of serratus anterior and upper trapezius muscle activity during push-up exercises. Am J Sports Med 32(2):484–493. https://pubmed.ncbi.nlm.nih.gov/14977678/ — standard push-up plus: serratus to 123% MVIC, trapezius/serratus ratio < 0.2 in the plus phase; knee, elbow and wall versions lower.
- **[2004] Hildenbrand K, Noble L.** Abdominal muscle activity while performing trunk-flexion exercises using the Ab Roller, ABslide, FitBall, and conventionally performed trunk curls. J Athl Train 39(1):37–43. https://pmc.ncbi.nlm.nih.gov/articles/PMC385260 — the roll-out phase is shoulder flexion and hip extension against body weight, with the lumbar spine resisting extension.
- **[2005] Bolgla LA, Uhl TL.** Electromyographic analysis of hip rehabilitation exercises in a group of healthy subjects. J Orthop Sports Phys Ther 35(8):487–494 (values as tabulated in Boren 2011, https://pmc.ncbi.nlm.nih.gov/articles/PMC3201064) — gluteus medius: pelvic drop 57% MVIC, weight-bearing abduction 42–46%, side-lying abduction 42%, standing non-weight-bearing abduction 28–33%.
- **[2006] Escamilla RF et al.** Electromyographic analysis of traditional and nontraditional abdominal exercises: implications for rehabilitation and training. Phys Ther 86(5):656–671. https://pubmed.ncbi.nlm.nih.gov/16649890/ — roll-out, hanging knee-up and reverse crunch (30° incline) lead rectus abdominis and obliques; crunch and bent-knee sit-up are the reference.
- **[2007] Ekstrom RA, Donatelli RA, Carp KC.** Electromyographic analysis of core trunk, hip, and thigh muscles during 9 rehabilitation exercises. J Orthop Sports Phys Ther 37(12):754–762. https://pubmed.ncbi.nlm.nih.gov/18560185/ — side bridge: gluteus medius and external oblique highest (≥ 45% MVIC; recalled table values gluteus medius ≈ 74%, external oblique ≈ 69%: verify before encoding); prone bridge on elbows and toes: abdominals moderate (recalled ≈ 43–47%); quadruped arm/leg lift: gluteus maximus highest of its muscles (recalled ≈ 56%). All other exercises < 45% MVIC.
- **[2007] Sternlicht E, Rugg S, Fujii LL, Tomomitsu KF, Seki MM.** Electromyographic comparison of a stability ball crunch with a traditional crunch. J Strength Cond Res 21(2):506–509. https://pubmed.ncbi.nlm.nih.gov/17530978/ — ball under the lower back: rectus abdominis and external oblique above the floor crunch; ball high on the back: below it; activity about doubles from high to low ball position.
- **[2009] Distefano LJ, Blackburn JT, Marshall SW, Padua DA.** Gluteal muscle activation during common therapeutic exercises. J Orthop Sports Phys Ther 39(7):532–540. https://read.qxmd.com/read/19574661/gluteal-muscle-activation-during-common-therapeutic-exercises — side-lying hip abduction: gluteus medius 81 ± 42% MVIC (highest), gluteus maximus 39%.
- **[2009] JOSPT, doi 10.2519/jospt.2008.2865** (surface EMG of longissimus thoracis and lumbar multifidus in prone and seated extension exercises; authors not verified). https://pubmed.ncbi.nlm.nih.gov/19195137/ — superman, prone extension to neutral and seated resisted extension: lumbar multifidus and longissimus 77–82% MVIC.
- **[2010] Escamilla RF et al.** Core muscle activation during Swiss ball and traditional abdominal exercises. J Orthop Sports Phys Ther 40(5):265–276. https://pubmed.ncbi.nlm.nih.gov/20436242/ (full text https://pmc.ncbi.nlm.nih.gov/articles/PMC4922527) — ball roll-out and pike lead upper and lower rectus abdominis, both obliques and latissimus; lumbar paraspinals < 10% MVIC in all; rectus femoris low in the roll-out.
- **[2011] Boren K et al.** Electromyographic analysis of gluteus medius and gluteus maximus during rehabilitation exercises. Int J Sports Phys Ther 6(3):206–223. https://pubmed.ncbi.nlm.nih.gov/22034614/ — side plank with top-leg abduction: gluteus medius 103% (dominant leg down) and 89% (dominant leg up), the highest of 18; front plank with hip extension: gluteus maximus 106%.
- **[2014] Schoenfeld BJ, Contreras B, Tiryaki-Sonmez G, Willardson JM, Fontana F.** An electromyographic comparison of a modified version of the plank with a long lever and posterior tilt versus the traditional plank exercise. Sports Biomech 13(3):296–306. https://bretcontreras.com/wp-content/uploads/An-electromyographic-comparison-of-a-modified-version-of-the-plank-with-a-long-lever-and-posterior-tilt-versus-the-traditional-plank-exercise.pdf — long-lever posterior-tilt plank raises upper rectus abdominis, lower abdominals and external oblique over the standard plank (p < 0.001); the long lever contributes more than the tilt.
- **[2017] (authors not verified)** Trunk muscle activity during different variations of the supine plank exercise. Musculoskelet Sci Pract 28:54–58. https://pubmed.ncbi.nlm.nih.gov/28171779/ — supine (reverse) plank: lumbar erector spinae 11% MVIC bilateral stable, 20% unilateral suspended; abdominals do not differ between versions.
- **[2018] Plank variations including stir-the-pot.** Physiother Theory Pract. https://pubmed.ncbi.nlm.nih.gov/28922049/ — stir-the-pot: rectus abdominis, external and internal oblique > 61% MVIC; serratus anterior 41–60%; prone ball plank with hip extension: gluteus maximus, hamstrings, obliques very high.
- **[2005] Troke M, Moore AP, Maillardet FJ, Cheek E.** A normative database of lumbar spine ranges of motion. Man Ther 10(3):198–206. https://research.brighton.ac.uk/en/publications/a-normative-database-of-lumbar-spine-ranges-of-motion/ — lumbar flexion 73° (young) to 40° (old); used for the end of sit-ups and the Jefferson curl.
- **[n.d.] NASM exercise library, Russian twist.** https://www.nasm.org/resource-center/exercise-library/russian-twist — setup and cues (no EMG study of the Russian twist was found).
- **[n.d.] Dragon flag coaching descriptions.** Catalyst Athletics https://catalystathletics.com/exercise/564/Dragon-Flag/ ; Breaking Muscle progressions https://breakingmuscle.com/learn/enter-the-dragon-flag-4-simple-progressions-for-success ; Coach https://www.coachweb.com/abs-exercises/8420/dragon-flag — grip the bench behind the head, only shoulders and upper back on the bench, body rigid, lower slowly (about 5 s), stop just above the bench; tuck version keeps knees at 90°. No peer-reviewed source exists.
- **[n.d.] Jefferson curl coaching descriptions.** BarBend https://barbend.com/jefferson-curl-benefits-form/ ; Garage Gym Reviews https://www.garagegymreviews.com/jefferson-curl — chin first, round one segment at a time, knees straight, arms hang, slow both ways. No EMG study found.
- **[n.d.] Catalog photos** in `app-ios/Assets/ExerciseImages/<catalogId>_{a,b,c}.webp` for the 35 exercises that have them (contact sheets were built and inspected for all 94 frames).

No study measured mountain climbers, flutter kicks, windshield wipers, V-ups, Russian twists, dead bugs by variant, hollow holds, hip hikes as such, or the Jefferson curl; for those the dossier follows the catalog and derives angles from the engine body.

## Equipment

No canonical machine in this group is missing (`missing` is empty for all 72). What the group needs from the library:

| Canonical | State | Used by |
|---|---|---|
| floor (y = 0), no mat | The catalog's mat is optional everywhere ("For comfort, you optionally can lie down on an exercise mat"); there is no mat prop. Draw none: a 6 mm mat would only lift every contact off y = 0. | 58 exercises |
| `prop-ab-wheel` | Wheel radius 0.09 m, so the handle axis rides at y = 0.09 when the wheel touches the floor; grips `grip_L/R` at x = ±0.11 along the axle, radius 0.016, `bar` grip, palm normal down. Carried by the hands (`graspProp` both, `carryProp`, `keepGraspSpan`), with a goal holding the axle at y = 0.09 and level. The wheel's spin is not drawn (a plain cylinder), so it reads correctly without rotation. | 3 rollouts |
| `prop-stability-ball` | 0.65 m diameter (radius 0.325, centre y = 0.325, top y = 0.65). A free prop placed per frame; where it rolls its centre is an extra (z travel, and x for stir the pot). Contacts on it are rest contacts whose normal points out from the ball's centre through the contact point (not the `top` surface, which is only right at the very top). | ball crunch, ball plank, ball plank rollout, ball rollout, stir the pot |
| `adjustable-bench` flat | `backAngleDeg: 0`, pad top y = 0.445, pad 0.30 m wide (back pad 0.29 × 0.86 m, seat pad 0.30 × 0.36 m), head end toward −Z (bounds z −0.876 to +0.50). | modified candlestick, dragon flag, bent-knee dragon flag (lying on it), incline tall plank scapular protraction (hands on the seat end's top edge) |
| `aerobic-step` | Fixed 0.15 m top, 0.92 × 0.38 m. The catalog wants "a few inches (about 8–10 cm)"; 0.15 m is within "a taller step naturally can be used". | hip hike |
| `power-rack` | No state needed; the lifter leans a straight arm on an upright's outer face. | standing weighted hip abduction |
| `prop-plate-*` | 5 kg (r 0.115, t 0.024), 10 kg (r 0.16, t 0.03), 20 kg (r 0.225, t 0.038). | weighted crunches, sit-up, Russian twist, plank, both weighted hip abductions |

**Gaps (none is a machine; each is small):**

1. **A plate has no handle.** `prop-plate-*` has no `handles` anchors, so it can't be grasped. The catalog photos for the weighted crunch, weighted sit-up and weighted Russian twist show a small plate held upright against the chest, each hand pinching the rim at about 3 and 9 o'clock. Recommended: add `rim_L`/`rim_R` handles to every plate in `build_machines.py` (axis tangent to the rim, at ±0.85 r on the plate's horizontal diameter, radius = half the thickness, `grip: "pinch"` or the nearest existing closed grip, palm normal toward the plate centre). Until then, the catalog lists a dumbbell as an equal option for all five held-weight exercises: a `dumbbellProp` held vertically against the sternum by both hands round the upper head (goblet hold) is buildable today, and so is a dumbbell hanging in the hand for the standing abduction.
2. **Nothing to hold behind the head.** The candlestick and both dragon flags grip "the bottom of the bench's pad" behind the head. `adjustable-bench` exposes no handle. Recommended: `head_L`/`head_R` handles on the bench's back pad at the head end: on the pad's side edges 0.05 m in from the end (z ≈ −0.82 at `backAngleDeg: 0`), at the pad's underside (y ≈ 0.375), axis along Z, radius ≈ 0.02 (a hand wrapping the pad edge), riding the `backrest` node. Hands sit at x = ±0.15, just outside the head.
3. **Feet need an anchor in sit-ups.** "Hook the tops of your feet under a sturdy object" is optional in the catalog but the photos for all four sit-ups show the insteps hooked under a padded bar, and the static balance (derived below, Family: sit-ups) suggests a rest-only floor contact can't hold the feet down through the first half of a sit-up. There is no prop for it. Recommended: a `prop-foot-anchor` (two 0.15 m diameter foam rollers on a 0.20 m-high axle, roller tops at 0.20 m) placed 0.05 m past the toes, with a `hold` contact at `instep_L/R`. Try the rep unanchored first (curl the trunk, reach the arms forward); add the anchor only if the solve lifts the feet.
4. **Body anchors the floor needs.** Contacts can name any anchor (`Contact.anchors`), but a few surfaces that bear weight here have none: the outer hip (greater trochanter) for side-lying and the side-plank start, the outer knee for the side plank on knees, and the ulnar border of the forearm near the elbow for every forearm plank (`elbowTip` is the olecranon, behind the joint, and `forearmMid` is mid-shaft). Recommended additions to `body.anchors`: `hipOuter_L/R` (≈ 0.09 m lateral of the hip joint centre, the bony point), `kneeOuter_L/R` (lateral femoral condyle, ≈ 0.05 m lateral of the knee centre) and `forearmProx_L/R` (ulnar side 0.06 m distal to the elbow centre). Until they exist: `thighOuter` (23 cm down the thigh) plus `pelvisBottom`, and `elbowTip` plus `forearmMid` with `--explain` to see which surface actually meets y = 0.
5. **A vertical surface to lean on.** `power-rack` has no surface anchor on its uprights. The standing weighted hip abduction leans the heel of a straight-armed hand on "a wall or other sturdy surface ... the vertical beam of a power rack". Recommended: `upright_L/R` outer-face surfaces on the power rack (normal ±X, at x = ±0.64), or build the hand target from the rack's existing upright collider instead of a magic number.

**Engine gaps (not equipment):**

6. **Rolling contacts.** A floor `rest` contact grips by friction (0.8). An ab wheel rolls freely along Z, so the floor can push its axle only straight up (plus whatever rolling resistance, ≈ 0); a stability ball under the hands or forearms rolls too, so the push it passes on must point through its floor contact. With friction allowed, least effort will let the floor hold the wheel or ball fore and aft and the lats and abs (the prime movers of every rollout) will read low. Recommended: a contact option that removes friction along a direction (`rolls: [0, 0, 1]` for the wheel, or "frictionless" for a ball contact, with the ball's floor contact as a point the hand force must pass through). Until then, set the hand contact `normal` straight up for the wheel and accept that fore-aft force may leak.
7. **Shoulder extension behind the body is capped at 60°** (`ELEVATION_BY_PLANE` at −90°). The reverse planks need 66° (straight-leg, arms vertical) to 77° (tabletop) of upper arm behind the trunk line (derived below). People reach it with glenohumeral extension plus scapular anterior tilt and downward rotation, which the clavicle's two degrees of freedom only partly stand for. Recommended: either raise the cap behind to ≈ 75° for planted support (a modelling decision for the owner), or place the hands 0.08 m (reverse plank) to 0.18 m (tabletop) toward the hips so the arms lean toward the feet; the second breaks the catalog's "arms point straight down" and must be listed as a conflict.
8. **The floor can lazily hold the pelvis.** In supine leg work (dead bugs, leg raises, flutters, hollow holds) the abs' job is to stop the hip flexors tilting the pelvis forward. A trunk contact spread over several anchors (sacrum plus pelvisBottom plus upperBack) can make a moment, so least effort may let the floor hold the pelvis and leave the abs idle while the hip flexors lead. Recommended: one contact anchor per trunk surface, placed under the joint it carries (`sacrum` for the pelvis, `upperBack` for the ribcage), so the floor pushes but can't twist; check `heads.ts` that the abs carry the pelvis.
9. **No low-back anchor.** The ball crunch rests the lumbar spine on the ball and every supine "press your lower back into the floor" cue is about it; anchors jump from `sacrum` to `upperBack`. Recommended: `lowBack` (posterior surface at L3, ≈ 0.09 m behind the lumbar joint). Until then measure the lumbar cue as `lumbar.flex` within a range.

## Families

Every family below uses the floor at y = 0 unless it names equipment. Shared conventions:

- **Support.** `support: { kind: "planted", contacts: [...] }` with one rest contact per body surface on the floor (contacts that lift off stop carrying, so a crunch's `upperBack` contact can fade out as the shoulder blades rise). `lying` is wrong for floor work that lifts the pelvis (reverse crunch, candlestick, V-up, reverse plank), because it carries the pelvis whatever the pose does; use `planted` throughout for consistency.
- **Tempo.** `hypertrophyTempo` from `_tempo.ts` (lift 1.5 s, pause 0.4 s, lower 2.0 s) and the `controlled-lowering` check wherever the catalog asks for a controlled return, which is every dynamic exercise here. Holds are `isometric: true`. Alternating exercises use `waypoints` with `loopMode: "cycle"`, one full left-and-right cycle per loop, so the loop is symmetric overall.
- **Default load.** Bodyweight exercises are `defaultLoadKg: 0`, `loadUnit: "total"`, as the push-up (`push-up.ts`). The catalog's "bodyweight fraction" is informational and is not a load.
- **Camera.** Floor work reads best from three-quarter side and a little above (`view: "Angle"`, azimuth −55 to −70°, elevation 15 to 25°), as the push-up does; exceptions are noted.

### Family: Floor crunch (6 exercises; nearest existing builder or spec: none; `kneeling-cable-crunch.ts` for the spinal-flexion checks, `push-up.ts` for floor contacts)

**Movement.** Supine, knees bent, soles flat about hip width (ankle centres 0.18 to 0.24 m apart), head on the floor. Start from `POSTURE_HINTS.supineFloor`: `root.y` 0.115, `root.pitch` −88, `hip.flex` 50 to 55, `knee.flex` 90 to 95, `ankle.dorsi` 5 to 10 with flat soles, `lumbar.flex` −5 to 0 (resting, mild lordosis), `thoracic.flex` −5 to 0, `neck.flex` 0 to 5. The lift is spinal flexion only, upper half of the back: `thoracic.flex` to +25..+33 (limit 35), `lumbar.flex` to +5..+15 (the "press your lower back into the ground" posterior tilt flattens it; the lower half of the back stays down), `neck.flex` +10..+25 (optional tuck). Hips, knees, feet and pelvis still (`hip.flex` change ≤ 8°, sacrum on the floor). Upper trunk ends 25 to 35° off the floor (derived: the inferior angles of the shoulder blades sit ≈ 0.15 m below the shoulder joints, so they clear the floor once the thorax has curled ≈ 25°), `upperBack` 6 to 10 cm up, and the chest faces "between forward and upward": the sternum's outward normal 30 to 60° from vertical.
Arm settings by variant: **hands behind head**: fingertips on the sides of the back of the head (`headSide_L/R` to `occiput`, not interlaced), elbows out: `shoulder.elev` 100 to 120 in `shoulder.plane` 0 to 25, `shoulder.twist` −60 to −80 (external), `elbow.flex` 125 to 140, held relative to the head through the rep. **Hands on floor**: arms by the sides, palms down, `shoulder.elev` 10 to 20, palms sliding 5 to 10 cm toward the feet as the trunk rises ("allow your hands to slide forward slightly while remaining on the ground"). **Hands on shoulders**: arms crossed on the chest, `shoulder.plane` 110 to 135, `shoulder.elev` 50 to 70, `elbow.flex` 130 to 145, fingertips on the front of the opposite shoulder (`shoulderTop` or `frontRack` of the other side). **Weighted (chest)**: weight held against the sternum, elbows 90 to 110°, upper arms 35 to 50° out from the sides. **Weighted overhead**: arms straight up from the shoulders (`elbow.flex` ≤ 10) and kept vertical in the room: `shoulder.elev` 90 at the start falling to ≈ 60 at the top as the thorax rises 30°.
**Corpse crunch** differs: legs straight on the floor (`hip.flex` 0 to 5, `knee.flex` 0 to 5, heels and calves down), arms straight by the sides lifted a few centimetres and pointing toward the feet, and the whole back curls (lumbar to +30..+45, thoracic +25..+33) while "the backs of your hip bones and legs" stay on the floor and the shoulders stay clearly behind the hips (no hip flexion: `hip.flex` change ≤ 10°). The trunk rises ≈ 45 to 60° at the top (derived from the spine's flexion with the pelvis still).

**Engine notes.** `planted` with rest contacts: `sacrum` (pelvis), `upperBack` (fades as it lifts), `occiput` (fades), `footContact(L/R)`, and `palmContact(L/R)` for hands-on-floor (mark `allowSlide` in `required`). Weighted chest: grasp the weight with both hands (see Equipment gap 1; buildable today as a medicine ball pressed between the palms, or a dumbbell held by its upper head), `loads: [{ anchor: "grip_L", share: 0.5 }, { anchor: "grip_R", share: 0.5 }]` with `support.bars: [["grip_L","grip_R"]]` for a rigid object; the prop is placed by `carryProp` (or from both palms for a ball). Overhead: same loads, arms locked straight. Two-key rep, `effort: true`, `steady` on `hip.flex` and the feet. `progress` = height of `upperBack`. Corpse crunch: the legs rest on `heel_L/R`, `shinBack_L/R` and `thighBack_L/R` contacts.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Lower back stays down | `sacrum` ≤ 1 cm off the floor every frame; `lumbar.flex` at the top within −5..+15 (crunch). Catalog: "the lower half of your back should remain in contact with the ground while you only lift up the upper half of your back mildly off the floor." | Catalog |
| Range | Thorax curls 25 to 33° (`thoracic.flex` change ≥ 22°), `upperBack` rises ≥ 5 cm. Catalog: "You have reached the end of the lifting phase once you feel that crunching up any further would require the lower half of your back to lift off the floor." | Catalog; curl-up end point "until the lower angle of the scapula was lifted off the mat" (curl-up EMG protocols, Andersson 1997) |
| Chest angle | Sternum normal 30 to 60° from vertical at the top. Catalog: "your chest should be facing at an angle between forward and upward" | Catalog |
| No pulling on the head | Hands-behind-head: fingertip to `occiput`/`headSide` distance constant within 2 cm; `neck.flex` within 0..25. Catalog: "If a scale were fixed to the back of your head, it should not detect any force from your fingertips" | Catalog |
| Feet planted | `checkFeetPlanted` | Catalog: soles flat |
| Weight close to chest | Weighted: grip centre ≤ 0.12 m from `chestFront` every frame. "While keeping the weight close to your chest" | Catalog |
| Arms vertical | Overhead: upper arm within 10° of vertical every frame. "While keeping your arms directed straight up" | Catalog |
| Corpse crunch: no hip motion | `hip.flex` change ≤ 10°, shoulders behind hips (shoulder z behind hip z by ≥ 0.15 m at the top). "your shoulders should remain clearly behind your hips at the top" | Catalog |
| Controlled lowering | `controlled-lowering` | Catalog: "uncurl in a controlled manner" |

**Muscles.** Catalog: abs primary, obliques secondary. Measured: the curl-up activates the abdominals with the lowest psoas activity and spine load of the exercises Axler & McGill (1997) tested; Andersson et al. (1997) found trunk-curl sit-ups load the abdominals selectively, with hip flexors quiet. In the ACE ranking the floor crunch is 11th of 13 for rectus abdominis. Escamilla et al. (2006) used the crunch as the reference for the high-activation devices. Expected tiers: abs lead, obliques clearly work, hip flexors and rectus femoris quiet, lower back quiet.

**Clipping and realism risks.** Elbows of the hands-behind-head version sit 3 to 10 cm above the floor at the start; keep `elbowTip` ≥ 2 cm. Fingertips go to the side of the skull, not inside it (`keepApart` hand and head, 1 cm). Crossed forearms over the sternum overlap each other (one forearm over the other, 2 to 3 cm apart). A chest-held plate's top rim reaches the chin when the neck tucks: centre a 10 kg plate (r 0.16) on the lower sternum and keep its rim ≥ 3 cm below `mouth`; a medicine ball (r 0.144) has the same risk. Overhead weight over the face: keep ≥ 0.30 m from `forehead`. Heels must not slide as the trunk rises.

**Variants.**

| Slug | What differs | Default load (80 kg lifter, ~10 controlled reps) | Tempo | Unilateral | Catalog conflicts / open questions |
|---|---|---|---|---|---|
| bodyweight-crunch-with-hands-behind-head | Hands behind head, elbows out | 0 kg, total | default | no | none |
| bodyweight-crunch-with-hands-on-floor | Arms by sides, palms slide 5 to 10 cm | 0 kg, total | default | no | none |
| bodyweight-crunch-with-hands-on-shoulders | Arms crossed, hands on opposite shoulders | 0 kg, total | default | no | none |
| weighted-crunch | Weight on the sternum, elbows 90 to 110° | 10 kg plate, total | default | no | Photos show a small plate upright on the chest; plates have no grip (gap 1). Catalog also allows dumbbell, kettlebell, medicine ball |
| weighted-crunch-holding-weight-overhead | Weight held on straight vertical arms | 5 kg plate, total | default | no | Same grip gap |
| corpse-crunch | Legs straight on the floor, arms straight forward off the floor, whole back curls, pelvis and legs down | 0 kg, total | default; catalog: "avoid dropping onto the ground" | no | No photos; nothing found beyond the catalog. "Arms ... pointing forward" read as toward the feet, parallel to the floor at the start |

### Family: Floor sit-up (4 exercises; nearest: none; shares the crunch builder's arm settings)

**Movement.** Same start as the crunch (knees 90 to 95°, soles flat, head down). The whole back curls off the floor and the pelvis rolls forward over the sitting bones: top at `lumbar.flex` +35..+45 (Troke 2005: young adults reach ≈ 70° lumbar flexion, so this is comfortable), `thoracic.flex` +25..+33, `neck.flex` 10 to 20, `hip.flex` from 50–55 to 75–90, `root.pitch` from −88 to about −60 (pelvis rolls ≈ 25 to 30°). "At the top, your chest should be facing forward": thorax within 20° of vertical. Feet, shins and knees still. Back rounds progressively; the abdominals curl first and the hip flexors finish (Andersson 1997). Lower to "tap the ground lightly with your upper back" (weighted sit-up) without relaxing.

**Engine notes.** Contacts as the crunch, plus the feet. **Balance (derived):** above the pelvis the body is ≈ 54% of mass (thorax-abdomen 0.355, head-neck 0.081, arms 0.10; Winter's segment fractions), ≈ 43 kg; once the lumbar spine leaves the floor its centre sits ≈ 0.15 to 0.20 m horizontally from the hip, a 63 to 85 N·m tipping moment. Both legs (≈ 26 kg) hold ≈ 70 to 80 N·m on the other side. That is borderline, worse with hands behind the head and much worse with a chest plate, so the solve may lift the feet. Try first with the arms as the variant sets them and a strong curl; if the feet lift, add the foot anchor (Equipment gap 3) with a `hold` contact at `instep_L/R`, as every catalog photo of these four shows. Two-key rep. `progress` = height of `chestFront`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Whole back off | `upperBack` and the lumbar spine off the floor at the top (`upperBack` ≥ 0.30 m up). "you will lift the entirety of your back off the ground" | Catalog |
| Spine rounds | `lumbar.flex` + `thoracic.flex` ≥ 55° at the top. "your back should progressively round rather than remain in a flat position" | Catalog; Andersson 1997 |
| Chest faces forward | Thorax within 20° of vertical at the top | Catalog |
| No pulling on head | As the crunch | Catalog |
| Feet still | `checkFeetPlanted` (or the anchor contact held) | Catalog |
| Weight close to chest | Weighted: grip ≤ 0.12 m from `chestFront` | Catalog: "Continue holding the weight close to your chest" |
| Controlled lowering | `controlled-lowering` | Catalog |

**Muscles.** Catalog: abs primary; obliques, hip flexors secondary. Measured: adding hip flexion to spinal flexion raises abdominal peak activity and adds iliopsoas and rectus femoris (Andersson 1997). Axler & McGill (1997): sit-ups have higher psoas activity and spine compression than curl-ups. Expected: abs lead, hip flexors clearly work (rising late in the lift), lower back quiet.

**Clipping and realism risks.** Elbows (hands behind head) swing toward the knees at the top: keep ≥ 5 cm. Crossed forearms and the thighs at the top. A plate on the chest meets the thighs at full curl: stop the curl where the plate rim is ≥ 3 cm from `thighFront`. Pelvis must roll on the sitting bones, not slide (sacrum and `pelvisBottom` contacts, `allowSlide` off).

**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| bodyweight-sit-up-with-hands-behind-head | Hands behind head | 0 kg, total | default | no | Photos: feet hooked under a padded bar beside a cable stack; no such prop (gap 3) |
| bodyweight-sit-up-with-hands-on-floor | Arms by sides, hands slide forward with the trunk (≈ 0.25 m) | 0 kg, total | default | no | Same |
| bodyweight-sit-up-with-hands-on-shoulders | Arms crossed | 0 kg, total | default | no | Same |
| weighted-sit-up | Weight on the chest | 10 kg plate, total | default; "tap the ground lightly with your upper back" | no | Plate grip gap 1; foot anchor near-certain |

### Family: Stability-ball crunch (1 exercise; nearest: the crunch family's checks)

**Movement.** Ball (r 0.325) at rest on the floor, fixed. Lifter's sacrum and lower back on the front-top of the ball (the low ball position, which Sternlicht 2007 found beats the floor crunch; the catalog: "Your back and the back of your hip bones should be supported by the ball"), knees 90°, shins vertical, soles flat ≈ 0.30 to 0.40 m apart (unsourced: wider than hip width for balance on the ball), hips at about knee height: `root.y` ≈ 0.50 to 0.55, pelvis tilted back with the trunk draped over the ball. Start: back arched over the ball, `lumbar.flex` −15..−20, `thoracic.flex` −5..−15, head relaxed back (`neck.flex` −10..0), hands behind head with elbows out (or crossed: the catalog's easier option). End: curl until "your shoulder blades should be above the ball": `lumbar.flex` +5..+15, `thoracic.flex` +25..+30, hips and lower back on the ball. Total spinal range ≈ 60 to 75° (wider than the floor crunch, the ball's point).
**Engine notes.** Static prop `stabilityBallProp` at (0, 0.325, z_ball) with z_ball chosen so the sacrum rests on it; `planted` contacts on the ball at `sacrum` (and `lowBack` when it exists, gap 9) with radial normals, `upperBack` on the ball (fades), feet on the floor. Two-key, default tempo.
**Form points.**

| Point | Form | Source |
|---|---|---|
| Arched start | `lumbar.flex` ≤ −10 at the start. "Simultaneously allow your back to arch naturally" | Catalog |
| Curl to shoulder blades over the ball | `upperBack` off the ball ≥ 4 cm and `thoracic.flex` ≥ +20 at the top | Catalog |
| Hips stay | `sacrum` on the ball every frame; `hip.flex` change ≤ 8°. "Keep your feet planted on the ground and your lower body stationary" | Catalog |
| Ball position | Ball under the lower back, not the upper back | Sternlicht 2007 |

**Muscles.** Catalog: abs primary, obliques secondary. Measured: rectus abdominis and external oblique above the floor crunch with the ball under the lower back (Sternlicht 2007); ACE ranked the ball crunch 3rd of 13. Expected: abs lead, obliques work, hip flexors quiet.
**Clipping and realism risks.** Pelvis and back sinking into the ball (radial contact, ≤ 3 cm soft-tissue compression); the ball must not roll (fixed); elbows above the ball's sides.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| stability-ball-crunch | Base | 0 kg, total | default | no | No photos. Ball size not set by the catalog; 0.65 m is the canonical ball |

### Family: V-up (1 exercise; nearest: none)

**Movement.** Start lying straight: legs together (`hip.abd` −3..−5 so the feet touch), `hip.flex` 0, `knee.flex` 0 to 5, arms overhead on the floor in line with the body (`shoulder.elev` 165 to 180, plane 90, palms up). Lift legs and trunk together to balance on the buttocks: legs 45 to 55° above the floor, trunk 45 to 55°, spine curled (`lumbar.flex` +25..+35, `thoracic.flex` +20..+30), total `hip.flex` 80 to 100 (pelvis rolled back), knees ≤ 20° bent, arms sweep forward in an arc to touch the feet or shins (fingertips within 5 cm of `toe`, or of the shins where hamstrings stop the legs), `neck.flex` 0..10 ("Keep your neck near a neutral position"). Lower both together so the upper back and heels touch at the same time.
**Engine notes.** `planted`; at the top only `pelvisBottom`/`sacrum` contact (the balance point), so the solve must hold the whole-body centre of mass over it; legs and trunk are two levers that balance each other. Two-key rep; arms are free (`grips: "open"`). Hamstrings: straight-leg hip flexion of 80 to 100° with a rolled-back pelvis is near passive limits; `overstretch` may fire: allow the knees 10 to 20°. Tempo: lift 1.2 to 1.5 s (no arm swing for momentum), lower 2 s.
**Form points.**

| Point | Form | Source |
|---|---|---|
| Hands to feet | fingertip-to-toe ≤ 5 cm at the top (or to the shin where hamstrings limit). "crunch up to touch your feet with your hands" | Catalog |
| Only buttocks down | `upperBack` ≥ 0.25 m and heels ≥ 0.30 m off the floor at the top | Catalog: "only your buttocks contacting the ground at the top" |
| Knees mostly straight | `knee.flex` ≤ 20 every frame | Catalog |
| Spine curls | `lumbar.flex` + `thoracic.flex` ≥ 45 at the top | Catalog: "intentionally curl your spine" |
| Simultaneous landing | heel and `upperBack` reach the floor within 3 frames of each other | Catalog |

**Muscles.** Catalog: abs primary; obliques, hip flexors secondary. No direct study; jackknife-style exercises combine trunk and hip flexion, so expect abs and hip flexors both high (Axler & McGill: leg raising drives psoas).
**Clipping and realism risks.** Arms sweep past the face and knees: hands pass over the thighs, not through them; heels and floor at the bottom.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| v-sit-up | Base | 0 kg, total | lift 1.3 s, lower 2.0 s | no | No photos |

### Family: Reverse crunch and leg raise (3 exercises; nearest: `hanging-knee-raise.ts` for the pelvis-curl checks)

**Movement.** Supine, arms by the sides with palms pressing the floor (`shoulder.elev` 10 to 20, palms at the hips), head down. **Bent-leg reverse crunch:** start knees ≈ 90°, soles flat (crunch start). Stage 1: legs lift until the thighs are vertical (`hip.flex` 90), knees stay ≈ 90°, lumbar flattened (`lumbar.flex` 0..+10). Stage 2 (continuous): knees drive toward the face, pelvis curls off the floor: `hip.flex` 110 to 125 (limit 125), `lumbar.flex` +25..+40, `root.pitch` from −88 to ≈ −55, sacrum 5 to 12 cm up (derived from a 25 to 35° pelvic roll about the lower ribs), buttocks facing forward. Reverse stage 2, then stage 1 until the soles "lightly contact the ground". **Straight-leg reverse crunch:** same with knees as straight as hamstrings allow (`knee.flex` ≤ 15 to 20), start and finish heels lightly on the floor, stage 1 to thighs vertical, stage 2 lifts the legs further, feet travelling 20 to 30° past vertical over the face. **Double straight leg raise:** no stage 2: `hip.flex` 0 → 75..90 (hamstring-limited; "as close to vertical as your flexibility allows"), knees straight (≤ 10), the "backside of your hip bones" stays down (sacrum on the floor), lower back flat.
**Engine notes.** `planted`: `sacrum` (fades in stage 2), `upperBack`, `occiput`, both palms (they press, and in stage 2 they push down to help the curl: shoulder extension), feet at the start. Reverse crunches are multi-stage: `waypoints` W0 feet down → W1 thighs vertical (1.0 s) → W2 curled (0.8 s, hold 0.3) → W1 (1.2 s) → W0 (1.2 s), `loopMode: "cycle"`. Leg raise: two-key with the hypertrophy tempo.
**Form points.**

| Point | Form | Source |
|---|---|---|
| Lower back flat | `lumbar.flex` ≥ 0 through stage 1 and the leg raise. "tighten your abs to press your lower back down into the ground" | Catalog |
| Thighs vertical | stage 1 / top of the raise: `hip.flex` 80 to 95 (raise: ≥ 70 with knees ≤ 10). "until your thighs are approximately vertical" | Catalog |
| Pelvis curls | Reverse crunches: sacrum ≥ 5 cm off the floor and `lumbar.flex` ≥ +25 at W2. "lifting your buttocks and hip bones up off the floor as you curl up your lower back" | Catalog |
| Pelvis stays (raise) | Leg raise: sacrum ≤ 1 cm off the floor every frame | Catalog |
| Knees | Bent version ≈ 90 ± 15 through stage 1; straight versions ≤ 20 | Catalog |
| Soft landing | feet/heels reach the floor at ≤ 0.3 m/s | Catalog: "lightly contact" |

**Muscles.** Catalog: reverse crunches abs primary, obliques and hip flexors secondary; leg raise hip flexors primary, abs and obliques secondary. Measured: the reverse crunch (inclined 30°) is among the highest rectus abdominis and oblique activators (Escamilla 2006); leg raises have the highest psoas activity and spine compression (Axler & McGill 1997). Expected: reverse crunches abs and hip flexors both high; leg raise hip flexors lead, abs clearly work.
**Clipping and realism risks.** Knees toward the face in stage 2: keep `kneeFront` ≥ 0.15 m from `forehead`. Straight legs over the face: feet ≥ 0.25 m above the head. Hands must stay on the floor as the pelvis lifts (they tend to float).
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| bent-leg-reverse-crunch | Knees ≈ 90°, start and end on the soles | 0 kg, total | waypoints above | no | Photos confirm: thighs vertical, then hips curl |
| straight-leg-reverse-crunch | Knees ≤ 20°, start and end on the heels | 0 kg, total | waypoints above | no | Alternative name "Lying Leg Raise" collides with the next row's movement |
| double-straight-leg-raise | No pelvis curl; two-key raise to 75–90° | 0 kg, total | default | no | No photos. Hands behind head or by sides; use by sides (catalog allows either) |

### Family: Bench-anchored leg lowering (3 exercises; nearest: none)

**Movement.** Flat `adjustable-bench`, lifter supine along it with the head at the head end (−Z), upper back on the back pad at `root.y` ≈ 0.56 (pad top 0.445 + 0.115, as `supineFlat`), hands reaching behind the head to hold the pad's edge (`shoulder.elev` 155 to 170, plane 90, elbows 70 to 100°), legs extending past the seat end (bench 1.38 m long, body 1.78 m). **Modified candlestick:** legs together, knees as straight as hamstrings allow. Stage 1: legs up to vertical thighs, buttocks on the bench (`hip.flex` 85 to 95). Stage 2: buttocks, lower and middle back lift so the weight is on the upper back ("candle": trunk 45 to 60° off the bench, legs straight up, `hip.flex` 30 to 45). Stage 3, continuous: the whole body lowers as a unit, legs arcing forward and down; buttocks touch only once the legs point mostly forward; finish with the back on the bench and the legs straight out, hovering just above bench height. **Dragon flag** (no catalog instructions; Catalyst Athletics, Breaking Muscle, Coach): from the candle with the body straight shoulders to toes (`hip.flex` 0..10, `lumbar.flex` 0..+5, knees straight), lower the rigid body pivoting about the upper back until it is 5 to 10° above the bench ("stop just above the bench"; only shoulders and upper back touch), then raise it back to 60 to 80°. Lowering ≈ 3 to 5 s ("aim for five seconds"). **Bent-knee dragon flag:** the same with `knee.flex` ≈ 90 and the thighs in line with the trunk (`hip.flex` 0..15): the tuck progression.
**Engine notes.** Needs the bench head-end handles (Equipment gap 2), `holdGrasp` with `style: "overhand"` round the pad edge, contacts: `upperBack` on `bench.backPad`, `sacrum` on the seat pad (fades). The pull on the handles is real and large (it holds the body's moment about the shoulders), so `support.contacts` must list the hands as `hold`. Candlestick: `waypoints` W0 flat (legs hovering) → W1 thighs vertical → W2 candle (hold 0.3) → W3 body 30° off the bench, buttocks still up → W0. Dragon flags: two-key between the candle (top) and the low hover (bottom), start at the top; the climb into the candle is setup, not animated.
**Form points.**

| Point | Form | Source |
|---|---|---|
| Upper back only | At the bottom of a dragon flag `sacrum` ≥ 3 cm above the pad; during candlestick stage 3 the buttocks touch only once the legs are within 40° of horizontal | Coaching sources; catalog (candlestick) |
| Body straight | Dragon flag: shoulder–hip–ankle (bent-knee: shoulder–hip–knee) within 5 cm of a line every frame; `hip.flex` ≤ 15 | Coaching sources |
| Candle | Candlestick W2: hips ≥ 0.25 m above the pad, legs within 15° of vertical. "lift your buttocks, lower back, and middle back off the floor" | Catalog |
| Slow lowering | lowering ≥ 3 s (dragon flags), `controlled-lowering` (candlestick) | Coaching sources; catalog |
| Hands hold | grasp offsets within QA tolerance every frame | Catalog: "Continue holding onto the bench" |

**Muscles.** Catalog: abs primary, obliques and hip flexors secondary. No EMG study. Mechanically the hands' pull is held by the lats and the shoulder extensors and the straight body by the abs and hip flexors; expect lats to read high (`muscle-mismatch` warning likely, as the hanging knee raise's lats do) — a real feature of the movement, worth noting rather than "fixing".
**Clipping and realism risks.** Head against the bench's head end and the hands round the pad; the legs pass over the face in the candle (keep ≥ 0.2 m); the seat pad and the hovering legs at the bottom (≥ 3 cm); feet past the bench end must not dip below pad height before the buttocks touch.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| modified-candlestick | Waypoints flat → thighs vertical → candle → controlled lowering | 0 kg, total | waypoints | no | Catalog support "None" but the text needs a bench (or couch). Hand hold gap 2 |
| dragon-flag | Straight body, candle ↔ hover | 0 kg, total | lower 4 s, raise 2 s | no | No catalog instructions (coaching sources only). Hand hold gap 2 |
| bent-knee-dragon-flag | Knees 90°, thighs in line | 0 kg, total | lower 3 s, raise 1.5 s | no | No catalog instructions. Same gap |

### Family: Hollow holds, flutters and bicycle (6 exercises; nearest: none; the crunch family for the head-up upper-back curl)

**Movement.** Supine, legs straight and together or hip-width (`hip.abd` 0..+3), lower back pressed flat by the abs: `lumbar.flex` +5..+10 (flat, not the resting −5 lordosis) every frame. Heels "about 6 inches (15 cm)" off the floor: with the leg (hip to heel ≈ 0.95 m) that is `hip.flex` ≈ 9 to 10° with the pelvis flat (derived: asin(0.15/0.95)); allow 7 to 12°. Knees straight (≤ 5).
- **Head down** (six-inch leg raise, flutter kick head down): head on the floor or on the clasped hands; `neck.flex` 0..5, `thoracic.flex` 0..+5, `upperBack` on the floor. Arms by the sides on the floor (palms down, `shoulder.elev` 10 to 20), which the catalog allows ("resting on the ground by your sides"); use that, since it keeps the hands out of the head's way.
- **Head up** (six-inch head up, flutter head up, hollow): "tuck your chin ... and mildly curl your upper back ... to lift your shoulder blades slightly up off the ground": `neck.flex` +20..+30, `thoracic.flex` +15..+25, `upperBack` 3 to 6 cm up.
- **Hollow body hold:** feet together (`hip.abd` −3..−5), arms overhead in line with the trunk (`shoulder.elev` 160 to 175, plane 90, elbows straight, palms in or up), hands and heels just off the floor (hands 3 to 8 cm, heels 8 to 15 cm), head and shoulder blades up as above. A banana shape with only the lower back and pelvis down.
- **Flutter kick:** one leg at the 15 cm base, the other "about 6 to 10 inches (15 to 25 cm) higher", so 30 to 40 cm (`hip.flex` 18 to 25); they switch in a scissor at the same speed. Cycle ≈ 0.6 s per switch (unsourced; catalog: "how quickly you move is up to you"). Use 0.8 s for legibility.
- **Bicycle crunch:** head and shoulder blades up, hands at the sides of the back of the head with elbows out (as the crunch). One leg marched (`hip.flex` 100 to 110, knee 100 to 120°), the other straight 5 to 15 cm off the floor (`hip.flex` 5 to 10); chest rotates toward the marched knee: `thoracic.twist` 25 to 35 (limit 35), `lumbar.twist` 0..5, elbow approaching (not necessarily touching) the opposite knee, upper back curled `thoracic.flex` +20..+30. Arms do not move relative to the trunk ("Your elbows should only move because you are twisting your torso").

**Engine notes.** `planted`, contacts `sacrum` plus `upperBack` (head-down) or `sacrum` alone (head-up, with `upperBack` lifted); the flattened lumbar spine is the real contact but has no anchor (gap 9). Six-inch leg raises and the hollow hold are `isometric: true` (one pose; stillness checks). Flutters: `waypoints` W0 left high/right low → W1 right high/left low, `loopMode: "pingpong"` or a 2-key cycle, 0.8 s per switch, no hold. Bicycle: `waypoints` W0 left marched + twist left → W1 right marched + twist right, 1.0 to 1.2 s per side ("move your legs reciprocally at the same speed in sync with your torso rotation"). Loads 0. The held legs are a large moment about the hip (both legs ≈ 26 kg at ≈ 0.4 m: ≈ 100 N·m), which the solve must hold with hip flexors and abs; that is the point of the exercise and should show in the muscle tiers.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Lower back flat | `lumbar.flex` ≥ +3 every frame (no arch). "press your lower back down into the ground ... prevent you from being able to slide a hand under" | Catalog (all six) |
| Heel height | lower heel 10 to 20 cm above the floor (6-inch) | Catalog: "approximately 6 inches (15 cm)" |
| Flutter amplitude | high heel 15 to 25 cm above the low one | Catalog |
| Knees straight | `knee.flex` ≤ 8 (hollow, six-inch, flutter) | Catalog |
| Shoulder blades up | head-up variants: `upperBack` ≥ 2 cm, `neck.flex` ≥ 15 every frame | Catalog |
| Hollow: arms and heels off | hand ≥ 2 cm and heel ≥ 5 cm above the floor; arms within 20° of the trunk line | Catalog |
| Bicycle: chest turns | `thoracic.twist` ≥ 20 toward the marched knee at each end; elbow–opposite-knee distance ≤ 0.20 m | Catalog: "rotate your chest to the right to bring your left elbow toward your right knee" |
| Bicycle: arms passive | elbow angle and shoulder angles constant within 10° | Catalog |
| Still (holds) | stillness: no joint moves > 2° in the hold | Catalog: "Statically hold" |

**Muscles.** Catalog: hollow, six-inch head down/up: abs primary, obliques and hip flexors secondary; flutters and bicycle: abs and hip flexors primary, obliques secondary. Measured: bicycle crunch ranked 1st of 13 for rectus abdominis and 2nd for obliques in the ACE study (ACE 2001); Escamilla 2006 likewise found it high. Straight-leg holds load psoas heavily (Axler & McGill 1997: leg raises highest psoas). Expected: hip flexors and abs both high for the leg holds (hip flexors may lead, flagged as an open question below), obliques highest in the bicycle.

**Clipping and realism risks.** Heels and the floor (the hold heights are small; a 2 cm error reads as touching). Hollow: the overhead arms and the head (upper arms beside the ears, ≥ 2 cm from `headSide`). Bicycle: the elbow and the opposite knee (stop ≥ 3 cm), the marched foot passing the straight shin (feet ≥ 5 cm apart in x as they cross: use `hip.abd` +3 on each leg). Hands behind head as the crunch.

**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| hollow-body-hold | Arms overhead, feet together, head and shoulder blades up | 0 kg, total | isometric | no | none |
| six-inch-leg-raise-with-head-down | Both heels 15 cm up, head and back down, arms by sides | 0 kg, total | isometric | no | Catalog names it a raise but it is a static hold (step 2: "Statically hold") |
| six-inch-leg-raise-with-head-up | As above with head and shoulder blades up | 0 kg, total | isometric | no | Same |
| flutter-kick-with-head-down | Scissor 15 ↔ 30–40 cm, head down | 0 kg, total | 0.8 s per switch, cycle | alternating, both legs | Catalog primary: abs and hip flexors (adds adductor longus); the six-inch holds list hip flexors only as secondary |
| flutter-kick-with-head-up | As above with head and shoulder blades up | 0 kg, total | 0.8 s per switch, cycle | alternating | none |
| bicycle-crunch | March + twist, opposite leg straight just off the floor | 0 kg, total | 1.0–1.2 s per side, cycle | alternating | Catalog starts with straight legs on the floor; the loop shows only the alternating phase |

### Family: Dead bugs (6 exercises; nearest: none)

**Movement.** Supine, head on the floor (catalog allows a slight chin tuck; use head down). Start ("tabletop"): both hips 90 (knees "vertically stacked above your hips"), knees 90 (shins parallel to the floor), ankles relaxed (`ankle.dorsi` 0..10); arms straight up, "elbows and wrists vertically stacked above your shoulders": `shoulder.elev` 90, plane 90, elbow 0..5, palms facing in (`forearm.pron` ≈ 0, neutral). Hip-width knees (0.18 to 0.22 m).
- **Lumbar:** flat versions `lumbar.flex` +5..+10 throughout ("Press your lower back lightly into the floor to flatten it"); **neutral** versions `lumbar.flex` −10..−5 throughout ("the natural mild curvature you have when normally standing upright"). Either way the spine does not move: `lumbar.flex` change ≤ 3°.
- **Dead bug / neutral dead bug (contralateral):** one arm sweeps "backward and downward" overhead to `shoulder.elev` 170 to 180 (hand gently taps the floor behind the head), the opposite leg straightens and lowers to `hip.flex` 5 to 10 with `knee.flex` 0 to 10 (heel taps the floor); the other arm and leg stay in the start position. Arm and leg move at the same rate. Return, then the other pair.
- **Marching dead bug / marching neutral dead bug:** arms not raised. One hand rests on the abdomen (`belly`), the other on the floor touching the side of the lower back (the catalog's self-check; arm by the side, `shoulder.elev` 15 to 25, hand palm-down next to the lumbar spine). Only the legs move: one leg lowers and straightens to a heel tap, returns, then the other. The neutral marching version puts one hand under the lower back, palm down ("Slide one hand under your lower back with your palm facing down"), as the arch sensor. A hand between the lumbar spine and the floor collides in the figure and adds nothing visible: depict both marching versions with that hand flat on the floor beside the lower back (palm 3 to 5 cm lateral to the lumbar spine) and note the conflict.
- **Two-arms two-legs dead bug / neutral:** "Sweep arms backward and downward while simultaneously straightening your legs and lowering them toward the ground": both arms to 170 to 180 overhead, both legs to `hip.flex` 5 to 15 with knees ≤ 10, hands and heels tapping the floor together, then return. Much harder; for a trained lifter the full range is plausible, but expect the legs to stop 10 to 15° higher than the single-leg version (unsourced).

**Engine notes.** `planted`, contacts `sacrum`, `upperBack`, `occiput`, plus hands at the bottom taps (`palmContact`, light) and heels (`heel`, light). Waypoints for the alternating ones: W0 start → W1 right arm + left leg down (2.0 s, hold 0.2) → W0 (1.5 s) → W2 left arm + right leg down (2.0 s, hold 0.2) → W0 (1.5 s), `loopMode: "cycle"`. Marching: same with legs only. Two-and-two: two-key with the hypertrophy tempo (lower 2.0 s, raise 1.5 s). Arm loads are just limb weight. `steady` on the lumbar and thoracic joints and the pelvis (`root.pitch` within 2°).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Spine still | `lumbar.flex` within ±3° of its start value every frame; flat versions ≥ +3, neutral ≤ −3 | Catalog: "All the movement should occur from your right shoulder, left hip, and left knee as your spine remains motionless" |
| Tabletop start | hip 85 to 95, knee 85 to 95, arms within 10° of vertical | Catalog |
| Full range | moving leg `hip.flex` ≤ 15 with `knee.flex` ≤ 10; moving arm `shoulder.elev` ≥ 160 | Catalog: "finish with your arm and leg parallel to the ground ... gently tap the ground with your hand and heel" |
| Synchronised | arm and leg reach their ends within 0.2 s of each other | Catalog: "move your arm and leg at the same rate" |
| Other limbs still | the non-moving arm and leg change ≤ 5° | Catalog: "Keep your left arm and right leg completely stationary" |
| Slow | lowering ≥ 1.5 s | Catalog: "Move slowly and deliberately" |
| Elbows straight | moving arm `elbow.flex` ≤ 10 | Catalog |

**Muscles.** Catalog: abs primary, obliques and hip flexors secondary. Measured: Souza et al. (2001) found abdominal activity rises with each harder dying-bug progression (more limbs moving, longer levers), so the two-arms two-legs versions should read hardest; no study separates the flat and neutral-spine versions. Expected: abs and obliques clearly work, hip flexors high on the lowering leg (the leg moment is ≈ 40 N·m per straight leg at 10° off the floor). Hip flexors may read as the leader; note rather than tune.

**Clipping and realism risks.** The overhead arm and the head (hand passes beside the head, not over the face: plane 90 with a slight abduction, shoulder plane 80 to 90 so the hand lands 0.10 to 0.15 m outside the head). The marching hand on the belly sinks into it (`keepApart` 1 cm). Heels tapping must not penetrate the floor. The two straight legs in two-and-two must not cross.

**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| dead-bug | Contralateral arm and leg; flat lumbar | 0 kg, total | waypoints (lower 2.0 s, raise 1.5 s) | alternating sides | Catalog primary abs; hip flexors likely lead in measurement |
| neutral-dead-bug | As dead-bug, lumbar −10..−5 | 0 kg, total | same | alternating | none |
| marching-dead-bug | Legs only; one hand on belly, one by the low back; flat lumbar | 0 kg, total | same | alternating legs | Catalog bodyweight fraction 0.176 vs 0.229 for dead-bug (informational) |
| marching-neutral-dead-bug | As marching, lumbar −10..−5 | 0 kg, total | same | alternating | Catalog puts one hand under the lower back; depicted beside it to avoid a body–hand–floor sandwich |
| two-arms-two-legs-dead-bug | Both arms and both legs together; flat lumbar | 0 kg, total | default two-key | no | Full range likely too hard to show cleanly; legs stop ≈ 15° above the floor (unsourced) |
| two-arms-two-legs-neutral-dead-bug | As above, lumbar −10..−5 | 0 kg, total | default | no | Same |

### Family: Windshield wiper (1 exercise; nearest: none)

**Movement.** Supine, arms in a "T" (`shoulder.elev` 85 to 95, plane 0, palms down pressing), legs together, lifted "until your thighs are approximately vertical" (`hip.flex` 80 to 90, knees as straight as hamstrings allow: 0 to 15), lumbar flat (`lumbar.flex` +5). The legs rotate as a unit to one side: the pelvis rolls with them (`root.roll` from 0 to ±40..±50), lumbar and thoracic twist the rest (`lumbar.twist` ±8..10, `thoracic.twist` ∓ to keep the chest flat on the floor: the thorax counter-rotates ≈ ±30..35 relative to the pelvis). The legs end "at least 45 degrees beyond vertical" (use 55 to 60° for a trained lifter, so the feet are ≈ 0.45 m above the floor to the side), upper back and both shoulders on the floor, then sweep through vertical to the other side.
**Engine notes.** `planted`: `upperBack`, both palms (they press; mark them carrying), `sacrum` fading toward the hip's side contact as it rolls (gap 4: `hipOuter` anchor would be the real contact at full roll; `sacrum` alone at 45° is acceptable since the pelvis is rolling, not resting). The engine's `root` is the pelvis, so rolling the pelvis rolls the whole chain; the thorax must counter-twist by roughly the same amount to keep the chest on the floor: thoracic.twist (±35) plus lumbar.twist (±10) gives at most 45°, which matches the target pelvis roll. At ±50 the chest lifts ≈ 5°; accept it. Waypoints: W0 centre (0.6 s) → W1 left (hold 0.1) → W0 → W2 right, `loopMode: "cycle"`, ≈ 1.2 to 1.5 s per side; lowering controlled.
**Form points.**

| Point | Form | Source |
|---|---|---|
| Legs together and straight | ankle separation ≤ 5 cm; `knee.flex` ≤ 20 | Catalog |
| Range | legs ≥ 45° from vertical at each side | Catalog: "at least 45 degrees beyond vertical" |
| Upper back down | `upperBack` and both shoulders ≤ 2 cm off the floor every frame; chest roll ≤ 10° | Catalog: "while keeping your upper back on the ground" |
| Hands pressed | palms on the floor every frame | Catalog |
| Controlled | angular speed of the legs ≤ 90°/s on the way down | Catalog: "rather than letting them drop down abruptly" |
| Hips flexed | `hip.flex` 75 to 95 throughout | Catalog |

**Muscles.** Catalog: obliques primary, abs secondary. No EMG study found. Expected: obliques lead (they hold the rotating leg moment), abs and hip flexors stabilise.
**Clipping and realism risks.** Feet near the floor at the side; the lower arm under the legs on each side (legs pass ≥ 0.15 m above the hand at 60°, fine at 45 to 60, clips if pushed toward 80); the pelvis sinking into the floor as it rolls (watch the iliac crest).
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| windshield-wiper | Base | 0 kg, total | ≈ 1.3 s per side, cycle | alternating sides | The catalog's support is the floor; a hanging windshield wiper is a different exercise (not in this group) |

### Family: Russian twist (2 exercises; nearest: none)

**Movement.** Seated on the buttocks, knees ≈ 90° ("bent by approximately 90 degrees"), feet together and "slightly off the ground" (3 to 10 cm), trunk "moderately" reclined: 35 to 50° back from vertical (unsourced; the catalog gives no number). With the pelvis rolled back so its posterior tilt shares the recline: `root.pitch` ≈ −40..−55, `hip.flex` 80 to 95 (thigh 40 to 50° above the floor), `lumbar.flex` +10..+20 (mild rounding), `thoracic.flex` +5..+15, neck neutral. Hands together in front of the chest, elbows bent (100 to 120°), upper arms by the sides. Rotation: chest turns to each side "through your trunk's available range", "This should result in your elbow ... moving behind your torso": `thoracic.twist` ±30..35 plus `lumbar.twist` ±8..10 (≈ ±40 to 45 total); legs still ("avoid letting your legs swing to the side"). Arms move with the chest, not on their own.
**Weighted:** the same with a weight held in front of the chest in both hands (photos: a small plate pinched at the rim). Buildable as a medicine ball between the palms (`prop-medicine-ball`, r 0.144) or a dumbbell held by both hands round its upper head; plate needs gap 1.
**Engine notes.** `planted`: `pelvisBottom` and `sacrum` (the sitting bones and the back of the pelvis) carry everything; feet off. Balance: the reclined trunk and the raised legs balance about the sitting bones, as the V-up. Waypoints W0 centre → W1 left → W0 → W2 right, `loopMode: "cycle"`, ≈ 1.2 to 1.5 s per side ("rotate fluidly ... rather than pausing" at centre: no hold at W0). Weighted: loads at `grip_L`/`grip_R`, shares 0.5.
**Form points.**

| Point | Form | Source |
|---|---|---|
| Feet up | heels 3 to 10 cm above the floor every frame | Catalog: "Keep your feet off the ground" |
| Trunk reclined | trunk 30 to 55° from vertical every frame | Catalog: "Moderately lean your torso back" (number unsourced) |
| Chest rotates | `thoracic.twist` + `lumbar.twist` ≥ 35 to each side | Catalog: the laser-beam cue |
| Arms ride with the chest | elbow and shoulder angles constant within 10°; hand stays centred on the sternum line within 0.10 m | Catalog: "focusing on your hands can prompt you to move your arms through shoulder motion" |
| Legs still | knee position change ≤ 5 cm sideways | Catalog |
| Neck neutral | `neck.flex` −5..+15 | Catalog |

**Muscles.** Catalog: obliques primary, abs secondary (joint actions also hip flexion). Measured: no EMG study of the seated twist was found, and the ACE ranking did not test it. Expected: obliques lead, abs and hip flexors clearly work (they hold the V-sit).
**Clipping and realism risks.** Elbow and thigh on the twist side (elbow passes behind the trunk line above the thigh; ≥ 3 cm); hands or weight and the thighs (weight stays ≥ 0.10 m above the thighs); pelvis sinking into the floor as it carries the whole body.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| bodyweight-russian-twist | Hands together in front of the chest | 0 kg, total | ≈ 1.3 s per side, cycle | alternating | Recline angle unsourced |
| weighted-russian-twist | Weight held in front of the chest | 5 kg (medicine ball or small plate), total | ≈ 1.5 s per side | alternating | Photos show a plate held at the rim (gap 1); use a medicine ball until plates get handles |

### Family: Front planks, static (5 exercises; nearest: `push-up.ts` for the prone contacts and the tall-plank hint)

**Movement.** Prone, body straight "from your legs through your hips to your torso", feet hip-width (ankle centres 0.18 to 0.22 m), "the bottom of its toes onto the ground": `toes.ext` 50 to 70, `ankle.dorsi` 0..+10. Hips neither sagging nor piked: `hip.flex` −5..+5, `lumbar.flex` 0..+5 (flat; the catalog's "flat back"), `thoracic.flex` 0..+5, neck neutral (`neck.flex` +5..+15 so the face looks at the floor slightly ahead), shoulder blades spread, not pinched (`clavicle.prot` +5..+15; "Do not allow your chest to sag ... shoulder blades being pinched back together").
- **Forearm plank:** forearms on the floor, upper arms vertical ("approximately perpendicular to the ground"), elbows under the shoulders at x ±0.19 (shoulder width). With the forearm on the floor the shoulder sits ≈ 0.37 m high (elbow depth ≈ 0.04 + upper arm 0.33). The body line from shoulder (0.37 m) to the toe pivot (≈ 0.06 m) over ≈ 1.45 m is ≈ 11 to 13° nose-up: `root.pitch` ≈ 77 to 80. `shoulder.elev` 75 to 85 (the upper arm vertical while the trunk is tilted 11°), plane 90, `elbow.flex` 85 to 95, forearms pointing forward and parallel (or hands touching, a common variant), palms down or in (`forearm.pron` 0 to 90).
- **Long lever plank:** as the forearm plank with the elbows moved forward "under your eyes": elbows 0.15 to 0.20 m ahead of the shoulders, upper arms angled forward and down: `shoulder.elev` 105 to 115, `elbow.flex` 70 to 80. Shoulders drop ≈ 2 to 3 cm (body ≈ 10 to 12°).
- **Tall plank:** on the palms, elbows straight (`elbow.flex` 0..5), hands under the shoulders (x ±0.19 to ±0.22, palm centres 0 to 5 cm ahead of the shoulder line). Shoulders ≈ 0.62 m high (arm length to the palm ≈ 0.62), body ≈ 22 to 24° nose-up: `root.pitch` ≈ 66 to 70 (the push-up's tall hint uses 72 with its foot placement; reuse it). `shoulder.elev` ≈ 66 to 72, `wrist.flex` −70 (extension at the engine limit; the push-up uses −78, check). Fingers forward.
- **Stability ball plank:** elbows on top of the ball "about shoulder width apart" (x ±0.19), forearms on the ball. The contact point at elbow-width on a 0.325 m sphere sits at y ≈ 0.325 + sqrt(0.325² − 0.19²) ≈ 0.59 m; shoulders ≈ 0.92 to 0.97 m. Body ≈ 35 to 40° nose-up: `root.pitch` ≈ 50 to 55, `shoulder.elev` 85 to 95 (upper arms vertical relative to the room ≈ trunk angle + 50), `elbow.flex` 85 to 95, feet hip-width on the toes ("soles facing backward").
- **Weighted forearm plank:** the forearm plank with a plate on the "middle and upper back". 20 kg plate (r 0.225) lying flat between the shoulder blades, centred on `upperBack` and a little below. The partner who places it is not shown.

**Engine notes.** `planted` with `palmContact`/forearm contacts and `footContact(..., "toe")` both sides (`plantBothToes` as `push-up.ts`). Forearm contacts: `elbowTip` is the olecranon (wrong: the contact is the forearm's flexor side below the elbow) and `forearmMid`; use `forearmMid` plus a proximal forearm anchor (gap 4, `forearmProx`), or `forearmMid` plus `palmContact` heel for the hand end. Ball plank: contacts on the ball with radial normals at the contact point (the ball is static: `stabilityBallProp` at (0, 0.325, z)), feet on the floor. Weighted: a static plate prop resting on the back, `loads: [{ anchor: "upperBack", share: 1, rest: true }]` as the push-up's backpack load, plate following the thorax (mount on the thorax with a fixed offset). All five are `isometric: true`; give the hold 4 s and a stillness check.
**Form points.**

| Point | Form | Source |
|---|---|---|
| Straight line | shoulder, hip and ankle within 4 cm of one line every frame; `hip.flex` −5..+5 | Catalog: "draw a straight line from your legs through your hips to your torso" |
| No sag | `lumbar.flex` ≥ −3 (no arch) | Catalog: "rather than letting them sag" |
| No pike | hip ≤ 4 cm above the shoulder–ankle line | Catalog: "not excessively hiked" |
| Shoulder blades spread | `clavicle.prot` ≥ +5 | Catalog: "Do not allow your chest to sag" |
| Elbows under shoulders | forearm plank: elbow within 5 cm horizontally of the shoulder; long lever: 12 to 22 cm ahead | Catalog |
| Hands under shoulders | tall plank: palm centre within 6 cm of the shoulder's vertical | Catalog (push-up setup) |
| Feet | hip-width (0.15 to 0.30 m), on the toe-break | Catalog |
| Ball: elbows width | elbows 0.30 to 0.45 m apart on the ball top | Catalog: "about shoulder width apart" |
| Weighted: plate on the back | plate centre within 0.10 m of `upperBack`, plate tilt ≤ 15° from the back's plane | Catalog |

**Muscles.** Catalog: abs primary; obliques and serratus secondary. Measured: the prone bridge (forearm plank) activates rectus abdominis and external oblique moderately (Ekstrom 2007; Escamilla 2010 found the standard plank modest next to the rollouts), with low back extensors quiet. Schoenfeld et al. (2014, the long-lever plank study) found the long-lever plank (elbows forward, glutes squeezed) produced far higher rectus abdominis, external oblique and internal oblique activity than the standard forearm plank. A ball under the forearms is widely reported to raise rectus abdominis and external oblique activity over the floor plank; no study was fetched for this dossier, so treat it as unsourced (Escamilla 2010 covers ball roll-outs and pikes, not the ball plank). Expected: abs lead, obliques clearly, serratus moderate in the tall plank, quads and glutes isometric.
**Clipping and realism risks.** Forearms and the floor (forearm thickness ≈ 6 to 8 cm; contacts must not sink); wrist extension at the engine limit in the tall plank (−70 caps it: either accept 70° wrist extension with the hand 1 to 2 cm behind the shoulder line, or let fingers turn out 10 to 15°); the plate on the back sliding through the scapulae; the ball under the forearms (forearms rest on the sphere, not inside it: radial contact with 1 to 2 cm compression).
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| forearm-plank | Base | 0 kg, total | isometric | no | none |
| long-lever-plank | Elbows 0.15–0.20 m ahead of the shoulders | 0 kg, total | isometric | no | Schoenfeld's RKC version also pulls the elbows toward the feet isometrically; not visible, skip |
| tall-plank | On the palms, elbows straight | 0 kg, total | isometric | no | Wrist extension limit |
| weighted-forearm-plank | 20 kg plate on the mid/upper back | 20 kg plate, total | isometric | no | Partner placement not shown; plate rests on the back (no grasp) |
| stability-ball-plank | Forearms on the ball, body ≈ 38° | 0 kg, total | isometric | no | Catalog props [] and support "None", but the text needs a ball: use `prop-stability-ball` |

### Family: Plank limb lifts and mountain climbers (6 exercises; nearest: `push-up.ts` tall-plank pose)

**Movement.** Base: the forearm plank (leg lift) or the tall plank (the other five) above.
- **Forearm plank with leg lift / tall plank with alternating leg lifts:** one straight leg lifts "slightly up off the ground": toes 8 to 15 cm up (hip extension of the lifted leg to `hip.flex` −5..−10 from the plank's ≈ 0), held ≈ 2 s ("hold it in that position briefly (such as for approximately two seconds)"), lowered, then the other leg. Pelvis level: no roll or rotation (`root.roll` within 3°, `root.yaw` within 3°). Stance widens a little for balance (feet 0.25 to 0.30 m).
- **Tall plank bird dog:** "Positioning your feet outside hip width" (0.30 to 0.40 m); the right leg and left arm lift "slightly" off the ground: leg as above; arm forward to ≈ horizontal (`shoulder.elev` 150 to 170 relative to the trunk, elbow straight, hand 5 to 15 cm off the floor ahead of the shoulder). Hold 2 s, lower slowly, other side.
- **Tall plank with shoulder taps:** one hand lifts and taps the front of the opposite shoulder ("tap the front of your opposite shoulder by bending your elbow"): `shoulder.elev` ≈ 40 to 60, plane 140 to 160 (across the chest), `elbow.flex` 120 to 140, fingertips at the other side's `frontRack` (front of the shoulder). Trunk stays still (the "mug of water" test: thorax roll ≤ 5°). Feet widen to 0.30 to 0.40 m (unsourced but standard).
- **Marching mountain climber:** from the tall plank, one knee marches "forward and up toward your chest": `hip.flex` 90 to 110, `knee.flex` 100 to 120, foot off the floor beneath the hips (5 to 15 cm up), the other leg straight and on its toes; return to the plank, "Wait to begin marching forward your opposite side's knee until your other side's foot has returned to the ground". Hips stay at plank height (no pike: pelvis rises ≤ 5 cm; `lumbar.flex` may rise +5..+10 as the knee comes in).
- **Running mountain climber:** the same knee drive, but legs switch at once and explosively, with a brief flight phase as both feet are briefly off the floor; shoulders "stacked over your wrists". See "Not feasible".
**Engine notes.** `planted`; a lifted foot's contact lifts off and stops carrying (the engine supports this). Leg lifts and the bird dog: `waypoints` W0 plank → W1 right up (0.8 s, hold 2.0) → W0 (1.0 s) → W2 left up (hold 2.0) → W0, `loopMode: "cycle"`. Shoulder taps: W0 → W1 right hand on left shoulder (0.5 s, hold 0.2) → W0 (0.5 s) → W2 left hand → W0. Marching climber: W0 → W1 right knee in (0.7 s, hold 0.1) → W0 (0.7 s) → W2 left knee → W0. The pelvis must shift weight onto the three remaining contacts; the solver's contact balance will roll the pelvis toward the lifted side's opposite unless the stance widens: widen the stance per the catalog.
**Form points.**

| Point | Form | Source |
|---|---|---|
| Rigid trunk | pelvis roll and yaw ≤ 5° and pelvis height change ≤ 4 cm across the cycle | Catalog: "maintain the same rigid trunk position"; "a mug of water ... without the object falling off" |
| Leg lift height | lifted toes 5 to 20 cm off the floor, knee straight (≤ 8) | Catalog: "slightly up" |
| Lift hold | ≥ 1.5 s at W1/W2 | Catalog: "approximately two seconds" |
| Bird dog: arm reach | arm within 20° of horizontal, elbow ≤ 10 | Catalog |
| Tap target | fingertips within 5 cm of the opposite `frontRack` | Catalog |
| Climber knee | `hip.flex` ≥ 80 at W1, foot clears the floor ≥ 3 cm | Catalog: "toward your chest" |
| No pike | pelvis rise ≤ 5 cm | Catalog |
| Shoulders over wrists | shoulder within 6 cm horizontally of the hands | Catalog (running climber) |

**Muscles.** Catalog: forearm plank with leg lift, shoulder taps, mountain climbers: abs primary (obliques, serratus or hip flexors secondary); tall plank with alternating leg lifts and tall plank bird dog: glutes primary, lower back, obliques, upper back secondary. Measured: Boren et al. (2011) measured gluteus maximus at 106% MVIC in the front plank with hip extension, among the highest of 18 exercises; Ekstrom 2007 tested the prone bridge with hip extension as well (values not encoded here: verify before use). Expected: glutes lead on the leg lifts; obliques and abs clearly work in the shoulder taps (antirotation); hip flexors and abs in the climbers.
**Clipping and realism risks.** Marching knee and the elbow or chest (knee passes between the arms, ≥ 5 cm from the elbow); marching foot dragging through the floor; the tapping hand through the chest (fingertips land on the deltoid's front, not inside); bird dog's lifted hand and the floor ahead.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| forearm-plank-with-leg-lift | Forearm plank, alternating straight-leg lift, 2 s hold | 0 kg, total | waypoints, 2 s hold | alternating legs | Catalog primary abs; Boren suggests glutes lead with hip extension |
| tall-plank-with-alternating-leg-lifts | Tall plank, alternating leg lift, brief hold | 0 kg, total | waypoints, 1 s hold | alternating | Catalog primary glutes (inconsistent with the forearm version's abs) |
| tall-plank-bird-dog | Tall plank, contralateral arm + leg, 2 s hold, wide feet | 0 kg, total | waypoints, 2 s hold | alternating | Catalog primary glutes |
| tall-plank-with-shoulder-taps | Alternating hand taps to the opposite shoulder, wide feet | 0 kg, total | 0.5 s up, 0.2 s tap, 0.5 s down | alternating hands | none |
| marching-mountain-climber | Alternating knee march, one foot down at all times | 0 kg, total | 0.7 s each way | alternating legs | none |
| running-mountain-climber | Explosive switch, brief flight | 0 kg, total | ≈ 0.4–0.5 s per switch | alternating | Ballistic; see Not feasible |

### Family: Rollouts and plank perturbations (7 exercises; nearest: none; the front-plank poses above)

**Movement.** Three sub-builds share one idea: hold the trunk rigid while the arms reach overhead and lengthen the lever.
- **Ab wheel rollout (kneeling):** knees hip-width, hips "stacked vertically above your knees" (thighs vertical), wheel "directly under your shoulders" with straight elbows, overhand grip on the handles (`forearm.pron` ≈ 90, palms back). Start: axle at 0.09 m, hands at ≈ 0.11 m (handle centre on the axle), shoulders ≈ 0.78 m, trunk ≈ 34° forward of vertical; `root.pitch` ≈ +10..+20 (pelvis nearly upright with the abs' posterior tilt, "Scoop your hip bones toward your ribs"), `hip.flex` 10 to 25, `knee.flex` ≈ 90, `lumbar.flex` +10..+15 (flat-to-slightly-rounded, held), `thoracic.flex` +10..+20, `shoulder.elev` 50 to 70 (arms vertical in the room). End (trained lifter, "as far forward as you can while maintaining a flat lower back"): hips extend forward with the arms "in unison" until thighs, hips and lower back are nearly in line: `hip.flex` 10 to 25, `root.pitch` ≈ +70..+80, shoulders ≈ 0.25 to 0.30 m above the floor, arms overhead: `shoulder.elev` 150 to 170, wheel travel ≈ 0.9 m from the start (moderate) to ≈ 1.17 m (full, arms beside the head). Return: arms "down and back", hips finish "vertically above your knees", not rocked back behind them.
- **Extended-hip ab wheel rollout:** first "lower your hips forward until you can draw a straight line from your thighs through your hips to your lower back" (the setup moves the wheel moderately), then only the arms sweep: `hip.flex` 0..10 fixed, the trunk-thigh line pivots about the knees. Start: body line from knees ≈ 52° from horizontal (derived), end as the full rollout above. Return by arms only, hips stay extended.
- **Ab wheel plank rollout:** from a tall plank on the ab wheel (feet on toes, hips extended, arms vertical: body ≈ 24 to 30° incline because the grip is at 0.11 m, not 0), sweep the arms forward through shoulder motion only: wheel travel 0.25 to 0.35 m for a trained lifter ("aiming to move the ab wheel a couple" of inches for beginners; catalog text truncated), `shoulder.elev` from ≈ 70 to ≈ 100 to 110; the body lowers ≈ 8 to 12 cm.
- **Stability ball rollout (kneeling):** tall kneeling (thighs and trunk upright, "straight line from your shoulders through your hips to your knees"), palms on the ball "as far in front of you while keeping your torso fully upright" with straight elbows: hands on the ball's near-top at ≈ 0.55 to 0.60 m high, arms ≈ 50 to 55° forward of vertical (`shoulder.elev` 50 to 55). Lean "torso and thighs forward as one unit", pivoting at the knees, as the ball rolls under the forearms toward the elbows: end when the body line is ≈ 35 to 45° above horizontal and the arms ≈ 130 to 150° (`shoulder.elev`), forearms on the ball top; ("you can finish rolling out when your head is almost contacting the ball"). `hip.flex` 0..5 throughout.
- **Stability ball plank rollout:** from the stability-ball plank (elbows on the ball, toes on the floor), "Drive your elbows forward to push the ball forward": elbows travel 0.15 to 0.25 m forward (`shoulder.elev` 85 to 95 → 115 to 130), the ball rolls ≈ the same distance, body lowers a few centimetres; return.
- **Body saw:** forearm plank; "Press through your feet to rock your body ... forward as you move at your ankles like ... a calf raise": the body slides forward over the forearms, ankles plantarflex (`ankle.dorsi` from ≈ 0 to ≈ −20..−30, toe pivots), elbows "bend further" (`shoulder.elev` from ≈ 80 to ≈ 55 to 65, shoulders 8 to 15 cm ahead of the elbows), then rock back. The catalog's direction (forward over the forearms) differs from the common slider version (feet on sliders, body saws backward to put the shoulders behind the elbows); follow the catalog.
- **Stir the pot:** stability-ball plank, then the elbows trace "a small circular motion on the ball": elbow-centre circle radius 5 to 10 cm in the plane of the ball top (unsourced; McGill describes it as stirring a pot, the amplitude is chosen by the lifter), the ball rolling with it, the body still.

**Engine notes.** Rolling contacts are missing (Engine gap 6): the wheel and the ball must translate with the hands, so in each frame place the prop from the hands (ab wheel: axle = midpoint of `grip_L/R` with the handle-to-axle offset, wheel bottom on the floor) and treat the hands as `hold` grasps on the handles; for the ball, place the ball centre 0.325 m above the floor under the contact point. That is depiction, not physics: the solver's friction at the wheel contact will report a horizontal force the wheel cannot carry. Recommended: mark the hand contacts `allowSlide` along z, or accept the contact-force warning. Kneeling builds use `kneeFront` contacts (the knees and shins on the floor) plus `toesTop` or the instep for plantar-flexed feet; plank builds use `footContact(..., "toe")`. The ab wheel prop's handles are a bar (`support.bars: [["grip_L","grip_R"]]`). All are two-key except stir the pot (`waypoints` around a circle: W0 front, W1 left, W2 back, W3 right, `loopMode: "cycle"`, ≈ 0.6 s per quarter, ≈ 2.4 s per circle), and the rollouts and body saw use a slower outward phase (lift = outward 2.0 to 2.5 s, return 1.5 to 2.0 s; the "lowering" here is the rollout).
**Form points.**

| Point | Form | Source |
|---|---|---|
| Flat lower back | `lumbar.flex` ≥ 0 at every frame, with ≤ 5° change across the rep | Catalog: "Only move the ab wheel as far forward as you can while maintaining a flat lower back position" |
| Elbows straight | `elbow.flex` ≤ 10 (wheel and ball rollouts) | Catalog: "Keep your elbows fully straightened" |
| Hips and arms in unison | ab wheel rollout: hip extension and shoulder flexion both progress through the outward phase (neither finishes before 60% of it) | Catalog |
| Start and finish stacked | kneeling wheel rollout: hips within 6 cm horizontally of the knees at the start; arms within 10° of vertical | Catalog |
| No hip motion | extended-hip and plank rollouts, body saw, stir the pot: `hip.flex` change ≤ 5° | Catalog |
| Body line | ball rollout: knee–hip–shoulder within 4 cm of a line every frame | Catalog |
| Reach | ab wheel: `shoulder.elev` ≥ 140 at the end (trained lifter); ball rollout ≥ 120 | Escamilla 2010 (rollout ranges) |
| Stir the pot circle | elbow midpoint traces a closed loop of 4 to 12 cm radius; trunk still | Catalog: "small circular motion" |
| Body saw | shoulders travel ≥ 6 cm ahead of the elbows; feet stay on the toe pivot | Catalog |

**Muscles.** Catalog: abs primary; lats and obliques secondary for the rollouts, obliques and serratus for body saw and stir the pot. Measured: Escamilla et al. (2010) found the ball roll-out and pike led upper and lower rectus abdominis, both obliques and latissimus dorsi, with lumbar paraspinals under 10% MVIC; Escamilla 2006 ranked the ab-wheel-type roll-out among the top for rectus abdominis and obliques; Hildenbrand & Noble (2004) describe the roll-out phase as shoulder flexion and hip extension against body weight with the lumbar spine resisting extension. The 2018 plank-variation study (Sources) measured stir-the-pot at > 61% MVIC for rectus abdominis and both obliques and 41 to 60% for serratus anterior. Expected: abs lead, obliques and lats clearly work, hip flexors quiet in the extended-hip and plank versions.
**Clipping and realism risks.** The wheel and the knees at the start (the wheel sits 0.3 to 0.4 m ahead of the knees, not under them); handles and fingers (the grasp wraps a 32 mm handle); the face and the floor at the full rollout (nose ≥ 0.15 m up); the ball and the head at the end of the ball rollout ("head almost contacting the ball": keep ≥ 3 cm); forearms on the ball not sinking (≤ 2 cm). The wheel must not penetrate the floor as the hands move.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| ab-wheel-rollout | Kneeling, hips and arms move together | 0 kg, total | out 2.5 s, back 1.5 s | no | Rolling contact (gap 6) |
| ab-wheel-plank-rollout | Tall plank on the wheel, arms only, 0.25–0.35 m travel | 0 kg, total | out 2.0 s, back 1.5 s | no | Same |
| extended-hip-ab-wheel-rollout | Kneeling with hips already extended, arms only | 0 kg, total | out 2.5 s, back 1.5 s | no | Same |
| stability-ball-rollout | Tall kneeling, body pivots at the knees, palms → forearms on the ball | 0 kg, total | out 2.5 s, back 1.5 s | no | Ball rolls (gap 6) |
| stability-ball-plank-rollout | Ball plank, elbows drive forward 0.15–0.25 m | 0 kg, total | out 2.0 s, back 1.5 s | no | Same |
| body-saw | Forearm plank, rock forward at the ankles | 0 kg, total | 1.5 s each way | no | Catalog rocks forward; the common slider body saw goes backward |
| stir-the-pot | Ball plank, elbows circle 5–10 cm | 0 kg, total | ≈ 2.4 s per circle, cycle | no (catalog says asymmetrical; the circle direction alternates per set) | Circle radius unsourced |

### Family: Serratus protraction (4 exercises; nearest: `push-up.ts`)

**Movement.** The scapulae alone move: retracted → maximally protracted, elbows straight (or forearms on the floor), trunk rigid. In the engine that is `clavicle.prot` from ≈ −15..−20 (retracted, "allowing your blades to move fully back together") to ≈ +20..+25 (limit 25, "spreading your shoulder blades apart as far as you can"), with the thorax rising and falling 3 to 6 cm (derived from a 35 to 45° clavicle swing and a ≈ 0.15 m clavicle-to-acromion lever; thoracic.flex rises +5..+10 at full protraction: "prompting your upper back to round mildly"). Everything else still.
- **Tall plank scapular protraction:** tall plank, hands "mildly outside shoulder width" (palm centres x ±0.22 to ±0.25), fingers spread, feet hip-width.
- **Forearm plank scapular protraction:** forearm plank ("keeping your elbows and forearms on the ground"); the chest rises 3 to 5 cm.
- **Incline tall plank scapular protraction:** hands on an elevated flat surface: the catalog suggests a flat bench (≈ 0.46 m; ours is 0.445) or an aerobic step on risers. "the base of your palms on the corner", hands mildly outside shoulder width, arms ≈ 90° to the trunk. With the hands on the bench's top edge at 0.445 m and the arms perpendicular to the trunk, the body incline θ satisfies sin θ = (0.445 + 0.62·cos θ − 0.05) / 1.45, giving θ ≈ 38° (shoulders ≈ 0.93 m): `root.pitch` ≈ 52, `shoulder.elev` ≈ 90.
- **Push-up plus:** a full push-up (chest to the floor, elbows 30 to 60° from the trunk at the bottom, "proud chest" with the scapulae retracted at the bottom), then at the top "continue pushing the ground away" into full protraction, then back to neutral before the next descent. Waypoints: W0 top neutral (`clavicle.prot` ≈ 0) → W1 bottom (chest touch, `clavicle.prot` −15..−20, elbows ≈ 90 to 100°) → W0 → W2 top protracted (`clavicle.prot` +20..+25, thoracic +5..+10) → W0. The catalog's push-up depth and elbow flare match `push-up.ts`; reuse its contacts, hand width and tall hint.
**Engine notes.** `planted` with `palmContact` (or forearm contacts) and toes, as `push-up.ts`. Incline: hands on the `adjustable-bench` top at its seat end (flat, 0.445 m), palms' heels on the near edge; the bench is built today, so it is feasible (the catalog's support is "None", conflict noted). Two-key with the hypertrophy tempo (protract 1.0 to 1.5 s, return 1.5 to 2.0 s) for the three plank versions; push-up plus waypoints as above. `steady` on hips, knees, lumbar. The engine's `clavicle.prot` range (−28..+25) is wide enough.
**Form points.**

| Point | Form | Source |
|---|---|---|
| Full protraction | `clavicle.prot` ≥ +15 at the end | Catalog: "as far as you can"; Ludewig 2004 (push-up plus raises scapular upward rotation and protraction) |
| Full retraction | `clavicle.prot` ≤ −10 at the start | Catalog: "allow your blades to move fully back together" |
| Elbows straight | `elbow.flex` ≤ 8 (tall, incline, plus at the top) | Catalog |
| Rigid trunk | hip within 4 cm of the shoulder–ankle line; `lumbar.flex` ≥ −3 every frame | Catalog |
| Hands wide | palm centres 0.40 to 0.55 m apart | Catalog: "mildly outside shoulder width" |
| Push-up depth | push-up plus: chest within 3 cm of the floor at W1; upper arm 30 to 60° from the trunk | Catalog |

**Muscles.** Catalog: serratus primary (the catalog's Pectoralis Minor and Serratus Anterior), abs secondary; push-up plus: serratus primary (lists "Psoas Minor": an error for Pectoralis Minor), triceps, chest and front delts secondary. Measured: the standard push-up plus drives serratus anterior to ≈ 123% MVIC with a trapezius-to-serratus ratio under 0.2 in the plus phase; knee, elbow and wall versions are lower (Ludewig et al. 2004). The forearm-plank and incline versions should therefore read lower than the tall-plank version. Hildenbrand & Noble (2004): the push-up plus and its variants are among the best serratus exercises. Expected: serratus leads, pec minor clearly works, abs isometric; in the push-up plus, chest and triceps dominate the push-up phase.
**Clipping and realism risks.** Scapula and rib-cage deformation (the skinned figure's scapulae can tear through the thorax at full protraction or retraction; test both ends); chest and floor at the bottom of the push-up plus; hands on the bench edge (heels of the palms on the edge, fingers over the top, not through it).
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| tall-plank-scapular-protraction | Tall plank, wide hands | 0 kg, total | protract 1.2 s, return 1.8 s | no | none |
| forearm-plank-scapular-protraction | Forearm plank | 0 kg, total | same | no | none |
| incline-tall-plank-scapular-protraction | Hands on the flat bench (0.445 m) | 0 kg, total | same | no | Catalog support "None" but needs a bench or box: use the `adjustable-bench`, flat |
| push-up-plus | Full push-up then protraction at the top | 0 kg, total | waypoints: down 2.0 s, up 1.5 s, plus 0.8 s, back 0.6 s | no | Catalog muscle list "Psoas Minor" should be Pectoralis Minor |

### Family: Bird dogs (3 exercises; nearest: none)

**Movement.** Quadruped ("on your palms, knees, and toes"): hands under the shoulders, knees under the hips, toes tucked (`toes.ext` 50 to 70). Derived pose: shoulders ≈ 0.62 m, hips ≈ 0.50 m (thigh 0.435 + knee depth), so the trunk tilts ≈ 14° nose-up: `root.pitch` ≈ 76, `hip.flex` ≈ 76 to 80 (thighs vertical), `knee.flex` ≈ 90 (the shin on the floor), `shoulder.elev` ≈ 76 (arms vertical), elbows straight, `lumbar.flex` 0..+5 (neutral), neck neutral (face to the floor).
- **Bird dog:** "simultaneously sweep your right leg backward and your left arm forward ... lifting these two limbs slightly off the ground as you straighten your right knee and left elbow": leg to `hip.flex` −5..−15 with `knee.flex` 0..5 (foot at about hip height or "slightly off the ground": the catalog's "slightly" means 5 to 20 cm, but a classic bird dog goes to horizontal; use the leg at horizontal ±10°, which keeps the toes ≥ 5 cm up), arm to `shoulder.elev` 155 to 170 (horizontal), elbow 0..5, the fist "squeezed". Hold ≈ 2 s, return slowly to the knee and hand on the floor, then the other diagonal.
- **Arm-lift regression:** only one arm sweeps forward to horizontal (with a fist), holds 2 s, returns; the other arm then.
- **Leg-lift regression:** only one leg sweeps back to horizontal, holds 2 s, returns.
**Engine notes.** `planted`: both palms, both knees (`kneeFront`), both toes. Lifting a limb lifts off its contact; the remaining three carry. Waypoints: W0 quadruped → W1 right side lifted (1.0 s, hold 2.0) → W0 (1.2 s) → W2 left side (hold 2.0) → W0, `loopMode: "cycle"`. The pelvis must stay level: with a leg lifted, the solve tends to roll the pelvis toward the lifted side; the form check below catches it. Shoulder of the supporting arm shifts ≈ 2 to 4 cm medially (weight shift) in real lifters; allow it.
**Form points.**

| Point | Form | Source |
|---|---|---|
| Spine still | `lumbar.flex` change ≤ 5°, no arch (≥ −5) | Catalog: "strive to avoid dynamically arching your lower back" |
| Pelvis level | pelvis roll ≤ 5° with the leg up | Catalog: "or tilting your right hip bone up" |
| Limb height | lifted leg within 15° of horizontal and arm within 20° of horizontal (both ≥ 5 cm off the floor) | Catalog: "slightly off the ground"; McGill bird-dog practice is to horizontal |
| Hold | ≥ 1.5 s at W1/W2 | Catalog: "approximately two seconds" |
| Straight limbs | lifted knee and elbow ≤ 10 | Catalog |
| Start stacked | thighs and arms within 10° of vertical at W0 | Catalog |

**Muscles.** Catalog: primary group "none" with Gluteus Maximus named (bird dog and leg-lift regression) or Anterior Deltoid (arm-lift regression), no secondaries: a catalog gap. Measured: Callaghan, Gunning & McGill (1998): a single leg extension with the spine still is low-load, and the contralateral arm-plus-leg lift (bird dog) raises extensor demand while spine compression stays modest; Souza et al. (2001): in quadruped, the external oblique works more than the rectus abdominis; Ekstrom 2007 also tested the quadruped arm and leg lift (gluteus maximus value recalled at ≈ 56% MVIC: verify before encoding). Expected: glutes lead (leg versions), lower back and obliques clearly work, anterior and middle delts lead the arm-only version.
**Clipping and realism risks.** The lifted hand and the head (hand passes beside the head, ≥ 5 cm); the lifted foot dragging the floor as it sweeps back (lift it first); knees sinking into the floor (shins rest on the floor, kneecaps ≥ 0 cm).
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| bird-dog | Contralateral arm and leg, 2 s hold | 0 kg, total | waypoints, 2 s hold | alternating diagonals | Catalog primary "none (Gluteus Maximus …)"; no secondaries |
| bird-dog-regression-with-alternating-arm-lifts | One arm only | 0 kg, total | waypoints, 2 s hold | alternating arms | Catalog primary "none (Deltoid Anterior Head)" |
| bird-dog-regression-with-alternating-leg-lifts | One leg only | 0 kg, total | waypoints, 2 s hold | alternating legs | Catalog primary "none (Gluteus Maximus …)" |

### Family: Side planks (4 exercises; nearest: none)

**Movement.** Lying on the right side (the figure's right is the bottom side; mirror for the left), legs straight and stacked, the bottom forearm on the floor with the elbow "close to being stacked directly underneath your shoulder", elbow ≈ 90°, forearm pointing forward (+Z). Lift the hip "by pushing through your bottom foot and forearm" until "a straight line from your head through your belly button to the center point between your feet" (front view) and "from your heel through your hip to your shoulder" (top view). Derived pose: shoulder ≈ 0.37 m high (as the forearm plank), the body line rising from the bottom foot's outer edge to the shoulder at ≈ 12 to 16° from horizontal: `root.roll` ≈ +74..+78 (right ear down; positive per the engine), `root.pitch` 0, `hip.abd` 0..+5 both legs, `hip.flex` 0..5, `lumbar.flex` 0, lateral spine neutral, bottom `shoulder.elev` 74 to 78 in plane 0 (the upper arm vertical in the room), `elbow.flex` ≈ 90, bottom forearm `forearm.pron` ≈ 90 (palm down). Top arm on the top side, straight (`shoulder.elev` 0..10) or reaching up (`shoulder.elev` 90 in plane 0); use the hand on the hip for the cleanest silhouette.
- **On knees:** knees bent ≈ 90°, the thighs in line with the trunk: the bottom contact is the outer knee (`kneeOuter`, gap 4) and the bottom foot's outer edge; shoulder still 0.37 m, the line from the knee ≈ 0.95 to 1.0 m long, so the incline is ≈ 20 to 22°: `root.roll` ≈ +68..+72.
- **Dynamic leg lift:** from the side plank, the top leg abducts "straight up through your hip's available range": `hip.abd` 0 → 30 to 40 (trained), kneecap and toes forward (`hip.rot` 0), then lowers until its foot "lightly contacts" the bottom foot. Two-key.
- **Leg lift hold:** the same, top leg held at 25 to 35° for the set.
**Engine notes.** `planted`: the bottom forearm (`forearmMid`, plus `elbowTip` for the elbow end of the forearm's ulnar border or gap 4 `forearmProx`), the bottom foot's outer edge (`footContact(R, "ballOut")` plus `heel`; the foot is on its side, so the contact normal is the sole's lateral edge, not the sole). Knees version: `kneeOuter` (gap 4; `kneeFront` is wrong here) plus the bottom foot's outer edge. Base side plank and the hold: `isometric: true`, 4 s. Dynamic: two-key, lift 1.2 s, lower 1.8 s, `controlled-lowering`. The catalog lists one side per set: depict the right side down.
**Form points.**

| Point | Form | Source |
|---|---|---|
| Straight line (front) | head, navel, mid-feet within 4 cm of one line; bottom hip not sagging (hip ≥ 0.20 m above the floor for the full version) | Catalog: "Avoid letting your lower hip sag" |
| Straight line (top) | heel, hip, shoulder within 4 cm of one line; `hip.flex` ≤ 8 | Catalog: "Avoid letting your buttocks drift backward by bending your hips" |
| Elbow under shoulder | elbow within 5 cm horizontally of the shoulder | Catalog |
| Leg lift | `hip.abd` ≥ 25 at the top; `hip.rot` within ±10; `hip.flex` ≤ 10 | Catalog: "Your kneecap and toes should be pointing straight forward" |
| Controlled lowering | top foot reaches the bottom foot at ≤ 0.3 m/s | Catalog: "lightly contacts" |
| Still | stillness in the holds | Catalog |

**Muscles.** Catalog: abductors and obliques primary; side delts and lower back secondary. Measured: the side bridge activates gluteus medius strongly (Boren 2011: side plank with the top leg abducted, gluteus medius 103% MVIC with the dominant leg down and 89% with it up, the highest of 18; Ekstrom 2007: side bridge gluteus medius ≈ 74% and external oblique ≈ 69%, recalled values to verify). Quadratus lumborum is expected high (unsourced here). Expected: obliques and abductors lead, quadratus lumborum (lower back) clearly works, side delts on the bottom arm.
**Clipping and realism risks.** The bottom forearm and the floor; the bottom foot's outer edge sinking (contact on its side); the top foot passing through the bottom foot as it lowers ("lightly contacts" means ≥ 0 cm gap); the bottom shoulder shrugging toward the ear (`clavicle.elev` ≤ 15).
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| side-plank | Base | 0 kg, total | isometric | one side per set (right down) | none |
| side-plank-on-knees | Knees bent 90°, outer knee on the floor | 0 kg, total | isometric | same | Needs a `kneeOuter` anchor (gap 4) |
| side-plank-with-dynamic-leg-lift | Top leg abducts 30–40° and back | 0 kg, total | lift 1.2 s, lower 1.8 s | bottom side holds, top leg works | none |
| side-plank-with-leg-lift-hold | Top leg held at 25–35° | 0 kg, total | isometric | same | none |

### Family: Side-lying hip abduction (2 exercises; nearest: none)

**Movement.** Lying on the right side (bottom), the working (top, left) side up: `root.roll` ≈ +90 (right ear down), `root.y` ≈ 0.15 to 0.17 (half the pelvis width plus soft tissue; derived from the hip joints at x ±0.088 and the trochanter ≈ 0.08 m outside the joint). Head rests on the bottom hand, bottom upper arm out along the floor overhead (`shoulder.elev` 150 to 170, plane 90), elbow bent 120 to 140°; top hand on the floor in front of the chest for stability (`shoulder.elev` 70 to 90, plane 90, elbow 80 to 100°). Bottom leg marched forward: `hip.flex` 40 to 60, `knee.flex` 60 to 90 ("march the thigh of your bottom leg toward your chest while moderately bending that knee"). Top leg straight, thigh in line with the trunk (`hip.flex` 0..5), and at the start "the inner aspect of its foot" rests on the floor: the leg crosses toward the midline, `hip.abd` −10..−15 (adduction). Lift "straight upward through your hip's available range": top `hip.abd` to +30..+40 (foot ≈ 0.45 to 0.55 m higher), knee straight, no hip flexion (thigh stays in line), pelvis not rolling back (the "belt buckle laser" stays horizontal: pelvis roll change ≤ 5°), `hip.rot` 0 (kneecap forward). Lower "in a controlled manner until the inner aspect of its foot lightly contacts the ground".
**Weighted:** the catalog gives two set-ups: ankle weights on both ankles, or a plate (or dumbbell, kettlebell) laid on the top thigh and held there by the top hand with the arm "by your side and your elbow ... straight". The photos show the plate on the thigh. A plate resting on the thigh needs no grasp: a static plate mounted on the left thigh at `thighOuter_L` (23 cm below the hip; Gap 4 notes only that it is not at the trochanter), the top hand resting on it (`palmContact` on the plate, light). With the top arm straight along the side, the hand reaches ≈ 0.20 to 0.25 m below the hip: the plate centre sits at mid-thigh.
**Engine notes.** `planted`: the bottom side's `thighOuter_R` and the outer hip (gap 4, `hipOuter`; until it exists use `thighOuter_R` plus `pelvisBottom`), the bottom shoulder (`shoulderTop_R`) and forearm (`forearmMid_R`), `headSide_R` on the bottom hand, the bottom leg's outer knee and foot (`kneeFront`/gap 4; `ballOut_R`, `heel_R`), the top hand (`palmContact(L)`), and the top foot's inner edge at the start (`ballIn_L`, lifts off). Two-key, default tempo with `controlled-lowering`. Weighted: `loads: [{ anchor: "thighOuter_L", share: 1, rest: true }]` for the plate, or `ankleCuff_L` for the ankle-weight version (prop `prop-ankle-cuff`, both ankles).
**Form points.**

| Point | Form | Source |
|---|---|---|
| Thigh in line | top `hip.flex` −5..+10 every frame | Catalog: "Avoid ... bringing your top leg forward toward your chest" |
| Pelvis does not roll back | pelvis roll within 5° of its start | Catalog: belt-buckle laser cue |
| Range | top `hip.abd` ≥ 25 at the top | Catalog: "through your hip's available range of motion"; abduction ROM ≈ 40 to 45° (engine limit 45) |
| No rotation | top `hip.rot` within ±10 (kneecap forward) | Catalog (standing version), implied here |
| Light touch | top foot reaches the floor at ≤ 0.3 m/s | Catalog: "lightly contacts the ground" |
| Knee straight | top `knee.flex` ≤ 8 | Catalog |

**Muscles.** Catalog: abductors primary (gluteus minimus, piriformis, TFL, gluteus medius), glutes secondary. Measured: side-lying hip abduction gives the highest gluteus medius of the common exercises: 81 ± 42% MVIC (Distefano 2009), 42% (Bolgla & Uhl 2005); gluteus maximus 39% (Distefano). Expected: gluteus medius and minimus lead, TFL clearly works (more if the leg drifts into flexion), obliques of the bottom side quiet.
**Clipping and realism risks.** The two legs at the start (the top leg crosses in front of the marched bottom leg; the bottom thigh is forward, so the top foot lands behind the bottom knee: keep ≥ 3 cm); the head on the bottom hand (`headSide` on `palm`, not through it); the plate and the top thigh and hand (plate flat on the thigh's outer surface, hand on top); the bottom hip sinking (soft tissue ≤ 2 cm).
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| side-lying-bodyweight-hip-abduction-leg-raise | Base | 0 kg, total | default | top (left) leg works; bottom leg and trunk still | none |
| side-lying-weighted-hip-abduction-leg-raise | Plate on the top thigh held by the top hand | 10 kg plate, perSide (unsourced; ankle-weight alternative 3 kg per ankle) | default | same | Catalog lists both ankle weights and a plate; photos show the plate. A 10 kg plate at mid-thigh and a 3 kg cuff at the ankle make a similar hip moment (≈ 22 vs 26 N·m) |

### Family: Standing frontal-plane hip (2 exercises; nearest: none)

**Movement.**
- **Hip hike:** standing side-on to the `aerobic-step` with the stance (right) foot fully on it (0.15 m up) and the free (left) foot hanging off its edge, feet "about hip-width apart", toes forward; the free ankle dorsiflexed (`ankle.dorsi` +10..+20) so the toes cannot catch. Hands on the hips (or one hand on a support; skip the support). Trunk upright and both knees straight throughout. Lower: the free side's pelvis drops ("let your hip bone ... tilt down"): pelvis lateral tilt ≈ 8 to 12° (unsourced; the catalog says until "fully tilted"), the stance hip adducts by the same angle (`hip.abd` R ≈ −8..−12), the free hip abducts relative to the pelvis to keep the leg vertical (`hip.abd` L ≈ +8..+12), and the spine side-bends to keep the trunk upright (`lumbar.bend` ≈ 6 to 10 and `thoracic.bend` ≈ 2 to 4 toward the stance side, mirrored on the hike; ranges ±25). Raise: past level until the free side's hip is higher (tilt −8..−12, stance `hip.abd` R +8..+12). The free foot rises and falls ≈ 3 to 6 cm across the rep (derived: tilt × hip-joint spacing 0.176 m gives ≈ 2.5 to 3.5 cm each way). In the engine the pelvis tilt is `root.roll`, countered by `lumbar.bend`/`thoracic.bend`.
- **Standing weighted hip abduction:** standing side-on to the `power-rack`, the non-working (right) side toward an upright, right arm "out to the side until it is close to parallel to the ground with a straight elbow" and the heel of the palm on the upright (shoulder.elev 80 to 90, plane 0); "take a small step out to the side, and situate both feet together" so the body leans 5 to 10° toward the rack. The working (left) leg holds a weight against the outer thigh with the straight left arm. "Sweep your working leg straight out to the side": `hip.abd` L 0 → +25..+35, knee straight, kneecap forward, pelvis level (the stance side must not push out or sag); the left arm abducts with the leg to keep the weight on the thigh (`shoulder.elev` L ≈ 5 → 30). Lower "in a controlled manner".
**Engine notes.** Hip hike: `standing` support on the stance foot only (`footContact(R)` all points on the step top), free foot off. Two-key between the dropped and hiked poses (start dropped, hike up 1.2 s, lower 1.8 s). Standing abduction: `planted` with the stance foot plus the right palm on the upright (Gap 5: no upright surface anchor; until one exists, place the hand contact at a fixed point on the upright's outer face computed from the rack's dimensions, x = 0.6 m minus half the upright's 75 mm face, at shoulder height ≈ 1.40 m, normal pointing to −X). Weight: a dumbbell held in the left hand against the outer thigh (buildable today: `holdGrasp`, neutral grip, `loads: [{ anchor: "grip_L", share: 1 }]`, `keepApart` dumbbell–thigh ≥ 0 so it rests on the thigh). The catalog also allows a plate (gap 1) or ankle weights (`prop-ankle-cuff`, `ankleCuff_L`). Two-key, default tempo.
**Form points.**

| Point | Form | Source |
|---|---|---|
| Hike past level | free-side pelvis ≥ 2 cm higher than the stance side at the top | Catalog: "finish with your free leg's hip bone higher up than your stance leg's hip bone" |
| Drop | free-side pelvis ≥ 2 cm lower at the bottom | Catalog |
| Knees straight | both `knee.flex` ≤ 8 (hip hike) | Catalog: "keeping your torso upright and your legs straight" |
| Trunk upright | thorax within 10° of vertical | Catalog |
| Free foot clears | free toes ≥ 1 cm above the floor at the bottom (dorsiflexed) | Catalog |
| Abduction range | working `hip.abd` ≥ 20 at the top; `hip.rot` within ±10; `hip.flex` ≤ 10 | Catalog: "Keep your kneecap and toes pointing straight ahead" |
| Pelvis still (abduction) | stance hip position change ≤ 3 cm sideways | Catalog: "Avoiding pushing your hip bones out to the side away from the wall or letting them sag toward the wall" |
| Weight on the thigh | dumbbell within 3 cm of `thighOuter_L` every frame | Catalog: "Continue holding the weight against your working side's leg" |

**Muscles.** Catalog: abductors primary, glutes secondary (both). Measured: the pelvic drop (hip hike) produced 57% MVIC gluteus medius on the stance side and standing non-weight-bearing abduction 28 to 33% (Bolgla & Uhl 2005, as tabulated by Boren 2011). Expected: hip hike: the stance-side gluteus medius and minimus lead (the working side is the stance leg); standing abduction: the moving side's abductors lead, TFL clearly works, the stance side's abductors also work (they hold the pelvis).
**Clipping and realism risks.** The free foot and the step's edge (the free foot hangs beside the step, ≥ 3 cm from its side face); the dumbbell and the thigh (rests on it, not in it); the hand on the upright (palm heel on the face, fingers not through the steel); the abducting leg and the stance leg at the bottom (feet together but not overlapping: inner foot edges ≥ 1 cm apart).
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| hip-hike | Stance (right) foot on the 0.15 m step, free foot hangs | 0 kg, total | hike 1.2 s, drop 1.8 s | stance side works; free leg hangs | Catalog's step is 8–10 cm; ours is 0.15 m (allowed) |
| standing-weighted-hip-abduction | Lean on the rack upright, dumbbell against the working thigh | 10 kg dumbbell, perSide (unsourced; ankle-weight alternative 3 kg) | default | working (left) leg abducts; right leg stands | Catalog lists a plate first; plates have no grip (gap 1). Upright surface anchor missing (gap 5) |

### Family: Reverse planks (4 exercises; nearest: none)

**Movement.** Sit with "an upright torso and your legs straight out in front of you", hands "approximately shoulder-width apart, slightly behind your hips", fingers pointing out to the sides ("middle fingers point straight out to your sides"; `forearm.pron` such that the fingers point ±X, wrist extended ≈ 70 to 90 → clamp to the −70 limit), elbows straight, shoulder blades pulled together ("proud chest": `clavicle.prot` −15..−25). Lift the hips "by driving your heels into the ground and squeezing your glutes" until "a straight line from your legs through your hips to your shoulders", arms vertical ("allow your arms to point straight down"). Derived pose (straight legs): shoulders ≈ 0.62 m (arm to the palm), heels on the floor with the ankle 0.075 m up, ankle to shoulder 1.37 m, so the body is ≈ 23 to 24° from horizontal, head end up: `root.pitch` ≈ −66, `hip.flex` 0..−5 (a little extension), `knee.flex` 0..5, `ankle.dorsi` −20..−35 (heels on the floor, toes pointing up and forward), `lumbar.flex` −5 (its "natural mild curvature"), neck neutral to slightly flexed (looking toward the feet), shoulder extension ≈ 66° (upper arm behind the trunk line, `shoulder.plane` −90, `shoulder.elev` ≈ 66 → over the 60° cap, Engine gap 7).
- **Tabletop reverse plank:** knees ≈ 90° with soles flat hip-width; lift until "your torso and thighs are parallel to the ground" (knee to shoulder line). Hips ≈ 0.50 m (knee height), shoulders ≈ 0.62 m, trunk ≈ 13° head-up, so shoulder extension ≈ 77°; `hip.flex` 0..5, `knee.flex` ≈ 90 (shins vertical), `ankle.dorsi` ≈ 0.
- **Alternating leg lifts:** from the reverse plank, "lift the other foot off the ground with a straight knee", "moderately above the ground" (heel 15 to 30 cm up: `hip.flex` ≈ +10..+20 relative to the straight body), hips level (pelvis roll ≤ 5°), lower, switch.
- **Single-leg reverse plank:** one foot lifts and the position is held for the set, then switch sides between sets: an isometric of the leg-lift top.
**Engine notes.** `planted`: both palms (`palmContact`, palm heel loaded: "predominantly goes through the bases of your palms"), both heels (`footContact(..., "heel")`); a lifted foot's contact lifts off. **Blocker:** Engine gap 7, the shoulder elevation cap at plane −90 (60°) versus the 66° (straight) and 77° (tabletop) needed with vertical arms. Options, in order: (a) raise the cap to ≈ 80° at plane −90 (passive glenohumeral extension is ≈ 45 to 60°, and the scapula's downward rotation and anterior tilt add ≈ 20 to 30° in a retracted "proud chest"; with the engine's clavicle joints already modelling some of that, 70 to 80° of humerus-behind-trunk is plausible: needs the engine owner's call); (b) put the hands 0.10 to 0.15 m further behind the shoulders so the arms lean back 5 to 10° and extension drops to ≈ 58 to 60° for the straight-leg versions (the catalog wants vertical arms; this is a visible but small deviation); the tabletop cannot reach ≤ 60° without the arms leaning ≈ 17° back, which looks wrong. Reverse plank, single-leg: `isometric: true`. Leg lifts: waypoints W0 plank → W1 left leg up (0.8 s, hold 1.0) → W0 (1.0 s) → W2 right leg up → W0, `loopMode: "cycle"`.
**Form points.**

| Point | Form | Source |
|---|---|---|
| Straight line | heel (knee for tabletop), hip and shoulder within 4 cm of a line; `hip.flex` −8..+5 | Catalog |
| Hips do not sag | hip height constant within 2 cm through the hold | Catalog: "Resist letting your hips gradually lower" |
| Arms vertical | upper arm and forearm within 10° of vertical | Catalog: "allow your arms to point straight down" |
| Elbows straight | `elbow.flex` ≤ 8 | Catalog |
| Proud chest | `clavicle.prot` ≤ −10 | Catalog: "Pull your shoulder blades back together" |
| Pelvis level (leg lifts) | pelvis roll ≤ 5° | Catalog: "keeping your right and left hip bones level" (the mug-of-water cue) |
| Tabletop | trunk and thighs within 15° of horizontal; shins within 10° of vertical | Catalog |

**Muscles.** Catalog: glutes primary; hamstrings, triceps, lats, lower back, rear delts secondary (obliques added for the leg-lift versions; no hamstrings for the tabletop). Movement pattern "Lat Accessory" in the catalog, which conflicts with its own glutes-primary list. Measured: in the supine plank, lumbar erector spinae ran ≈ 11% MVIC on two stable feet and ≈ 20% with one leg on a suspension strap, and the abdominals did not differ between versions (2017 supine-plank study, Sources). Expected: glutes and hamstrings lead (straight-leg versions; the tabletop shifts toward glutes and quads), lower back clearly works, triceps and posterior deltoids isometric.
**Clipping and realism risks.** Wrists at the extension limit with the fingers turned out (the hand's heel carries; fingers must not dip through the floor); the buttocks and the floor on the way up (start pose is seated: the lift itself is setup, not the rep); the scapulae through the thorax in deep retraction; the lifted leg and the support leg (lifted leg straight, no crossing).
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| reverse-plank | Straight legs, hold | 0 kg, total | isometric | no | Shoulder cap (gap 7). Catalog pattern "Lat Accessory" vs glutes primary |
| reverse-plank-with-alternating-leg-lifts | Alternate straight-leg lifts, 15–30 cm | 0 kg, total | waypoints, 1 s hold | alternating legs | Same |
| single-leg-reverse-plank | One foot up for the hold; switch between sets | 0 kg, total | isometric | the support leg works; the lifted leg is held straight | Same; depict the left foot lifted |
| tabletop-reverse-plank | Knees 90°, trunk and thighs horizontal | 0 kg, total | isometric | no | Needs ≈ 77° of shoulder extension: not buildable without raising the cap |

### Family: Superman (1 exercise; nearest: none)

**Movement.** Prone, "abdomen contacting the ground", head "lifted slightly off the ground" with the chin "mildly tucked" and the face to the floor (`neck.flex` +5..+15 relative to the thorax), arms "straight out in front of you" overhead, hands shoulder-width, palms facing in (`shoulder.elev` 165 to 180, plane 90, `forearm.pron` ≈ 0, elbows straight), legs straight, feet hip-width, toes pointed (`ankle.dorsi` −30..−45). Start pose: `root.pitch` ≈ +88..+92, `root.y` ≈ 0.10 to 0.12, spine neutral. Lift "your chest, arms, and feet as high off the ground as you comfortably can by arching your lower back ... and squeezing your glutes", knees and elbows straight, "your abdomen and the front of your hips remain in contact with the ground": `lumbar.flex` −15..−22, `thoracic.flex` −5..−12, `hip.flex` −10..−15 (extension, limit −20), `knee.flex` 0..5, arms rise with the chest and lift a little more (hands 15 to 25 cm off the floor), feet 10 to 20 cm up, sternum 8 to 15 cm up. Hold ≈ 2 s, lower gradually.
**Engine notes.** `planted`: `belly` and `pelvisBottom`/front of the pelvis (no front-pelvis anchor; `pelvisBottom` is close) carry everything at the top; `chestFront`, the forearms or hands (`palmContact`), and the feet (`toesTop`, `instep`) at the start, all lifting off. Two-key with `holdSec` ≈ 2 at the top (lift 1.2 s, hold 2.0 s, lower 1.8 s). The pelvis must not slide or pitch much as the two ends rise: `root.pitch` within ±5 of start.
**Form points.**

| Point | Form | Source |
|---|---|---|
| Lift ends together | `chestFront` ≥ 6 cm, both hands ≥ 10 cm, both feet ≥ 8 cm above the floor at the top | Catalog |
| Abdomen and hips down | `belly` and `pelvisBottom` ≤ 1 cm off the floor every frame | Catalog |
| Knees and elbows straight | ≤ 8° each | Catalog |
| Chin tucked | neck within −5..+15 of the thorax (no head throw-back) | Catalog: "without moving your neck" |
| Hold | ≥ 1.5 s at the top | Catalog: "about two seconds" |
| Controlled lowering | `controlled-lowering` | Catalog: "gradually lowering" |

**Muscles.** Catalog: lower back primary (the erector, multifidus and rotatores list), no secondaries. Measured: lumbar multifidus and longissimus ≈ 77 to 82% MVIC in the superman (JOSPT 2009 study, Sources); Callaghan, Gunning & McGill (1998): extension of the whole trunk with arms and legs raised (superman-like) gives the highest spine compression of the extensor exercises they tested. Expected: lower back leads, glutes and hamstrings clearly work (the catalog omits them), posterior delts and upper back lift the arms.
**Clipping and realism risks.** Face and the floor at the start (head slightly lifted: nose ≥ 2 cm up); the belly and pelvis sinking as they carry everything (≤ 2 cm); arms beside the ears (≥ 2 cm from the head); toes through the floor when the feet are down.
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| superman | Base | 0 kg, total | lift 1.2 s, hold 2.0 s, lower 1.8 s | no | Catalog lists no glute/hamstring secondaries; "squeezing your glutes" in the text |

### Family: Jefferson curl (1 exercise; nearest: none)

**Movement.** Stand "upright with a shoulder-width stance" (feet 0.30 to 0.40 m), knees straight, palms on the front of the thighs, elbows straight. Descend slowly by curling from the top down ("Tuck your chin to your chest ... bending over and rounding your whole back", BarBend/Garage Gym Reviews: one segment at a time): neck to +35..+45, thoracic to +30..+35 (limit 35), lumbar to +40..+50 (limit 50; Troke 2005 measured ≈ 73° in young adults, so the engine limit is the binding one), then the hips flex to +50..+80 as the hands slide down the legs and then hang toward the floor; knees stay straight (`knee.flex` 0..5). Fingertips reach the shins, ankles or floor depending on mobility; a trained, mobile lifter reaches the floor ("If you have a high degree of mobility, you may be able to descend until your hands contact the floor"). Ascend by "progressively uncoiling your back": hips extend first, then lumbar, thoracic, and the chin untucks last; finish looking ahead.
**Engine notes.** `standing`, both feet flat. Bodyweight only: no load (the catalog's loaded Jefferson curl is a different slug outside this group). Waypoints: W0 standing → W1 chin tucked + thoracic curled (1.0 s) → W2 + lumbar curled, hands at the knees (1.2 s) → W3 hips flexed, hands at the floor (1.3 s, hold 0.5) → W2' hips extended back to vertical pelvis, lumbar still curled (1.3 s) → W1' lumbar uncurled (1.2 s) → W0 (1.0 s), `loopMode: "cycle"`. The centre of mass must stay over the feet: the hips shift back 0.10 to 0.20 m as the trunk folds (the engine's balance solve should do it; check `checkBalance`). Expect `overstretch` warnings on the hamstrings at `hip.flex` ≥ 70 with straight knees: keep `hip.flex` ≤ 70 for the default, or let the knees soften 5 to 10° (the catalog says straight).
**Form points.**

| Point | Form | Source |
|---|---|---|
| Top-down sequence | on the way down, `neck.flex` reaches 80% of its end before `lumbar.flex` reaches 50%, and the lumbar before the hip | Catalog; coaching sources |
| Bottom-up return | on the way up, `hip.flex` returns before `lumbar.flex`, and the neck untucks last | Catalog: "progressively uncoiling your back" |
| Knees straight | `knee.flex` ≤ 10 every frame | Catalog |
| Arms hang | elbows ≤ 10, hands hanging under the shoulders (within 0.10 m horizontally) below the knees | Catalog |
| Full spinal flexion | `lumbar.flex` + `thoracic.flex` ≥ 65 at the bottom | Catalog |
| Slow | ≥ 3 s each way | Catalog: "slow and controlled"; coaching sources 3–5 s |
| Balance | centre of mass over the base every frame | — |

**Muscles.** Catalog: lower back primary; hamstrings, glutes, adductors secondary (stretched). Measured: no EMG study of the Jefferson curl was found. Open question: in full spinal flexion the erector spinae go electrically silent (the flexion-relaxation phenomenon), so the "lower back primary" label is about the stretch under load, not contraction; a solver that computes extensor force will show the lower back working in the mid-range and fading at the bottom, and the hamstrings carrying the hip moment. Expected: lower back and hamstrings lead in the solve, glutes clearly work on the way up.
**Clipping and realism risks.** Hands through the thighs as they slide down (palms on the thigh surface, then off); the head and the knees at the bottom (head hangs between the shins and the floor, ≥ 0.10 m from the knees); fingers and the floor (stop at contact).
**Variants.**

| Slug | What differs | Default load | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| bodyweight-jefferson-curl | Base | 0 kg, total | waypoints, ≈ 3.5 s each way | no | Engine lumbar limit 50 vs ≈ 73 measured; flexion-relaxation |

## Not feasible as a two-pose rep

None of the 72 is locomotion or a carry, and only one is ballistic. Several need waypoints rather than two keys; they are all feasible, listed here so the implementer plans for them.

| Slug | Why it is not a two-pose rep | Recommended depiction |
|---|---|---|
| running-mountain-climber | Ballistic: explosive alternating knee drives with a brief flight phase where both feet are off the floor; the engine's static solve has no flight. | Leave it out, or depict it as a fast alternating cycle with one foot always down: W0 right knee in / left leg back → W1 left knee in / right leg back, 0.45 s per switch, no flight. It then reads as a fast marching climber and differs from `marching-mountain-climber` only in tempo; say so in the spec. |
| weighted-forearm-plank | Static, but the set-up needs a partner to place the plate. | Show only the hold with the plate already on the back; the partner is not depicted. Feasible. |
| bicycle-crunch, flutter-kick-with-head-down, flutter-kick-with-head-up, windshield-wiper, bodyweight-russian-twist, weighted-russian-twist | Alternating side to side | 2-waypoint (flutter, bicycle) or 4-waypoint (wiper, twist) cycles, as listed in each family. |
| dead-bug, neutral-dead-bug, marching-dead-bug, marching-neutral-dead-bug, bird-dog, bird-dog-regression-with-alternating-arm-lifts, bird-dog-regression-with-alternating-leg-lifts, forearm-plank-with-leg-lift, tall-plank-with-alternating-leg-lifts, tall-plank-bird-dog, tall-plank-with-shoulder-taps, marching-mountain-climber, reverse-plank-with-alternating-leg-lifts | Alternating limbs, each side with a hold | 4-waypoint cycle: start → side A → start → side B. |
| bent-leg-reverse-crunch, straight-leg-reverse-crunch, modified-candlestick, push-up-plus | Multi-stage within one rep | Waypoints as listed in each family. |
| stir-the-pot | A circle | 4-waypoint cycle round the circle. |
| bodyweight-jefferson-curl | Sequential spinal roll down and up | 7-waypoint cycle (W0 → W1 → W2 → W3 → W2' → W1' → W0). |
| tabletop-reverse-plank (and to a lesser degree the other three reverse planks) | Feasible as a hold, but the shoulder needs 66 to 77° of extension against a 60° cap | Build after the cap is raised (Engine gap 7); until then leave the tabletop out and build the straight-leg versions with the hands 0.10 to 0.15 m further back. |

Recommended to leave out for now: **running-mountain-climber** (ballistic, duplicates the marching climber once its flight is removed) and **tabletop-reverse-plank** (blocked by the shoulder cap). Everything else is buildable today or with the small gaps listed under Equipment: plate rims (weighted crunch, overhead crunch, sit-up and twist fall back to a medicine ball or dumbbell), bench head handles (candlestick, both dragon flags: not buildable without them), a foot anchor (four sit-ups: try without first), `hipOuter`/`kneeOuter`/`forearmProx` anchors (side planks, side-lying abduction, forearm planks: approximations exist), rack upright surfaces (standing abduction: a fixed world contact works), rolling contacts (seven rollouts and the ball plank family: depict by placing the prop from the hands), and `lowBack` (ball crunch and supine holds: approximate with `sacrum`).

## Coverage check

| # | Slug | Family |
|---|---|---|
| 1 | bodyweight-crunch-with-hands-behind-head | Floor crunch |
| 2 | bodyweight-crunch-with-hands-on-floor | Floor crunch |
| 3 | bodyweight-crunch-with-hands-on-shoulders | Floor crunch |
| 4 | weighted-crunch | Floor crunch |
| 5 | weighted-crunch-holding-weight-overhead | Floor crunch |
| 6 | corpse-crunch | Floor crunch |
| 7 | bodyweight-sit-up-with-hands-behind-head | Floor sit-up |
| 8 | bodyweight-sit-up-with-hands-on-floor | Floor sit-up |
| 9 | bodyweight-sit-up-with-hands-on-shoulders | Floor sit-up |
| 10 | weighted-sit-up | Floor sit-up |
| 11 | stability-ball-crunch | Stability-ball crunch |
| 12 | v-sit-up | V-up |
| 13 | bent-leg-reverse-crunch | Reverse crunch and leg raise |
| 14 | straight-leg-reverse-crunch | Reverse crunch and leg raise |
| 15 | double-straight-leg-raise | Reverse crunch and leg raise |
| 16 | modified-candlestick | Bench-anchored leg lowering |
| 17 | dragon-flag | Bench-anchored leg lowering |
| 18 | bent-knee-dragon-flag | Bench-anchored leg lowering |
| 19 | hollow-body-hold | Hollow holds, flutters and bicycle |
| 20 | six-inch-leg-raise-with-head-down | Hollow holds, flutters and bicycle |
| 21 | six-inch-leg-raise-with-head-up | Hollow holds, flutters and bicycle |
| 22 | flutter-kick-with-head-down | Hollow holds, flutters and bicycle |
| 23 | flutter-kick-with-head-up | Hollow holds, flutters and bicycle |
| 24 | bicycle-crunch | Hollow holds, flutters and bicycle |
| 25 | dead-bug | Dead bugs |
| 26 | neutral-dead-bug | Dead bugs |
| 27 | marching-dead-bug | Dead bugs |
| 28 | marching-neutral-dead-bug | Dead bugs |
| 29 | two-arms-two-legs-dead-bug | Dead bugs |
| 30 | two-arms-two-legs-neutral-dead-bug | Dead bugs |
| 31 | windshield-wiper | Windshield wiper |
| 32 | bodyweight-russian-twist | Russian twist |
| 33 | weighted-russian-twist | Russian twist |
| 34 | forearm-plank | Front planks, static |
| 35 | long-lever-plank | Front planks, static |
| 36 | tall-plank | Front planks, static |
| 37 | weighted-forearm-plank | Front planks, static |
| 38 | stability-ball-plank | Front planks, static |
| 39 | forearm-plank-with-leg-lift | Plank limb lifts and mountain climbers |
| 40 | tall-plank-with-alternating-leg-lifts | Plank limb lifts and mountain climbers |
| 41 | tall-plank-bird-dog | Plank limb lifts and mountain climbers |
| 42 | tall-plank-with-shoulder-taps | Plank limb lifts and mountain climbers |
| 43 | marching-mountain-climber | Plank limb lifts and mountain climbers |
| 44 | running-mountain-climber | Plank limb lifts and mountain climbers |
| 45 | ab-wheel-rollout | Rollouts and plank perturbations |
| 46 | ab-wheel-plank-rollout | Rollouts and plank perturbations |
| 47 | extended-hip-ab-wheel-rollout | Rollouts and plank perturbations |
| 48 | stability-ball-rollout | Rollouts and plank perturbations |
| 49 | stability-ball-plank-rollout | Rollouts and plank perturbations |
| 50 | body-saw | Rollouts and plank perturbations |
| 51 | stir-the-pot | Rollouts and plank perturbations |
| 52 | tall-plank-scapular-protraction | Serratus protraction |
| 53 | forearm-plank-scapular-protraction | Serratus protraction |
| 54 | incline-tall-plank-scapular-protraction | Serratus protraction |
| 55 | push-up-plus | Serratus protraction |
| 56 | bird-dog | Bird dogs |
| 57 | bird-dog-regression-with-alternating-arm-lifts | Bird dogs |
| 58 | bird-dog-regression-with-alternating-leg-lifts | Bird dogs |
| 59 | side-plank | Side planks |
| 60 | side-plank-on-knees | Side planks |
| 61 | side-plank-with-dynamic-leg-lift | Side planks |
| 62 | side-plank-with-leg-lift-hold | Side planks |
| 63 | side-lying-bodyweight-hip-abduction-leg-raise | Side-lying hip abduction |
| 64 | side-lying-weighted-hip-abduction-leg-raise | Side-lying hip abduction |
| 65 | hip-hike | Standing frontal-plane hip |
| 66 | standing-weighted-hip-abduction | Standing frontal-plane hip |
| 67 | reverse-plank | Reverse planks |
| 68 | reverse-plank-with-alternating-leg-lifts | Reverse planks |
| 69 | single-leg-reverse-plank | Reverse planks |
| 70 | tabletop-reverse-plank | Reverse planks |
| 71 | superman | Superman |
| 72 | bodyweight-jefferson-curl | Jefferson curl |
