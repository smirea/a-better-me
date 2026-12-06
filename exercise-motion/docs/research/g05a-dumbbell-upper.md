# Free dumbbells, upper body: curls, presses, triceps, forearm rotation, raises, shrugs, rotations

52 exercises that need nothing but the canonical hex dumbbell (`prop-dumbbell`), sometimes a floor to lie or sit on, and twice a flat bench (`adjustable-bench`, already built). They fall into 18 families: standing curls (9), pinch-grip curls (2), cheat curls (2), floor presses (3), floor arm isolation (3), standing overhead presses (3), Z presses (3), push presses (2), standing overhead triceps extensions (3), kickbacks (2), bent-over rows and rear-delt flies (3), standing raises and the upright row (5), shrugs (3), seated forearm rotation (3), standing wrist deviation (2), external rotation (2), side bend (1) and renegade row (1). Nothing in the group file is listed as missing, but three things the dumbbell can't show today make 9 exercises look wrong unless built: a one-side-loaded handle (the 5 forearm exercises; the hex dumbbell held by its own 13 cm handle has no lever arm to turn the wrist), a fat-grip sleeve (2 curls; the handle's 16 mm radius sets the finger wrap) and a grasp on the dumbbell's head rather than its handle (2 pinch curls and the two-handed overhead extension). What is hard: every exercise whose forearm turns mid-rep (supinating curls, Zottmans, forearm rotation), every rep that is more than two postures (alternating curls, Zottmans, cheat curls and the cheat shrug, push presses, renegade row: the engine supports `waypoints` but no shipped spec uses them yet), lying on the floor (no floor-lying spec exists; the floor is the only "bench"), and keeping dumbbell heads out of the head, the chest and the thighs in cross-body curls, overhead extensions, floor flies and upright rows.

Angles below follow `src/body.ts` and `AUTHORING.md`: `shoulder.elev` 0 hanging; `shoulder.plane` 0 straight out to the side, 90 forward, −90 back; `shoulder.twist` + internal; `forearm.pron` + overhand (palm back or down), 0 neutral (thumb forward with the arm hanging), − underhand; `elbow.flex` 0 straight; `wrist.dev` limit −30..20, which by its range reads − ulnar, + radial (verify the sign against the rig before writing checks); `clavicle.elev` + shrug; `clavicle.prot` + forward. Rig lengths used for the geometry here: upper arm 0.331 m (shoulder joint to elbow), forearm 0.26 m (elbow to wrist), grip centre 0.092 m beyond the wrist (`src/body.ts`); standing `root.y` 0.947; shoulder breadth 0.405 m (`BIACROMIAL`, `src/exercises/_form.ts`). The hex dumbbell: handle 0.13 m long, radius 0.016 m; heads radius 0.081 m, 0.096 m thick, centred 0.113 m from the handle's centre, so each head's far face is 0.162 m from the grip (`src/machines/anchors.json`, `_dumbbells.ts`). The mesh is one size (22.5 kg); colliders follow the load.

## Sources

- **[Coratella 2020]** Coratella G, Tornatore G, Longo S, Esposito F, Cè E. An electromyographic analysis of lateral raise variations and frontal raise in competitive bodybuilders. *Int J Environ Res Public Health* 17(17):6015. https://pmc.ncbi.nlm.nih.gov/articles/PMC7503819 — lateral raise with neutral humeral rotation leads medial deltoid (beats external-rotation, flexed-elbow raises and the front raise); internal rotation moves work to posterior deltoid, triceps and upper trapezius; the front raise is anterior deltoid and pectoralis major.
- **[Saeterbakken 2013]** Saeterbakken AH, Fimland MS. Effects of body position and loading modality on muscle activity and strength in shoulder presses. *J Strength Cond Res* 27(7):1824–31. https://pubmed.ncbi.nlm.nih.gov/23096062/ — standing dumbbell press: highest deltoid EMG, ~10% lower 1RM than seated dumbbells; seated dumbbell medial delt 15% and posterior delt 24% lower than standing.
- **[Saeterbakken 2012]** Saeterbakken AH, Fimland MS. Muscle activity of the core during bilateral, unilateral, seated and standing resistance exercise. *Eur J Appl Physiol* 112(5):1671–8. https://pubmed.ncbi.nlm.nih.gov/21877146/ — standing and unilateral dumbbell presses raise rectus abdominis, external oblique and erector activity over seated and bilateral; the basis for the single-arm presses' contralateral trunk work.
- **[Reinold 2004]** Reinold MM, Wilk KE, Fleisig GS, et al. Electromyographic analysis of the rotator cuff and deltoid musculature during common shoulder external rotation exercises. *J Orthop Sports Phys Ther* 34(7):385–94. https://pubmed.ncbi.nlm.nih.gov/15296366/ — side-lying external rotation: infraspinatus 62% and teres minor 67% MVIC, the highest of seven ER exercises.
- **[Schoenfeld 2013]** Schoenfeld B, Sonmez RGT, Kolber MJ, et al. Effect of hand position on EMG activity of the posterior shoulder musculature during a horizontal abduction exercise. *J Strength Cond Res* 27(10):2644–9. https://pubmed.ncbi.nlm.nih.gov/23302754/ — neutral grip raises posterior deltoid and infraspinatus over pronated in a reverse fly.
- **[McAllister 2013]** McAllister MJ, Schilling BK, Hammond KG, Weiss LW, Chandler JM, Hulsey CR. Effect of grip width on electromyographic activity during the upright row. *J Strength Cond Res* 27(1):181–7. https://pubmed.ncbi.nlm.nih.gov/22362088/ — wider grips raise deltoid and trapezius and lower biceps activity.
- **[Welsch 2005]** Welsch EA, Bird M, Mayhew JL. Electromyographic activity of the pectoralis major and anterior deltoid muscles during three upper-body lifts. *J Strength Cond Res* 19(2):449–52. https://www.bisp-surf.de/Record/PU201204002593 — dumbbell fly, dumbbell press and bench press reach similar peak pectoralis and anterior deltoid EMG; the fly is active for a shorter part of the rep.
- **[Solstad 2020]** Solstad TEJ, Andersen V, Shaw M, et al. A comparison of muscle activation between barbell bench press and dumbbell flyes in resistance-trained males. *J Sports Sci Med* 19(4):645–51. https://pubmed.ncbi.nlm.nih.gov/33239937/ — the fly reads lower than the bench press for pectoralis, anterior deltoid and triceps; triceps is nearly quiet in the fly.
- **[Marchetti 2011]** Marchetti PH, Uchida MC. Effects of the pullover exercise on the pectoralis major and latissimus dorsi muscles as evaluated by EMG. *J Appl Biomech* 27(4):380–4. https://www.scribd.com/document/337237624/pullover-pdf — barbell pullover: pectoralis major works more than latissimus dorsi; latissimus rises only as the bar comes back over the face. (Abstract only seen; 8 subjects.)
- **[Boehler 2011]** Boehler B, Porcari JP, et al. Electromyographic analysis of the triceps brachii muscle during a variety of triceps exercises (ACE-sponsored, UW-La Crosse). https://minds.wisc.edu/items/4876923b-3a14-47c3-9a69-decf731bd027 ; summary https://www.acefitness.org/certifiednewsarticle/1562/ace-sponsored-research-best-triceps-exercises/ — kickback reaches 87% of the triangle push-up's triceps EMG, not different from it or dips.
- **[Maeo 2023]** Maeo S, Wu Y, Huang M, et al. Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position. *Eur J Sport Sci* 23(7):1240–50. https://pubmed.ncbi.nlm.nih.gov/35819335/ — overhead elbow extension grows the long head ~1.5× more than at the side.
- **[Kholinne 2018]** Kholinne E, et al. The different role of each head of the triceps brachii muscle in elbow extension. *Acta Orthop Traumatol Turc* 52(3):201–5. https://pubmed.ncbi.nlm.nih.gov/29503079/ — arm at the side the long head leads; ≥90° of elevation the medial head leads.
- **[Kleiber 2015]** Kleiber T, Kunz L, Disselhorst-Klug C. Muscular coordination of biceps brachii and brachioradialis in elbow flexion with respect to hand position. *Front Physiol* 6:215. https://pmc.ncbi.nlm.nih.gov/articles/PMC4526813 — biceps alike supinated and neutral; brachioradialis takes more as the forearm turns over; biceps predicts supination torque, brachioradialis does not.
- **[Coratella 2023]** Coratella G, Rinaldo N, Beato M, et al. Biceps brachii and brachioradialis excitation in biceps curl exercise: different handgrips, different synergy. *Sports* 11(3):64. https://pubmed.ncbi.nlm.nih.gov/36976950/ — supinated grip: biceps highest; pronated (reverse) grip: biceps lowest; brachioradialis not raised by the pronated grip.
- **[Marcolin 2018]** Marcolin G, et al. Differences in EMG activity of biceps brachii and brachioradialis while performing three variants of curl. *PeerJ* 6:e5165. https://peerj.com/articles/5165 — alternating dumbbell curl: biceps and brachioradialis active through the whole range, the lowering well below the lift.
- **[Oliveira 2009]** Oliveira LF, et al. Effect of the shoulder position on the biceps brachii EMG in different dumbbell curls. *J Sports Sci Med* 8(1):24–9. https://pmc.ncbi.nlm.nih.gov/articles/PMC3737788/ — standing dumbbell curl loads the biceps across the range, peaking near the top.
- **[Krings 2021]** Krings BM, Shepherd BD, Swain JC, et al. Impact of fat grip attachments on muscular strength and neuromuscular activation during resistance exercise. *J Strength Cond Res* 35(Suppl 1):S152–7. https://pubmed.ncbi.nlm.nih.gov/30694963/ — Fat Gripz lower 1RM in every lift tested; concentration-curl EMG unchanged; forearm EMG up in pulls.
- **[Fenwick 2009]** Fenwick CMJ, Brown SHM, McGill SM. Comparison of different rowing exercises: trunk muscle activation and lumbar spine motion, load, and stiffness. *J Strength Cond Res* 23(2):350–8. https://pubmed.ncbi.nlm.nih.gov/19197209/ — the standing bent-over row: high, symmetric back activation and the largest lumbar load of the rows tested.
- **[Ekstrom 2003]** Ekstrom RA, Donatelli RA, Soderberg GL. Surface electromyographic analysis of exercises for the trapezius and serratus anterior muscles. *J Orthop Sports Phys Ther* 33(5):247–58. https://pubmed.ncbi.nlm.nih.gov/12774999/ — the shoulder shrug gives the highest upper-trapezius EMG of ten exercises.
- **[Pizzari 2014]** Pizzari T, Wickham J, Balster S, et al. Modifying a shrug exercise can facilitate the upward rotator muscles of the scapula. *Clin Biomech* 29(2):201–5. https://pubmed.ncbi.nlm.nih.gov/24342452/ — a shrug with the arms raised (upward-rotation shrug) raises upper and lower trapezius over the standard shrug; basis for the overhead shrug.
- **[Castelein 2016]** Castelein B, et al. EMG of scapular muscles in overhead exercises (overhead shrug, retraction overhead). *Man Ther* 2016 (abstract only seen). https://pubmed.ncbi.nlm.nih.gov/26409441/ — overhead shrug: upper trapezius as high as other overhead exercises, levator scapulae and rhomboids lower.
- **[Lake 2014]** Lake JP, Mundy PD, Comfort P. Power and impulse applied during push press exercise. *J Strength Cond Res* 28(9):2552–9; described with Soriano MA et al. 2024, Kinetics and kinematics of the push press, push jerk, and split jerk. https://eprints.chi.ac.uk/id/eprint/7743/ — the dip is a shallow countermovement (quarter squat), the drive extends hips, knees and ankles; torso stays vertical.
- **[Soucie 2011]** Soucie JM, et al. Range of motion measurements: reference values. *Haemophilia* 17(3):500–7. https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html — elbow flexion ~145–150°, forearm pronation/supination ~75–85° each in healthy men.
- **[Physiopedia ROM]** Range of Motion Normative Values. https://www.physio-pedia.com/Range_of_Motion_Normative_Values — forearm pronation and supination 80° each, wrist radial deviation 20°, ulnar deviation 30° (AAOS values).
- **[Schoenfeld 2015]** Schoenfeld BJ, Ogborn DI, Krieger JW. Effect of repetition duration during resistance training on muscle hypertrophy. *Sports Med* 45(4):577–85. https://pubmed.ncbi.nlm.nih.gov/25601394/ — 0.5–8 s reps grow muscle alike; the tempo below is presentation.
- **[ACE renegade row]** ACE Exercise Library, Renegade Row. https://www.acefitness.org/resources/everyone/exercise-library/355/renegade-row/ — the exercise's only authoritative description found: hands on dumbbells under the shoulders, legs straight behind about shoulder-width, row one dumbbell while bracing on the other.
- **[Floor fly / pullover descriptions]** PureGym, Dumbbell floor fly, https://www.puregym.com/exercises/chest/chest-fly/dumbbell-floor-fly/ ; Motra, Dumbbell floor fly, https://motra.com/exercises/dumbbellFloorFly ; Healthline, Dumbbell pullover (floor variant), https://www.healthline.com/health/fitness/dumbbell-pullover ; Muscle & Strength, Dumbbell pullover, https://www.muscleandstrength.com/exercises/dumbbell-pullover.html — the floor versions' setup: supine, knees bent, feet flat; the fly ends when the upper arms touch the floor; the pullover ends with the dumbbell near the floor behind the head.
- **[Seated ER descriptions]** Muscle & Strength, Knee-to-elbow dumbbell external rotation, https://www.muscleandstrength.com/node/49707 ; Motra, Dumbbell bench-supported shoulder external rotation, https://motra.com/exercises/dumbbellBenchSupportedShoulderExternalRotation ; The Prehab Guys, Soldier external rotation, https://library.theprehabguys.com/vimeo-video/soldier-external-rotation-dumbbell/ — seated on a bench, one foot up, elbow on the knee at shoulder height and 90°, forearm rotates from forward to vertical.
- **[Hammer forearm exercises]** Physitrack, Forearm pronation/supination strengthening with hammer, https://au.physitrack.com/home-exercise-video/forearm-pronation%252fsupination-strengthening%252c-with-hammer%253b-01 ; The Prehab Guys, Wrist radial deviation – hammer, https://library.theprehabguys.com/vimeo-video/wrist-radial-deviation-hammer/ ; ExRx lever pronation / supination, https://exrx.net/WeightExercises/Pronators/LVSeatedPronation , https://exrx.net/WeightExercises/Supinators/LVSeatedSupination — the end-loaded lever's setup (forearm on the thigh, weight end up, rotate to horizontal).
- **[Fat Gripz]** Rogue Fitness product guides: Fat Gripz Pro 2.25 in (5.7 cm) outer diameter × 5 in long; Extreme 2.75 in (7 cm); One 1.75 in. https://support.roguefitness.com/hc/en-us/articles/47739868789652-Product-Guide-Fat-Gripz-Extreme ; https://www.elitefts.com/fat-gripzr.html
- **[Spin-lock handle]** Body-Solid Tools adjustable dumbbells (14 in handle, 4.5 in grip, 1 in bar), https://bodysolid.com/home/BSTADBPR/Body-Solid_Tools_Adjustable_Dumbbells/Features ; CAP 14 in solid dumbbell handle, https://www.ironcompany.com/regular-solid-14in-dumbbell-handles — the plate-loaded adjustable dumbbell and wrist bar dimensions.
- Repo: `exercise-motion/docs/form/arms.md`, `shoulders-core.md`, `presses.md`, `pulls.md` (existing measured form for the standing curls, lateral raise, seated dumbbell press, rows), `src/exercises/_standing-curl.ts`, `_dumbbells.ts`, `_dumbbell-press.ts`, `_arms.ts`, `_tempo.ts`, `standing-dumbbell-lateral-raise.ts`, `single-arm-dumbbell-row-elbow-in.ts`, `smith-machine-shrug.ts`, `cable-rope-overhead-triceps-extension.ts`, `push-up.ts`.

Web tools were available (search only; no page fetches). Numbers marked "estimated" are geometry worked out from the rig's lengths, not from a source.

## Equipment

No canonical machine or prop is listed as missing: `equipment-map.ts` draws "fat grip" and "plate-loaded adjustable dumbbell" labels as the hex dumbbell. That mapping is what makes 9 exercises unrepresentable as written, so this section asks for three small additions to the prop library rather than new machines.

### Hex dumbbell (`prop-dumbbell`, built)

Used by all 52. One handle anchor, `grip` (axis X through the origin, radius 0.016, length 0.13, style `bar`). What the families need from it:
- **Two dumbbells** (`dbL`, `dbR`) for every two-handed family; **one** for the single-arm, side-bend, pullover, two-hands-one-dumbbell overhead extension and every forearm exercise.
- **A dumbbell standing on end** at the start of the pinch curls (catalog setup only; the rep itself is in the hand).
- **The one-size mesh** reads 22.5 kg. For loads of 4–10 kg (raises, kickbacks, pinch curls) it looks twice too big, and its 0.162 m head reach is what drives most clip risks below (cross-body curls into the chest, overhead extensions into the head, raises into the thighs). Not a blocker; worth a second, smaller mesh (a 10 kg hex dumbbell is about 0.27 m long with heads ~0.11 m across flats; unsourced, typical of commercial hex sets) if the raises read wrong.

### Additions recommended

1. **Fat-grip sleeve** (catalog: "Fat Grip Attachment(s)", equipment ids `27d5c6f170d880a1ba5dc4c39d525c0a`, `19e5c6f170d880adb2cac693d9eceb51`; 2 exercises). A split rubber cylinder over the handle: outer diameter 57 mm (Fat Gripz Pro 2.25 in; 70 mm Extreme, 44 mm One), length 0.122–0.127 m (4.8–5 in), 0.45 kg each [Fat Gripz]. It fills the 0.13 m handle between the heads. Model as a variant of the dumbbell prop: `dumbbellProp(id, { fatGrip: true })` adding a `rubber` cylinder of radius 0.0286 m, length 0.125 m on the handle, and changing the `grip` handle's radius to 0.0286 so the finger wrap opens. A 1.78 m man's hand (~19 cm long) wraps a 180 mm circumference only partly: thumb and fingertips do not meet, which is the point of the exercise. No moving parts.
2. **One-side-loaded lever** (catalog: "Plate-loaded adjustable dumbbell", "Plate-Loaded Wrist Bar" `3015c6f170d8808e8420c9b5983f8b93`, "Hammer", "End-loaded baseball bat"; 5 exercises). What the exercises need is a handle with the weight at one end, held by the other end. A plate-loaded wrist bar: a 1 in (25.4 mm) steel bar about 0.36–0.46 m long (14–18 in) with a knurled grip section of ~0.115 m (4.5 in) at the empty end, one collar and a sleeve for 1 in plates at the other [Spin-lock handle]; bar 1.8 kg (catalog `weightKg`). New prop `prop-wrist-bar`: bar radius 0.0127 m (the knurl ~0.015), length 0.40 m; a `grip` handle centred 0.06 m from the empty end; plates on a sleeve whose centre sits 0.30 m from the grip centre. A 2.5 kg standard 1 in plate is ~0.19 m across and 0.02 m thick (unsourced, typical). Load the handle as a weight at the plates' centre, not at the grip: with 2.5 kg of plates and the 1.8 kg bar, the torque about the grip is about 2.5 × 0.30 + 1.8 × 0.14 ≈ 1.0 kg·m (≈ 10 N·m) when the bar is horizontal, which is what the pronators and supinators resist. This needs a load attachment the engine has today only as a weight at an anchor: either a load anchor on the prop (a point that rides the carried prop) or a `grip` load plus a moment. Recommend a prop-carried load point; see the forearm families' engine notes. No moving parts; the whole prop turns with the hand.
3. **A grasp on a dumbbell head** (3 exercises: the two pinch curls, the two-handed overhead extension). Two new handle anchors on `prop-dumbbell`, both on head `head_L` (the one at +X): `head_top`, the end face (centre at +0.162 along the handle axis, palm normal along +X, style `pinch`, "radius" the head's 0.081) for a palm-down pinch on a dumbbell standing on end; and `head_cup`, the inner face of the same head (centre at +0.065, the head's face toward the handle, palm normal −X, style `open` or `flat-floor`) for two palms pressed up under the top head with the thumbs round the handle. `pinch` and `open` already exist as `HandGrip` styles (`src/contracts.ts`); the grasp only needs a handle whose axis and palm normal describe a face instead of a bar. QA's grasp check (handle axis against rendered grip centre) needs a "face" mode for these, measuring the palm plane against the face.

### State the existing equipment needs

- **Floor** (y = 0): the lying and seated-on-floor families (floor presses, floor fly, skull crusher, pullover, Z presses, side-lying ER, renegade row). No spec lies on the floor yet; `POSTURE_HINTS.supineFloor` (root.y 0.115, root.pitch −88, hips 55°, knees 95°) exists. An exercise mat (catalog option, ~1.8 × 0.6 m × 6–10 mm) is optional and not modelled; leave it out.
- **Flat bench** (`adjustableBenchMachine({ backAngleDeg: 0 })`, seat flat): single-arm kickback (knee and hand on the bench, as in `single-arm-dumbbell-row-elbow-in.ts`: bench along the lifter, centre 0.17 m to the non-working side, knee at z −0.30, hand at z +0.17); seated external rotation and the three seated forearm rotations (sit across the seat end, sit bones at seat height ~0.44 m; `POSTURE_HINTS.seated` root.y 0.505).
- **A vertical surface to lean on** for the lean-in lateral raise (catalog: "a cable station's vertical beam, power rack, or wall"). Use `power-rack` upright (built) or nothing but a palm contact on a vertical plane at shoulder height; see that family.

## Families

Shared by every family unless it says otherwise:
- **Tempo.** Lift 1.3–1.5 s, a 0.3–0.4 s pause where the working muscle is shortest, lower 1.8–2 s, never faster than the lift (`LIFT_FIRST` / `LOWER_FIRST` in `_arms.ts` for the arm isolation lifts, `hypertrophyTempo` in `_tempo.ts` for the rest) [Schoenfeld 2015; `docs/form/arms.md`]. Every catalog entry here asks for a controlled lowering ("you should avoid letting gravity abruptly swing the dumbbells down"): check `controlled-lowering`.
- **Standing.** `support: { kind: "standing" }`, `required: solesOnFloor()`, `plantBothFeet(body, stanceX, -0.04, …)`. Hip-width stance = heels ±0.12 m; shoulder-width = ±0.17 m (the lateral raise uses 0.17, the curl 0.165 and 0.12).
- **Dumbbells in the hands.** `graspProp(side, "db"+side, propHandles("prop-dumbbell").grip)`, `carryProp` in `propState`, `loads: [{ anchor: "grip_"+side, share: 1, grip: "hang" | "press" }]` (`hang` when the dumbbell hangs from the fingers, `press` when it sits on the heel of the hand above the forearm), `dumbbellsClearOfBody` / `dumbbellsOffTrunk` (`_dumbbells.ts`) so heads stay out of thighs and trunk.
- **Shoulders set** (`holdShouldersSet`, `checkShouldersSet`, `clavicle.elev` −6..10, `clavicle.prot` −14..8) on every arm isolation lift where the catalog says the rest of the body stays still.
- **Unilateral reps.** The right arm works (the existing single-arm row uses the right), the free hand hangs relaxed at the side (`grips: { L: "relaxed" }`), `laterality: "unilateral"`, and `mirrored` is dropped. Alternating reps are `laterality: "alternating"` and need waypoints (below).

### Family: Standing dumbbell curls (9 exercises; nearest builder: `src/exercises/_standing-curl.ts`, specs `standing-dumbbell-biceps-curl.ts`, `standing-dumbbell-hammer-curl.ts`)

**Movement.** Stand upright, heels ±0.12 m (hip width) or ±0.165 m (shoulder width), knees 3–10°, torso within ±4° of vertical. Start: arms hanging, `shoulder.elev` 8–12, `shoulder.plane` ~30, `elbow.flex` 3–7, upper arm 4–7° forward of plumb seen from the side, wrist 0 ± 8. End: `elbow.flex` ≥ 130 (forearm against the biceps; 145–150 is passive maximum [Soucie 2011]), upper arm still 4–7° forward and ≤ 20° out to the side, `shoulder.elev` ~10. The grip sits ~0.59 m from the shoulder joint at the bottom (upper arm 0.331 + forearm 0.26 m, the grip centre a few cm past the wrist; estimated), passes ~0.35 m in front of the elbow at 90°, and ends ~0.10–0.12 m in front of the shoulder at the top (estimated). What stays still: feet, legs, trunk, shoulder girdle and the upper arm's turn about its length (`steady: elbowHingeYaw`). The variants differ only in what the forearm does and where the forearm travels:
- **Fixed grip** (reverse, single-arm underhand, fat-grip hammer): `forearm.pron` held at one value: underhand −80 ± 5 (palms forward), reverse +80 ± 5 (palms back at the bottom, down at 90°), hammer 0 ± 10.
- **Supinating grip** (alternating curl, fat-grip biceps curl): `forearm.pron` 0 at the bottom → −80 at the top, rising with the elbow's bend, and back to 0 on the way down. The catalog says "simultaneously rotate", so tie it to progress (e.g. pron = −80 × (elbow.flex − 5)/(top − 5)), not a step.
- **Rotate at the ends** (Zottman, inverse Zottman): the forearm turns only while the elbow is still at the top or bottom. Zottman: up underhand (−80), at the top turn to overhand (+80, a 160° turn inside the ±85 limit), lower overhand, at the bottom turn back to underhand. Inverse Zottman: up neutral (0), at the top turn to underhand (−80), lower underhand (palms up at 90°, forward at the bottom), at the bottom turn back to neutral. These are four-waypoint cycles.
- **Cross-body hammer** (single-arm and alternating): neutral grip held (`forearm.pron` 0 ± 10); the hand travels "upward and across the front of your torso toward your opposite shoulder". To get there the upper arm comes 10–20° forward of the trunk and turns in: `shoulder.twist` +30..+50 at the top, `shoulder.plane` ~95–110 (forward, slightly across). End: `elbow.flex` 120–135, grip centre at or up to 5 cm past the midline, 0.12–0.20 m in front of the sternum, at about lower-chest height; the palm faces the torso (catalog 1.1). The dumbbell's inner head must clear the chest by ≥ 1 cm.

**Engine notes.**
- Support `standing`; grasps on both dumbbells' `grip`, styles `bar`; loads `grip_*`, `hang`, share 1. Two-key rep for the fixed-grip and supinating variants; `effort: true` as the existing builder.
- The builder locks `forearm.pron` (`lockAngle`) and checks it every frame; the supinating variants need that replaced by a progress-tied ramp and two point checks (neutral at the bottom, underhand at the top). The grip check's `handle` range (`handleOffAcross`) must widen with the turn: ~90° off across (front to back) at the bottom for neutral, ~0–20° at the top underhand.
- The fat-grip variants need the fat-grip sleeve (Equipment 1). Without it they are indistinguishable from the plain curls.
- The cross-body variants need the builder's `handAcross` goal reversed (it keeps the hand in front of its own elbow, −4..4 cm) to a range of +15..+30 cm toward the midline at the top, the `upperArmForward` band raised to 10–20°, and `steady: elbowHingeYaw` dropped (the catalog has the shoulder turn in). Keep `dumbbellsOffTrunk` on, with `chest` and `abdomen` capsules.
- Alternating and Zottman reps need `waypoints` (`Built.waypoints`, `loopMode: "cycle"`; `src/scene.ts` supports them, no spec uses them yet). Alternating: W0 both hang (neutral) → W1 right at the top (underhand), left hanging → W2 both hang → W3 left at the top, right hanging → back to W0; 1.3 s up, 0.3 s hold, 1.8 s down per arm. The hanging arm keeps every bottom-pose goal. Zottman: W0 bottom underhand → W1 top underhand (1.3 s) → W2 top overhand (0.5 s turn, elbow held) → W3 bottom overhand (2 s) → W4 bottom underhand (0.5 s turn) → W0. Inverse Zottman: same shape with neutral → top neutral → top underhand → bottom underhand → bottom neutral.
- Unilateral (single-arm biceps, single-arm cross-body): right arm works, the left hand hangs free. The catalog's single-arm cross-body setup says "pick up a pair of dumbbells … keeping one dumbbell resting at your side" (a copy of the alternating text); the single-arm biceps curl holds one. Recommend one dumbbell, free left hand relaxed at the side, for both single-arm reps; note the conflict.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Stance | "stand upright with approximately a hip-width stance" (alternating, cross-body, Zottmans, fat grip) or "approximately a shoulder width stance" (reverse, single-arm biceps, single-arm cross-body): heels 24 cm or 33 cm apart ± 4 cm; torso lean ≤ 8° | catalog; `_standing-curl.ts` `stance-width`, `upright-stance` |
| Upper arms fixed | "keeping your upper arm fixed at your side (rather than allowing your upper arm to swing forward)": ≤ 15° forward of plumb, swing ≤ 15° (existing builder); cross-body: "position your upper arm slightly in front of your body", 10–25° forward | catalog; `docs/form/arms.md` |
| Bottom | "until your elbow has returned to an extended position": `elbow.flex` ≤ 8 | catalog; Pedrosa 2023 via `arms.md` |
| Top | "After your elbow has fully flexed" / "forearms touching your biceps": `elbow.flex` ≥ 130 (cross-body ≥ 120: the hand travels across the chest and meets it first) | catalog; Soucie 2011 |
| Grip, fixed | reverse: "palms … facing behind you … Maintain this reverse grip": `forearm.pron` ≥ +70 every frame; single-arm biceps: "palm … facing forward … Maintain this underhand grip": ≤ −70; fat-grip hammer, cross-body: "palms facing in toward each other": −15..+15 | catalog |
| Grip, turning | alternating / fat-grip biceps: neutral (−15..15) at the bottom and ≤ −65 at the top ("palm facing back toward you when your elbow is fully flexed") | catalog |
| Grip, Zottman | underhand ≤ −65 on the way up (palms up at 90°); overhand ≥ +65 on the way down (palms down at 90°); the turn happens with `elbow.flex` ≥ 120 at the top and ≤ 15 at the bottom | catalog |
| Grip, inverse Zottman | neutral −15..15 on the way up; underhand ≤ −65 on the way down ("palms … facing upward when your forearms are parallel to the ground") | catalog |
| Wrists | "Keep your wrists straight": `wrist.flex` within ±20 (the curls hold ±8 by goal); the Zottman's overhand lowering is where the wrist extensors work, so hold it | catalog; `arms.md` |
| Shoulders | No shrug or roll: `shoulders-set` | `arms.md` |
| Cross-body path | grip ends 0–5 cm past the midline, ≥ 10 cm in front of the chest surface, dumbbell head ≥ 1 cm off the chest | catalog ("toward your opposite shoulder"; "allow the dumbbell to clear your torso") |
| Free arm (alternating) | "keeping one dumbbell resting at your side with an extended elbow": idle elbow ≤ 10°, upper arm ≤ 10° off plumb, while the other arm curls | catalog |
| Tempo | lift 1.3 s, lower ≥ 1.8 s | `arms.md` |

**Muscles.** Catalog: primary biceps (long and short heads, brachialis, brachioradialis) for all nine; secondary forearms for reverse, Zottman, both fat-grip curls. Measured: supinated and neutral grips load the biceps alike; the brachioradialis takes more of the work as the forearm turns over [Kleiber 2015]; a pronated (reverse) grip gives the lowest biceps activity and does not raise the brachioradialis over the supinated grip in trained men [Coratella 2023]; the alternating dumbbell curl works biceps and brachioradialis through the whole range, the lowering well below the lift [Marcolin 2018]. Fat grips leave curl EMG unchanged and lower the weight lifted [Krings 2021]. In the model, expect the brachioradialis (shown on the forearm) to read at or above the biceps on the hammer and reverse variants (`arms.md` saw 75% vs 73% on the hammer curl), and the wrist extensors to work on the Zottman's overhand lowering and the reverse curl. Front delts should stay modest (upper arm 4–7° forward), higher on the cross-body variants.

**Clipping and realism risks.**
- Dumbbell heads into the thighs at the bottom: on a neutral grip the head faces forward and clears; underhand, reverse and Zottman the handle runs across and the inner head sits 0.162 m inside the grip, right where the thigh is. The builder's `armOut` (upper arm out ≤ 20°) and `dumbbellsClearOfBody` handle it; real lifters carry the dumbbells slightly out to the side of the thighs.
- Cross-body top: the inner head (pointing up) passes the opposite pec and the chin; the outer head points down into the belly. Real lifters bring the upper arm forward (catalog 1.2), not just across. Hold the inner head ≥ 1 cm off the chest capsule; check the chin.
- Forearm into the upper arm at full flexion (> 140°) with a muscular arm: stop at 130–140.
- Zottman's top turn: with the elbow at 130° and the dumbbell near the shoulder, turning the forearm swings both heads through ~160°; the outer head passes the front delt and the inner head the chest. Turn with the hand 10–15 cm in front of the shoulder (elbow ~120–125°) so they clear.
- Fat grip: the rendered fingers must not close through the 57 mm sleeve; needs the larger handle radius.
- The idle hand's dumbbell in the alternating rep must stay still; a frame-to-frame twitch shows as `muscle-flicker`.

**Variants.**

| slug | Differs from base (exact settings) | Default load (80 kg trained, ~10 controlled reps) | Tempo | Unilateral | Conflicts / open questions |
|---|---|---|---|---|---|
| alternating-dumbbell-biceps-curl | heels ±0.12; supinating grip 0 → −80 per arm; waypoints alternating R then L | 12 kg perSide | per arm 1.3 up / 0.3 / 1.8 down, the other arm idle | alternating; idle arm hangs straight, neutral grip | Catalog laterality "unilateral", metrics repsPerSide; engine `alternating`. Reference photos: neutral at the bottom, the working forearm turning as it rises (matches). |
| alternating-cross-body-dumbbell-hammer-curl | heels ±0.12; neutral grip held; cross-body path (twist +30..50, upper arm 10–20° forward, grip to the midline, top elbow ≥ 120); alternating waypoints | 12 kg perSide | as alternating | alternating | Catalog 2.0 says "the dumbbell and your upper back at your side": read "upper arm". |
| single-arm-dumbbell-biceps-curl | heels ±0.165; one dumbbell in the right hand; underhand −80 held; two-key | 12 kg total | lift-first base | right works; left hand relaxed at the side, no dumbbell | — |
| standing-single-arm-cross-body-dumbbell-hammer-curl | heels ±0.165; one dumbbell, right hand; cross-body path; two-key | 12 kg total | base | right works; left relaxed | Setup text says "pick up a pair of dumbbells … keeping one dumbbell resting at your side" (copied from the alternating entry); metrics say `weight` (one implement). Use one dumbbell. |
| standing-dumbbell-reverse-curl | heels ±0.165; overhand +80 held | 8 kg perSide | base | — | Catalog says biceps trained "somewhat less effectively" (matches Coratella 2023). |
| standing-dumbbell-zottman-curl | heels ±0.12; 4-waypoint cycle underhand up / overhand down | 8 kg perSide (limited by the overhand lowering) | 1.3 up, 0.5 turn, 2.0 down, 0.5 turn | — | Catalog secondary joint action wrist extension: hold the wrist straight while lowering overhand. |
| standing-dumbbell-inverse-zottman-curl | heels ±0.12; 4-waypoint cycle neutral up / underhand down | 10 kg perSide | as Zottman | — | Catalog says step 1 (turn palms in) happens at the start of each rep, i.e. at the bottom: matches the cycle. |
| standing-fat-grip-dumbbell-biceps-curl | heels ±0.12; fat-grip sleeve; supinating grip 0 → −80 (two-key, ramp) | 8 kg perSide | base | — | Needs the sleeve (Equipment 1). "Maintain a tight grip … with straight wrists": wrist ±10. |
| standing-fat-grip-dumbbell-hammer-curl | heels ±0.12; fat-grip sleeve; neutral 0 held | 10 kg perSide | base | — | Needs the sleeve. |

### Family: Pinch-grip curls (2 exercises; nearest builder: `_standing-curl.ts`)

**Movement.** The dumbbell is held by one head, palm down on its end face, fingers spread and pinching the hex head, handle hanging vertically below the hand at the start. Stand upright, heels ±0.12 m ("near hip-width"), arms by the sides, elbows straight, `forearm.pron` ~+70..+85 at the bottom (palm facing back/down onto the head's face; the catalog says "palms directed down" with the handle vertical). Curl with the upper arm fixed (≤ 15° forward) while keeping the handle "fairly aligned with your forearms": at 90° of elbow the forearm is level and the handle mostly horizontal, which "will require cocking your wrists back and pointing your palms forward": `wrist.flex` ≈ −60..−80 (extension) at 90° of elbow, the palm facing forward (the hand stays square to the forearm's axis like a fist on a stick). At the top (`elbow.flex` ≥ 125) the handle angles up like the forearm. Lowering, resist letting the wrist straighten: keep the handle along the forearm to the bottom. The handle stays within ~20° of the forearm's line through the rep. This is a curl with a near-maximal, constant wrist extension; the wrist extensors work isometrically (catalog description).

At the bottom the handle points straight down, its lower head about 0.16 + 0.32 = ~0.48 m below the palm (estimated: palm on the top face, handle 0.13 m, both heads 0.096 m) — i.e. near knee height for this rig; it must clear the thigh to the side.

**Engine notes.**
- Grasp on `head_top` of the dumbbell (Equipment 3), style `pinch`. The engine carries props from the grasp, so the prop's orientation follows the hand: with the palm on the end face, the handle runs along the palm normal, i.e. along the forearm's line when the wrist is extended ~70° and the hand points down the forearm. Check that `carryProp` honours a palm normal along the handle axis.
- Load at `grip_R`/`grip_L` is wrong by up to 0.24 m: the dumbbell's centre of mass is 0.16 m from the palm along the handle. Put the load at the prop's centre (a prop-carried load point; same engine gap as the forearm family) or accept the error and note it.
- `wrist.flex` limit is −85..80: −70 is inside it. Pin the wrist with `angleWithin(wrist.flex, −80, −55)` and a handle-along-forearm goal (angle between handle axis and forearm ≤ 20°).
- Two-key rep, `effort: true`. Single-arm: right works, left free (catalog "keep your free arm wherever you prefer").
- The 22.5 kg mesh head (0.14 m across flats) is a wider pinch than a real 7.5 kg head (~0.10 m): looks a stretch; a smaller mesh fixes it.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Grip | "Spread your fingers apart, and firmly grasp the top end of each dumbbell with your palms directed down": palm within 2 cm of the head's end face, every frame | catalog |
| Handle along forearm | "keep the dumbbells' handles fairly aligned with your forearms": angle handle↔forearm ≤ 25° every frame | catalog |
| Mid-curl | "When your elbows are bent by about 90 degrees … the dumbbells' handles should be mostly horizontal": handle within 20° of horizontal when `elbow.flex` is 80–100 | catalog |
| Wrists cocked | "cocking your wrists back and pointing your palms forward": `wrist.flex` ≤ −50 (extension) from the first third to the end of the lift | catalog |
| Top | handles "angled upward like your forearms"; `elbow.flex` ≥ 125 | catalog |
| Upper arms | "Keep your upper arms fixed by your sides": ≤ 15° forward, swing ≤ 15° | catalog |
| Lowering | "resist letting your wrists straighten": `wrist.flex` ≤ −50 until `elbow.flex` < 30 | catalog |

**Muscles.** Catalog: primary forearms (intrinsic hand muscles, finger flexors FDS/FDP, flexor pollicis longus), secondary biceps; joint actions elbow flexion, gripping, wrist extension (static). No EMG study of the pinch-grip curl found. Expect wrist extensors (forearm, back) high and constant, elbow flexors working as in a hammer/reverse curl, the finger flexors not modelled (the engine's forearm group covers them).

**Clipping and realism risks.** Hanging handle and lower head against the outer thigh and knee at the bottom (handle vertical 0.48 m long): hold the upper arm 5–10° out to the side. At the top the handle angles up past the face: the free head comes to ~0.45 m from the elbow along the forearm line, beside the head at full flexion; stop at 120–125° if it reaches the ear. Fingers on the hex head must not sink into it.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| pinch-grip-dumbbell-curl | two dumbbells, both hands | 7.5 kg perSide | base, lower ≥ 1.8 s | — | Needs `head_top` grasp; catalog lists metrics `weightPerSide`. |
| single-arm-pinch-grip-dumbbell-curl | one dumbbell, right hand | 7.5 kg total | base | right works; left free at the side | Same. |

### Family: Cheat curls (2 exercises; nearest: `_standing-curl.ts` for the arms, `dumbbell-romanian-deadlift.ts` for the hinge)

**Movement.** Heels ±0.12 m. W0 (load): elbows straight, neutral grip, a short hip hinge — "sit your buttocks back while allowing your knees to bend mildly and your torso to incline slightly forward": torso 15–30° forward of vertical, `hip.flex` 20–35, `knee.flex` 10–20, lumbar flat (`lumbar.flex` −5..+5), dumbbells hanging in front of/beside the thighs. W1 (top): "Thrust your hips forcefully forward … bring your torso into a vertical position with your knees straightened" while the elbows curl to ≥ 130, upper arms "swing forward mildly" (10–25° forward of the trunk), grip turning to underhand (−80) for the cheat curl, staying neutral for the hammer cheat curl; torso 0 ± 5°, no lean back. W2 (bottom, upright): lower "in a controlled manner" with "torso upright and hips stationary as only your arms move", elbows to ≤ 8, grip back to neutral. Then hinge again (W0). The hip moves only in W2→W0→W1; the arms lower with the trunk still.

**Engine notes.** Not a two-key rep: three waypoints, `loopMode: "cycle"`: W0 → W1 0.7 s (fast, "forcefully"), hold 0.2 s → W2 2.0 s (slow lowering, the point of the exercise) → W0 0.8 s (hinge back). Support `standing`; loads `hang` at the grips; `support.leans` for the dumbbells against the thighs in W0 (`{ anchor: "grip_L", on: "hip_L", within }`) if they touch. The engine poses quasi-statically, so the momentum that lifts the weight is not modelled: the shoulder and elbow flexors will read as if the curl were strict in W0→W1. Depict honestly as a hinge-assisted curl at a slow-ish drive; say in the spec that the momentum isn't simulated. Keep the cheat curl's turning grip tied to progress as in the supinating curls.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Hinge | "sit your buttocks back … knees to bend mildly … torso to incline slightly forward": torso 15–30° forward, knees 10–20° at W0 | catalog |
| Flat back | "keep your lower back flat or mildly arched": `lumbar.flex` −10..+5 every frame (`checkFlatBack`) | catalog |
| Drive to vertical | "bring your torso into a vertical position with your knees straightened": torso ≤ 5° from vertical, knees ≤ 8° at W1 | catalog |
| No lean back | "Refrain from leaning back through excessive lower back arching": torso never > 5° behind vertical, `lumbar.flex` ≥ −10 | catalog |
| Elbows swing mildly | "Allow your elbows to swing forward mildly": upper arm 10–30° forward at W1 | catalog |
| Top | "elbows fully bent as your forearms are contacting your biceps": `elbow.flex` ≥ 130; cheat curl underhand ≤ −65, hammer neutral −15..15 | catalog |
| Strict lowering | "Keep your torso upright and hips stationary as only your arms move during the descent": torso and hip angle change ≤ 4° over W1→W2 | catalog |
| Bottom | "elbows straight … neutral grip by your sides": `elbow.flex` ≤ 8, pron −15..15 at W2 | catalog |
| Lowering tempo | lowering (W1→W2) ≥ 1.5 s and longer than W0→W1 | catalog ("you should not let gravity just swing the dumbbells back down") |

**Muscles.** Catalog: biceps (all heads, brachialis, brachioradialis). No study found. The hip extensors (glutes, hamstrings) and erectors will work in W0→W1; they are not listed, so QA's `muscle-mismatch` may fire: the catalog lists only primary biceps, but the hinge is part of the exercise; add the hip extensors as expected muscles in `src/measured.ts` only if a source supports it (none found) — otherwise leave the warning and report it.

**Clipping and realism risks.** Dumbbells against the front of the thighs in the hinge (W0) and as the hips drive through them: let them rest on the thighs (`leans`) rather than pass through. Underhand at the top: heads near the front delts. Elbows swinging forward + hips forward can make the dumbbells pass through the belly mid-curl: keep `dumbbellsOffTrunk`.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts |
|---|---|---|---|---|---|
| dumbbell-cheat-curl | grip neutral → underhand on the way up, back to neutral on the way down | 14 kg perSide | 0.7 up / 0.2 / 2.0 down / 0.8 re-hinge | — | Metrics `repsPerSide` though bilateral; momentum not simulated. |
| dumbbell-hammer-cheat-curl | neutral held ("Maintain this neutral grip … throughout the set") | 16 kg perSide | same | — | Same. |

### Family: Floor presses (3 exercises; nearest builder: `src/exercises/_dumbbell-press.ts` with `kind: "bench"`, spec `neutral-grip-dumbbell-bench-press.ts`)

**Movement.** Lie supine on the floor (`POSTURE_HINTS.supineFloor` but legs straight: `hip.flex` 0–5, `knee.flex` 0–5, `ankle.dorsi` −20..−30 so the heels rest on the floor; the catalog's photo shows straight legs on a mat). Heels, buttocks, upper back and head on the floor; shoulder blades pinched ("proud chest"): `clavicle.prot` −15..−5, a small lumbar arch (`lumbar.flex` −10..0). Top (start for the hint but the rep's first phase is the lowering): arms vertical over the shoulders, `shoulder.elev` ~88–92 with `shoulder.plane` ~85–95 (forward = toward the ceiling), `elbow.flex` 12.5–14 (the engine's dumbbell-press lockout, `presses.md`), dumbbells over the shoulders, handles across for the pronated variants (palms toward the feet, `forearm.pron` +70..+85), handles along the body for the neutral one (`forearm.pron` 0 ± 10). Bottom: the backs of the upper arms and the elbows rest softly on the floor; forearms vertical; flare 45–75° (upper arm to torso seen from above; neutral grip ≈ 15–30°, "tucked fairly close to your side"). With the shoulder joint ~0.08–0.10 m above the floor (estimated) and the upper arm 0.331 m, the elbow on the floor puts the upper arm ~14–17° below the chest's plane: `shoulder.elev` ≈ flare (45–75), `shoulder.plane` ≈ −15..−20 (behind the frontal plane), `elbow.flex` ≈ 85–100 for a vertical forearm. Grip at the bottom ~0.26 + 0.09 m above the elbow, so the dumbbell's lower edge sits ~0.27 m above the floor (estimated): the floor stops the elbow, not the dumbbell. The press arcs "upward and inward" so lockout is over the shoulders.

**Engine notes.**
- Support `lying` with the floor as the pad: required contacts `sacrum`, `upperBack`, `occiput`, `heel_L/R` with `surfaceY: 0`; `support.passive` the shoulder blades (`clavicle_*`) as on the bench press (pinned between the push and the floor). No `adjustable-bench`. Write a `lieOnFloor(body)` beside `lieOnBench` in `_bench.ts` (pins on the floor plane, `restOnPlane` with normal +Y).
- The bottom is a contact: the upper arm (`upperArmBack_*`, `elbowTip_*`) touches the floor at the bottom key and lifts off as the press starts. Required contact at the bottom key only; at other frames the floor is an obstacle. "softly contact … You will not be bouncing": make it a key goal (`elbowTip_*` y within 0.00–0.01) and a pause of 0.3 s.
- Grasps `grip`, loads `press` (dumbbell on the heel of the hand). Two-key rep; `tempo` lower-first (`LOWER_FIRST`-like 2 s down, 1.3–1.5 s up). The existing press builder's "upward and inward", 12.5–14° lockout and `forearmTilt` goals carry over.
- Single-arm: one dumbbell in the right hand; the left arm rests on the floor by the side (`palmOnFloor` or a forearm contact; "such as resting by your side"); the trunk must not roll toward the loaded side (a `steady` on the pelvis/thorax roll). `laterality: "unilateral"`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Body on floor | "continue keeping your heels, buttock, upper back, and head in contact with the ground": sacrum, upperBack, occiput, heels ≤ 1 cm off y = 0 every frame | catalog |
| Legs | "legs straight out in front of you with straight knees": `knee.flex` ≤ 10 | catalog |
| Blades back | "tightly pulling your shoulder blades back together. Maintain this chest position": `clavicle.prot` ≤ −5 every frame | catalog |
| Flare | "upper arms form approximately 45-75-degree angles with your torso" (`benchFlare`); neutral grip: "keeping it tucked fairly close to your side", 10–35° | catalog |
| Forearms | "Keep your forearms vertical": ≤ 15° off vertical every frame (`forearmTilt`) | catalog |
| Bottom | "until your elbows and upper arms softly contact the ground": elbow tip 0–1 cm above the floor at the bottom key | catalog |
| Lockout | "elbows are fully straightened … dumbbells … vertically over your shoulders": `elbow.flex` ≤ 14, grip within 5 cm of over the shoulder joint in x and z | catalog; `presses.md` (12.5–14° lockout) |
| Wrists | "mostly straight wrists": `wrist.flex` within −25..+10 | catalog |
| Neutral grip | "palm facing in toward your opposite side": `forearm.pron` −15..15, handle along the body (`handleOffBody` ≤ 20) | catalog |
| Tempo | lower ≥ 1.5 s and slower than the lift; 0.3 s pause on the floor | catalog ("avoid slamming your arms onto the ground") |

**Muscles.** Catalog: primary chest (sternocostal and clavicular heads); secondary triceps, front delts. Joint action is shoulder horizontal flexion (pronated) and shoulder flexion (neutral). No floor-press EMG study found; dumbbell pressing EMG is similar to barbell for pectoralis and anterior deltoid [Welsch 2005]. The floor cuts the stretched bottom (no shoulder horizontal extension past the torso's line), so pectoralis peaks lower than on a bench; triceps lead the top half. Single-arm: unilateral pressing raises the contralateral obliques [Saeterbakken 2012].

**Clipping and realism risks.** Upper arm and elbow into the floor (the contact must sit on the surface, not under it); dumbbell inner heads into each other over the chest at lockout (pronated handles across: grips ≥ 0.33 m apart so 2 × 0.162 + 0.02 fit — `dumbbellsClearOfBody`'s pair term); neutral-grip heads into the chest at the bottom (handle along the body: the lower head sits ~0.08 m below the grip; with the grip ~0.30 m above the floor and the chest surface at ~0.20–0.25 m it clears, estimated); single-arm dumbbell over the face if the arm drifts toward the midline.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| dumbbell-floor-press | two dumbbells, pronated (+80), flare 45–75 | 24 kg perSide | 2 s down, 0.3 s on floor, 1.4 s up | — | Photos: legs straight, mat (not modelled). Catalog setup "march your thighs up" is setup only. |
| single-arm-dumbbell-floor-press | one dumbbell right hand, pronated, flare 45–75 | 24 kg total | same | right works; left arm resting on the floor at the side | Metrics `weight`. |
| single-arm-neutral-grip-dumbbell-floor-press | one dumbbell, neutral (0), elbow tucked 10–35° | 22 kg total | same | right works; left resting | "allowing your lower back to arch naturally": `lumbar.flex` −15..0. Primary joint action shoulder flexion. |

### Family: Floor arm isolation: fly, skull crusher, pullover (3 exercises; nearest: `_dumbbell-press.ts` (bench lying), `ez-bar-skull-crusher.ts`)

**Movement.** Supine on the floor, knees bent ~90–95°, feet flat hip-width (`POSTURE_HINTS.supineFloor`: root.y 0.115, root.pitch −88, `hip.flex` 55, `knee.flex` 95, `ankle.dorsi` 10). The skull crusher's catalog text says this; the fly and pullover have no catalog text and every source found uses the same set-up [Floor fly / pullover descriptions].
- **Floor fly.** Start arms vertical over the chest, palms facing (`forearm.pron` 0), `elbow.flex` 15–30 held, dumbbells 5–10 cm apart (not touching). Open the arms in a wide arc out to the sides, elbow bend fixed, until the upper arms touch the floor: `shoulder.elev` 70–85 relative to the trunk, `shoulder.plane` −15..−20 (resting on the floor, as the floor press), the upper arm 60–85° from the torso seen from above, hands ~0.75–0.90 m apart (estimated). Return "in a hugging arc". The elbow bend is constant ±8°.
- **Floor skull crusher.** Start = the top of a neutral-grip press: arms vertical over the shoulders, `elbow.flex` ≤ 10, `forearm.pron` 0, dumbbells on the heels of the palms. Lower by bending only the elbows, upper arms vertical (`shoulder.elev` 88–95, plane 85–95), elbows tucked or slightly flared, until the dumbbells are "just barely above the floor or … gently tap the floor" beside the head. With a vertical upper arm, the elbow sits ~0.42 m above the floor (shoulder joint ~0.09 + 0.331, estimated) and the grip 0.352 m from the elbow; the elbow's 150° limit leaves the grip ~0.115 m and the dumbbell's lower edge ~0.03 m above the floor — "just barely above" is reachable, a tap is not (it needs ~164°). Real lifters reach the floor by letting the upper arms drift back 10–20° (which the catalog forbids). Bottom `elbow.flex` 140–150.
- **Floor pullover.** No catalog text. One dumbbell held in both hands; standard form cups the inner face of the top head with both palms, thumbs round the handle (the "diamond" grip the catalog describes for the two-handed overhead extension), handle vertical over the chest at the start. Start: arms vertical over the chest (`shoulder.elev` ~90, plane 90), elbows slightly bent 10–25 and fixed. Lower the dumbbell in an arc over the face to behind the head until the arms are near the floor: `shoulder.elev` 160–175 (the elevation limit at plane 90 is 180, `body.ts`), dumbbell 2–5 cm above the floor behind the head, then pull it back over the chest along the same arc. Ribs stay down; lower back on the floor (no arch to gain range).

**Engine notes.**
- Support `lying` on the floor as the floor presses, plus the feet planted: `plantBothFeet` with `surfaceY` 0, heels ~0.45 m in front of the hips (estimated for 95° knees), `support.passive` the shoulder blades.
- Fly: two-key, start = arms vertical, end = upper arms on the floor (contact at the end key: `elbowTip_*` or `upperArmBack_*` 0–1 cm above y = 0). Loads `hang` (the dumbbell hangs from the fingers in a fly, palms facing). `effort: true` with the elbow held `angleWithin(15, 30)` and `lockAngle`.
- Skull crusher: two-key, start = lockout, end = bottom; grasps `grip`, loads `press`. Hold the upper arms with a "vertical upper arm" goal (shoulder→elbow within 5° of vertical, as `upper-arms-vertical` in `ez-bar-skull-crusher.ts`). Lower-first tempo (`LOWER_FIRST`).
- Pullover: one dumbbell, both hands on `head_cup` (Equipment 3), `keepGraspSpan` for the two hands on one prop, `support.bars: [["grip_L","grip_R"]]` (two hands, one load). Load: one load `{ anchor: "grip_L", with: "grip_R", share: 1, grip: "press" }` or the prop's centre. If `head_cup` isn't built, the fallback is both hands overlapping on the handle (`grip`, one hand on each half of the 0.13 m handle, palms facing): reads plausibly, but it isn't the standard grip. Two-key (start over chest, end behind head); `mirrored`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Fly: elbows | "elbows slightly bent", bend fixed: `elbow.flex` 15–30, span ≤ 8° | Floor fly descriptions (PureGym, Motra) |
| Fly: bottom | upper arms touch the floor at the end ("on the floor your upper arms stop when they touch the ground"): `upperArmBack_*` ≤ 1 cm off y = 0 at the end key | same |
| Fly: top | hands over the chest, palms facing, dumbbells not touching (≥ 2 cm apart) | same |
| Fly: wrists | neutral: `wrist.flex` ±15 | same |
| Skull: upper arms | "your upper arms remaining in a vertical position": shoulder→elbow ≤ 6° off vertical every frame; shoulder angle span ≤ 8° | catalog |
| Skull: grip | "Direct your palms toward each other": `forearm.pron` −15..15; dumbbells "on top of the bases of your palms … reasonably straight wrists": `wrist.flex` −25..+5 | catalog |
| Skull: bottom | "just barely above the floor or … gently tap the floor": dumbbell lowest point ≤ 5 cm above y = 0, never below 0 | catalog |
| Skull: top | "elbows fully straightened as the dumbbells are vertically above your shoulders": `elbow.flex` ≤ 10, grip within 5 cm of over the shoulder | catalog |
| Pullover: elbows | slightly bent and fixed: `elbow.flex` 10–25, span ≤ 8° | Healthline / Muscle & Strength pullover |
| Pullover: range | from over the chest (arms vertical ± 10°) to behind the head with the dumbbell ≤ 6 cm off the floor | same |
| Pullover: back | lower back stays on the floor: `lumbar.flex` ≥ −10, sacrum ≤ 1 cm off | same ("press your lower back gently toward the floor") |
| All: tempo | lowering ≥ 1.5 s, slower than the return | catalog (skull); shared rule |

**Muscles.**
- Fly: catalog primary chest (both heads), secondary front delts. Peak pectoralis and anterior deltoid similar to presses [Welsch 2005], lower overall than the bench press with the triceps nearly quiet [Solstad 2020]. On the floor the stretched end is cut off; the load is highest near the floor, least over the chest.
- Skull crusher: catalog triceps (all heads). Upper arm at ~90° of elevation: medial head leads, long head works [Kholinne 2018].
- Pullover: catalog primary lats and teres major, secondary chest and rear delts; joint action shoulder extension. The one EMG study found pectoralis major working more than latissimus dorsi in the (barbell) pullover [Marchetti 2011]: QA's measured tiers should accept chest at or above lats. Triceps hold the slight elbow bend.

**Clipping and realism risks.** Fly: dumbbells into each other at the top (keep ≥ 2 cm), the upper arm through the floor at the bottom, hands into the bent knees if the arms open too far down the body (keep plane ≥ −20). Skull crusher: dumbbell inner heads into the head and ears at the bottom (neutral grip: handle runs head-to-toe, heads in front of/behind the grip; the grip ~0.20 m from the midline clears a 0.16 m-wide head by ~4 cm, estimated); the lower head into the floor (≥ 0). Pullover: dumbbell over the face on the way down (the arc passes ~0.25–0.30 m above the nose at 45° of the arc, estimated: keep the elbows fixed so the radius doesn't shrink), the forearms into the head at the bottom, the dumbbell into the floor.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| floor-dumbbell-fly | two dumbbells, neutral, elbows 15–30 fixed, open to the floor | 10 kg perSide | 2 s open, 0.3 s on floor, 1.5 s close, 0.3 s top | — | No catalog instructions; ACE has no entry; form from PureGym, Motra. Legs bent (sources) — the catalog's own floor press uses straight legs; choose bent per sources. |
| floor-dumbbell-skull-crusher | two dumbbells, neutral, upper arms vertical, elbows ≤ 10 → 140–150 | 10 kg perSide | `LOWER_FIRST` (2 s down, 0.3 s, 1.3 s up) | — | A floor tap needs ~164° of elbow: show "just barely above". |
| floor-dumbbell-pullover | one dumbbell, two hands cupping the top head, elbows 10–25 fixed, over chest → behind head | 20 kg total | 2 s down, 0.3 s, 1.5 s up | — | No catalog instructions; sources Healthline, Muscle & Strength. Needs `head_cup` or the overlapping-hands fallback. One source has the hips bridged during the pullover (Healthline); not standard, leave out. |

### Family: Standing dumbbell overhead presses (3 exercises; nearest builder: `src/exercises/_dumbbell-press.ts` with `kind: "overhead"`, spec `seated-dumbbell-overhead-press.ts`)

**Movement.** Stand upright, heels ±0.17 m (shoulder width), knees and hips straight (≤ 5°) and held — "avoid using your legs to help lift the weights or leaning your torso back via lower back arching"; glutes and abs braced; shoulder blades pulled back ("proud chest") through the set: `clavicle.prot` −15..−5. Bottom: dumbbells beside the shoulders, forearms vertical, wrists stacked over the elbows, elbows below the shoulders: `shoulder.elev` ~75–85, `shoulder.plane` = 90 − flare, i.e. 15–30 for the catalog's 60–75° flare, `elbow.flex` 90–105, handles parallel to the upper arms ("the handles of the dumbbells are parallel to your upper arms"), `forearm.pron` ~+60..+80 (palms forward). Top: arms vertical, dumbbells over the shoulders, `shoulder.elev` 165–175, `elbow.flex` 12.5–14 (the engine's press lockout). Neutral grip: upper arms "close to being parallel to each other in front of your body" — flare 0–20, plane 70–90, palms facing, handles front-to-back (`forearm.pron` 0 ± 10); the elbows "naturally arc back toward your shoulders as you press up", so the top is the same as the pronated press. Path: dumbbells rise "upward and inward in an arcing manner", the grips ~0.10 m further apart at the bottom than at the top (estimated from the seated press). Torso: lean back ≤ 5° from vertical, `lumbar.flex` −10..0.

**Engine notes.** The press builder lives on the bench (`lieOnBench`, `benchContacts`); the standing variant needs its support swapped for `standing` + `plantBothFeet` + `solesOnFloor`, the backrest goals dropped, and a torso-lean `within` (−5..+3) with `steady`. Grasps `grip`, loads `press`. Two-key rep, lift first from the bottom (the catalog's start is the shoulders), `hypertrophyTempo("toEnd")` or the press's 2 s / 2.2 s. Single-arm: right arm, left hand relaxed at the side; "Keep your shoulders level": the trunk's lateral bend (`lumbar.bend` + `thoracic.bend`) within ±5° and `clavicle_L.elev` − `clavicle_R.elev` within ±6°; the load off-centre makes the solver lean the trunk away from it, which this check forbids.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Stance | "approximately a shoulder-width stance": heels 30–38 cm apart | catalog |
| Legs | "continue keeping your knees and hips straightened": `knee.flex` ≤ 8, `hip.flex` −5..8 every frame | catalog |
| No lean back | "avoid … leaning your torso back via lower back arching": torso ≤ 5° behind vertical, `lumbar.flex` ≥ −12 | catalog |
| Blades back | "pull your shoulder blades back together, and keep them in this position": `clavicle.prot` ≤ −3 every frame | catalog |
| Flare | pronated: "about 60-75 degrees of elbow flare" at the bottom (`overheadFlare`); neutral: "upper arms close to being parallel to each other in front of your body", flare ≤ 25 | catalog |
| Forearms | "forearms should be in a vertical position throughout the press": ≤ 15° off vertical | catalog |
| Bottom | "elbows being lower than your shoulders": elbow below the shoulder joint by ≥ 3 cm at the bottom key | catalog |
| Lockout | "elbows … fully straightened with your arms directed straight up … dumbbells … vertically over your shoulders": `elbow.flex` ≤ 14, grip within 6 cm of over the shoulder | catalog; `presses.md` |
| Handles | pronated: "handles … parallel to your upper arms" (`handleOffUpperArm` ≤ 20); neutral: palms facing (`handleOffBody` ≤ 20) | catalog |
| Shoulders level (single arm) | "Keep your shoulders level with each other": trunk lateral bend ≤ 5°, clavicle elevation difference ≤ 6° | catalog |
| Tempo | lower ≥ 1.5 s, slower than the press | catalog ("in a controlled manner") |

**Muscles.** Catalog primary front delts; secondary side delts, triceps, upper traps, serratus. Standing dumbbell presses give the highest deltoid EMG of standing/seated × barbell/dumbbell, medial and posterior deltoid 15–24% above seated [Saeterbakken 2013]; standing and unilateral pressing raise the trunk muscles, unilateral the obliques most [Saeterbakken 2012]. Neutral grip: catalog also lists upper pec.

**Clipping and realism risks.** Dumbbell inner heads into the head and ears at the bottom (pronated: handles along the upper arms, inner head 0.162 m inside the grip; the grips must be ≥ 0.25 m from the midline at the bottom, estimated); the heads into each other at the top (pronated: ≥ 0.34 m between grips at lockout or a few cm of inward arc only); neutral grip: the rear head into the front delt and the front head toward the chin at the bottom; the elbows into the ribs on the neutral variant.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| standing-dumbbell-overhead-press | two, pronated, flare 60–75 | 14 kg perSide | 1.5 s up, 0.3 s, 2 s down, 0.3 s | — | Photos: elbows flared, palms forward (matches). |
| standing-neutral-grip-dumbbell-overhead-press | two, neutral, flare ≤ 25 at the bottom | 14 kg perSide | same | — | Photos show handles front-to-back overhead (matches). |
| standing-single-arm-dumbbell-overhead-press | one, right hand, pronated, flare 60–75 | 16 kg total | same | right works; left relaxed at the side | Shoulders-level check. |

### Family: Z presses (3 exercises; nearest builder: `_dumbbell-press.ts` overhead)

**Movement.** Sit on the floor, buttocks and the backs of the heels down, knees straight (`knee.flex` 0–10), legs hip-width or wider (`hip.abd` 10–25), torso upright (thorax within ±5° of vertical) — no backrest. `hip.flex` ≈ 85–95 with straight knees asks for hamstring length; the pelvis tilts back and the lumbar spine rounds a little in most people (`lumbar.flex` +5..+20), but the catalog asks to "maintain the natural curvature of your lower back like when you are normally standing upright", i.e. `lumbar.flex` −10..+5: that sets `hip.flex` near 90 and is the hardest constraint. Arms exactly as the standing press: bottom by the shoulders with forearms vertical and elbows below the shoulders; top straight over the shoulders. Shoulder joint ~0.60 m above the floor (estimated, seated shoulder height).

**Engine notes.** Support `seated` on the floor: `pelvisBottom` and both `heel_*` on y = 0 (`required`), `support.contacts` the heels (rest) so balance can use them; no seat pad, so add a pelvis-on-floor pin like `lieOnBench`'s seat pin with the floor's plane. Root hint: `root.y` ≈ 0.10–0.12 (pelvis centre over the sit bones on the floor; the seated hint is 0.505 for a 0.44 m seat, so 0.505 − 0.44 ≈ 0.07 above the seat plus contact: estimated 0.08–0.10), `root.pitch` 0, `hip.flex` 90, `knee.flex` 3, `ankle.dorsi` −10. Balance: the trunk's lean is held (`steady` + `within(−3, 5)`): "be careful to avoid letting your torso tip backward". Single-arm: right works; the left hand rests on the thigh or out to the side ("held out to the side for balance assistance"); recommend resting on the left thigh (no grasp, `grips: { L: "relaxed" }` and a light contact or none).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Seated on the floor | "buttocks and the back of your heels on the ground … knees straight": pelvisBottom and heels ≤ 1 cm off y = 0 every frame; `knee.flex` ≤ 10 | catalog |
| Upright torso | "keeping your torso upright … avoid letting your torso tip backward … avoid slouching forward or rocking back": thorax within −3..+5° of vertical every frame, span ≤ 4° | catalog |
| Lower back | "maintain the natural curvature of your lower back": `lumbar.flex` −10..+8 | catalog |
| Blades | "pull your shoulder blades back together": `clavicle.prot` ≤ −3 | catalog |
| Flare / handles / forearms / bottom / lockout | as the standing press: flare 60–75 (neutral: upper arms in front), forearms ≤ 15° off vertical, elbows below shoulders at the bottom, `elbow.flex` ≤ 14 at the top | catalog |
| Tempo | lower ≥ 1.5 s, slower than the press | catalog |

**Muscles.** Catalog primary front delts; secondary side delts, triceps, upper traps, upper back, serratus. No Z-press EMG study found. Seated presses read lower in medial and posterior deltoid than standing [Saeterbakken 2013] and lower in superficial trunk muscles [Saeterbakken 2012]; the Z press differs in having no back support, so trunk extensors and hip flexors work to hold the torso up (expect erectors and hip flexors (iliopsoas) active; neither is listed: possible `muscle-mismatch`).

**Clipping and realism risks.** The dumbbells' lower heads into the thighs? No — the dumbbells stay above the shoulders. The risks are the head (as standing), and the legs: with knees straight and 90° hips the rig's thighs may need `hip.flex` close to its posture limits; a heel lift (knees bending) is the usual cheat. Upper arms into the thighs: none.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| dumbbell-z-press | two, pronated, flare 60–75 | 12 kg perSide | 1.5 up / 0.3 / 2 down / 0.3 | — | — |
| neutral-grip-dumbbell-z-press | two, neutral, upper arms in front (flare ≤ 25) | 12 kg perSide | same | — | — |
| single-arm-dumbbell-z-press | one, right hand, pronated, flare 60–75 | 14 kg total | same | right works; left hand on the left thigh | Catalog: free arm "resting by your side or held out to the side". |

### Family: Push presses (2 exercises; nearest: `_dumbbell-press.ts` overhead for the arms, `_squat.ts` for the dip)

**Movement.** Heels ±0.14 m ("shoulder-width to hip-width"), toes straight ahead. Rack: dumbbells by the front of the shoulders, neutral grip, "upper arms … close to being parallel to each other in front of your body", forearms vertical, handles parallel to the upper arms: `shoulder.elev` 30–50, `shoulder.plane` 75–90, `elbow.flex` 130–145, `forearm.pron` 0 ± 10, dumbbells on the heels of the palms (grip ~0.05–0.10 m below and 0.05–0.10 m in front of the shoulder joint, estimated). Dip: a quarter squat with the torso vertical, "Keep the soles of your feet fully in contact", knees over the toes: `knee.flex` 20–30, `hip.flex` 15–25, `ankle.dorsi` 10–18, root drops ~6–9 cm (estimated) [Lake 2014; CrossFit push press]. Drive: knees and hips straighten fast (heels may rise; recommend keeping them down), then the arms press: lockout arms vertical, elbows ≤ 14, knees and hips straight, heels flat. Lower to the rack while "shallowly bend[ing] your knees and hips" (the same dip) to absorb, then stand.

**Engine notes.** Not a two-key rep. Waypoints, `loopMode: "cycle"`: W0 rack, standing (knees ≤ 5) → W1 dip (0.4 s) → W2 legs extended, dumbbells at forehead height, elbows ~90 (0.25 s) → W3 lockout (0.35 s, hold 0.3 s) → W4 rack with knees bent 15–25 (1.5 s, the controlled lowering) → W0 stand (0.5 s). The solver is quasi-static, so the drive's momentum is not modelled and the deltoids/triceps will read as in a strict press between W2 and W3; depict the leg drive by timing only. Support `standing`, `solesOnFloor` every frame (no heel lift: simpler and allowed). Loads `press`. Single-arm: right; free arm "held out to the side for balance" or by the side: recommend by the side; trunk lateral bend ≤ 6°. The grip may turn from neutral to ~+45..+80 as the arms rise: the catalog's photos show the dumbbells turned palms-forward at lockout although the text only states the neutral start. Recommend letting `forearm.pron` go 0 → +60 between W2 and W3 and noting it.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Rack | "palms … facing in toward each other … upper arms … close to being parallel … in front of your body": `forearm.pron` −15..15, elbows in front of the trunk (flare ≤ 25) at W0 | catalog |
| Forearms | "forearms in a vertical position throughout the rep": ≤ 15° off vertical | catalog |
| Dip | "mildly bend your knees in a quarter squat-like manner … maintaining an upright torso": `knee.flex` 15–35, torso within ±8° of vertical, soles flat | catalog; Lake 2014 |
| Knees | "track straight forward toward your toes rather than caving inward": knee centre within ±4 cm of the line heel→second toe (seen from above) | catalog |
| Arms still in dip | "Without moving your arms": elbow and shoulder angles change ≤ 5° W0→W1 | catalog |
| Lockout | "knees, hips, and elbows … fully straightened … elbows and dumbbells … vertically over your shoulders": `knee.flex` ≤ 5, `elbow.flex` ≤ 14, grip within 6 cm of over the shoulder at W3 | catalog |
| Heels | "your heels should be flat on the ground … at the end of the pressing phase": heels ≤ 1 cm at W3 | catalog |
| Lower back | "avoid excessively arching your lower back": `lumbar.flex` ≥ −12 | catalog |
| Catch | re-dip on the way down: `knee.flex` 10–30 at W4 | catalog |
| Lowering | W3→W4 ≥ 1.2 s ("in a controlled manner") | catalog |

**Muscles.** Catalog primary front delts and triceps (lateral, medial heads), secondary side delts, triceps, upper traps, serratus; joint actions include knee extension. Leg drive lowers the upper-body demand relative to a strict press; the quads work in the dip (not listed as primary: expect QA to accept them since knee extension is a listed secondary action — if not, add the quads to `measured.ts` with Lake 2014 as context).

**Clipping and realism risks.** Dumbbells into the face and chin in the rack (neutral grip, front heads 0.162 m forward of the grip: grip must sit ≥ 0.08 m in front of and beside the chin, estimated); dumbbells into the front delts (the catalog notes "bulky dumbbells contacting your shoulders may … determine your end range"). The lower heads hit the chest in the rack if the elbows drop. A heel lift with flat-foot required contacts would fail QA: keep heels down.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| dumbbell-push-press | two dumbbells | 20 kg perSide | waypoints above (≈ 3.5 s cycle) | — | Lockout grip turn (photos) vs neutral (text); metrics `reps, weightPerSide`. |
| single-arm-dumbbell-push-press | one, right | 22 kg total | same | right works; left by the side | Catalog laterality "asymmetrical" (engine type exists). |

### Family: Standing overhead triceps extensions (3 exercises; nearest spec: `cable-rope-overhead-triceps-extension.ts`, form in `docs/form/arms.md`)

**Movement.** Stand upright, heels ±0.17 m (shoulder width), knees ≤ 8°, torso vertical, lower back and neck neutral. Start (top): arms overhead, "upper arms … in a vertical position by the sides of your head", `shoulder.elev` 150–170 relative to the trunk, elbows pointing forward (`shoulder.plane` 60–90; single arm: "forward and out to the side at an angle", plane 30–60), `elbow.flex` ≤ 10 (two-hand single dumbbell: a "slight bend" allowed, ≤ 20). Bottom: only the elbows bend, upper arms still (≤ 8° of shoulder movement), the dumbbell(s) behind the head toward the backs of the shoulders / upper back: `elbow.flex` 120–145 ("It is normal to be able to bend the elbows beyond 90 degrees"). With a 155° upper arm the elbow sits ~0.32 m above the shoulder joint (estimated) and at 135° of bend the grip hangs ~0.25 m below the elbow, about level with the back of the head's crown-to-occiput.
- **Two dumbbells**: neutral grip ("palms facing in toward each other"), dumbbells on the heels of the palms; elbows "chiefly pointing forward"; "If the dumbbells bump into each other, you are flaring your elbows excessively" — so the dumbbells sit side by side behind the head, ≥ 2 cm apart.
- **One dumbbell, two hands**: "both palms … firmly contacting the higher end of the dumbbell", thumbs crossed round the handle, index fingers crossed (a diamond); the dumbbell hangs handle-vertical below the hands, the lower head toward the upper back.
- **One arm**: neutral-ish grip, elbow forward and out; the forearm drops behind the head toward the opposite shoulder.

**Engine notes.**
- Support `standing`; loads `press` (dumbbell on the heel of the palm) for the two-dumbbell and one-arm variants; `{ anchor: "grip_L", with: "grip_R", share: 1, grip: "press" }` for the two-hand single dumbbell with `support.bars`.
- Two-hand single dumbbell needs `head_cup` (Equipment 3) on the top head, the handle vertical; fallback: both hands stacked on the handle (one above the other along the vertical handle), which reads like the "hold the handle with both hands" setup the catalog uses before the diamond.
- The existing cable rep caps `shoulder.elev` at 162 to keep out of the shoulder's gimbal straight overhead (`arms.md`); the same cap applies; "vertical" upper arms in the rig is 150–162 relative to the trunk.
- At the bottom with a neutral grip and the forearm pointing down, the handle runs front-to-back (perpendicular to the forearm, in the sagittal plane): the front head points at the back of the skull. Real lifters let the dumbbell hang with its handle closer to vertical by deviating the wrist; allow `wrist.dev` its range and hold the head 2 cm off the skull with a `keepApart`-style goal (dumbbell head capsule vs `head`). Recommend checking the rendered bottom before anything else.
- Two-key rep, start at the top, lower-first tempo (`LOWER_FIRST`). Single arm: right works, left relaxed at the side (catalog allows a hand on a rack; leave it free).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Upper arms vertical | "your upper arms should remain in a vertical position by the sides of your head": shoulder elevation ≥ 145 relative to the trunk every frame (the cable rep's `arms-overhead` ≥ 140) | catalog; Maeo 2023 |
| Only elbows move | "Essentially all the motion should occur from your forearms hinging at your elbows without any shoulder motion": shoulder angles span ≤ 10° | catalog |
| Elbows forward | two dumbbells / one dumbbell: "elbows tucked in as they are chiefly pointing forward": `shoulder.plane` 55–95; one arm: 25–70 | catalog |
| Bottom | "until you have fully bent your elbows or can lightly tap the back of your shoulders / upper back": `elbow.flex` ≥ 120 | catalog |
| Top | two dumbbells, one arm: "elbows fully straightened … vertically stacked above your shoulders": `elbow.flex` ≤ 10; one dumbbell two hands: "You can finish … with a slight bend": ≤ 20 | catalog |
| Dumbbells apart | "If the dumbbells bump into each other": ≥ 2 cm between them every frame | catalog |
| Trunk | "lower back and neck … near a neutral position": `lumbar.flex` ≥ −12, torso within ±6° of vertical; `checkNeutralNeck` | catalog |
| Shoulders | set: no shrug beyond what arms overhead need (`clavicle.elev` ≤ 25 — overhead arms elevate the girdle; tune from the cable rep) | `arms.md` |
| Tempo | lower ≥ 1.5 s, slower than the press | catalog |

**Muscles.** Catalog: triceps (all heads). Overhead the medial head leads [Kholinne 2018]; the long head is stretched and grows more than at the side [Maeo 2023]. Expect front delts/serratus/upper traps holding the arms up (the cable rep reads them); the catalog lists none, so keep the arms vertical, which minimises the shoulder moment.

**Clipping and realism risks.** Dumbbell heads into the back of the head and neck at the bottom (the main risk); the two dumbbells into each other; the forearms into the head with a narrow elbow line; the elbows into the face (elbows pointing forward come within ~10 cm of the forehead, estimated); the two-hand dumbbell's lower head into the upper back/traps at full bend.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| standing-dual-dumbbell-overhead-triceps-extension | two dumbbells, neutral, elbows forward | 10 kg perSide | `LOWER_FIRST` | — | Catalog "lightly tap the back of your shoulders". |
| standing-dumbbell-overhead-triceps-extension | one dumbbell, both palms under the top head (diamond), handle vertical; top elbow ≤ 20 | 22.5 kg total | `LOWER_FIRST` | — | Needs `head_cup`; the mesh is the 22.5 kg size, so this one looks right. Metrics `weight, reps`. |
| standing-single-arm-dumbbell-overhead-triceps-extension | one dumbbell, right hand, elbow forward and out (plane 25–70) | 10 kg total | `LOWER_FIRST` | right works; left relaxed | — |

### Family: Triceps kickbacks (2 exercises; nearest spec: `single-arm-dumbbell-row-elbow-in.ts` for the bench stance, `dumbbell-romanian-deadlift.ts` for the free hinge)

**Movement.** Torso "fairly close to horizontal": 60–80° forward of vertical (dual, free-standing hinge: knees mildly bent 15–25, `hip.flex` 60–80, back flat; single arm: three-point stance on a flat bench, torso 0–15° off level). Start: upper arm parallel to the ground beside the torso, elbow at ~90°, forearm pointing straight down, neutral grip: `shoulder.elev` 0–25 relative to the trunk with `shoulder.plane` −80..−100 (behind; with a 70° torso the level upper arm is ~20° of extension), `elbow.flex` 85–95, `forearm.pron` 0 ± 10. Lift: only the elbow straightens, the dumbbell arcs back and up to `elbow.flex` ≤ 10 with the arm in one straight line roughly parallel to the floor. The upper arm stays level (± 10° of the horizontal) and still. Lower back to 90°, "no need to bend your elbows beyond 90 degrees".

**Engine notes.**
- Dual: support `standing` hinge as the RDL / bent-over row (shared hinge with the next family: torso `steady`, `checkFlatBack`, knees 15–25, shins near vertical); loads `hang` at the grips; two-key rep starting at 90° (the catalog's start after the "rowing motion" setup).
- Single arm: copy the single-arm row's stance (`BENCH_X` 0.17, `KNEE_Z` −0.30, `HAND_Z` 0.17, right foot at (−0.30, −0.45)), `support.kind: "planted"` with the left knee/shin, left palm (`palmContact` with normal +Y; the catalog allows knuckles too — use the palm) and right foot. Right arm works. Bench state: flat.
- A level upper arm needs the upper arm held against gravity by the rear delts and lats; hold it with an "upper arm level" goal (shoulder→elbow within ±10° of horizontal) and `steady` on the shoulder angle.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Torso | "position your torso at an angle fairly close to horizontal" (dual) / "fairly close to being parallel to the ground" (single): torso 60–90° forward of vertical, held (span ≤ 4°) | catalog |
| Back | "Keep your lower back flat": `lumbar.flex` −10..+8 (`checkFlatBack`) | catalog |
| Knees (dual) | "mildly bend your knees": `knee.flex` 10–30 | catalog |
| Upper arm level | "While keeping your upper arms parallel to the ground": shoulder→elbow within ±12° of horizontal every frame, span ≤ 8° | catalog; ACE / NFPT kickback |
| Start | "elbows should be bent by approximately 90 degrees … forearms directed straight down": `elbow.flex` 80–100, forearm ≤ 12° off vertical | catalog |
| Lockout | "until you have fully straightened your elbows": `elbow.flex` ≤ 10 | catalog |
| Grip | "neutral grip": `forearm.pron` −15..15 | catalog |
| Wrist | rigid, straight: `wrist.flex` ±15 | ACE kickback |
| Three points (single) | "free hand and knee on the bench … foot … on the floor": left knee/shin, left palm on the pad ≤ 1 cm, right sole flat | catalog |
| Body still | "keep the rest of your body stationary": trunk and hip angles span ≤ 4° | catalog |
| Tempo | 1.3 s extend, 0.4 s hold at lockout (the triceps' short position), 1.8 s return | shared; ACE ("hold your arm straight for a one-count") |

**Muscles.** Catalog: triceps (all heads). Kickback triceps EMG ≈ 87% of the best exercise tested, not different from dips [Boehler 2011]; with the shoulder extended the long head is short but works (arm at the side the long head leads [Kholinne 2018]). Rear delts and lats hold the upper arm level (not listed: possible `muscle-mismatch`; the catalog accepts it implicitly with "upper arms parallel"). Erectors and hamstrings hold the dual's hinge.

**Clipping and realism risks.** The dumbbell's inner head into the thigh/hip at the start (forearm hanging beside the hip with neutral grip: heads front-to-back, inner face of the hand ~0.05 m from the thigh, estimated) and as it sweeps back past the buttock at lockout (the grip passes ~0.10 m lateral to the hip); for the single arm, the dumbbell into the bench's edge at the start (the row keeps the hand ≥ 0.09 m right of the midline: `CLEAR_OF_BENCH`). Upper arm into the ribs if the elbow tucks.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| dual-dumbbell-triceps-kickback | free hinge, both arms | 6 kg perSide | 1.3 / 0.4 / 1.8 / 0.3 | — | — |
| single-arm-dumbbell-triceps-kickback | flat bench three-point stance, right arm | 8 kg total | same | right works; left hand on the bench | Catalog allows "knuckles onto the bench": use the palm. |

### Family: Bent-over rows and rear-delt flies (3 exercises; nearest: `_rows.ts`, `chest-supported-dumbbell-row-elbows-out.ts`, `dumbbell-romanian-deadlift.ts` for the hinge, `overhand-grip-cable-rear-delt-fly.ts` for the fly; form in `docs/form/pulls.md`)

**Movement.** Free-standing hip hinge held through the set: heels ±0.12 m (row, "hip-width") or ±0.17 m (flies, "shoulder-width"), knees mildly bent 15–25, shins near vertical, back flat, torso "as close to horizontal as your hamstring flexibility permits" — 60–80° forward of vertical (the RDL reference reaches hip flexion ~80° [Lee 2018 via `hinges.md`]); recommend 70° for the row and the flies. Arms hang straight down from the shoulders at the start (relative to a 70° torso: `shoulder.elev` ~70, `shoulder.plane` ~90).
- **Row**: semi-overhand grip ("palms … angle inward and backward"): `forearm.pron` +30..+50, "the bony bump on the back of each elbow should point diagonally outward and backward". Pull the elbows back, up and ~45° out, shoulder blades together: end `elbow.flex` 80–100, elbows "slightly above your sides" (elbow 0–8 cm above the trunk's back surface line), flare ~45° (upper arm to torso seen from above), forearms near vertical, `clavicle.prot` from +5..+15 (stretched, "Allow the weights to pull your shoulder blades apart") to −15..−25 (squeezed). The dumbbells arc, not straight up.
- **Rear-delt fly**: elbows slightly bent (10–25) and fixed; dumbbells in front of the knees at the start; raise "straight out to your sides until your arms and torso form a 'T-shape'": upper arms ~level with the back at the top (relative to the trunk `shoulder.elev` 80–95 with `shoulder.plane` −5..+15, i.e. straight out), arms ~90° from the torso seen from above. Neutral grip: `forearm.pron` 0 ± 10 (thumbs toward the head at the top). Overhand: "palms … facing back toward you": `forearm.pron` +70..+85 at the start; at the top the palms face the floor; the upper arm is turned in (internal rotation), which per [Coratella 2020] (lateral raise) and [Schoenfeld 2013] (reverse fly) shifts work to the rear delts/upper traps and lowers infraspinatus vs neutral.

**Engine notes.** Support `standing`; `steady` torso lean, hip, knee and shin angles (as `_standing-cable.ts` holds a standing body still); `checkFlatBack`; `solesOnFloor`. Loads `hang` at the grips. Two-key rep each, lift-first (`PULL_TEMPO` from `_rows.ts` for the row, `hypertrophyTempo("toEnd")` for the flies). The row shares `_rows.ts`'s flare and elbow-height measures. The flies want the elbow bend locked (`lockAngle`) and an upper-arm-straight-out goal at the top (plane −5..+15) so least effort doesn't turn them into a row.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Hinge | row: "incline your torso as close to horizontal as your hamstring flexibility permits"; flies: "until your torso is close to parallel with the ground": torso 60–90° forward of vertical, span ≤ 4° over the rep ("Maintain this bent-over position") | catalog |
| Back | "Keep your back flat and chest up": `lumbar.flex` −10..+8 every frame | catalog |
| Knees, shins | "shins should remain vertical (or close to vertical) … do not keep your knees fully straight": `knee.flex` 10–30, shin ≤ 12° off vertical | catalog |
| Row: flare | "flare your elbows about 45 degrees away from your sides": 30–60° at the top | catalog; `pulls.md` |
| Row: top | "elbows being slightly above your sides at the top": elbow 0–10 cm above the torso's back plane; `elbow.flex` 75–105 | catalog |
| Row: forearms | "forearms should remain fairly close to being perpendicular to the ground": ≤ 20° off vertical | catalog |
| Row: blades | "pull your shoulder blades back together" at the top; "Allow the weights to pull your shoulder blades apart" at the bottom: `clavicle.prot` top ≤ −10, bottom ≥ 0 | catalog |
| Row: grip | semi-overhand: `forearm.pron` +20..+60 | catalog |
| Fly: start | "arms … approximately perpendicular to the ground with the dumbbells situated in front of your knees": arms within 15° of plumb, grips ahead of the knee caps | catalog |
| Fly: top | "arms and torso form a 'T-shape'": upper arms 80–100° from the trunk seen from above, within 15° of level with the back | catalog |
| Fly: elbows | "slightly bent elbows" fixed: 8–25°, span ≤ 8 | catalog |
| Fly: grip | neutral −15..15 / overhand ≥ +60 every frame | catalog |
| Tempo | lower ≥ 1.5 s | catalog |

**Muscles.** Row: catalog primary lats, rear delts, upper back (rhomboids, middle/lower traps, teres major), secondary forearms, biceps, lower back, upper traps; the standing bent-over row gives large symmetric back activation and the highest lumbar load of the rows tested [Fenwick 2009] — erectors work statically. Flies: catalog primary rear delts, secondary side delts, upper traps, upper back; neutral grip gives more posterior deltoid and infraspinatus than pronated [Schoenfeld 2013]; internal rotation shifts work toward posterior delt and upper traps [Coratella 2020]. Expect hamstrings and erectors holding the hinge in all three.

**Clipping and realism risks.** Dumbbells into the knees and shins at the start (hanging grips over the feet; the row's dumbbells pass ~5–10 cm in front of the knees, estimated), into each other at the fly's start (≥ 2 cm), and into the ribs/hips at the row's top (inner heads of semi-overhand dumbbells hug the torso: `dumbbellsOffTrunk`). Head hanging: keep `checkNeutralNeck`.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| bent-over-dumbbell-row | hip-width; semi-overhand; elbows 45° out, row to the sides | 24 kg perSide | `PULL_TEMPO` | — | — |
| bent-over-neutral-grip-dumbbell-rear-delt-fly | shoulder-width; neutral; elbows 10–25 fixed; T at the top | 8 kg perSide | 1.5 / 0.4 / 2 / 0.3 | — | — |
| bent-over-overhand-grip-dumbbell-rear-delt-fly | as neutral but overhand (+70..+85) | 7.5 kg perSide | same | — | Schoenfeld 2013 favours neutral for rear delts; follow the catalog. |

### Family: Standing raises and the upright row (5 exercises; nearest spec: `standing-dumbbell-lateral-raise.ts`, form in `docs/form/shoulders-core.md`)

**Movement.** Standing; the base is the lateral raise spec (heels ±0.17, torso lean 5–18° held, elbows 8–20, neutral start, arms rise to ~90° from hanging in the scapular plane 12–30° forward, `elbowHingeForward` within ±12 for neutral rotation). Variants:
- **Front raise**: heels ±0.17, upright (lean 0–8), neutral grip held, elbows straight-ish 0–15 ("extended elbows"), raise forward (`shoulder.plane` 80–95) until the upper arms are ~parallel (elev 85–95), optionally higher; back to the sides.
- **Bent-arm lateral raise**: heels ±0.17, slight hinge 5–18 held, elbows ~90 (80–100) held, neutral grip; raise until the upper arms are near level (elev 84–92) in the scapular plane (12–30 forward). Catalog secondary action "shoulder external rotation": at the top the forearm points forward, not down — elbow hinge pointing forward (`elbowHingeForward` ≥ −10), i.e. the hands at or above elbow height ("90/90" look).
- **Super-ROM lateral raise**: heels ±0.12 ("near hip-width"), upright (lean 0–5), elbows straight (≤ 10), arms move "straight outward rather than forward" ("snow angel"): `shoulder.plane` −5..+10. Neutral grip at the bottom; as the arms pass ~parallel the palms turn forward (the humerus turns out: `shoulder.twist` from ~0 to −60..−80) and the arms continue overhead to vertical (`shoulder.elev` 165–178; the limit at plane 0 is 180). Shoulder blades elevate and rotate up (catalog biases upper traps and serratus): `clavicle.elev` rises to 20–30 at the top. Down: reverse, palms turning down at parallel, in toward the sides at the bottom.
- **Lean-in lateral raise**: single arm (right works). Left hand (straight arm, ~shoulder height) on a vertical surface on the left; feet together, body tilted toward the support, a straight line from ankles to head (catalog), lean 10–20° from vertical (unsourced; "up to your preference"). Right arm from resting against the side (dumbbell lightly touching the thigh) to "parallel to the ground or a little above": world angle 90–105°, i.e. relative to the trunk `shoulder.elev` ≈ 100–125 (world angle + lean), plane 0–20, elbow straight (≤ 10), palm down at the top (neutral humeral rotation, `forearm.pron` ≈ 0 with the arm out: the palm faces down).
- **Upright row**: heels ±0.17, slight hinge 5–15 held, dumbbells in front of the outer thighs, palms back (overhand, `forearm.pron` +70..+85), handles across. Drive the elbows up and out: upper arms to "close to parallel to the ground" (elev 75–95, plane 0–30), elbows bent 90–120 at the top with the elbows above the hands, dumbbells ~ lower-chest to collarbone height and within ~10 cm of the torso ("remain close to your torso … as they move vertically").

**Engine notes.**
- Support `standing`, two-key reps (start at the sides), `effort: true`, the lateral raise's goals and checks; loads `hang`.
- Super-ROM: two-key may not find the twist: the arm must turn out as it passes horizontal. Seed the end key with `shoulder.twist` −70 and add a mid-rep waypoint at arms level (elev 90, twist −35) if the interpolation passes the arm through the shoulder's limit. The shoulder elevation near 180 is at the gimbal the cable overhead extension avoided (`arms.md`): cap at ~170–175.
- Lean-in: `support.kind: "planted"`? No — the feet carry most of the weight and the hand on the wall pushes horizontally: `standing` with `support.contacts: [footContact("L"), footContact("R"), palmContact("L", { normal: [1, 0, 0] })]` against a vertical plane at x ≈ +0.75 m (estimated: arm length 0.68 m plus shoulder offset, at a 15° lean) and height ~1.35 m. The surface: a `power-rack` upright (built) or a plain wall (a static collider plane): recommend the rack upright (rack placed to the left, `yawDeg` so an upright's face is the contact). `palmOnFloor`/`braceHandOnSurface` with `grips: { L: "flat-floor" }` and "predominantly bear your weight through the base of your palm". `laterality: "unilateral"`, mirrored off.
- Upright row: the dumbbells' handles run across in front of the thighs; the upper arm elevation with internal rotation is the impingement-prone position — keep it ≤ 95.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Front: raise | "Raise the dumbbells out in front of you until your upper arms are approximately parallel with the ground": elev 82–100 at the top, plane 75–100 | catalog |
| Front: grip | "palms … facing in … (neutral grip position)": `forearm.pron` −15..15 | catalog |
| Front: torso | braced, no swing: torso span ≤ 4°, lean ≤ 8° | catalog |
| Bent-arm: elbows | "bend your elbows to approximately right angles. Maintain this position": `elbow.flex` 80–100, span ≤ 8 | catalog |
| Bent-arm: lean | "Slightly lean forward by hinging at your hips": torso 5–18° forward, span ≤ 4° | catalog |
| Bent-arm: top | "upper arms are close to parallel with the ground": 84–96° from hanging | catalog |
| Super-ROM: plane | "making a snow angel … arms … move straight outward rather than forward": arm plane −10..+15 every frame | catalog |
| Super-ROM: elbows / legs / torso | "keep your elbows and legs straight while maintaining an upright torso": `elbow.flex` ≤ 10, `knee.flex` ≤ 8, lean ≤ 5° | catalog |
| Super-ROM: top | "arms are directed straight up toward the ceiling" if mobility allows: elev ≥ 160 | catalog |
| Super-ROM: palms | palms forward above parallel, down then in on the way back: twist ≤ −45 when elev > 110 | catalog |
| Lean-in: body line | "torso and legs should be aligned … feet together": hip flexion −5..+8, heels ≤ 8 cm apart, lean 8–25° toward the support | catalog |
| Lean-in: support hand | "close to parallel to the ground with a straight elbow … bear your weight through the base of your palm": left `elbow.flex` ≤ 10, upper arm 75–100 from hanging, palm heel on the surface ≤ 1 cm | catalog |
| Lean-in: top | "until it is parallel to the ground or a little above": working upper arm 88–110° from world-down | catalog |
| Lean-in: elbow | "Without bending your elbow": ≤ 10 | catalog |
| Lean-in: bottom | "until the dumbbell lightly contacts your side": dumbbell head ≤ 2 cm from the thigh at the start | catalog |
| Upright row: start | "hands by the front of your outer thighs … palms … facing backward": grips 0.28–0.40 m apart, `forearm.pron` ≥ +60 | catalog; McAllister 2013 (wider grips: more deltoid) |
| Upright row: top | "elbows upward and out … close to parallel to the ground": elbows above the hands, upper arms 75–95° from hanging | catalog |
| Upright row: path | "dumbbells should remain close to your torso … as they move vertically": grip ≤ 12 cm in front of the chest surface every frame | catalog |
| All: tempo | lower ≥ 1.5 s, slower than the lift | catalog; `shoulders-core.md` |

**Muscles.** Lateral raises (bent-arm, super-ROM, lean-in): catalog primary side delts (and supraspinatus), secondary front delts, upper traps (+ serratus for super-ROM). Neutral humeral rotation leads the medial deltoid; a flexed elbow lowers it [Coratella 2020] (the bent-arm raise reads lower medial deltoid than straight-arm at the same load — expected). Front raise: catalog front delts, secondary side delts; measured anterior deltoid and pectoralis major lead [Coratella 2020]. Upright row: catalog side delts, upper traps, secondary front delts; wider grip raises deltoid and trapezius and lowers biceps [McAllister 2013]. Super-ROM's overhead half: upper traps and serratus rise as the arm passes 90° (scapular upward rotation) [Pizzari 2014 for upward-rotation shrugs; catalog description].

**Clipping and realism risks.** Dumbbells into the thighs at the bottom of every raise (neutral heads front-to-back beside the thigh: `dumbbellsClearOfBody`); into each other in front of the hips (front raise); into the head at the top of the super-ROM raise (arms vertical: grips ~0.20 m from the midline, inner heads on a neutral → forward-facing grip point at each other; keep ≥ 2 cm and clear of the head); the upright row's dumbbells into the chest and chin at the top, and into each other in front of the thighs at the bottom (handles across, inner heads 0.162 m inward: grips ≥ 0.34 m apart). Lean-in: the working dumbbell into the hip/thigh at the bottom (catalog wants it to touch lightly: a contact, not a clip), the support hand sliding on the wall.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| standing-dumbbell-front-raise | front plane, neutral, elbows 0–15, upright | 8 kg perSide | 1.4 / 0.35 / 1.8 / 0.3 (as lateral raise) | — | Catalog allows going higher than parallel; use parallel. |
| standing-bent-arm-dumbbell-lateral-raise | elbows ~90 held, slight hinge, scapular plane | 10 kg perSide | same | — | — |
| standing-super-rom-dumbbell-lateral-raise | frontal plane, elbows straight, to overhead with external rotation | 4 kg perSide | 2 s up, 0.4 s, 2.5 s down, 0.3 s | — | Needs a mid waypoint if the twist doesn't solve; arm near the gimbal at 180. |
| lean-in-dumbbell-lateral-raise | one arm (right), left palm on a vertical surface, body tilted 10–20° | 8 kg total | 1.4 / 0.35 / 1.8 / 0.3 | right works; left braces on an upright | Lean angle unsourced; surface not in the catalog's equipment (rack upright recommended). |
| dumbbell-upright-row | overhand in front of thighs, elbows up and out, slight hinge | 12 kg perSide | 1.5 / 0.3 / 2 / 0.3 | — | Photos: elbows reach ~shoulder height, dumbbells at lower chest (match). |

### Family: Shrugs (3 exercises; nearest spec: `smith-machine-shrug.ts`, form in `docs/form/hinges.md`)

**Movement.** Stand upright, heels ±0.12 m (hip-width), knees straight, neck neutral ("look straight ahead").
- **Standing shrug**: dumbbells by the thighs, neutral grip, elbows straight. Shrug straight up "toward your earlobes" from slightly below rest to the top of the range: `clavicle.elev` −9..−4 → +28..+34 (the Smith shrug's −7 → +28, a 35° rise; the rig's limit is 35), `clavicle.prot` held (no rolling).
- **Overhead shrug**: arms locked overhead (dumbbells over the shoulders, `shoulder.elev` 160–170, plane 60–90, `elbow.flex` ≤ 10, neutral grip, "palms facing in toward each other"), shrug the shoulders "fully up toward your ears": `clavicle.elev` from ~+8..+15 (arms overhead already elevate the girdle) → +30..+35. The rep is shoulder girdle only; the arms stay straight overhead. "avoid leaning back": lean ≤ 5°.
- **Cheat shrug**: dumbbells by the thighs as the standing shrug; "Dip down slightly by bending your knees" (knee 15–25, hip 10–20, torso upright) then extend the knees forcefully and shrug, elbows straight; lower the shoulders fully under control with "torso upright and legs stationary".

**Engine notes.** Support `standing`, `solesOnFloor`, loads `hang` at the grips (overhead: `press`). Standing and overhead shrugs are two-key reps (`hypertrophyTempo("toEnd")`, as the Smith shrug), `steady` on everything but the clavicles; for the standing shrug `support.leans` the dumbbells against the thighs if they touch. The overhead shrug's arms are held at lockout; set the lockout at 12.5–14° of elbow bend if the triceps flicker (`presses.md`). The engine's shoulder girdle is two DOF (`clavicle.elev`, `clavicle.prot`): scapular upward rotation, which the overhead shrug adds, follows from the arm, not a separate DOF. Cheat shrug: waypoints W0 standing, shoulders down → W1 dip (0.35 s) → W2 legs straight + shrug top (0.35 s, hold 0.3 s) → W3 shoulders down, standing (2 s) → W0; momentum is not simulated (as the cheat curls).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Range | "Shrug your shoulders upward through your available range … toward your earlobes" and "descend fully … a little lower than where they are normally situated": `clavicle.elev` rise ≥ 30°, bottom ≤ −3 (standing, cheat); overhead rise ≥ 15° from its overhead start and top ≥ 28 | catalog; `hinges.md` Smith shrug |
| Elbows straight | "while keeping your elbows straight" / "arms overhead with straight elbows": `elbow.flex` ≤ 10 (overhead ≤ 14) every frame | catalog |
| Still body | "the rest of your body should remain stationary as you continue standing upright with straight legs": knees ≤ 8, torso span ≤ 3° (standing, overhead) | catalog |
| Neck | "look straight ahead to keep your neck near a neutral position": `checkNeutralNeck` | catalog |
| Overhead: no lean | "avoid leaning back through excessive lower back arching": torso ≥ −5° (not behind vertical), `lumbar.flex` ≥ −12 | catalog |
| Grip | neutral (standing, cheat: "palms face your thighs"; overhead: "palms … facing in"): `forearm.pron` −15..15 | catalog |
| Cheat: dip | "Dip down slightly by bending your knees while keeping your chest up": `knee.flex` 10–30, torso within ±8° at W1 | catalog |
| Cheat: lowering | "keeping your torso upright and legs stationary": knee span ≤ 5 over W2→W3 | catalog |
| Tempo | lowering ≥ 1.5 s, slower than the lift (cheat: W2→W3 ≥ 1.5 s) | catalog ("avoid letting the dumbbells abruptly yank you downward") |

**Muscles.** Catalog primary upper traps, levator scapulae; secondary forearms, upper back (standing, cheat), front delts, upper back, serratus (overhead). The shrug gives the highest upper-trapezius EMG of ten scapular exercises [Ekstrom 2003]; raising the arms adds upper and lower trapezius (upward-rotation shrug) [Pizzari 2014]; the overhead shrug keeps upper trapezius high with lower levator and rhomboid activity [Castelein 2016]. The cheat shrug's quads and glutes drive the dip (listed secondary actions knee and hip extension).

**Clipping and realism risks.** Dumbbells into the outer thighs (neutral grip beside the legs; `dumbbellsClearOfBody`; a light touch is real, `leans`); the overhead dumbbells into each other and the head (as the presses); the shrug's neck: clavicles at +35 bring the traps toward the ears — check the shoulder mesh against the head.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| standing-dumbbell-shrug | base | 32 kg perSide | 1.5 / 0.4 / 2 / 0.3 | — | Photos: neutral grip, upright (match). |
| dumbbell-overhead-shrug | arms locked overhead, neutral grip | 16 kg perSide | same | — | Catalog setup is a push press to get overhead; the rep starts overhead. |
| dumbbell-cheat-shrug | dip-and-drive waypoints | 40 kg perSide | 0.35 dip / 0.35 drive / 0.3 hold / 2 s lower | — | Momentum not simulated. |

### Family: Seated forearm rotation with an end-loaded lever (3 exercises; nearest: none — sit as `_bench.ts`'s seated reps, arm like the curls)

**Movement.** Sit on a flat bench (seat ~0.44 m; thighs level, feet flat, heels ±0.17 m), torso upright. The working (right) forearm rests along the top of the right thigh, elbow bent ~90–110 (`elbow.flex` 90–110, `shoulder.elev` 15–30, plane 60–90), "your hand slightly in front of your knee … your wrist just above your kneecap", wrist straight (`wrist.flex` and `wrist.dev` within ±10 every frame). Grip the light end of the lever; the loaded end points "straight up toward the ceiling" with the palm facing in (`forearm.pron` 0). The only joint that moves is the radio-ulnar: `forearm.pron`.
- **Pronation (pronators work)**: rotate the palm up, the weight end falls outward to near horizontal: `forearm.pron` 0 → −70..−85 ("Most people … until their palm is close to facing straight up, … the weight's handle being close to parallel to the floor"); return to vertical. The pronators lower it (eccentric) and lift it back (concentric).
- **Supination (supinators + biceps work)**: rotate the palm down, the weight end falls inward in front of the torso: 0 → +70..+85; return.
- **Pronation and supination**: down to one side and back, then to the other: 0 → +80 → 0 → −80 → 0. Both ends are the stretch, neutral is the "top".
Torque on the forearm (Equipment 2): with 2.5 kg of plates 0.30 m out and the 1.8 kg bar, ≈ 10 N·m at horizontal, zero at vertical (sin of the bar's angle from vertical). Healthy forearms rotate ~75–85° each way [Soucie 2011; Physiopedia ROM].

**Engine notes.**
- Needs `prop-wrist-bar` (Equipment 2): the hex dumbbell's own handle can't put the weight at one end. Its load must act at the plates, carried with the prop: `loads` today attach to body anchors, so add either a load anchored on a carried prop point or an extra moment about the forearm. Without it, the load at `grip_R` produces almost no pronation/supination torque and the pronators stay idle (QA's listed prime movers idle → warning).
- The forearm rests on the thigh: a contact (`forearmMid_R` on `thighFront_R`, rest) with `support.passive` on the shoulder and elbow (the thigh carries the forearm). Support `seated` on `adjustable-bench` flat; `sitOnSeat`, feet planted.
- Pronation and supination: two-key reps (start neutral, end the stretched side), lowering first (the weight falls outward/inward first): `tempo` 1.8 s out, 0.3 s, 1.3 s back, 0.3 s. Pronation-and-supination: a two-key rep between +80 and −80 with `loopMode: "pingpong"` passes through neutral twice — but the catalog starts and pauses at neutral; recommend waypoints W0 neutral → W1 +80 (1.5 s) → W0 (1.2 s) → W2 −80 (1.5 s) → W0 (1.2 s).
- The engine's `forearm.pron` limit is ±85; keep the end ≤ 82.
- The free left hand rests on the left thigh (relaxed); `laterality: "unilateral"`.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Forearm on thigh | "position your forearm … on top of your thigh with a bent elbow and your hand slightly in front of your knee": forearm mid ≤ 1.5 cm off the thigh every frame; wrist 0–8 cm past the knee's front | catalog |
| Start | "palm to face in toward your opposite side with a straight wrist … heavier end … straight up": `forearm.pron` −10..10, lever within 15° of vertical at the start | catalog |
| Wrist straight | "keep your wrist in a straight (neutral) position rather than letting the weight bend your wrist": `wrist.flex` and `wrist.dev` within ±10 every frame | catalog |
| Pronation end | palm "close to facing straight up … handle … close to parallel to the floor": `forearm.pron` ≤ −65, lever within 25° of horizontal | catalog |
| Supination end | palm down: `forearm.pron` ≥ +65, lever within 25° of horizontal, weight end inward | catalog |
| Elbow still | only the forearm turns: elbow and shoulder angles span ≤ 5° | catalog ("While keeping your forearm resting on your thigh") |
| Tempo | turning out (away from vertical) ≥ 1.5 s | catalog ("in a controlled manner") |

**Muscles.** Pronation: catalog pronator teres, pronator quadratus (forearms). Supination: catalog supinator and biceps (primary "none" with those named; secondary forearms, biceps). P&S: both. The biceps is a strong supinator with the elbow near 90° and its activity rises in supination torque [Kleiber 2015: biceps activity predicts supination torque]. The model has no separate pronator/supinator muscles beyond what `muscles.ts` lumps into the forearm group; check before building that a forearm-rotation actuator exists.

**Clipping and realism risks.** The lever's weighted end into the thigh or knee when it turns inward (supination) — "situate your wrist just above your kneecap, which should allow the weighted implement to rotate freely without contacting any part of your leg": hand ≥ 3 cm past the kneecap; the plates (0.19 m across) into the torso or the left knee when turned in; the forearm sinking into the thigh.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| asymmetrical-weight-forearm-pronation | 0 → −80 (palm up, weight out) | 5 kg total (1.8 kg bar + 2.5 kg plates, rounded; gripped at the light end) | 1.8 out / 0.3 / 1.3 back / 0.3 | right works; left hand on the left thigh | The logged weight doesn't fix the torque (grip position does); the default assumes plates 0.30 m out. |
| asymmetrical-weight-forearm-supination | 0 → +80 (palm down, weight in) | 5 kg total | same | same | Catalog text 1.2 says "palm close to facing straight up" for a palm-down turn (copy error): read "down". Its setup 1.3 names "your forearm pronator muscles" (copy error). Primary muscles field lists "none". |
| asymmetrical-weight-forearm-pronation-and-supination | 0 → +80 → 0 → −80 → 0 | 5 kg total | 1.5 / 1.2 / 1.5 / 1.2 | same | Same text error in step 1.2. Needs waypoints. |

### Family: Standing wrist deviation with an end-loaded lever (2 exercises; nearest: none)

**Movement.** Stand upright, heels ±0.15 m, the working (right) arm hanging at the side, elbow straight (≤ 8), palm facing the thigh (`forearm.pron` 0), the lever held by its light end with the loaded end pointing back (ulnar deviation) or forward (radial deviation). Only the wrist moves, in the sagittal plane (`wrist.dev`); `wrist.flex` stays within ±10. Healthy wrists reach ~20° radial and ~30° ulnar deviation [Physiopedia ROM]; the rig allows −30..+20.
- **Ulnar deviation** (heavy end behind): start with the hand tilted toward the thumb by the weight ("Allow the implement's heavier end to tilt down"): radial deviation +12..+20; lift by tilting toward the little finger "through your wrist's full range": ulnar −20..−30 (knuckles back, the front of the lever angled down-forward, the heavy end up-back).
- **Radial deviation** (heavy end in front): start with the hand tilted toward the little finger (ulnar −20..−30); lift toward the thumb: "only mildly beyond a neutral wrist position": radial +5..+15.
(Signs assume `wrist.dev` − = ulnar, + = radial, read from the limit's asymmetry; confirm on the rig.)

**Engine notes.** Needs `prop-wrist-bar` (Equipment 2) and a prop-carried load at the plates, as the forearm-rotation family. Alternatives the catalog allows that work today: the hex dumbbell held with the little finger against one head (radial deviation, catalog 1.4: the grip shifts ≤ 2 cm along the 13 cm handle, so the moment is ~1/5 of the wrist bar's) — recommend the wrist bar; a kettlebell by a horn (radial) — `prop-kettlebell` is built but has no horn handle. Support `standing`; two-key rep, start at the stretched deviation; the free left hand relaxed at the side. The lever (0.40 m) must clear the floor and the thigh: the plates hang ~0.30 m from the grip centre, grip ~0.73 m above the floor (estimated), so ≥ 0.4 m clearance.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Arm | "Hold the implement by your side with your palm facing in toward your side and your elbow straight": `elbow.flex` ≤ 8, upper arm ≤ 10° off plumb, `forearm.pron` −10..10 every frame | catalog |
| Ulnar: start / end | start "tilt down through your wrist's comfortable range": `wrist.dev` ≥ +10 (radial); end "toward the little finger-side … through your wrist's full range": ≤ −18 | catalog |
| Radial: start / end | start ≤ −15 (ulnar); end "only mildly beyond a neutral wrist position": +3..+18 | catalog |
| Only the wrist | "keep the rest of your body stationary": elbow, shoulder, trunk spans ≤ 4° | catalog |
| Wrist flexion | stays out of the movement: `wrist.flex` ±10 | catalog (motion is "toward the little finger-side" only) |
| Tempo | lowering "actively control the movement rather than letting the weight swing your hand": ≥ 1.5 s | catalog |

**Muscles.** Ulnar: catalog extensor and flexor carpi ulnaris. Radial: catalog extensor carpi radialis longus/brevis, flexor carpi radialis, extensor pollicis brevis, abductor pollicis longus. No study found that measures these exercises. The model's wrist actuators need a deviation row; if `muscles.ts` lumps the wrist into flexion/extension only, the listed movers stay idle — check before building.

**Clipping and realism risks.** The heavy end into the back of the thigh/buttock (ulnar, heavy end behind) or the front of the thigh (radial) as the wrist deviates: keep the arm 5–10° out from the side; the lever into the floor (fine at 0.4 m).

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| asymmetrical-weight-wrist-ulnar-deviation | heavy end behind, +15 → −25 | 5 kg total | 1.3 lift / 0.3 / 1.8 lower / 0.3 | right works; left relaxed | Catalog allows standing or seated: stand. |
| standing-weighted-wrist-radial-deviation | heavy end in front, −25 → +10 | 5 kg total | same | same | Catalog lists the dumbbell held off-centre and a kettlebell by a horn as options. |

### Family: Dumbbell shoulder external rotation (2 exercises; nearest spec: `cable-shoulder-external-rotation-with-arm-at-side.ts`, form in `docs/form/shoulders-core.md`)

**Movement.**
- **Seated** (no catalog text): sit across the end of a flat bench, the right foot up on the bench so the right knee is raised in front of the right shoulder; the left foot on the floor. The back of the right elbow rests on the right knee, upper arm out in front and to the side near shoulder height (`shoulder.elev` 65–85, `shoulder.plane` 30–60), elbow at 90 (85–95). Rotate the forearm from pointing forward (or slightly down) to vertical: forearm from ~horizontal-forward to vertical-up, ~80–90° of external rotation (`shoulder.twist` ≈ 0..+15 → −75..−90; confirm the sign with `--explain`), then lower under control [Seated ER descriptions]. Knee height ≈ 0.85–0.95 m on a 0.44 m seat (estimated), seated shoulder ~1.0–1.05 m.
- **Side-lying**: lie on the left side on the floor, head on the left hand (left upper arm out, elbow bent), knees bent ~90, hips and knees stacked. The right (top) upper arm lies along the front of the right side of the torso ("Aligning your upper arm with the front aspect of your torso's side … can increase the range"), elbow 90, pinned. Start: forearm hanging across the front of the abdomen, angled down toward the floor, touching the torso (`shoulder.twist` +50..+70, internal). End: forearm "angled upward and forward, as the wrist is clearly above shoulder height": 40–70° of external rotation past neutral (`shoulder.twist` −40..−70). Gravity's torque about the humerus is largest with the forearm horizontal-forward and zero at vertical.

**Engine notes.**
- Seated: `adjustable-bench` flat; support `seated`; left foot planted (`plantFootFlat`), right foot on the seat pad (a foot contact on `adjustable-bench.seat_pad`); the elbow on the knee: a rest contact `elbowTip_R` on `kneeFront_R`'s top — body-on-body contact; the engine has `keepApart` but no body-to-body support contact. Recommend `support.passive` for the shoulder's elevation (the knee carries the upper arm) and a goal holding `elbowTip_R` 0–1.5 cm above the knee anchor. Loads `hang` at `grip_R`; two-key rep, lift first.
- Side-lying: support `lying` on the floor with `root.roll` ≈ −90 (left ear down; `+` is right ear down per `AUTHORING.md`); required contacts on the left side: `headSide_L` on the left hand (or the floor), `shoulderTop_L`, `thighOuter_L`, `kneeFront_L`/outer knee. There are no trunk side anchors (rib or pelvis side); add `pelvisSide_L/R` and `ribSide_L/R` anchors or use the nearest (thighOuter, shoulderTop). Head on hand: `palmFlat_L` under `headSide_L` (a body-on-body contact again). The working upper arm "pinned by your side": a goal holding `elbowTip_R` ≤ 2 cm off the torso surface and the elbow's travel ≤ 3 cm. The forearm touches the torso at the start (required contact at the start key, like the cable internal rotation's 3.5 cm). Loads `hang`; two-key, lift first.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Seated: elbow on knee | "keep elbow fixed on knee": elbow tip ≤ 2 cm off the knee every frame | Motra; Muscle & Strength |
| Seated: elbow 90 | elbow at 90°: `elbow.flex` 80–100 every frame | Motra; Prehab Guys |
| Seated: range | forearm from horizontal-forward (± 15°) to vertical (≥ 75° above horizontal) | Motra; Muscle & Strength |
| Side-lying: elbow pinned | "keeping your elbow bent by about 90 degrees and pinned by your side": `elbow.flex` 80–100; elbow ≤ 2 cm off the torso, travel ≤ 3 cm | catalog |
| Side-lying: top | "forearm angled upward and forward, as the wrist is clearly above shoulder height": wrist ≥ 5 cm higher than the shoulder joint at the top | catalog |
| Side-lying: bottom | "finish with your forearm contacting your torso while it is angled downward": forearm ≤ 2 cm off the abdomen, pointing ≥ 15° below horizontal | catalog |
| Only rotation | "all the motion should occur from shoulder rotation": shoulder elevation span ≤ 8°, trunk roll span ≤ 5° | catalog |
| Grip | "palm is facing down" at the start (side-lying): `forearm.pron` +40..+80? — the palm faces the floor with the forearm across the belly; hold the wrist straight (±12) | catalog |
| Tempo | lowering ≥ 1.5 s | catalog ("avoid letting it swing your forearm down") |

**Muscles.** Catalog primary upper back (infraspinatus, teres minor), shown as "upper back" per the engine's rotator-cuff mapping (decisions file). Side-lying ER gives the highest infraspinatus (62% MVIC) and teres minor (67%) of seven ER exercises [Reinold 2004]; the seated version (arm abducted on the knee) works the same muscles with more posterior deltoid.

**Clipping and realism risks.** Seated: the dumbbell into the knee/thigh as the forearm turns down; the elbow sliding off the knee. Side-lying: the dumbbell into the abdomen and the floor at the start (forearm across the belly with a 0.16 m head reach: grip ≥ 5 cm off the belly), the working upper arm sinking into the flank, the bottom shoulder and hip sinking into the floor (contacts must sit on y = 0), the head-on-hand contact.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| seated-dumbbell-shoulder-external-rotation | seated on a flat bench, right foot up, elbow on the right knee, forearm forward → vertical | 6 kg total | 1.5 up / 0.4 / 2 down / 0.3 | right works; left hand rests on the left thigh | No catalog instructions; form from Muscle & Strength, Motra, Prehab Guys. An alternative reading (elbow at the side, seated) exists; the elbow-on-knee version is the common "seated dumbbell external rotation". |
| side-lying-dumbbell-shoulder-external-rotation | left side on the floor, right elbow at the side, forearm across the belly → up and forward | 5 kg total | same | right works; left arm under the head | Needs side anchors and body-on-body contacts. |

### Family: Dumbbell side bend (1 exercise; nearest: none — `standing-dumbbell-lateral-raise.ts` for the standing frame)

**Movement.** Stand upright, heels ±0.17 m (shoulder width), the dumbbell in the right hand at the side, neutral grip (palm facing the thigh), elbow straight; the left arm hangs free (photos). Bend the trunk to the right, lowering the dumbbell along the outside of the thigh "toward the side of your knee": the grip drops 0.15–0.25 m (lower thigh to knee level), total lateral bend `lumbar.bend` + `thoracic.bend` ≈ 30–45° toward the dumbbell (each joint's limit is ±25; signs: confirm). Hips and knees straight, pelvis level ("The tops of your hip bones should remain level"), no forward or backward bend (`lumbar.flex` and `thoracic.flex` within ±8), no twist. Return to upright with the shoulders level; do not bend past upright to the other side. The neck follows the trunk (photos show the head tilting with it).

**Engine notes.** Support `standing`, `solesOnFloor`; one dumbbell `grip_R`, load `hang`; free left hand relaxed. Two-key rep, start upright, end bent (lowering first); `hypertrophyTempo("toStart")` (the lift is back to upright). The standing balance goal will shift the hips left to keep the weight over the feet; the catalog wants the pelvis level (roll ≤ 3°), not still in x — allow a few cm of hip shift. Keep the dumbbell's inner head off the thigh (`dumbbellsClearOfBody` for one side).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Arm straight | "While keeping your elbow, hips, and knees extended": `elbow.flex` ≤ 10, `knee.flex` ≤ 8, `hip.flex` −5..8 every frame | catalog |
| Depth | "dumbbell is at the level of the lower thigh … knee level or even a little lower": grip at or below 0.12 m above the right knee's centre at the end key | catalog |
| Side bend only | "you should not be bending your lower back forward or arching it backward": `lumbar.flex`, `thoracic.flex` within ±8; trunk twist ≤ 6 | catalog |
| Pelvis level | "The tops of your hip bones should remain level": pelvis roll ≤ 3° every frame | catalog |
| Upright finish | "torso upright and your shoulders approximately level": trunk lateral bend ≤ 4° at the start key; shoulders' heights within 3 cm | catalog |
| Tempo | "slowly lower": lowering ≥ 1.5 s | catalog |

**Muscles.** Catalog primary obliques (internal, external), quadratus lumborum, intertransversarii; secondary lower back. The side opposite the dumbbell does the work (it lowers the trunk eccentrically and raises it back). No EMG study of the dumbbell side bend found; lateral flexion is generally attributed to the obliques and quadratus lumborum of the opposite (raising) side (anatomy, unsourced here). The engine's trunk actuators need a lateral-bend row on the obliques/QL; check `muscles.ts`.

**Clipping and realism risks.** The dumbbell's inner head into the outer thigh as it slides down (neutral grip: heads front-to-back, the hand's inner face against the thigh: hold ≥ 1 cm); the left arm's hand into the left thigh as the trunk bends right (it lifts away, fine); the right arm into the ribs.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| dumbbell-side-bend | base | 24 kg total | 2 s down / 0.3 / 1.5 s up / 0.4 | right side holds the dumbbell; the left side's obliques/QL work; left arm hangs | Metrics `weight, repsPerSide`. Photos: right hand, bend toward it, head following (matches). |

### Family: Dumbbell renegade row (1 exercise; nearest specs: `push-up.ts` for the plank, `single-arm-dumbbell-row-elbow-in.ts` for the row)

**Movement.** No catalog instructions. High plank with each hand gripping a hex dumbbell resting on the floor, handles parallel to the body (neutral grip), hands directly under the shoulders, legs straight behind, feet about shoulder-width (ACE; a wider stance makes it easier) [ACE renegade row]. Row one dumbbell to the hip — elbow close to the side, `elbow.flex` 80–100 at the top, the dumbbell beside the lower ribs/hip, shoulder blade back — while the other arm presses its dumbbell into the floor with the elbow straight; hips stay level and square to the floor (pelvis roll and yaw ≤ 10°); lower the dumbbell back to the floor; alternate. Plank body line: hips neither piked nor sagging (hip.flex −5..+10), trunk neutral. ACE's entry starts with the elbows bent and the chest down at the dumbbells (a push-up variant); the catalog name has no push-up — leave it out.

**Engine notes.** Support `planted`: `support.contacts` both feet on the toe-break (`plantBothToes`, `pronePlank` hints: root.y 0.36, root.pitch 82, `toes.ext` 60) and the supporting hand on its dumbbell. The engine has no "hand grasps a prop that rests on the floor and bears weight", nor a prop that switches between resting on the floor and being carried mid-rep. Recommended depiction: a two-key unilateral loop (right arm rows; left hand on its dumbbell holds the plank), the left dumbbell static at its floor position (`propState` fixed, `holdGrasp`-style hand goal on its handle and a rest contact at `grip_L` with normal +Y), the right dumbbell carried (`carryProp`) and resting on the floor at the start key (a required contact of the prop with the floor at the start only). Full alternation needs four waypoints (both down → right up → both down → left up) and a per-waypoint switch of which prop is carried; build the right-only loop first. Loads: `grip_R` `hang`, share 1. Laterality `asymmetrical` (catalog).

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Hands | "one hand directly under each shoulder": support grip within 6 cm of under its shoulder joint (x, z) | ACE |
| Feet | "legs straight out behind about shoulder-width apart": `knee.flex` ≤ 8, toes 0.30–0.45 m apart | ACE (other descriptions use a wider stance for stability; unsourced) |
| Body line | plank: hip flexion −5..+10, `lumbar.flex` −8..+8 every frame | ACE |
| Hips square | anti-rotation: pelvis roll and yaw ≤ 10° every frame | ACE |
| Support arm | elbow straight ≤ 10 | ACE |
| Row top | elbow close to the side, `elbow.flex` 80–100, dumbbell beside the lower ribs/hip, elbow behind the torso's back plane | ACE |
| Return | dumbbell back to the floor (≤ 1 cm) under control, ≥ 1.2 s | ACE |

**Muscles.** Catalog primary "none (n/a)"; secondary lats, abs, obliques, rear delts, upper back, serratus; primary joint action trunk rotation (anti-rotation). No renegade-row EMG study found; rows with a one-sided load demand more trunk anti-rotation than two-sided ones [Fenwick 2009 compared row variants including a one-arm standing cable row; treat the transfer to this exercise as an inference]. With no primary muscles, QA's "listed prime mover idle" can't fire; watch for the support arm's chest/triceps out-working the listed muscles (expected: it carries ~half the upper body).

**Clipping and realism risks.** The rowing dumbbell into the ribs/hip at the top (hold ≥ 1 cm); the support hand's fingers through the floor (the hex head under the hand raises the palm ~0.08 m: the grip centre sits at the head's radius, 0.081 m, above the floor); the dumbbells into each other (hands at shoulder width ≥ 0.20 m between inner heads with handles front-to-back); the knees into the floor if the hips sag.

**Variants.**

| slug | Differs | Default load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| dumbbell-renegade-row | base (right row loop; alternate with waypoints later) | 16 kg perSide | 1.3 s row / 0.3 / 1.5 s down / 0.5 s on the floor | asymmetrical: right rows, left supports (then swap) | No catalog instructions (ACE used). Metrics `repsPerSide, weightPerSide`. Push-up variant excluded. |

## Not feasible as a two-pose rep

None needs leaving out; these need waypoints (supported by `Built.waypoints` in `src/scene.ts`, unused by any spec so far) or have momentum the quasi-static solver can't show:

- **alternating-dumbbell-biceps-curl, alternating-cross-body-dumbbell-hammer-curl** — alternating: W0 both down → W1 right top → W0 → W2 left top → W0; 1.3 s up, 0.3 s, 1.8 s down per arm. (A two-key unilateral loop of one arm is the fallback, but it misrepresents the exercise.)
- **standing-dumbbell-zottman-curl, standing-dumbbell-inverse-zottman-curl** — 4-waypoint cycles (bottom grip A → top grip A → top grip B → bottom grip B → bottom grip A), the forearm turning only at the ends (0.5 s each).
- **dumbbell-cheat-curl, dumbbell-hammer-cheat-curl** — hinge → drive-and-curl → strict lowering upright → re-hinge. The hip drive's momentum is not simulated: the solver poses each frame as if static, so the curl reads strict in the drive. Depict by timing (fast drive, slow lowering) and say so.
- **dumbbell-cheat-shrug** — dip → drive-and-shrug → controlled lowering → dip; same momentum caveat.
- **dumbbell-push-press, single-arm-dumbbell-push-press** — rack → dip → drive → lockout → lower with a re-dip → stand (6 waypoints, ~3.5 s cycle). Ballistic in life; shown slow, heels kept down.
- **asymmetrical-weight-forearm-pronation-and-supination** — neutral → palm down → neutral → palm up → neutral (4 waypoints); a pingpong two-key between the ends is the fallback.
- **dumbbell-renegade-row** — alternation needs a carried/resting prop switch per waypoint; build the right-arm loop as a two-key rep first.

Blocked today on equipment or engine (buildable once added):
- Fat-grip sleeve: standing-fat-grip-dumbbell-biceps-curl, standing-fat-grip-dumbbell-hammer-curl (otherwise identical to the plain curls).
- Head grasps (`head_top` pinch, `head_cup`): pinch-grip-dumbbell-curl, single-arm-pinch-grip-dumbbell-curl, standing-dumbbell-overhead-triceps-extension (fallback: hands on the handle), floor-dumbbell-pullover (same fallback).
- End-loaded lever + prop-carried load: the five forearm exercises.
- Floor lying/seated support helpers (`lieOnFloor`, sit-on-floor), trunk side anchors and body-on-body contacts (elbow on knee, head on hand): floor presses, floor isolation, Z presses, both external rotations.
- Forearm rotation, wrist deviation and trunk lateral-bend actuators in the muscle model: verify they exist before building the forearm family and the side bend.

## Coverage check

1. alternating-cross-body-dumbbell-hammer-curl — Standing dumbbell curls
2. alternating-dumbbell-biceps-curl — Standing dumbbell curls
3. dumbbell-cheat-curl — Cheat curls
4. dumbbell-hammer-cheat-curl — Cheat curls
5. pinch-grip-dumbbell-curl — Pinch-grip curls
6. single-arm-dumbbell-biceps-curl — Standing dumbbell curls
7. single-arm-pinch-grip-dumbbell-curl — Pinch-grip curls
8. standing-dumbbell-inverse-zottman-curl — Standing dumbbell curls
9. standing-dumbbell-reverse-curl — Standing dumbbell curls
10. standing-dumbbell-zottman-curl — Standing dumbbell curls
11. standing-fat-grip-dumbbell-biceps-curl — Standing dumbbell curls
12. standing-fat-grip-dumbbell-hammer-curl — Standing dumbbell curls
13. standing-single-arm-cross-body-dumbbell-hammer-curl — Standing dumbbell curls
14. floor-dumbbell-fly — Floor arm isolation
15. standing-dumbbell-front-raise — Standing raises and the upright row
16. bent-over-dumbbell-row — Bent-over rows and rear-delt flies
17. dumbbell-renegade-row — Dumbbell renegade row
18. dumbbell-floor-press — Floor presses
19. single-arm-dumbbell-floor-press — Floor presses
20. single-arm-neutral-grip-dumbbell-floor-press — Floor presses
21. floor-dumbbell-pullover — Floor arm isolation
22. dumbbell-upright-row — Standing raises and the upright row
23. lean-in-dumbbell-lateral-raise — Standing raises and the upright row
24. standing-bent-arm-dumbbell-lateral-raise — Standing raises and the upright row
25. standing-super-rom-dumbbell-lateral-raise — Standing raises and the upright row
26. asymmetrical-weight-forearm-pronation — Seated forearm rotation
27. asymmetrical-weight-forearm-pronation-and-supination — Seated forearm rotation
28. asymmetrical-weight-forearm-supination — Seated forearm rotation
29. asymmetrical-weight-wrist-ulnar-deviation — Standing wrist deviation
30. standing-weighted-wrist-radial-deviation — Standing wrist deviation
31. dumbbell-side-bend — Dumbbell side bend
32. bent-over-neutral-grip-dumbbell-rear-delt-fly — Bent-over rows and rear-delt flies
33. bent-over-overhand-grip-dumbbell-rear-delt-fly — Bent-over rows and rear-delt flies
34. seated-dumbbell-shoulder-external-rotation — Dumbbell shoulder external rotation
35. side-lying-dumbbell-shoulder-external-rotation — Dumbbell shoulder external rotation
36. dual-dumbbell-triceps-kickback — Triceps kickbacks
37. floor-dumbbell-skull-crusher — Floor arm isolation
38. single-arm-dumbbell-triceps-kickback — Triceps kickbacks
39. standing-dual-dumbbell-overhead-triceps-extension — Standing overhead triceps extensions
40. standing-dumbbell-overhead-triceps-extension — Standing overhead triceps extensions
41. standing-single-arm-dumbbell-overhead-triceps-extension — Standing overhead triceps extensions
42. dumbbell-cheat-shrug — Shrugs
43. dumbbell-overhead-shrug — Shrugs
44. standing-dumbbell-shrug — Shrugs
45. dumbbell-push-press — Push presses
46. dumbbell-z-press — Z presses
47. neutral-grip-dumbbell-z-press — Z presses
48. single-arm-dumbbell-push-press — Push presses
49. single-arm-dumbbell-z-press — Z presses
50. standing-dumbbell-overhead-press — Standing dumbbell overhead presses
51. standing-neutral-grip-dumbbell-overhead-press — Standing dumbbell overhead presses
52. standing-single-arm-dumbbell-overhead-press — Standing dumbbell overhead presses
