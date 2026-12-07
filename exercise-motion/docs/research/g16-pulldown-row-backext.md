# Lat pulldown station, seated cable row, back extension bench, GHD

62 exercises on four canonicals that are all built: `lat-pulldown` (19), `seated-cable-row` (13), `back-extension-bench` (16, the catalog's "Roman chair" and the two loaded 45° machines) and `ghd` (14). They fall into **18 families**. About half are cheap: the cable pulldowns and rows are new settings of `_pulldown.ts` and `neutral-grip-cable-row.ts` (grip width, palm direction, attachment, one arm or two). The hard parts are elsewhere. (1) **The canonicals are narrower than their catalog labels.** `lat-pulldown` has one cable and no levers, but 13 of its 19 exercises name a lever pulldown (pin- or plate-loaded), a chest-supported front pulldown or a two-cable pulldown; `seated-cable-row` has one cable but two rows name a dual-cable row; `back-extension-bench` has no loaded lever but two exercises name a pin- or plate-loaded 45° back extension. That is **15 exercises (5 families) that need geometry that does not exist yet**, although `catalog-clusters.json` calls them Tier 1. (2) **The bench and GHD movements are new to the engine**: whole-body hinges and spinal curls with the body horizontal or at 45°, held by a thigh pad, an ankle roller and a footplate, plus a side-lying side bend and hip adduction. Nothing in the library poses a prone or side-lying lifter, nor spinal flexion as the rep's main motion. (3) **The props are short in three places**: there is no parallel-grip (neutral) bar wider than the V-bar, a weight plate has no handle to hold it to the chest, and the 45° bench sits so low that a weight hanging from straight arms meets the floor near the torso's horizontal. (4) **Two cues can't be met on the built GHD**: the CrossFit sit-up's "touch the ground" (the pad's top is 1.15 m high) and the back extension's "pad under the front of the hip bones" (at the end of the foot carriage's rail). 41 of the 62 have reference photos; 7 have no catalog instructions (sourced below). Numbers marked *(derived)* come from the 1.78 m lifter's geometry in `src/body.ts` (standing hip joint 0.947 m, hip joints ±0.088 m, hip to shoulder joint 0.49 m, shoulder joints ±0.19 m, shoulder to grip 0.68 m straight, thigh 0.436 m, shank 0.438 m, ankle 0.075 m above the sole) and the machines' `anchors.json`; numbers marked *unsourced* are my estimate.

## Sources

- **[McAllister 2014]** McAllister MJ, Hammond KG, Schilling BK, Ferreria LC, Reed JP, Weiss LW. Muscle activation during various hamstring exercises. *J Strength Cond Res* 28(6):1573–80. https://digitalcommons.memphis.edu/facpubs/9934 (PDF: https://oliverfinlay.com/assets/pdf/mcallister%20et%20al%20(2014)%20muscle%20activation%20during%20various%20hamstring%20exercises.pdf) — the first EMG of the glute-ham raise. GHR, good morning, RDL and prone leg curl at 85% 1RM: hamstring activity is highest in the RDL and the GHR, and the semitendinosus works harder than the biceps femoris throughout. EMG was not normalised.
- **[JSSM 2021]** Crossover EMG study of the Romanian deadlift, the 45° Roman-chair back extension and a seated machine back extension. *J Sports Sci Med* 20(2):181. https://jssm.org/jssm-20-181.xml-abst and https://pmc.ncbi.nlm.nih.gov/articles/PMC8057707 — the 45° back extension and the RDL work the gluteus maximus 94–140% more than the machine; the erector spinae do not differ between the three; the Roman chair works the upper gluteus maximus and the biceps femoris hardest.
- **[Lee 2018]** Lee S et al. Conventional and Romanian deadlift EMG, kinetics and kinematics. *J Exerc Sci Fit*. https://pmc.ncbi.nlm.nih.gov/articles/PMC6323186/ — RDL hip flexion 80 ± 16°, knee 34 ± 13°. The reference for the seated cable hinges' hip range.
- **[Vigotsky 2015]** Vigotsky AD et al. Effects of load on good morning kinematics and EMG activity. *PeerJ* 3:e708. https://peerj.com/articles/708 — hip, lumbar and ankle angles stay the same as load rises; hamstring and erector EMG rise with it.
- **[Escamilla 2006]** Escamilla RF et al. An electromyographic analysis of commercial and common abdominal exercises. *J Orthop Sports Phys Ther*. https://pubmed.ncbi.nlm.nih.gov/16494072/ — feet-anchored, bent-knee sit-ups give relatively high rectus femoris activity.
- **[Andersson 1997]** Andersson EA, Nilsson J, Ma Z, Thorstensson A. Abdominal and hip flexor muscle activation during various training exercises. *Eur J Appl Physiol*. https://pubmed.ncbi.nlm.nih.gov/9118976/ — hip flexors work hard only when the hip flexes (the whole upper body lifted about the hips); the abdominals work in both trunk-curl and hip-flexion sit-ups.
- **[Sit-up 2015]** Effect of traditional vs. modified bent-knee sit-up on abdominal and hip flexor muscle EMG. https://pubmed.ncbi.nlm.nih.gov/25970493/ — a trunk-curl sit-up raises rectus abdominis and external oblique and lowers rectus femoris activity, against a hip-driven one. This is the difference between the catalog's GHD sit-up (curl) and its CrossFit sit-up (hip flexors).
- **[CrossFit GHD]** CrossFit. The Glute-Ham Developer Sit-Up. https://www.crossfit.com/essentials/the-glute-ham-developer-sit-up — coaching description: a hip-flexor-dominant sit-up that also works the abs. Not measured.
- **[Serner 2014]** Serner A et al. EMG evaluation of hip adduction exercises for soccer players. *Br J Sports Med* 48(14):1108–14. https://pubmed.ncbi.nlm.nih.gov/23511698/ — peak adductor longus EMG across eight adduction exercises ranges from 14% to 108%; the Copenhagen adduction (body held side-lying, a leg on a bench) is the highest. **[Schaber 2021]** systematic review of the Copenhagen adductor exercise: https://pubmed.ncbi.nlm.nih.gov/34631242/.
- **[Rehab Hero]** Roman Chair Hip Adduction. https://www.rehabhero.ca/exercise/roman-chair-hip-adduction — the only description found of the catalog's Roman-chair hip adduction: side-lying, the **working leg is the bottom leg**, secured under the leg holders, the pad's top level with the top of the hip, "hinge to the side at the hips while keeping the spine neutral". Clinician-made, not peer-reviewed.
- **[BMR 2022]** Roman-chair vs side-lying normalisation of external oblique EMG. *J Back Musculoskelet Rehabil*. https://journals.sagepub.com/doi/full/10.3233/BMR-220368 — lateral trunk work on a 45° Roman chair drives the external oblique above 100% of a side-lying MVIC in several subjects, i.e. the Roman-chair side bend is a high-intensity oblique load.
- **[ROM norms]** Physiopedia, Range of Motion Normative Values (AAOS). https://www.physio-pedia.com/Range_of_Motion_Normative_Values — thoracolumbar lateral flexion 35°, flexion 80°, extension 25°.
- **[Andersen 2014]** https://pubmed.ncbi.nlm.nih.gov/24662157/; **[Signorile 2002]** https://pubmed.ncbi.nlm.nih.gov/12423182/; **[Sperandei 2009]** https://pubmed.ncbi.nlm.nih.gov/19855327/; **[Lusk 2010]** https://pubmed.ncbi.nlm.nih.gov/20543740/; **[Buonsenso 2025]** https://www.mdpi.com/2411-5142/10/3/345 — the pulldown grip studies (full lines in `docs/form/pulls.md`). Width from 1 to 2× biacromial and palm direction change lat activity little; overhand slightly above underhand; the wide front pulldown works the lats hardest; pull to the front, not behind the neck; a 30° lean changes nothing.
- **[Lehman 2004]** https://pmc.ncbi.nlm.nih.gov/articles/PMC449729/; **[Padovan 2025]** https://johk.pl/?p=9499; **[Gill, SBS]** https://www.strongerbyscience.com/rowing/; **[Fenwick 2009]** https://pubmed.ncbi.nlm.nih.gov/19197209/ — the row studies (see `docs/form/pulls.md`). Seated row: middle traps and rhomboids lead; narrow/tucked favours the lats, wide/flared the traps and rear delts; 0–30° flare is shoulder extension, 60–90° horizontal extension, 45° a balance.
- **[Schoenfeld 2015]** https://pubmed.ncbi.nlm.nih.gov/25601394/; **[ACSM 2009]** https://pubmed.ncbi.nlm.nih.gov/19204579/ — tempo (0.5–8 s reps grow muscle alike; 1–2 s each way).
- **[Kelso, coaching]** https://elitefts.com/education/exercise-index/chest-supported-shrugs-45-degree — retraction only, elbows straight, no rowing. Coaching, not peer-reviewed.
- **[BB.com seated deadlift]** Bodybuilding.com, Seated Cable Deadlift (Gethin variation). https://bodybuilding.com/exercises/seated-cable-deadlift-gethin-variation — a deadlift-style hip hinge done on the seated cable row. The only description found; the catalog's photos are the main reference for the three seated hinges.
- **[LF IL Front Pulldown]** Hammer Strength Plate-Loaded Iso-Lateral Front Lat Pulldown. https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-front-lat-pulldown — 143 kg, independent arms, recommended 6 × 20 kg + 4 × 10 kg + 4 × 5 kg plates; live area 196 × 246 × 244 cm (https://threesixtysports.squarespace.com/products/p/preowned-hammer-strength-plate-loaded-iso-lateral-front-lat-pulldown). **[LF IL Wide Pulldown]** https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-wide-pulldown — 180 × 112 × 201 cm (L × W × H), 145 kg, 6 horns, 1 kg starting resistance.
- **[HS Select Pulldown]** Hammer Strength Select Lat Pulldown (selectorized). https://www.lifefitness.com/en-gb/catalog/strength-training/selectorized/hammer-strength-select-lat-pulldown — 137 × 84 × 226 cm.
- **[LF Front Pulldown]** Life Fitness Signature Series Plate Loaded Front Pulldown. https://www.lifefitness.com/en-gb/catalog/strength-training/plate-loaded/signature-series-plate-loaded-front-pulldown and https://lifefitness.com/en-us/catalog/strength-training/plate-loaded/life-fitness-front-pulldown — "underhand grip position combined with an overhead pivot for a natural arc of motion; the seat and chest pad are slightly angled". The model for the chest-supported front pulldowns. **[Hoist HD-3200]** https://www.hoistfitness.com/products/hd-3200-lat-pulldown-mid-row — a selectorized pulldown with a telescoping chest pad and integrated thigh pads.
- **[LF HD Elite Dual]** Hammer Strength HD Elite Dual Pulldown/Row. https://www.lifefitness.com/en-us/catalog/strength-training/cable-machines-functional-trainers/hd-elite-dual-pulldown-row — 160 × 91 × 244 cm, 136 kg stack at 1:1; a pulldown and a row station. **[Cybex Dual Handle Lat Pull]** https://www.lifefitness.com/en-gb/catalog/cybex/cybex-products/cybex-dual-handle-lat-pull — independent handles on one stack at 2:1, adjustable thigh pad. **[LF CMPD]** Life Fitness Cable Motion pulldown, 2 × 107 kg stacks, a stack per arm: https://manualmachine.com/lifefitness/cmpd/24302955-brochure--specs. **[SportsArt N916]** Independent Lat Pulldown, 2:1 one hand / 1:1 two hands: https://www.gosportsart.com/?p=45238.
- **[Booty Builder]** Booty Builder selectorized 45° back extension. https://www.factoryweights.co.uk/products/booty-builder-selectorized-back-extension — footprint L 1220 × W 990 × H 1578 mm from a resale listing (https://www.craigslist.org/view/d/boulder-booty-builder-selectorized-back/tKs3LDtooZPfGXqWJShc6v; low-quality source). **[Precor Dual 45]** Precor Glutebuilder Dual 45 Hip Extension (plate-loaded): https://www.precor.com/strength/glutebuilder/dual-45-hip-extension — adjustable hip pad, a starting handle, multiple foot plates.
- **[Cybex 45°]** Cybex Prestige 45° Back Extension. https://lifefitness.com/en-us/catalog/cybex/cybex-products/cybex-prestige-series-45º-back-extension — 147 × 76 × 81 cm, pad adjusts 34 cm. **[Titan Dual Hyper]** https://titan.fitness/products/dual-hyperextension — waist pad 34 × 44 × 5 cm, footplate 45 × 34 cm, 45° to flat. Size references for the built bench.
- **[Rogue GHD]** Rogue Monster Swing Arm GHD. https://www.roguefitness.com/ca/rogue-monster-swing-arm-ghd — 86 × 157 × 127 cm (34 × 62 × 50 in), foot plate 76 × 36 cm. The built `ghd` (1.29 m high) matches its height.
- **[MAG grip]** MAG Medium Grip Neutral. https://www.garagegymreviews.com/equipment/mag-medium-grip-neutral — about 56 cm (22 in) between middle fingers; MAG Wide 97 cm; MAG Close 13 cm. The reference for the missing parallel-grip bar.
- **[Form refs]** This repo's `exercise-motion/docs/form/pulls.md` (pulldowns, rows, `PULL_TEMPO`, flare and blade measures), `docs/form/hinges.md` (RDL depth at the model's hamstring end range, `hypertrophyTempo`), `docs/form/shoulders-core.md`.

Not found: any EMG of the GHD sit-up, the GHD hip hinge or back extension by name, the scapular pulldown, the Kelso shrug, the dual-handle pulldown or row, the single-arm pulldown, the seated cable deadlifts, or the lever and chest-supported pulldown machines. No manufacturer publishes lever geometry (pivot position, handle radius) for any lever pulldown; those numbers below are derived from the catalog photos.

## Equipment

The group file lists nothing as missing, because `equipment-map.ts` collapses every label here onto the four built canonicals (`/lat pulldown/i` → `lat-pulldown`, `/^Seated (dual )?cable row$/i` → `seated-cable-row`, `/45° back extension/i` and `/Roman chair/i` → `back-extension-bench`, `/Glute ham developer/i` → `ghd`). That collapse is right for 47 exercises and wrong for 15: the shapes below don't exist. Conventions as in `docs/machine-catalog.md` (metres, +Y up, floor 0, the lifter at the primary station faces +Z, his left is +X).

### What the built canonicals give (from `src/machines/anchors.json`)

| Machine | What a spec reads | Notes for this group |
|---|---|---|
| `lat-pulldown` | seat top 0.47 m, centre z −0.52 (pad 0.38 wide × 0.36 deep, front edge z −0.16); thigh roller capsule r 0.058, 0.32 long, at y 0.69, z −0.12, slides −0.10…+0.12 in y (`thighPadOffset`); one pulley at (0, 2.04, −0.26), exit straight down, 1:1, stack travel 1.14 | One cable, no swivel. The cable pulldown family uses it as `_pulldown.ts` does (`THIGH_PAD −0.05`, `REST_CABLE 0.15`, seat offset `SEAT_Z 0.18`). |
| `seated-cable-row` | seat top 0.44, pad 0.32 wide, z −0.90…−0.38; footplates at x ±0.15, centred (±0.15, 0.164, 0.236), tilted 20° (normal (0, 0.342, −0.94)), 0.15 wide, 0.30 long; one pulley at (0, 0.60, 0.50), exit −Z, 1:1, stack travel 0.64 | No seat height adjustment and a fixed 0.60 m pulley: the catalog's "pulley a little lower than your chest" / "level with your upper chest" can't be set. With the seated chest at about 0.95–1.00 m *(derived)* the cable runs 15–25° down to the pulley at the finish; the existing neutral row lives with that. Accept it and say so in the report. |
| `back-extension-bench` | footplate (feet surface) origin (0, 0.117, −0.473), normal (0, 0.707, 0.707) = the body's long axis; plate 0.46 wide (X), 0.24 of "along"; ankle roller capsule r 0.056, 0.30 long, at (0, 0.345, −0.578), contact surfaces at x ±0.10; hip pads L/R at x ±0.105, origin (±0.105, 0.651, 0.064), normal (0, 0.707, −0.707), pad 0.40 × 0.30 along the body line, slides −0.10…+0.12 along it (`hipPadTravel`); neutral grip handles at (±0.30, 0.589, 0.112), r 0.016, axis along the body line | Standing on the plate along its normal puts the hip joint at about (0, 0.79, 0.20), 0.947 m up the body line *(derived)*. At travel 0 the pad spans 0.61–0.91 m up the line from the sole, so its top edge is 4 cm below the hip joint: right for the hip hinge ("tops of your hip bones somewhat above the top of the pad"). The back extension wants the top "slightly below the top of your hip bones" (iliac crest about 1.03–1.08 m up the line *(derived, unsourced)*): travel +0.10…+0.12, the top of the rail. |
| `ghd` | round hip pad r 0.13, 0.40 wide, axis X, centre (0, 1.02, 0.05), top 1.15 m; foot carriage slides along Z −0.15…+0.20 (`footTravel`); footplate vertical, surface (0, 1.01, −0.744) facing +Z (moves with the carriage); two ankle rollers r 0.05 at y 1.00 and 1.18, z −0.67 (on the carriage); neutral handles at (±0.28, 0.97, 0.00) along Z | Prone, head toward +Z. With the soles on the plate and the shins level between the rollers, the ankle sits at z ≈ −0.67 + travel and the knee 0.44 m in front of it *(derived)*. The photos show twin side-by-side round pads; the built single 0.40 m cylinder is the same contact for a figure. |

### Settings per family on the built machines (all *derived* from the anchors and body dimensions above)

| Family | Machine state |
|---|---|
| Cable pulldowns, dual-handle pulldown | `thighPadOffset −0.05`, `restCable 0.15`, seat at z −0.34 (seat centre + 0.18), except behind-the-neck: pelvis at the seat's front edge, z −0.16…−0.18, upper thighs under the roller (see the family). |
| Cable rows, seated hinges, Kelso shrug, back extension | Pelvis on the seat at z −0.60 for knees 30–40° (as `neutral-grip-cable-row.ts`), z −0.50…−0.45 for knees 75–90° (seated cable deadlift), z −0.70…−0.75 for knees 15–25° (RDLs); heels 0.04 up the plates. |
| GHD sit-up | `footTravel` 0…+0.03: thighs on the pad with the buttocks just past its +Z edge (hip joint z ≈ 0.20–0.25), knees 15–25°, insteps under the upper roller (its underside at 1.13 m), Achilles over the lower roller. Lifter faces −Z (`root.yaw` 180). |
| Glute-ham raise | `footTravel` +0.12…+0.15: the knee about 0.10 m behind the pad's top (z ≈ −0.08…−0.12) so the front of the lower thigh rests on the pad's rear face. Shins level at y ≈ 1.09 between the rollers. |
| GHD hip hinge | `footTravel` 0…+0.05: thighs on the pad, the hip joint 0.15–0.20 m past the pad's apex (z ≈ 0.20–0.25), clear of the curve so the hips can flex. |
| GHD back extension | `footTravel` −0.15 (rail minimum): puts the hip joint at about z 0.05, over the apex, with the front of the pelvis on the pad. The catalog wants the pad "supporting the front of your hip bones", which may want about −0.20: if the solve can't get the pelvis onto the pad, the rail's minimum is the thing to widen (in `build_machines.py`), not the contact allowance. |
| Roman chair hip hinge (all) and 45° machines | `hipPadTravel` 0. |
| Roman chair back extension | `hipPadTravel` +0.10…+0.12. |
| Roman chair side bend | `hipPadTravel` +0.08…+0.12 (side of the hip and upper thigh on the pad, pad top just under the iliac crest). |
| Roman chair hip adduction | `hipPadTravel` 0…+0.04 (pad's top at the hip joint, the pelvis free above it [Rehab Hero]). |

### New: lever pulldown (pin-loaded fixed and plate-loaded iso-lateral), 7 exercises

**What it is.** The labels `Pin-loaded fixed lat pulldown` (3: `neutral-`, `overhand-`, `wide-grip-pin-loaded-machine-lat-pulldown`) and `Plate-loaded lat pulldown` (4: `neutral-`, `overhand-`, `wide-grip-plate-loaded-machine-lat-pulldown`, and `underhand-grip-plate-loaded-machine-lat-pulldown`, whose first catalog option is the chest-supported front pulldown but whose photos show this machine). A seat with a thigh roller, and two independent lever arms that pivot above and behind the lifter's head, each ending in a multi-grip handle in front of and above him. The photos (`2e35…64bd`, `1a15…14a0`, `1d65…`, `2ae5…0eab`) all show the same plate-loaded model: a rectangular frame behind the seat, the levers' pivot at its top rear, a horizontal grip bar on each arm for overhand and wide (about 0.25 m of usable length, outer ends flaring down), angled neutral grips inboard, a foot platform, and the plate horns low behind the seat. The pin-loaded fixed pulldown has no photos; it is the same lifter-side geometry with a weight stack in place of the horns [HS Select Pulldown]. **One model with a `loading: "horns" | "stack"` variant covers all 7.**

| Part | Value | Source |
|---|---|---|
| Footprint | 1.80 m deep × 1.12 m wide × 2.01 m high (plate-loaded wide pulldown); 1.37 × 0.84 × 2.26 m (selectorized) | [LF IL Wide Pulldown], [HS Select Pulldown] |
| Seat | top 0.45–0.50 m (same as `lat-pulldown`'s 0.47; adjustable) | *unsourced*, matches the built station |
| Thigh roller | as `lat-pulldown` (capsule r 0.058, top of the thighs, about 0.18 m in front of the hip joint) | photos |
| Lever pivots | one per arm, about (±0.15, 2.00, −0.25) relative to the seat centre (behind and above the head); axes tilted so the arms converge slightly as they fall (iso-lateral) | photos *(derived)*: the handle starts with straight arms about 0.68 m above and a little in front of the shoulders and finishes "below the height of your ears and slightly above the tops of your shoulders" [catalog], which puts the arc's centre behind and above the head |
| Lever length, pivot to grip | about 0.75–0.85 m | *(derived)* from the two handle ends above |
| Lever swing | about 60–70° from start to finish | *(derived)* |
| Handles | per arm: horizontal grip 32 mm, hands from ±0.20 to ±0.45 m at the start (overhand ±0.25–0.28, wide ±0.34–0.40); neutral grip angled 20–30° off vertical at about ±0.20; underhand on the inner ends of the horizontal bars at ±0.18–0.22 | photos; *unsourced* |
| Loading | plate horn on each arm, low behind the seat; stack variant one stack behind the seat | [LF IL Front Pulldown]; [HS Select Pulldown] |

**Load in the engine.** `handOnLever` keeps each hand on its arm's arc; plate-loaded arms load with `hornLoad` (the horn's moment turns with the arm), the stack variant with `leverLoad` (a fixed share). Each arm is its own lever, so a bilateral rep is two lever loads, `loadUnit: "perSide"` for the plate-loaded (plates per horn) and `"total"` for the stack. Lifter faces +Z as on `lat-pulldown`.

### New: chest-supported front pulldown (pin-loaded and plate-loaded), 2 exercises

**What it is.** `Pin-loaded front lat pulldown (chest-supported)` (`pin-loaded-machine-front-lat-pulldown`) and `Plate-loaded front lat pulldown (chest-supported)` (`single-arm-front-lat-pulldown`). No photos. The lifter sits facing a chest pad, thighs under a roller, and pulls handles on overhead levers whose pivot is above and in front of him down and back toward the shoulders, "underhand grip ... overhead pivot for a natural arc ... the seat and chest pad slightly angled" [LF Front Pulldown]; a selectorized cousin has a telescoping chest pad with integrated thigh pads [Hoist HD-3200]. The catalog's pin-loaded version has "each weight stack" (one per arm) and finishes "with your elbows slightly behind your torso".

| Part | Value | Source |
|---|---|---|
| Chest pad | upright, tilted 10–15° back from vertical, its top at mid-sternum of the seated lifter (catalog: "upper chest slightly above the top of the chest pad") ≈ 1.10–1.15 m with a 0.47 m seat; about 0.30 wide × 0.35 tall | [LF Front Pulldown] "slightly angled"; catalog; height *(derived)* |
| Seat | 0.45–0.50 m, tilted 5–10° | *unsourced* |
| Lever pivot | per arm, about 0.35 m in front of the shoulders and 0.55–0.65 m above them, i.e. above the front edge of the chest pad | *(derived)*: the handle starts overhead with straight arms (0.68 m from the shoulder) and finishes beside the chest with the elbows behind the torso |
| Lever length | 0.75–0.85 m; swing about 80–90° | *(derived)* |
| Handles | underhand (palms back), angled 15–25° toward neutral, at ±0.18–0.22 m ("wrist aligned with your shoulder") | catalog; *unsourced* |
| Centre handle | a fixed handle on the pad post or seat front for the free hand | catalog (`single-arm-front-lat-pulldown` step 3.2) |
| Loading | stack per arm (pin-loaded); horn per arm (plate-loaded) | catalog; [LF Front Pulldown] |

### New: two-cable pulldown and two-cable seated row, 4 exercises

`Dual cable lat pulldown` (`dual-handle-cable-lat-pulldown`, `…-elbows-out`; no photos) and `Seated dual cable row` (`seated-dual-handle-cable-row-elbows-in`, `…-elbows-out`; no photos). Two cables, a D-handle on each. Commercial examples: a single stack at 2:1 [Cybex Dual Handle Lat Pull], a stack per arm [LF CMPD], or 2:1 one hand / 1:1 two hands [SportsArt N916]. **Recommendation:** add a `cables: 2` option to `latPulldownMachine` and `seatedCableRowMachine` rather than new GLBs: two pulley outlets and two `stack` nodes (or one stack whose travel is the mean of both cables at ratio 0.5). Pulley outlets for the pulldown at (±0.25, 2.04, −0.26), so straight arms at the top run along the cables ("arms overhead in line with the machine's resistance") with the hands at ±0.25–0.30 *(derived)*; for the row at (±0.15, 0.60, 0.50) *unsourced*. The pulleys should swivel (the catalog says the palms and the forearms follow the cables). Logged weight: with a stack per cable, `perSide`; the catalog's "loading pin(s)" allows either; choose a stack per cable.

### New: loaded 45° back extension (pin- and plate-loaded), 2 exercises

`Pin-loaded 45° back extension` (`pin-loaded-machine-45-deg-back-extension-hip-hinge`) and `Plate-loaded 45° back extension` (`plate-loaded-machine-45-deg-back-extension-hip-hinge`). No photos. The same 45° body line as the Roman chair (footplate, lower-leg pads, thigh pad), plus a weighted lever with a horizontal bar under the lifter's head that he grasps overhand at shoulder width "with your elbows straight, palms facing backward" and lifts with the hinge; the pin-loaded one taps its stack at the bottom. The Booty Builder selectorized unit is about 1.22 × 0.99 × 1.58 m [Booty Builder]; Precor's plate-loaded Dual 45 adds an adjustable hip pad and a starting handle [Precor Dual 45]. **Recommendation:** a variant of `back-extension-bench` with a `bar_lever` node: a pivot low in front of the bench (about (0, 0.25, 0.75) *unsourced*), an arm that carries a 30 mm bar across X at about 0.68 m below the shoulders at the bottom of the rep, and the stack or a horn on the arm. The hands hold the bar; the bar's arc about the pivot nearly matches the hands' arc about the hips, so the lever's swing is about the hip's 60–80°. Load: `lever` with `leverLoad` (pin) or `hornLoad` (plate).

### New props

| Prop | Needed by | What | Source |
|---|---|---|---|
| `prop-parallel-bar` (neutral-grip lat bar, two widths) | `neutral-shoulder-width-grip-cable-lat-pulldown`, `neutral-wide-grip-cable-lat-pulldown`, `neutral-wide-grip-cable-row` | a crossbar with a cable eye in the middle and two pairs of parallel neutral handles (32 mm, 0.13 m long, axis vertical with the bar level): a shoulder-width pair at ±0.20–0.22 m and a wide pair at ±0.28–0.30 m. Grips like `prop-v-bar`'s `grip_L/R`. | [MAG grip] medium 0.56 m between middle fingers (±0.28); catalog "approximately shoulder-width" / "outside shoulder-width" |
| Plate handles | every "hold a weight to your chest" variant (8) | `prop-plate-*` has no handle anchors, so `graspProp` can't hold one. Either add `rim_L/R` handles at the rim (±r along X, axis Z) to the plates, or use a kettlebell held by its handle at the sternum (the catalog allows "weight plate, dumbbell, kettlebell or medicine ball"). **Recommend the kettlebell** for now: it is built and has a handle. | catalog |
| Free bar for the straight-elbow Roman-chair hinge | `weighted-roman-chair-hip-hinge` | `prop-barbell` with the smallest plates (`prop-plate-2_5`, r 0.095): the catalog's photos show a bar with small plates, and it warns larger plates stop the hinge early. | catalog, photos `1a35…e2bf` |

### Distinct models summary

`lat-pulldown` (built) serves 7 cable pulldowns; the scapular pulldown; nothing else. New: **lever pulldown** ×1 model, 2 loadings (7 exercises); **chest-supported front pulldown** ×1 model, 2 loadings (2); **two-cable option** on `lat-pulldown` (2) and `seated-cable-row` (2); **loaded 45° back extension** variant of `back-extension-bench` (2). `seated-cable-row`, `back-extension-bench` and `ghd` as built serve the rest.

## Families

Angles are the engine's (`AUTHORING.md`): `shoulder.plane` 90 forward, 0 out to the side, −90 back; `forearm.pron` + overhand, − underhand; `root.pitch` + forward, +90 prone, −90 supine. "Lean" is the thorax's tilt from vertical as `_pulldown.ts` measures it; "flare" is `flareDeg` in `_rows.ts`. Loads are for the 80 kg trained lifter doing a controlled set of about 10. Tempos: `PULL_TEMPO` (1.5 s pull, 0.5 squeeze, 2.2 return, 0.4 stretch) for every pull, `hypertrophyTempo` (`_tempo.ts`: 1.5 s up, 0.4, 2 s down) for the hinges and curls unless stated.

### Family: Cable lat pulldown, single cable (7 exercises; nearest builder: `src/exercises/_pulldown.ts`)

**Movement.** As `cablePulldown`: thighs under the roller, feet flat, a slight backward lean held (catalog "slightly lean your torso backward ... maintain"; 7–17° as the built three), arms straight overhead and 5–30° forward of vertical at the top, the attachment to the upper chest at the bottom, elbows driven down to the sides, the shoulder blades depressed (≥ 8° lower `clavicle.elev`). Start (top) from `UP`: `shoulder.elev` 140–155, `elbow.flex` 5, `clavicle.elev` follows the rhythm (≈ 20). End (bottom) from `DOWN`: `shoulder.elev` 20–35, `elbow.flex` 105–130, elbows 2–6 cm below the shoulders. Hips 92° (±12), knees 78°, ankles 2°, lumbar −3°, thoracic −3°. The attachment travels about 0.55–0.65 m straight down the cable's line, ending 0–8 cm from the upper-chest band (`UPPER_CHEST`). Per grip:
- **Neutral close (V-bar)**: hands ±0.055 (the V-bar's handles), palms in (`forearm.pron` 0 → 0). Top: `shoulder.plane` 75–90 (arms forward, narrow). Bottom: `shoulder.plane` −40…−70, elbows level with or a little behind the torso; "after the initial half ... the bony prominence on the back of each elbow should be pointing predominantly forward". A two-phase elbow path: down in front, then back.
- **Neutral shoulder-width (parallel bar, missing prop)**: hands ±0.21, palms in; elbows over the wrists (≤ 6 cm off, as `elbows-over-wrists`); finish elbows level with or behind the torso.
- **Neutral wide (parallel bar, missing prop)**: hands ±0.29, palms in; top `shoulder.plane` 30–45 (arms in a Y); bottom bar to the upper chest.
- **Underhand close (lat bar)**: hands ±0.12–0.14 ("clearly closer than" the standard underhand's ±0.22), `forearm.pron` −55 → −80, the underhand spec's hints (`shoulder.plane` 70 → −50, `shoulder.twist` −10). Needs `keepApart` upper arms vs chest and forearms vs chest more than the ±0.22 grip.
- **Underhand wide (lat bar)**: hands ±0.29–0.30 (the standard ±0.22 plus a hand's width, 0.085, per "index finger just outside where you would otherwise place your little finger"), `forearm.pron` −60 → −80. The wide underhand puts the shoulders near full external rotation at the top; watch `shoulder.twist` near its −100 limit.
- **Wide behind-the-neck (lat bar)**: hands ±0.31 (≈ 1.5× shoulder width, catalog), overhand. Lifter sits at the front edge of the seat (pelvis z −0.16…−0.18, upper thighs under the roller), torso vertical to 5° forward (not leaned back), `neck.flex` +20…+30 (chin tucked). Top: `shoulder.elev` 160–170, `shoulder.plane` 10–25 (arms in a Y in the frontal plane). Bottom: bar behind the head at the base of the skull or touching the upper traps: `shoulder.elev` 80–95, `shoulder.plane` −5…+10, `shoulder.twist` −60…−80 (external rotation), `elbow.flex` 90–100, forearms vertical under the bar seen from the front. The bar moves in the plane of the shoulders, so the cable's line (pulley at z −0.26) must sit 2–4 cm behind the occiput; with the occiput 0.095 m behind the pelvis's line in a vertical torso *(derived)*, that needs the pelvis at z ≥ −0.17. It just fits on the built seat (front edge −0.16).
- **Single-arm (D-handle)**: one hand. The pulley doesn't swivel, so the working shoulder sits under it: the lifter shifts toward his free side so the working shoulder joint is within 0.05 m of the cable's x (`root.x` ≈ +0.12…+0.17 for the right arm), "both feet on the same side of the seat" with the inner thigh under the roller, `root.yaw` 0–10° toward the working side. Palm neutral or underhand (catalog lets either; use neutral, `forearm.pron` 0 → −20). Path: elbow down, then down and back, "the bony prominence on the back of your elbow ... pointing predominantly forward" with the upper arm horizontal, finishing level with or slightly behind the torso with the handle at the side of the upper chest. Free hand on the middle of the seat pad (catalog) or forward on the thigh-roller post (photo `1d55…`); use the seat pad: `braceHandOnSurface`, `grips: "flat-floor"`.

**Engine notes.** `support: { kind: "seated", passive: ["hip","knee","ankle"] }`, contacts seat + thigh roller + four sole points per foot (as the builder). Grasps: `graspProp` on `prop-lat-bar` `grip` (`at: ±grip`), on `prop-v-bar` `grip_L/R`, on the missing parallel bar, or on `prop-d-handle` `grip` (one hand). Load: one cable load `{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang", pulley, eye, rest }`; the V-bar's eye rides 0.246 above its grips when it hangs (`cableEye("prop-v-bar")`), the D-handle's 0.169. Single-arm: one anchor, no `with`, and not `mirrored`. Two-key rep, `effort: true`, `steady` on the lean. Behind-the-neck needs a goal that keeps the bar's middle behind the head (a `barClearOfChest` mirror: hand z ≤ occiput z − 0.03) and drops `handsAtChest`/`barClearOfChest`. Underhand close and single-arm need the `progress` blend the underhand spec uses (part elbow bend, part drop), since their elbows bend fast at the top.

**Form points.**

| Point | Form (measurable) | Source |
|---|---|---|
| Lean | Thorax 7–17° back of vertical, every frame (behind-the-neck: −5…+5) | catalog "slightly lean your torso backward ... throughout"; [Buonsenso 2025]; behind-neck catalog "seated upright" |
| Top | Elbows ≤ 15°, arms 5–30° forward of vertical (behind-the-neck: arms in the frontal plane, ≤ 10° forward) | catalog "arms overhead and slightly forward (rather than completely vertical)" |
| Bottom | Attachment ≤ 8 cm from the upper chest (V-bar, parallel bars, lat bar to the front); handle at the side of the upper chest (single-arm); bar at or touching the upper back (behind-the-neck, ≤ 3 cm from the traps or stopped where `shoulder.twist` is 10° short of its limit) | catalog "finish with the bar touching your upper chest or very close"; behind-neck "until it contacts your upper back ... not force"; [Sperandei 2009] |
| Elbows | Bend ≥ 70°, finish ≥ 2 cm below the shoulders; neutral and single-arm: elbows level with or behind the torso (`elbowBehind` ≥ −2 cm) | catalog |
| Elbow point | Neutral close and single-arm: with the upper arm horizontal (`shoulder.elev` 85–95), the elbow ≤ 8 cm out from the shoulder seen from above (pointing forward, not flared) | catalog "bony prominence ... pointing predominantly forward" |
| Elbows over wrists | Neutral shoulder-width, underhand: ≤ 6 cm elbow outside the wrist, every frame | catalog "keep your elbows aligned with your wrists" |
| Shoulder blades | `clavicle.elev` ≥ 8° lower at the bottom | catalog "pull your shoulder blades down away from your ears" |
| Neck | Behind-the-neck: `neck.flex` 15–35 | catalog "nod your head to bring your chin closer toward your chest" |
| Feet | Soles ≤ 12 mm off the floor | catalog |
| Return | ≥ 1.5 s and no quicker than the pull (`controlledReturn`) | catalog "avoid letting the machine's resistance yank your arms up" |

**Muscles.** Catalog: primary biceps, lats; secondary forearms, rear delts (all but neutral-wide and behind-the-neck), upper back. Measured: lats lead on every pulldown grip at 1–2× biacromial width; overhand slightly above underhand [Lusk 2010]; the triceps long head follows the lats on the wide front grip (≈ 60%) [Signorile 2002]; behind-the-neck works the lats less than to the front [Sperandei 2009]. No study of the V-bar, parallel-bar or single-arm pulldown.

**Clipping and realism risks.** Bar and face/nose on the way down (keep it in front: `barClearOfChest`); V-bar's crossbar and the chin at the bottom (its eye 0.246 above the grips, so the frame sits in front of the face when the handles reach the chest: keep the face 3+ cm clear); underhand close: forearms and upper arms into the ribs (`keepApart`); behind-the-neck: bar against the occiput and the cable against the crown of the head (the cable runs vertically through the head's plane: chin tucked, torso slightly forward, check `cable-clip`); single-arm: free hand and thigh against the roller, the working hand's knuckles against the cable at the bottom (the D-handle rolls toward the pulley with `toward`).

**Variants.**

| Slug | Settings vs base | Load (kg) | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `neutral-close-grip-cable-lat-pulldown` | `prop-v-bar`, hands ±0.055, neutral | 55 total | `PULL_TEMPO` | — | — |
| `neutral-shoulder-width-grip-cable-lat-pulldown` | parallel bar, hands ±0.21, neutral, elbows over wrists | 55 total | `PULL_TEMPO` | — | Needs `prop-parallel-bar` (missing) |
| `neutral-wide-grip-cable-lat-pulldown` | parallel bar, hands ±0.29, neutral, Y at the top | 50 total | `PULL_TEMPO` | — | Needs `prop-parallel-bar` (missing) |
| `underhand-close-grip-cable-lat-pulldown` | lat bar, ±0.13, underhand | 55 total | `PULL_TEMPO` | — | — |
| `underhand-wide-grip-cable-lat-pulldown` | lat bar, ±0.30, underhand | 50 total | `PULL_TEMPO` | — | Wide underhand may sit at the shoulder's external-rotation limit; reduce to ±0.27 if so and say why |
| `wide-grip-behind-the-neck-cable-lat-pulldown` | lat bar, ±0.31, overhand, pelvis at the seat's front edge, torso 0 to 5° forward, chin tucked, bar behind the head | 40 total | `PULL_TEMPO` | — | Sources advise against it [Sperandei 2009]; the catalog defines the variant, so build it and note it |
| `single-arm-cable-lat-pulldown` | `prop-d-handle`, one hand, lifter offset so the working shoulder is under the pulley, neutral palm | 27.5 per side | `PULL_TEMPO` | Right arm works (author one side); left hand flat on the seat pad | Catalog laterality "unilateral" ✓ |

### Family: Two-cable (dual-handle) lat pulldown (2 exercises; nearest: `_pulldown.ts`; needs the `cables: 2` option)

**Movement.** As the cable pulldown (same seat, roller, lean 7–17°), but each hand on its own D-handle and cable. `dual-handle-cable-lat-pulldown`: palms free; "Bend your elbows to the extent that your forearms remain aligned with the cables"; finish "with your elbows close to the sides of your torso", the handles at the sides of the upper chest. Top: `shoulder.elev` 150–160, `shoulder.plane` 40–60, `forearm.pron` 30–60 (overhand-ish). Bottom: `shoulder.elev` 15–30, `shoulder.plane` −30…−60, `elbow.flex` 120–135, `forearm.pron` 0…20 (rotated toward neutral, as the catalog allows). `dual-handle-cable-lat-pulldown-elbows-out` has no instructions; its catalog joint actions are elbow flexion and **shoulder adduction** (no extension), so it is a frontal-plane pull: palms forward (`forearm.pron` 60–80) throughout, elbows travel down and out to the sides in the plane of the shoulders and finish below and outside them, upper arms 30–45° from the torso seen from the front (a "W"), the handles beside the shoulders at shoulder height or a little above. Top `shoulder.plane` 10–25, bottom `shoulder.elev` 35–50, `shoulder.plane` −5…+15, `elbow.flex` 95–110. Source for the elbows-out shape: the catalog's elbows-out dual row ("flare your elbows about 45 degrees") and its joint actions; no external description found.

**Engine notes.** Two cable loads, one per hand, each toward its own pulley (no `with`, no `bars`); `limbAlongForce(body, "elbow_X", "grip_X", force)` holds each forearm along its cable, which is the catalog's cue. `mirrored`. Grasps: `graspProp` on two `prop-d-handle`s, each `carryProp(..., { toward: pulley })`. Two tethers. Two-key rep.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Lean | 7–17°, held | catalog "maintain the slight backward lean ... rather than leaning further backward" |
| Forearms on the cables | Forearm within 12° of its cable's line, every frame (dual-handle) | catalog "draw straight lines from your elbows through your wrists to the cables" |
| Top | Elbows ≤ 15°, arms overhead | catalog "finish with your arms overhead and your elbows fully straightened" |
| Bottom | Elbows ≤ 8 cm from the sides of the torso (dual-handle); upper arm 25–50° out from the torso seen from the front, elbow below the shoulder (elbows-out) | catalog; elbows-out *(derived from joint actions)* |
| Shoulder blades | `clavicle.elev` ≥ 8° lower at the bottom | catalog "pull your shoulder blades down" |
| Return | `controlledReturn` | catalog |

**Muscles.** Catalog: primary biceps, lats; secondary forearms, rear delts, upper back. No study.

**Clipping and realism risks.** Each cable runs past the head and shoulder; at ±0.25 pulleys the cables clear the head by ≥ 0.15 m, but check them against the forearms at the bottom; the D-handles' frames against the shoulders at the finish.

**Variants.**

| Slug | Settings | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `dual-handle-cable-lat-pulldown` | palms rotate overhand → near-neutral, elbows to the sides | 25 per side | `PULL_TEMPO` | — | Machine with two cables doesn't exist yet |
| `dual-handle-cable-lat-pulldown-elbows-out` | palms forward, frontal-plane pull to a "W" | 22.5 per side | `PULL_TEMPO` | — | No catalog instructions; shape from its joint actions and the elbows-out row |

### Family: Lever pulldown machine (7 exercises; nearest: `_pulldown.ts` for the body, `src/levers.ts` + `seated-plate-loaded-machine-triceps-dip.ts`/`plate-loaded-machine-shoulder-press.ts` for the arms; needs the new model)

**Movement.** Seat, thighs under the roller, feet flat, "the same slight backward lean" (7–17°, held). Start: arms overhead, elbows straight, hands on the handles 0.65–0.68 m from the shoulders. End: "the handles finishing below the height of your ears and slightly above the tops of your shoulders" with the elbows as close to the torso as they go. Each hand rides its lever's arc. Start `shoulder.elev` 150–165, `elbow.flex` 5; end `shoulder.elev` 20–35, `elbow.flex` 110–130, `clavicle.elev` down ≥ 8°. Grips: neutral (`forearm.pron` 0…+20 on the angled grips; elbows "tucked closer to shoulder width" if the handles stay close, flared in the first part if they spread), overhand (`forearm.pron` 70–85, mildly outside shoulder width, ±0.25–0.28, elbows flare out early), wide (overhand, ±0.34–0.40, "Y-shape", elbows flare), underhand (`forearm.pron` −70…−85, ±0.18–0.22, elbows down then down-and-back, "level with or slightly behind your torso", `keepApart` upper arms vs chest).

**Engine notes.** `seated`, passive hip/knee/ankle. Grasps: `machine.grasp(side, "handle_L/R")` with `holdGrasp(..., { style })`, handles on the lever nodes; `handOnLever` sets each arm's angle from the hand (no extras). Load: `lever` per hand, `hornLoad` for plate-loaded (`perSide`), `leverLoad` for the stack (`total`, half per arm). Two-key rep, `effort: true`, `steady` on the lean.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Lean | 7–17°, held, no further lean as the handles come down | catalog "maintain the same slight backward lean ... rather than progressively leaning further backward" |
| Top | Elbows ≤ 15°, "arms positioned fully overhead" | catalog |
| Bottom | Handles below the ears and above the tops of the shoulders: grip height between `shoulderTop` + 0 and `headSide` (≈ 0–12 cm above the acromion) | catalog |
| Elbows | Finish ≥ 2 cm below the shoulders; underhand: level with or behind the torso | catalog |
| Flare | Overhand and wide: flare ≥ 30° in the first third of the pull; neutral: elbows ≤ 8 cm outside the wrists | catalog "allow your elbows to naturally flare outward ... during the initial portion" / "keep your elbows tucked closer" |
| Return | `controlledReturn` ("avoid letting the machine's resistance swing your arms up") | catalog |

**Muscles.** Catalog: primary biceps, lats; secondary forearms, upper back (+ rear delts except wide). No study of a lever pulldown; the cable pulldown studies apply [Andersen 2014; Lusk 2010].

**Clipping and realism risks.** The levers sweep past the head: the arm's tube must clear the head by ≥ 5 cm at the finish (fit the pivots, not the lifter). Wide grip: the hands near the levers' outer ends against the frame uprights. Underhand: forearms into the chest.

**Variants.**

| Slug | Settings | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `neutral-grip-pin-loaded-machine-lat-pulldown` | stack, neutral grips ±0.20, elbows tucked | 55 total | `PULL_TEMPO` | — | No photos |
| `overhand-grip-pin-loaded-machine-lat-pulldown` | stack, overhand ±0.26 | 55 total | `PULL_TEMPO` | — | No photos |
| `wide-grip-pin-loaded-machine-lat-pulldown` | stack, overhand ±0.37, Y | 50 total | `PULL_TEMPO` | — | No photos |
| `neutral-grip-plate-loaded-machine-lat-pulldown` | horns, neutral ±0.20 | 25 per side | `PULL_TEMPO` | — | — |
| `overhand-grip-plate-loaded-machine-lat-pulldown` | horns, overhand ±0.27 | 25 per side | `PULL_TEMPO` | — | Catalog: faces-the-weights models suit overhand; the photo's model is used for all four |
| `wide-grip-plate-loaded-machine-lat-pulldown` | horns, overhand ±0.38 | 22.5 per side | `PULL_TEMPO` | — | — |
| `underhand-grip-plate-loaded-machine-lat-pulldown` | horns, underhand ±0.20 | 25 per side | `PULL_TEMPO` | — | Catalog lists the chest-supported front pulldown first; the photos (`1d65…`) show this machine; follow the photos |

### Family: Chest-supported front pulldown (2 exercises; nearest: the lever pulldown above and `chest-supported-overhand-grip-t-bar-row.ts` for the chest pad; needs the new model)

**Movement.** Seated facing the chest pad, middle and lower chest on it, upper chest just above its top, thighs under the roller, torso upright and still ("keep your torso upright against the chest pad ... rather than leaning backward"). Underhand (palms back) at shoulder width. Start: arms overhead, elbows straight (`shoulder.elev` 160–170, `shoulder.plane` 80–90, `forearm.pron` −70…−85). End: shoulder blades down, elbows driven "down and back in an arcing manner", finishing slightly behind the torso: `shoulder.elev` 20–35, `shoulder.plane` −50…−70, `elbow.flex` 110–125. Trunk lean −5…+10 (against the pad, slightly forward).

**Engine notes.** `support: { kind: "seated", passive: [...] }` plus the chest pad as a contact (`restOnPlane` on `chestFront`, as the T-bar row's pad). Grasps on the lever handles, `handOnLever`. Load: `leverLoad` (pin, stack per arm, `perSide`) or `hornLoad` (plate). Single-arm: one lever loaded, the free hand `holdGrasp` on the centre handle (a fixed `hold` contact), torso not rotating. Two-key rep.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Chest on pad | `chestFront` ≤ 1.5 cm off the pad, every frame (`chestOnPad`) | catalog |
| Upper chest above pad | Pad top 3–8 cm below the sternal notch | catalog "upper chest slightly above the top of the chest pad" |
| Top | Elbows ≤ 15°, arm overhead | catalog "finish with your elbows fully straightened" |
| Bottom | Elbows level with or ≤ 10 cm behind the torso | catalog "elbows finishing slightly behind your torso" |
| Shoulder blades | `clavicle.elev` ≥ 8° lower at the bottom | catalog |
| No rotation | Single-arm: `thoracic.twist` + `lumbar.twist` within ±6°; shoulders level within 3 cm | catalog "keep your torso in the same position" |

**Muscles.** Catalog: primary biceps, lats; secondary forearms, rear delts, upper back. No study.

**Clipping and realism risks.** Head against the lever tubes overhead at the start; forearms against the chest pad's top edge at the bottom; the free hand reaching the centre handle without the arm crossing the pad.

**Variants.**

| Slug | Settings | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `pin-loaded-machine-front-lat-pulldown` | stack per arm, both arms, underhand | 25 per side | `PULL_TEMPO` | — | No photos |
| `single-arm-front-lat-pulldown` | horns, one arm, underhand, wrist over the shoulder; free hand on the centre handle | 20 per side | `PULL_TEMPO` | Right arm works; left hand holds the centre handle | Catalog laterality says "bilateral" for a single-arm exercise: treat it as unilateral. No photos |

### Family: Seated cable row, single cable (5 exercises; nearest spec: `src/exercises/neutral-grip-cable-row.ts`, checks in `_rows.ts`)

**Movement.** As the neutral row: pelvis on the seat at z −0.60, feet on the plates (heels 0.04 up), knees 15–40° ("mild to moderately mild"), torso upright within ±6°, knees, hips and lumbar spine still (≤ 6° of change). Start (reach): elbows ≤ 8°, `shoulder.elev` 80, `shoulder.plane` 90, `clavicle.prot` +10…+25 (the weight spreads the blades). End: elbows level with or slightly behind the torso (`elbowAhead` −0.10…−0.02 m), `clavicle.prot` −10…−25, the bar "directly in front of your torso". Handles travel about 0.45–0.55 m along the cable's line, toward the lower chest / upper belly. Per grip:
- **Overhand (lat bar)**: hands ±0.24 ("slightly outside shoulder-width"), `forearm.pron` 75–85, "let your elbows naturally flare": flare 35–60°; end `shoulder.elev` 50–65, `shoulder.plane` −30…−45, `elbow.flex` 95–110.
- **Underhand (lat bar)**: hands ±0.20–0.22 ("near shoulder-width"), `forearm.pron` −75…−85, elbows "tucked fairly close": flare 0–25°; end `shoulder.elev` 30–40, `shoulder.plane` −60…−75, `elbow.flex` 105–120.
- **Wide (lat bar)**: hands ±0.32–0.34 (the ±0.24 grip moved out a hand's width, per "index fingers where you would otherwise place your little fingers"), overhand; "closer to forming a T-shape": flare 65–85°; end `shoulder.elev` 75–90, `shoulder.plane` −10…−25, `shoulder.twist` 0…+20, `elbow.flex` 85–100. The bar finishes in front of the lower chest.
- **Neutral wide (parallel bar, missing prop)**: hands ±0.29, palms in, flare "naturally ... rather than trying to keep them tucked": 30–50°.
- **Single-arm (D-handle)**: one hand; "slightly scoot to one side to situate the shoulder on the side you are about to train in front of the cable" (`root.x` ≈ +0.17…+0.19 for the right arm, so the right shoulder joint is within 0.03 of x 0); working foot on its plate, the other foot "similarly, or flat on the ground with a bent knee" (photos `1a15…23ad`: flat on the floor beside the machine, knee ≈ 90°); palm neutral ("people often find that the neutral grip feels most natural"); elbow tucked; blade drawn back at the end, pulled forward at full reach. Free hand on the free thigh.

**Engine notes.** `seated`, passive hip/knee/ankle, contacts seat + plates (single-arm: one plate + `footContact` on the floor for the free foot, `support.stance: "staggered"` and `mirrored(body, w, { legs: false })` or no `mirrored`). Grasps on `prop-lat-bar` `grip` at ±grip, the missing parallel bar, or `prop-d-handle`. One cable load `{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang", pulley, eye, rest }` (single-arm: one anchor). `support.bars: [["grip_L","grip_R"]]` on the wide bar grips. Keep the neutral row's `steady` on lean, pelvis z and knee heights. Two-key rep, `PULL_TEMPO`.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Knees | 10–45°, every frame | catalog "mild to moderately mild knee bend" |
| Upright | Thorax within ±10° of vertical, every frame | catalog "sitting with an upright torso" |
| Still trunk | Knees, hips, lumbar move ≤ 6° | catalog "your knees, hips, and lower back should remain nearly stationary" [Fenwick 2009] |
| Reach | Elbows ≤ 15°, `clavicle.prot` ≥ 5° at full reach | catalog "finish with your arms fully outstretched"; "allowing the weight to pull them further apart" [Gill, SBS] |
| Finish | Elbows ≤ 2 cm ahead of the shoulders, handles ≤ 15 cm in front of the belly | catalog "elbows being level with your torso or slightly behind" |
| Blades | Drawn back ≥ 12° from full reach | catalog "pulling your shoulder blades together" |
| Flare | Overhand 30–65°, underhand ≤ 25°, wide ≥ 60°, neutral wide 25–55°, single-arm ≤ 25° (at the finish, `flareDeg`) | catalog per grip; [Gill, SBS]; [Padovan 2025] |
| Feet | Soles ≤ 12 mm off the plates (single-arm: free foot on the floor) | catalog |
| Single-arm square | Shoulders level within 3 cm; `thoracic.twist` within ±8° | catalog "row straight backward in line with the cable's resistance" |
| Return | `controlledReturn` | catalog "avoid letting the weight abruptly yank your arms forward" |

**Muscles.** Catalog: overhand, underhand, single-arm: primary lats, rear delts, upper back; wide and neutral wide: primary rear delts, upper back (lats secondary); all: secondary forearms, biceps, upper traps. Measured: on the seated row the middle traps and rhomboids lead [Lehman 2004]; narrow/tucked favours the lats, wide/flared the traps and rear and side delts [Padovan 2025]. Expect the wide row's rear delts above its lats.

**Clipping and realism risks.** Forearms into the belly at the finish on narrow grips (`keepApart` forearms vs chest/abdomen, as the neutral row); the lat bar's cranked ends against the thighs and knees at full reach (the bar passes above the knees: the knees at 30–40° rise about 0.12 m above the seat *(derived)*, so keep the hands 5+ cm above them); wide grip: hands outside the knees, cable against the inner knees; single-arm: the free leg's knee against the seat's edge, the cable against the working forearm.

**Variants.**

| Slug | Settings | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `overhand-grip-cable-row` | lat bar ±0.24, overhand, flare 35–60° | 50 total | `PULL_TEMPO` | — | — |
| `underhand-grip-cable-row` | lat bar ±0.21, underhand, tucked | 50 total | `PULL_TEMPO` | — | — |
| `wide-grip-cable-row` | lat bar ±0.33, overhand, flare 65–85° | 40 total | `PULL_TEMPO` | — | — |
| `neutral-wide-grip-cable-row` | parallel bar ±0.29, neutral, flare 30–50° | 45 total | `PULL_TEMPO` | — | Needs `prop-parallel-bar` (missing); catalog suggests the wide overhand row if it is unavailable |
| `seated-single-arm-cable-row` | D-handle, one hand, lifter shifted 0.18 m, free foot flat on the floor | 27.5 per side | `PULL_TEMPO` | Right arm works; left foot on the floor, left hand on the left thigh | — |

### Family: Two-cable (dual-handle) seated row (2 exercises; nearest: `neutral-grip-cable-row.ts`; needs the `cables: 2` option)

**Movement.** As the single-cable row (upright, knees mild, trunk still), each hand on a D-handle on its own cable, "arms aligned with the cables". **Elbows-in**: palms "angled in toward each other" (`forearm.pron` 0…+25); "keep your elbows tucked close to your sides" (flare 0–20°); "keep your forearms aligned with the cables ... a straight line from your elbows through your wrists to the cables' pulleys"; pull "toward the sides of your torso", elbows "slightly behind your torso"; "proud chest". End `shoulder.elev` 30–40, `shoulder.plane` −60…−75, `elbow.flex` 95–110. **Elbows-out**: palms "angled down" (`forearm.pron` 50–75); "flare your elbows about 45 degrees ... equally backward and out to the side"; end `shoulder.elev` 55–65, `shoulder.plane` −35…−45, `elbow.flex` 90–105.

**Engine notes.** Two cable loads, one per hand, toward their own pulleys at (±0.15, 0.60, 0.50); `limbAlongForce` on each forearm. Two `prop-d-handle`s, two tethers. `mirrored`. `PULL_TEMPO`.

**Form points.** As the single-cable row, plus:

| Point | Form | Source |
|---|---|---|
| Forearms on the cables | Forearm within 12° of its cable, every frame | catalog |
| Flare | Elbows-in ≤ 20°; elbows-out 37–53° at the finish | catalog "about 45 degrees" (the T-bar row's `flare-balanced` 35–55°) |
| Finish | Elbows ≤ 10 cm behind the torso, ≥ 0 | catalog "slightly behind your torso" |

**Muscles.** Catalog: primary lats, rear delts, upper back; secondary forearms, biceps, upper traps. Measured: as the row [Lehman 2004; Padovan 2025]; 45° flare balances shoulder extension and horizontal extension [Gill, SBS].

**Clipping and realism risks.** Handles against the hips at the finish of the elbows-in pull (the handles end at the sides of the torso): hands 4+ cm outside the hips' skin; cables against the knees.

**Variants.**

| Slug | Settings | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `seated-dual-handle-cable-row-elbows-in` | palms in, flare ≤ 20°, handles to the sides of the torso | 25 per side | `PULL_TEMPO` | — | No photos; two-cable row doesn't exist yet |
| `seated-dual-handle-cable-row-elbows-out` | palms down, flare 45° | 22.5 per side | `PULL_TEMPO` | — | No photos |

### Family: Seated cable spinal flexion–extension (2 exercises; nearest: `neutral-grip-cable-row.ts`)

**Movement.** On the seated row with the lat bar, overhand, hands ±0.24 (the dynamic row: "slightly outside shoulder-width overhand"; the back extension: "your preferred bar attachment", use the same). Knees 25–40°, hips nearly still (hip.flex 80–95 throughout; the catalog wants "minimizing any hip motion"). The rep is the spine: **stretched end** (start): lumbar, middle and upper back rounded together, `lumbar.flex` 25–35, `thoracic.flex` 25–30, `neck.flex` 10–20, arms straight and reaching (`shoulder.elev` 75–90, `shoulder.plane` 90, `clavicle.prot` +15…+25), the bar about 0.25–0.35 m further toward the pulley than at the upright finish *(derived)*. **Upright end**: "proud chest", `lumbar.flex` −5…0 (the standing curvature; not "excessively arching"), `thoracic.flex` −5…0, shoulders over the hips. The dynamic row adds the pull, timed so the bar reaches the torso "at the same moment in which your torso becomes fully upright": end elbows slightly behind the torso, flare natural (35–60°), `elbow.flex` 95–110, `clavicle.prot` −15…−25. The seated cable back extension keeps the elbows straight (≤ 10°) the whole rep and draws the blades back a little at the top (secondary: scapular retraction).

**Engine notes.** As the single-cable row, but nothing on `lumbar.flex`/`thoracic.flex` is locked: they are the motion, and a `steady` on the pelvis (z and `hip.flex` within ±5°) keeps it out of the hips. `support.passive`: hip, knee, ankle (the seat carries the pelvis; the spine is not passive). The trunk flexion under a cable that pulls forward-down at the hands is what loads the erectors: check the erectors lead in the back extension and share the lead in the dynamic row. Two-key rep. Tempo: the catalog asks for a "reasonably slow" lowering (back extension) and "a fairly slow tempo" on the return (dynamic row): use 1.5 s up, 0.4, 2.5 s down, 0.4.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Whole-back curl | At the stretched end `lumbar.flex` ≥ 20 and `thoracic.flex` ≥ 15 (each part rounds, not one) | catalog "round your lower, middle, and upper back together" |
| Hips still | `hip.flex` changes ≤ 8° over the rep | catalog "while minimizing any hip motion"; dynamic row "lean forward by rounding your back" |
| Upright finish | Thorax within ±6° of vertical, `lumbar.flex` −8…+3 (not hyperextended), shoulders over the hips (±4 cm) | catalog "shoulders being vertically aligned above your hips rather than behind your hips" |
| Arms | Back extension: elbows ≤ 10° every frame; dynamic row: elbows ≤ 15° at the stretch, elbows level with or ≤ 10 cm behind the torso at the finish | catalog |
| Sync | Dynamic row: the elbow and the lumbar spine reach 90% of their travel within 0.15 s of each other | catalog "row the bar toward you in sync with the same rate at which you are straightening your back" |
| Blades | Dynamic row: drawn back ≥ 12° | catalog "pulling your shoulder blades together" |
| Feet | On the plates | catalog |
| Return | ≥ 2 s, slower than the lift | catalog "reasonably slow tempo" |

**Muscles.** Catalog: dynamic row primary lats, lower back, rear delts, upper back, secondary forearms, biceps, upper traps; back extension primary lower back, secondary upper back. No study of either; the erectors are the target by design. [Fenwick 2009] measured the lumbar load of unsupported rows, which this exercise courts on purpose.

**Clipping and realism risks.** Rounded forward, the chest and head come down toward the knees (head 10+ cm above the knees at the stretch; reduce `thoracic.flex` if not); arms against the thighs at full reach; the bar against the shins.

**Variants.**

| Slug | Settings | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `cable-row-with-dynamic-back-extension` | lat bar ±0.24 overhand; row + spinal extension together | 40 total | 1.5 / 0.5 / 2.5 / 0.4 | — | Catalog wants the seat set so the cable runs level; the built row's pulley is fixed at 0.60 m |
| `seated-cable-back-extension` | lat bar ±0.24 overhand; elbows straight throughout | 25 total | 1.5 / 0.4 / 2.5 / 0.4 | — | Same pulley height note |

### Family: Seated cable hip hinge (3 exercises; nearest: `neutral-grip-cable-row.ts` for the station, `dumbbell-romanian-deadlift.ts` / `docs/form/hinges.md` for the hinge)

**No catalog instructions for any of the three.** Source: the photos (`2e35…44ff`, `2e35…01a3`, `2e35…0239`, each a back, angle and side frame) and [BB.com seated deadlift]. What the photos show: lat bar, overhand, hands on the straight part just outside the shoulders (±0.22–0.25); arms straight throughout; the trunk hinges at the hips from leaning forward (bar near the footplates) to upright or slightly past it (bar in front of the lower belly), back flat; the knees hold one angle. The three differ in the knees: **deadlift** knees 75–90° (thighs rising to the knees), **RDL** knees 20–30°, **single-leg RDL** the working leg's knee 15–25° on its plate with the other foot flat on the floor beside the seat (photo `2e35…0239_a`: the lifter's left foot down, so the right leg works) and the hips leaning a little back of vertical at the top (side frame `_c`: about 10–15° back).

Angles. Deadlift: start `hip.flex` 120–125 (the engine's limit is 125), thorax 25–35° forward (`root.pitch` +25…+35), `lumbar.flex` 0–8, `knee.flex` 75–90; end `hip.flex` 90–100, thorax upright to 5° back. RDL: start `hip.flex` 95–105 (the model's hamstring end range: the standing RDL stops at hip 92–95° with knees 9–20° bent, `docs/form/hinges.md`), thorax 10–20° forward, `knee.flex` 20–30; end `hip.flex` 70–80, thorax 5–10° back. Single-leg RDL: working hip as the RDL, end thorax 10–15° back; free leg `hip.flex` 60–80, `knee.flex` 85–100, `hip.abd` 15–25, sole flat on the floor at x ≈ 0.30 from the midline. The bar travels about 0.30–0.40 m toward and away from the pulley, staying 5–20 cm above the thighs/knees. Catalog joint actions list knee extension for the deadlift: with the pelvis on the seat and the feet on the plates the knee cannot extend without the pelvis sliding back, and the photos show the knees still, so read it as the quads pressing the plates (isometric). Arms: `shoulder.elev` 45–80, `shoulder.plane` 90, elbows ≤ 10°, `clavicle.prot` 0…+15 (the weight pulls the blades forward).

**Engine notes.** `seated`, passive knee and ankle only (the hips work); seat + plates (single-leg: one plate + floor foot, `stance: "staggered"`, no leg mirroring). One cable load on the bar `{ with }`. The hands hang on the cable, so least effort may bend the elbows or shrug: lock elbows ≤ 10° and hold `clavicle.elev` −5…+10. `steady` on `knee.flex` (both) and pelvis z: only the hips move. Hip angle is the near-limit joint: check `overstretch` on the hamstrings at the RDL start and `hip.flex` against 125 in the deadlift. Tempo: `hypertrophyTempo`, starting at the upright end (top) so the first phase is the lowering.

**Form points.** No catalog cues: derived from the photos and the standing RDL's points (`docs/form/hinges.md`).

| Point | Form | Source |
|---|---|---|
| Hinge | Hips move ≥ 20° (deadlift, RDLs), more than 3× the knee change | photos; [Lee 2018] |
| Knees | Deadlift 75–90°, RDL 20–30°, single-leg 15–25°, each held within ±5° | photos |
| Spine | `checkFlatBack` (≤ 10° lumbar change), neck neutral | photos; RDL practice |
| Arms | Elbows ≤ 10° every frame | photos |
| Top | Thorax 0–15° back of vertical | photos `_c` |
| Feet | Soles on the plates; single-leg free foot flat on the floor | photos |
| Tempo | Lowering ≥ 2 s | [Schoenfeld 2015]; library rule |

**Muscles.** Catalog: primary hamstrings, glutes, adductors; secondary forearms, lower back (+ quads and upper back for the deadlift). No study of a seated cable hinge. Expect glutes and adductor magnus to lead the deadlift (knees bent shorten the hamstrings) and hamstrings to lead the RDLs [Lee 2018].

**Clipping and realism risks.** Bar against the knees and thighs at the forward end (the knees rise about 0.30 m above the seat at 85°: in the deadlift the bar must pass above them, so it ends near the footplates' top, not between the legs); chest against the thighs at full lean in the deadlift; the cable against the shins; single-leg: the free thigh against the seat's edge.

**Variants.**

| Slug | Settings | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `seated-cable-deadlift` | knees 75–90°, pelvis z −0.48, hip 120–125 → 90–100 | 60 total | `hypertrophyTempo` | — | No instructions; catalog lists knee extension, photos show still knees |
| `seated-cable-romanian-deadlift` | knees 20–30°, pelvis z −0.72, hip 95–105 → 70–80 | 50 total | `hypertrophyTempo` | — | No instructions |
| `seated-single-leg-cable-romanian-deadlift` | right leg on its plate knee 15–25°, left foot on the floor | 30 total | `hypertrophyTempo` | Right leg works; left foot flat on the floor, knee ≈ 90° | No instructions |

### Family: Scapula-only cable reps (2 exercises; nearest: `_pulldown.ts` and `neutral-grip-cable-row.ts`)

Both hold straight elbows and a still torso and move only the shoulder blades, so one helper (a clavicle-range rep with locked elbows and torso) serves both, on different stations.

**Movement.** **Scapular pulldown** (`lat-pulldown`, lat bar, overhand ±0.24–0.26, seated as the cable pulldown but "torso upright", lean 0–8°): start "fully shrugged" with the arms overhead in the cable's line (`clavicle.elev` +25…+32, `shoulder.elev` 160–170), end "fully pull your shoulders down away from your ears" (`clavicle.elev` −5…−10, `shoulder.elev` 155–165). The bar moves about 6–10 cm down *(derived: about 35° of clavicle swing on a 0.15 m clavicle)*. **Kelso shrug** (`seated-cable-row`, lat bar, overhand ±0.24, upright torso, knees mild): start "slouched", blades forward and apart (`clavicle.prot` +18…+25, `shoulder.elev` 80–90, `shoulder.plane` 90), end "pull your shoulder blades backward and in toward each other as far as you can" (`clavicle.prot` −18…−25); elbows straight; the bar moves about 8–12 cm toward the lifter *(derived)*.

**Engine notes.** `makePose` couples clavicle elevation to arm elevation above 90° ("automatic scapulohumeral collarbone elevation", `decisions/exercise-motion.md`) and `_pulldown.ts` adds `claviclesWithArms`: the scapular pulldown must **not** use that goal, and needs to confirm the automatic rhythm leaves `clavicle.elev` free to move against a nearly fixed `shoulder.elev`; if it doesn't, that is an engine gap to report. Lock elbows ≤ 8° and the trunk (`steady` lean). Load: one cable load as the pulldown / row. Two-key rep, `PULL_TEMPO` with a 0.5 s hold at the contraction.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Elbows straight | ≤ 10° every frame | catalog "keeping your elbows straight" / "without bending your elbows" |
| Torso still | Thorax within ±5° of its start, every frame; Kelso: no lean back | catalog "your torso upright" / "or leaning your torso back" |
| Range, scapular pulldown | `clavicle.elev` falls ≥ 25° from start to end | catalog "fully pull your shoulders down"; "fully shrugged position" |
| Range, Kelso | `clavicle.prot` falls ≥ 30° | catalog "as far as you can" / "as far as they can" [Kelso, coaching] |
| Bar travel | Scapular pulldown 4–12 cm, Kelso 6–14 cm | catalog "low amplitude" / "only move a short distance" |
| Return | `controlledReturn` | catalog "in a controlled manner" |

**Muscles.** Scapular pulldown: catalog primary none listed by group (fine muscles latissimus dorsi, pectoralis minor, lower trapezius), secondary forearms, lats, upper back. Kelso: primary upper traps, upper back; secondary forearms. No study of either.

**Clipping and realism risks.** Scapular pulldown: the bar against the head at the shrugged top (arms 5–15° forward of vertical keeps the bar in front of the forehead); the cable through the head. Kelso: none beyond the row's.

**Variants.**

| Slug | Settings | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `scapular-pulldown` | `lat-pulldown`, lat bar ±0.25, clavicle elevation only | 40 total | `PULL_TEMPO`, 0.5 s hold | — | Catalog "primary: none"; QA's prime-mover check may need the fine muscles; possible engine gap (clavicle rhythm) |
| `seated-cable-kelso-shrug` | `seated-cable-row`, lat bar ±0.24, clavicle protraction only | 50 total | `PULL_TEMPO`, 0.5 s hold | — | Catalog wants the pulley level with the upper chest; fixed at 0.60 m |

### Family: GHD sit-up (4 exercises; nearest: none on the GHD, where `ghd.ts` is built but unused; spinal-curl checks from `kneeling-cable-crunch.ts` and `docs/form/shoulders-core.md`)

**Movement.** The lifter sits facing away from the footplate (`root.yaw` 180: faces −Z, the feet at −Z on the plate), buttocks "just hanging off the front edge of the pad" (the pad edge farthest from the feet: the cylinder's +Z edge is at z ≈ 0.18, so the hip joints sit at z ≈ 0.18–0.25 *(derived)*), thighs on the pad, the insteps hooked under the top roller (the "tops of your feet snugly pressed into the top roller"), the heels against the lower roller, knees slightly bent. `footTravel` 0…+0.03. The hip joint sits about y 1.22–1.26.
- **Sit-up (arms crossed)**: bottom — "torso is approximately parallel to the ground or slightly beyond", the lower back "arched to a similar degree as when you are normally standing upright": thorax 0–10° below horizontal (`root.pitch` −90…−100), `hip.flex` −10…0, `lumbar.flex` −5…0, `thoracic.flex` 0…+5. Top — "curling your back ... until your shoulders are vertically above your hips", the back "progressively round[s]": `hip.flex` 55–70, `lumbar.flex` +20…+30, `thoracic.flex` +20…+30, `neck.flex` +10…+25. Arms crossed on the chest (`shoulder.elev` 70–90, `shoulder.plane` 120–140, `elbow.flex` 130–145, each hand on the opposite shoulder).
- **Hands behind head**: as the sit-up; "fingertips ... lightly in contact with the sides of the back of your head ... elbows directed out": `shoulder.elev` 120–140, `shoulder.plane` 10–20, `shoulder.twist` −60…−80, `elbow.flex` 125–135.
- **Weighted**: as the sit-up, a weight plate "close to your chest", both hands; "neck ... near a neutral position ... keep your neck in this position" (`neck.flex` within ±10 every frame, which overrides the chin tuck). Hands on the plate's rim at the sternum: `shoulder.elev` 30–45, `shoulder.plane` 90, `elbow.flex` 120–135.
- **CrossFit-style**: bottom — lean back "until you can touch the ground with your fingertips" ("Most of the motion should come from ... the hips, but your back will naturally arch"): `hip.flex` −20, `lumbar.flex` −20, `thoracic.flex` −15, `neck.flex` +10…+20 ("mildly tuck your chin"), arms overhead reaching to the floor (`shoulder.elev` 170–180, `shoulder.plane` 0–20 for the jumping-jack path). Top — "touch the top roller with both hands", back "mildly rounded": `hip.flex` 110–120, `lumbar.flex` +15…+20, `thoracic.flex` +15…+20, arms forward (`shoulder.elev` 80–100, `shoulder.plane` 90, elbows ≤ 10), knees straight (≤ 5) at the top and slightly bent (10–20) at the bottom ("Straighten your knees ... allow your knees to bend slightly as you transition to the lowering phase").

**Engine notes.** `support: { kind: "planted" }` (no current kind matches a body pinned by its feet and thighs), contacts: back of the thighs on the pad (`rest`, normal +Y), insteps under the top roller (`rest`, normal −Y), soles toward the plate (`rest`, normal −Z for a lifter facing −Z, or `hold` via a foot tether). Passive: knee, ankle. The pad's top is y 1.15; rollers at y 1.00 / 1.18, z −0.67 (machine frame). `keyGoals` per end. The hip flexors and abs must carry the torso against gravity, so the effort solver needs the free torso and the anchored feet: confirm `planted` lets the feet's roller contact take a downward (−Y) reaction. **Floor touch cannot be met**: with the hip at y ≈ 1.24 and shoulder-to-fingertip about 0.75 m plus hip-to-shoulder 0.49, the fingertips stop about 0.15–0.20 m above the floor even fully arched *(derived)*; build it to the arched end range and note the gap. Tempo: sit-up `hypertrophyTempo`; CrossFit "quick but simultaneously controlled": 0.8 s down, 0.1, 0.7 s up, 0.1.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Seat | Pelvis 0–8 cm past the pad's edge, thighs on the pad | catalog "buttocks just hanging off the front edge of the pad" |
| Feet anchored | Insteps against the top roller, soles ≤ 2 cm from the plate, every frame | catalog |
| Knees | Sit-up: 5–25° every frame; CrossFit: ≤ 5° at the top, 10–25° at the bottom | catalog "slightly bent knees" |
| Bottom | Thorax within 0–15° below horizontal; `lumbar.flex` ≥ −10 (sit-up), ≥ −25 (CrossFit) | catalog "approximately parallel to the ground or slightly beyond"; "arched to a similar degree as when ... standing" |
| Curl | At the top `lumbar.flex` + `thoracic.flex` ≥ 30 (sit-up), ≥ 20 (CrossFit) | catalog "your back should progressively round rather than remain in a flat position" |
| Top | Sit-up: shoulders within ±6 cm above the hips; CrossFit: hands within 10 cm of the top roller | catalog |
| Arms held | Crossed, behind-head or plate position held (≤ 10° change at each joint) | catalog "Maintain this arm position throughout your set" |
| Neck | Weighted: `neck.flex` within ±10 every frame; others: 0…+25 | catalog |
| Tempo | Sit-up lowering ≥ 1.5 s; CrossFit full cycle ≤ 2 s | catalog "in a controlled manner"; "quick" |

**Muscles.** Catalog: primary abs, hip flexors; secondary obliques. Measured: none for the GHD by name. On sit-ups generally, rectus abdominis and iliopsoas share the work and the hip-flexor share rises with fixed feet [Andersson 1997; Escamilla 2006; Sit-up 2015]; the CrossFit style, by its own coaching, is "predominantly ... hip flexors" [CrossFit GHD].

**Clipping and realism risks.** The hamstrings and glutes against the pad's curved edge as the hips extend past 0 (the pelvis must clear the cylinder: `restOnPlane` on the thighs only, not the buttocks); calves into the lower roller; the head and arms into the footplate frame at the CrossFit bottom (head below the pad's top by up to 0.6 m: check the base tubes); the weighted plate against the face at the top.

**Variants.**

| Slug | Settings | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `glute-ham-developer-sit-up` | arms crossed; bottom thorax ≈ horizontal, top shoulders over hips, rounded | 0 (bodyweight) | `hypertrophyTempo` | — | — |
| `glute-ham-developer-sit-up-with-hands-behind-head` | fingertips at the back of the head, elbows out | 0 (bodyweight) | `hypertrophyTempo` | — | — |
| `weighted-glute-ham-developer-sit-up` | plate at the chest, neck neutral | 10 total | `hypertrophyTempo` | — | Catalog photo shows a plate; no `prop-plate` handles: hold it by its rim with `holdGrasp` |
| `glute-ham-developer-crossfit-style-sit-up` | arched lean back, arms overhead; up to the top roller with straight knees | 0 (bodyweight) | 0.8 / 0.1 / 0.7 / 0.1 | — | Floor touch unreachable (fingertips 15–20 cm short); catalog photos a and b show a 45° bench, frames c and d a GHD: follow the catalog name (GHD) |

### Family: Glute-ham raise (4 exercises; nearest: none; no Nordic curl or other knee-flexion hamstring exercise is built; station `ghd.ts`)

**Movement.** The lifter faces +Z away from the footplate's −Z side (`root.yaw` 0; feet behind at z −0.744), kneeling with "the lowest point of your thighs" against the back of the pad, soles flat on the plate, "the back of your lower legs ... snugly pressed into the top pair of leg rollers slightly above your heels". `footTravel` +0.12…+0.15 (plate closer to the pad). Footplate height so the legs are "approximately horizontal ... at the bottom". Start (top): "shoulders and hips are vertically stacked above your knees": thighs and torso vertical, `knee.flex` 85–95, `hip.flex` −5…+5, `ankle.flex` −5…+5, shins horizontal at about y 1.09. End (bottom): "straightened your knees with your whole body in a horizontal position": `root.pitch` +90, `knee.flex` 0–10, hip still 0. "A straight line from your knees through your hips to your shoulders" throughout; glutes squeezed, core braced; spine and neck neutral. The knees slide "upward" on the pad on the way down and "descend mildly" on the way up (≈ 3–5 cm *(derived)*).
- **Arms crossed** (default): hands on the opposite shoulders (as the sit-up).
- **Arms by sides**: "straight elbows ... aligned with your torso and thighs": `shoulder.elev` 0–10, elbows ≤ 5.
- **Hands behind head**: as the sit-up's.
- **Weighted**: a plate "with both hands close to your chest", as the weighted sit-up.

**Engine notes.** `planted`; contacts: lower thighs and knees on the pad (normal toward −Z/+Y: the pad's rear-upper surface), backs of the calves under the top roller (normal −Y), soles on the plate (normal +Z). Passive: ankle. `steady` the hip and spine (`hip.flex` within ±6, `lumbar.flex` within ±6) so only the knees move; `keyGoals` the root pitch 0 → +90. The hamstrings carry the knee moment: the effort solver should pick hamstrings (knee flexors) over the glutes, since the hip is held at 0 by the steady. Range-limit catalog note: not every lifter reaches horizontal; the model should, so build the full range. Tempo: lower ≈ 2.5 s, 0.2, raise ≈ 1.8 s, 0.3 (the catalog: "you should actively be in control ... rather than letting gravity rapidly pull you downward").

**Form points.**

| Point | Form | Source |
|---|---|---|
| Straight line | Knee–hip–shoulder angle 170–190° every frame (`hip.flex` within ±10, `lumbar.flex` within ±8) | catalog "a straight line from your knees through your hips to your shoulders" |
| Top | Hips and shoulders within ±6 cm above the knees | catalog "vertically stacked above your knees" |
| Bottom | Thorax within ±10° of horizontal, `knee.flex` ≤ 12 | catalog "whole body in a horizontal position" |
| Feet | Soles ≤ 2 cm from the plate every frame | catalog "keeping your feet firmly against the footplate" |
| Neutral neck | `neck.flex` within ±12 | catalog |
| Arms held | As set (≤ 10° change) | catalog "Maintain this arm position" |
| Tempo | Lowering ≥ 2 s | catalog; [McAllister 2014] protocol |

**Muscles.** Catalog: primary hamstrings; secondary calves, glutes, lower back. Measured: the GHR activates the hamstrings (medial and lateral) more than the RDL and leg curls during the concentric phase [McAllister 2014]; gastrocnemius contributes as a knee flexor.

**Clipping and realism risks.** The kneecaps into the pad's top face (the knees must sit behind the cylinder's rear, not on it: `restOnPlane` on the lower thighs with the pad's rear normal); the shins through the lower roller (the shins pass between the rollers: lower roller under, top roller above the Achilles); the face into the floor at the bottom: the head at body-horizontal sits at about y 1.0–1.1, clear; the plate against the pad at the bottom (it is held at the chest, above).

**Variants.**

| Slug | Settings | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `glute-ham-raise` | arms crossed | 0 (bodyweight) | 2.5 / 0.2 / 1.8 / 0.3 | — | — |
| `glute-ham-raise-with-arms-by-sides` | arms straight along the torso | 0 (bodyweight) | 2.5 / 0.2 / 1.8 / 0.3 | — | — |
| `glute-ham-raise-with-hands-behind-head` | fingertips at the back of the head, elbows out | 0 (bodyweight) | 2.5 / 0.2 / 1.8 / 0.3 | — | — |
| `weighted-glute-ham-raise` | plate at the chest, both hands | 10 total | 2.5 / 0.2 / 1.8 / 0.3 | — | Plate has no handles (rim hold) |

### Family: GHD hip hinge (3 exercises; nearest: none on the GHD; the Roman chair hip hinge below shares the rep; `docs/form/hinges.md` for depth)

**Movement.** Prone (`root.pitch` +90, `root.yaw` 0, head toward +Z), soles on the plate, lower legs between the rollers, "the pad ... support[s] your thighs without contacting your hip bones" (`footTravel` 0…+0.05; the hip joint about 6–10 cm past the pad's apex toward +Z, at y ≈ 1.20 *(derived)*). Knees straight but not locked (`knee.flex` 3–8). Start (top): "a straight line from your legs through your hips and to your shoulders", "standing upright, except rotated to be horizontal": `hip.flex` 0, `lumbar.flex` −5…0, neck neutral. End (bottom): hinge "without rounding your back" "through your available range": stop at vertical torso or the hamstrings' end range, whichever comes first — with straight knees the model's hamstrings allow `hip.flex` 75–85 (thorax 75–85° below horizontal). Trunk rigid (`lumbar.flex` −5…+5 throughout). Arms: "hands on your shoulders" (crossed, as the sit-up), or behind the head (as above). **Weighted**: "close to your chest or ... with straight arms ... down toward the ground", the lifter's choice — recommend at the chest: with straight arms the hands reach y ≈ 0.03 m at the bottom *(derived: hip y 1.20 − 0.49 − 0.68)*, so a dumbbell or plate would hit the floor.

**Engine notes.** `planted`, contacts: fronts of the thighs on the pad (normal +Y), the top roller on the backs of the lower calves (normal −Y), soles on the plate (+Z). Passive: knee, ankle. `steady` `lumbar.flex` and `thoracic.flex` (±6) so only the hips move; `keyGoals` `hip.flex` 0 → 80. The glutes and hamstrings extend the hip against the torso's weight; the erectors hold the spine isometrically. `hypertrophyTempo`, starting at the top.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Pad below the hips | Hip joint ≥ 5 cm past the pad's apex; the pelvis clears the pad by ≥ 1 cm through the hinge | catalog "without contacting your hip bones" |
| Top | Thorax within ±8° of horizontal, `hip.flex` −5…+5, no hyperextension (`lumbar.flex` ≥ −8) | catalog "close to a horizontal position aligned with your legs"; "Avoid arching your lower back excessively" |
| Flat back | `lumbar.flex` change ≤ 8°, `thoracic.flex` change ≤ 8° | catalog "Without rounding your back"; "nearly all the motion should occur from you moving at your hips" |
| Depth | `hip.flex` ≥ 65 at the bottom, ≤ 92 | catalog "through your available range"; "stop once you reach [vertical]" |
| Knees | 0–10° every frame | catalog "Maintain a straight knee position, but avoid intentionally locking" |
| Neck | `neck.flex` within ±12 | catalog |
| Arms held | ≤ 10° change | catalog |
| Tempo | Lowering ≥ 2 s | catalog "in a controlled manner"; [Schoenfeld 2015] |

**Muscles.** Catalog: primary hamstrings, glutes (weighted adds secondary lower back, adductors). Measured: the hip-hinge 45° back extension works the gluteus maximus and biceps femoris hard, with erector activity equal to the RDL's [JSSM 2021]; no GHD-specific study.

**Clipping and realism risks.** The pelvis into the pad's front as it tilts forward (the hip joint must sit past the apex); the head into the base frame at the bottom (head at about y 0.45, clear of the base tubes at y < 0.1); the plate into the pad at the bottom when held at the chest; the hands behind the head into the pad's sides (no).

**Variants.**

| Slug | Settings | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `bodyweight-glute-ham-developer-hip-hinge` | arms crossed, `footTravel` 0…+0.05 | 0 (bodyweight) | `hypertrophyTempo` | — | — |
| `bodyweight-glute-ham-developer-hip-hinge-with-hands-behind-head` | fingertips at the back of the head | 0 (bodyweight) | `hypertrophyTempo` | — | — |
| `weighted-glute-ham-developer-hip-hinge` | plate at the chest | 20 total | `hypertrophyTempo` | — | Catalog allows straight arms down; that weight reaches the floor, so hold at the chest |

### Family: GHD back extension (3 exercises; nearest: none on the GHD; the Roman chair back extension below shares the rep)

**Movement.** Prone as the hip hinge but "the pad ... support[s] the front of your hip bones", "your torso is unsupported" (`footTravel` −0.15, the rail's limit; the pelvis' front lies on the apex — at −0.15 the ASIS sits about over the apex *(derived)*; if the anatomy needs it, −0.20 is past the modelled travel and needs a longer rail). Start (top): back and neck neutral, "lower back being mildly arched" (`lumbar.flex` −5…0). End (bottom): "Round your entire back ... lower, middle, and upper back", "your abdomen may be curled around the rounded front half of the pad": `lumbar.flex` 40–50, `thoracic.flex` 30–35, `neck.flex` 15–25, `hip.flex` 0–15 (the pelvis tilts a little on the pad; "without hinging at your hips" on the way up, so the hip angle is about the same at both ends). "Keep your glutes relaxed". Arms crossed on the chest, behind the head, or (weighted) a plate held at the chest.

**Engine notes.** `planted`, contacts as the hip hinge with the pad under the front of the pelvis (normal +Y). Passive: knee, ankle, hip (the hips should not move: passive plus a `steady` on `hip.flex` ±8). `keyGoals` on `lumbar.flex`/`thoracic.flex`. The erectors carry the moment; the glutes must not lead (the catalog: "Keep your glutes relaxed"): if least effort makes the glutes lead, the hip steady is the fix. Tempo: "slow and controlled": 2.5 s down, 0.3, 2.0 s up, 0.3.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Pad on the hip bones | Front of the pelvis on the pad (≤ 1 cm gap at its apex), every frame | catalog |
| Whole-back curl | At the bottom `lumbar.flex` ≥ 30 and `thoracic.flex` ≥ 20 | catalog "round your lower, middle, and upper back" |
| No hip hinge | `hip.flex` change ≤ 10° | catalog "without hinging at your hips" |
| Top | `lumbar.flex` −10…+3, thorax within ±10° of horizontal | catalog "near a neutral position ... mildly arched"; "no need to arch your back maximally" |
| Knees | 0–10° | catalog setup |
| Arms held | ≤ 10° change | catalog |
| Tempo | Lowering ≥ 2 s | catalog "slow and controlled" |

**Muscles.** Catalog: primary lower back (erector spinae, multifidus, rotatores, semispinalis thoracis); no secondary. Measured: no study of a spinal-flexion back extension found. On the hip-hinge style 45° back extension the erectors work about as hard as in the RDL [JSSM 2021]; that study did not measure a curled-spine rep, so the erector lead here rests on the catalog's design.

**Clipping and realism risks.** The belly into the pad as the spine wraps it ("may be curled around the rounded front half": allow skin contact with the pad, not penetration: `restOnPlane` on the abdomen with the pad's normal, or accept up to 1 cm); the head into the base at the bottom (head about y 0.75, clear); a plate at the chest pressed into the pad at the bottom.

**Variants.**

| Slug | Settings | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `bodyweight-glute-ham-developer-back-extension` | arms crossed, `footTravel` −0.15 | 0 (bodyweight) | 2.5 / 0.3 / 2.0 / 0.3 | — | Rail at its limit; may need −0.20 |
| `bodyweight-glute-ham-developer-back-extension-with-hands-behind-head` | fingertips at the back of the head | 0 (bodyweight) | 2.5 / 0.3 / 2.0 / 0.3 | — | Same |
| `weighted-glute-ham-developer-back-extension` | plate at the chest | 12.5 total | 2.5 / 0.3 / 2.0 / 0.3 | — | Catalog allows straight arms down: at the bottom the hands reach about y 0.10, a plate would touch the floor; hold at the chest |

### Family: Roman chair 45° hip hinge (7 exercises; nearest: none on `back-extension-bench`; `docs/form/hinges.md` for depth; the GHD hip hinge above)

**Movement.** On the 45° bench (`back-extension-bench`), facing +Z, soles flat on the tilted plate "with the back of your heels in contact with the back of the foot plate", feet hip to shoulder width (±0.09…±0.15), backs of the lower calves under the ankle roller, knees straight. Start (top): "a straight line from your legs through your hip and to your torso ... like ... standing upright except at an incline": `root.pitch` +45, `hip.flex` 0, `knee.flex` 3–8, `ankle.flex` 0; the hip joint at about (0, 0.79, 0.20) *(derived from the feet origin and leg length)*. Pad: "the top of your hip bones somewhat above the top of the pads" — the pad's top 3–6 cm below the ASIS so the hips rotate freely (`hipPadTravel` about −0.02…+0.04 *(derived, tune by contact)*). End (bottom): hinge "through your available range" with "the natural curvature of your lower back": "Most people will be able to descend until their shoulders are lower than their hips"; the single-leg text says "reasonably near 90 degrees": `hip.flex` 80–90 (thorax 35–45° below horizontal), within the model's hamstring end range with straight knees (check `overstretch`; drop to 75–80 if it flags). Spine rigid (`lumbar.flex` −5…+5), neck neutral. Squeeze the glutes at the top; no hyperextension.

Arms per variant:
- **Bodyweight (arms crossed)**: "hands on your shoulders": as the GHD sit-up.
- **Arms overhead**: "With your elbows straightened, lift your arms up fully overhead to form a 'Y-shape'": `shoulder.elev` 165–175, `shoulder.plane` 30–40, elbows ≤ 5, palms in or forward (`forearm.pron` 0…+80).
- **Hands behind head**: as the GHD sit-up's.
- **Goblet**: "holding the weight to your chest" (kettlebell by the horns, catalog allows a plate, dumbbell or medicine ball): `shoulder.elev` 30–40, `shoulder.plane` 90, `elbow.flex` 130–140, the bell against the sternum. Picking it up from the floor is setup, not the rep.
- **Weighted (hanging, barbell)**: "grasp the weight ... with straight elbows as your arms are directed down toward the ground"; "If ... the weight contacts the ground before you have reached the end of your hip hinge range of motion, bend your elbows just enough". With a 20 kg bar and 2.5 kg plates (r ≈ 0.10) straight arms reach the floor once `hip.flex` passes about 40 *(derived: hands at y ≈ 0.10 with the torso horizontal)*: at the bottom (`hip.flex` 80) the upper arms hang vertically and `elbow.flex` 85–100 lifts the plates 2–4 cm off the floor *(derived)*; at the top the elbows are straight. Hands shoulder width (±0.20), overhand, "a wide grip can reduce the likelihood that it contacts the ground".
- **Single-leg bodyweight**: the working foot on the plate in line with its hip (x ±0.09), heel back, calf under the roller; "your non-working side's foot just behind the foot" plate with "a slight bend in your non-working side's knee to keep that side foot and shin just above the foot plate/lower leg roller" (free `knee.flex` 20–30, `hip.flex` 0…−10, foot 1–3 cm clear of the roller); "Keep your shoulders level rather than letting one side drop lower" (pelvis and thorax roll within ±5°). Arms crossed (catalog lets you pick).
- **Single-leg weighted**: no catalog instructions; build it as the single-leg bodyweight version holding a dumbbell to the chest in both hands (the goblet hold), which keeps it off the floor and both hands symmetric. *Unsourced: no description found; the catalog lists barbell, EZ bar, dumbbells, kettlebells, plate, medicine ball.*

**Engine notes.** `support: { kind: "planted" }` (or `standing` on the tilted plate if it accepts a non-vertical body), contacts: soles on the plate (normal (0, .707, .707)), calves under the roller (normal toward the body's back-down), the fronts of the thighs on the hip pads (the pad pushes along the lifter's back-facing normal, (0, .707, −.707)). Passive: knee, ankle. `steady` the spine (±6); `keyGoals` `hip.flex` 0 → 85. Grasps: goblet `graspProp` kettlebell `grip` (horns); hanging barbell `graspProp` `prop-barbell` at ±0.20 with 2.5 kg plates; dumbbell at the chest `holdGrasp`. Single-leg: no `mirrored`, `stance: "staggered"`; right leg works. `hypertrophyTempo` starting at the top.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Pad below the hip bones | Pelvis clears the pad's top by ≥ 1 cm through the hinge; thighs on the pad | catalog "top of your hip bones somewhat above the top of the pads" |
| Top line | `hip.flex` −5…+5, thorax within ±8° of the legs' line; `lumbar.flex` ≥ −8 | catalog "a straight line from your legs through your hip"; "Avoid arching your lower back excessively at the top" |
| Flat back | `lumbar.flex` change ≤ 8°, `thoracic.flex` change ≤ 10° | catalog "keep your trunk in a static position that maintains the natural curvature" |
| Depth | `hip.flex` ≥ 70, ≤ 95; shoulders below the hips at the bottom | catalog "Most people will be able to descend until their shoulders are lower than their hips"; "reasonably near 90 degrees" |
| Knees | 0–10° every frame (single-leg: working knee) | catalog "Maintain a straight knee position, but ... avoid intentionally locking" |
| Heels | Heels within 2 cm of the plate's back lip | catalog "back of your heels in contact with the back of the foot plate" |
| Arms held | ≤ 10° change at each joint (hanging weight: shoulders only; elbows may bend per the clearance rule) | catalog "Maintain this arm position throughout your set" |
| Weight clear | Hanging weight ≥ 1 cm above the floor every frame | catalog "bend your elbows just enough to permit your full range of motion without the weight contacting the ground" |
| Single-leg level | Shoulders level within 4 cm; free foot ≥ 1 cm above the roller and plate | catalog |
| Tempo | Lowering ≥ 2 s | catalog "in a controlled manner"; [Schoenfeld 2015] |

**Muscles.** Catalog: primary hamstrings, glutes (adductors on the bodyweight, goblet and others where listed: `bodyweight-roman-chair-hip-hinge` lists hamstrings, glutes, adductors); secondary lower back. Measured: the 45° back extension works the gluteus maximus 94–140% more than a seated machine back extension, the upper glute max and biceps femoris hardest, with erector activity no different from the RDL [JSSM 2021]; in the good morning, a loaded hip hinge, hamstring and erector EMG rise with load while joint angles stay the same [Vigotsky 2015].

**Clipping and realism risks.** The pelvis into the pad's top at depth (the reason for the pad height); the Y-arms' hands come within about 0.15–0.25 m of the floor at the bottom *(derived)*, so that variant may need depth capped at `hip.flex` 80; the hanging barbell into the base frame and floor (solved by the elbow bend); the goblet bell against the pad; single-leg: the free shin through the roller.

**Variants.**

| Slug | Settings | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `bodyweight-roman-chair-hip-hinge` | arms crossed | 0 (bodyweight) | `hypertrophyTempo` | — | — |
| `bodyweight-roman-chair-hip-hinge-with-arms-overhead` | Y-arms, elbows straight | 0 (bodyweight) | `hypertrophyTempo` | — | Overhead hands near the floor at depth |
| `bodyweight-roman-chair-hip-hinge-with-hands-behind-head` | fingertips at the back of the head | 0 (bodyweight) | `hypertrophyTempo` | — | — |
| `goblet-roman-chair-hip-hinge` | kettlebell at the chest by the horns | 20 total | `hypertrophyTempo` | — | — |
| `weighted-roman-chair-hip-hinge` | barbell ±0.20, 2.5 kg plates; elbows bend at depth | 25 total | `hypertrophyTempo` | — | Straight arms hit the floor past hip 40°; catalog's elbow-bend rule applies |
| `single-leg-bodyweight-roman-chair-hip-hinge` | right leg works; left knee 20–30° just off the roller; arms crossed | 0 (bodyweight) | `hypertrophyTempo` | Right leg; left foot free behind the plate | — |
| `single-leg-weighted-roman-chair-hip-hinge` | as single-leg, dumbbell at the chest | 10 total | `hypertrophyTempo` | Right leg | No catalog instructions; hold position unsourced |

### Family: Loaded 45° back extension machine (2 exercises; nearest: the Roman chair hip hinge; needs a new model)

**Movement.** As the Roman chair hip hinge, on a 45° machine with a lever: feet on the plate, "lower calves snugly against the lower leg pads with your heels on the back of the foot plate" (heels may hang off), thigh pad "the tops of your hip bones somewhat above", knees straight. The lifter hinges "to grasp the bar firmly with your elbows straight, palms facing backward, and hands about shoulder-width apart" (`forearm.pron` 80–90, hands ±0.20, `shoulder.elev` 0–15 relative to the torso: the arms hang toward the floor). Top: "a straight line from your knees through your hips to your shoulders", glutes squeezed, no hyperextension. Bottom: "through your full range of motion ... without rounding your lower back" (`hip.flex` 80–90), or until the stack "lightly taps" the rest. The bar moves with the hands on an arc about a pivot below the pad *(machine geometry unsourced: [Booty Builder], [Cybex 45°] give the frame only)*. The arms stay straight; the lever is what carries the load.

**Engine notes.** New model: a 45° back-extension bench with a lever arm whose handle bar sits at the hands' path (pivot near the pad's base, about 0.25–0.35 m below the hip joint *(estimate)*). Load via `lever` with `handOnLever`; pin-loaded stack via `leverLoad`, plate-loaded via `hornLoad` with 2 horns. `planted` contacts as the Roman chair. Passive knee, ankle; `steady` the spine. `hypertrophyTempo`.

**Form points.** As the Roman chair hip hinge, plus:

| Point | Form | Source |
|---|---|---|
| Grip | Hands ±0.18–0.24, palms back, elbows ≤ 10° every frame | catalog |
| Neck | `neck.flex` within ±12 | catalog "keep your neck near a neutral position" |
| Flat back reaching the bar | `lumbar.flex` ≤ +8 at the bottom (the upper back may round ≤ 15) | catalog "Keep your lower back flat or slightly arched"; "you may have to round your upper back to reach the bar" |
| Top | Stop when aligned; `lumbar.flex` ≥ −8 | catalog "Avoid arching your lower back excessively at the top" |

**Muscles.** Catalog: primary hamstrings, glutes (pin-loaded also adductors), secondary lower back. Measured: as the Roman chair [JSSM 2021].

**Clipping and realism risks.** Depends on the new lever: the bar against the pad's underside at the bottom; the forearms against the thigh pad's edge.

**Variants.**

| Slug | Settings | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `pin-loaded-machine-45-deg-back-extension-hip-hinge` | lever bar ±0.20, palms back; stack | 40 total | `hypertrophyTempo` | — | Needs the machine model; load unsourced |
| `plate-loaded-machine-45-deg-back-extension-hip-hinge` | lever bar ±0.20, palms back; two horns | 20 per side | `hypertrophyTempo` | — | Needs the machine model; load unsourced; catalog text otherwise as the pin-loaded |

### Family: Roman chair back extension (3 exercises; nearest: none; the GHD back extension above shares the spinal rep)

**Movement.** On the 45° bench as the hip hinge, but the pad's "top slightly below the top of your hip bones" so it holds the pelvis (`hipPadTravel` +0.10…+0.12 *(derived, tune by contact)*). Toes "straight forward, or ... inward" (`hip.rot` 0…+15 inward). Setup step, not the rep: "keeping your back mostly flat, hinge at your hips through the range of motion that is permitted by the pad and your flexibility": the hips sit at their end range and stay there, `hip.flex` 45–60 *(derived: pad-limited)*. Top: back and neck "near a neutral position" (`lumbar.flex` −5…0, `thoracic.flex` 0…+5), the torso about 0–15° below horizontal. Bottom: "Round your entire back ... lower, middle, and upper back simultaneously", "bringing the bottom of your ribs toward the top of your hip bones": `lumbar.flex` 35–45, `thoracic.flex` 25–30, `neck.flex` 15–25. Up "without hinging at your hips". Arms: crossed on the chest (default), fingertips behind the head, or (weighted) a plate "to your chest with both hands".

**Engine notes.** `planted`, contacts as the hip hinge with the pad on the front of the pelvis. Passive knee, ankle; `steady` `hip.flex` (±8) so the spine is the motion; `keyGoals` on the spine. As the GHD back extension, check the erectors (not the glutes) lead. Tempo "slow and controlled": 2.5 / 0.3 / 2.0 / 0.3.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Pad on the pelvis | Pad's top ≤ 4 cm below the ASIS, pelvis in contact every frame | catalog "its top slightly below the top of your hip bones" |
| Hips held | `hip.flex` 40–70 at both ends, change ≤ 10° | catalog "Only during this step are you intentionally moving about your hips"; "without hinging at your hips" |
| Whole-back curl | At the bottom `lumbar.flex` ≥ 25 and `thoracic.flex` ≥ 15 | catalog "round your lower, middle, and upper back simultaneously" |
| Top | `lumbar.flex` −10…+3 | catalog "near a neutral position"; GHD sibling "no need to arch your back maximally" |
| Knees | 0–10° | catalog setup |
| Arms held | ≤ 10° change | catalog "Maintain this arm position" |
| Tempo | Lowering ≥ 2 s | catalog "slow and controlled" |

**Muscles.** Catalog: primary lower back; no secondary. Measured: no study of a spinal-flexion back extension found; [JSSM 2021] measured the hip-hinge style only (erectors equal to the RDL), so the erector lead rests on the catalog's design.

**Clipping and realism risks.** The belly against the pad's top edge as the spine rounds (allow contact, no penetration); the head toward the base frame at the bottom (head about y 0.35–0.45 *(derived)*, clear of the base); the plate at the chest against the pad.

**Variants.**

| Slug | Settings | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `bodyweight-roman-chair-back-extension` | arms crossed, pad high | 0 (bodyweight) | 2.5 / 0.3 / 2.0 / 0.3 | — | — |
| `bodyweight-roman-chair-back-extension-with-hands-behind-head` | fingertips at the back of the head | 0 (bodyweight) | 2.5 / 0.3 / 2.0 / 0.3 | — | — |
| `weighted-roman-chair-back-extension` | plate at the chest, both hands | 15 total | 2.5 / 0.3 / 2.0 / 0.3 | — | Plate has no handles (rim hold) |

### Family: Roman chair side bend (2 exercises; nearest: none; no side bend is built)

**Movement.** Sideways on the 45° bench: "Face the side of the Roman chair with the side of your body you will train ... closer toward the back base" (the trained side faces up and back; the bottom side rests on the pad). Pelvis and chest face "straight to the side of the Roman chair" (`root.yaw` +90; the lifter leans 45° onto the pad: `root.roll` +45 puts the right side down and trains the left). "Position the heel of one foot in front of your other foot's toes as you rest the side of your hip and upper thigh against the thigh pad": tandem stance along X, lower legs against the roller, knees straight. The built plate is 0.46 m wide and a tandem pair of feet about 0.50 m *(derived)*: stagger the feet ±0.03 off the line and let the front toes overhang 2–4 cm, or note the shortfall. Pad top "slightly below" the hip bones (as the back extension). Start: torso and neck neutral, "a straight line from your imaginary belt buckle through the center of your chest to your nose". Bottom: "bend your torso sideways toward the ground through the full range of motion comfortable to you": `lumbar.bend` + `thoracic.bend` 35–40 total toward the floor (AAOS thoracolumbar lateral flexion 35° [ROM norms]), no flexion, extension or twist. Top: back to neutral (the catalog allows bending beyond; use neutral). "Keep your legs and hips stationary". Arms crossed on the chest (default). **Weighted**: the weight in the lower hand, "your arm pointing toward the ground" with a straight elbow (`shoulder.elev` 0–15 relative to the torso, elbow ≤ 5), the lower shoulder blade pulled back toward the other (`clavicle.prot` −10…−15 on that side, `clavicle.elev` 0…−5) "rather than letting the weight pull it outward"; the top arm crossed on the chest or holding the top of the pad's frame *(unsourced: catalog says "arms in your preferred position" only for the bodyweight version)*.

**Engine notes.** `planted` (or `supported`); contacts: soles on the plate (tandem), the side of the hip and upper thigh on the pad (normal toward the lifter's down side), the lower legs under the roller. Passive knee, ankle, hip; `steady` pelvis and hips. `keyGoals` on `lumbar.bend`/`thoracic.bend` (each ≤ 25 by joint limit). Grasp: `prop-dumbbell` in the lower (right) hand, hanging. No `mirrored`: right side down, left side works. Tempo: "There is no need to descend with an extremely slow tempo, but you should not let the weight pull you down abruptly": 1.5 / 0.3 / 1.5 / 0.3.

**Form points.**

| Point | Form | Source |
|---|---|---|
| Square | `lumbar.twist` + `thoracic.twist` within ±8°; `lumbar.flex` within ±8° | catalog "avoid bending your lower back forward, arching it backward, or twisting it"; "laser beams ... parallel" |
| Range | Side bend ≥ 25° total at the bottom | catalog "through the full range of motion comfortable to you" |
| Hips still | Pelvis rotation ≤ 5°, hips change ≤ 6° | catalog "Keep your legs and hips stationary" |
| Tandem feet | Front heel within 6 cm of the rear toes; knees ≤ 8° | catalog |
| Start | Spine neutral within ±6° in every plane | catalog |
| Weight clear | Dumbbell ≥ 2 cm above the floor; lower blade retracted ≥ 8° vs the default | catalog "keep your shoulder blade pulled back ... rather than letting the weight pull it outward" |
| Arms held | ≤ 10° change | catalog "Keep your arms in your preferred position throughout" |

**Muscles.** Catalog: primary obliques (internal, external), quadratus lumborum, intertransversarii; secondary lower back. Measured: side-lying / Roman-chair lateral flexion gives high external-oblique activity and is used as an MVC test position [BMR 2022].

**Clipping and realism risks.** The lower arm into the pad's frame and the floor (the dumbbell clears the floor by about 6 cm at 40° of bend *(derived)*); the lower ribs into the pad at full bend; the front foot past the plate's end; the feet's tandem overlap through each other.

**Variants.**

| Slug | Settings | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `bodyweight-roman-chair-side-bend` | right side down, arms crossed | 0 (bodyweight) | 1.5 / 0.3 / 1.5 / 0.3 | Left side works (right side on the pad) | Plate too narrow for a true tandem |
| `weighted-roman-chair-side-bend` | dumbbell in the lower (right) hand, blade retracted | 15 total | 1.5 / 0.3 / 1.5 / 0.3 | Left side works | Top arm position unsourced |

### Family: Roman chair hip adduction (2 exercises; nearest: none; the side bend's setup)

**No catalog instructions for either.** Source: [Rehab Hero], the only description found, plus the Copenhagen adduction's mechanics [Serner 2014]. Setup: side-lying on the 45° bench, the **working (bottom) leg** hooked under the ankle roller, the pad's top at the bottom side's hip/upper thigh, spine neutral. The bottom leg's adductors carry the pelvis and torso; the motion is at the bottom hip. Bottom: the trunk lowered toward the floor, bottom hip abducted (`hip.abd` +25…+35); top: lifted until the body is straight and a little beyond, bottom hip adducted (`hip.abd` −10…−15). The spine stays neutral (catalog's secondary "trunk side bending": allow ≤ 10°). Knees straight. **Top leg**: not described — recommend free, resting on the bottom leg (adducted to it), or forward of it as a stance; flag as an open choice. Weighted: no source for where the weight goes; recommend a dumbbell held to the chest by both hands (catalog lists dumbbell, kettlebell, plate) *(unsourced)*.

**Engine notes.** `planted`; contacts: bottom foot/ankle under the roller and on the plate, the bottom hip on the pad. No `mirrored`; right leg (bottom) works. `keyGoals` on the right `hip.abd`; `steady` the spine (±10). The top leg needs a passive rest contact on the bottom leg (`restOnPlane` or `keepApart` ≥ 0). Tempo: `hypertrophyTempo`. Feasibility hinges on whether the pad position lets the pelvis swing through 40–50° of adduction without the pad blocking it: check with the real pad.

**Form points.** No catalog cues; from [Rehab Hero] and the Copenhagen literature.

| Point | Form | Source |
|---|---|---|
| Range | Bottom hip moves ≥ 30° of adduction from bottom to top | [Rehab Hero]; [Serner 2014] |
| Straight body | Knees ≤ 8°; spine side bend ≤ 10° | [Rehab Hero] |
| Square | Pelvis and chest facing sideways, twist ≤ 8° | side-bend setup (catalog) |
| Tempo | Lowering ≥ 2 s | [Schoenfeld 2015] |

**Muscles.** Catalog: primary adductors (longus, brevis, magnus anterior, gracilis, minimus, quadratus femoris); secondary lower back, obliques. Measured: Copenhagen-style long-lever side-lying adduction reaches 108% MVC in adductor longus [Serner 2014].

**Clipping and realism risks.** The pelvis into the pad as it drops; the top leg through the bottom leg; the bottom foot sliding out from under the roller (the roller must press the medial or lateral ankle, depending on which side faces down).

**Variants.**

| Slug | Settings | Load | Tempo | Unilateral | Conflicts / open |
|---|---|---|---|---|---|
| `bodyweight-roman-chair-hip-adduction` | right side down, right leg under the roller | 0 (bodyweight) | `hypertrophyTempo` | Right (bottom) leg works; top leg rests on it | No instructions; top-leg position open |
| `weighted-roman-chair-hip-adduction` | as bodyweight, dumbbell at the chest | 10 total | `hypertrophyTempo` | Right leg | No instructions; weight position and load unsourced |

## Not feasible as a two-pose rep

All 62 are a two-pose rep (one stretched and one contracted key), including the CrossFit sit-up's fast cycle. None needs a third key. Some cannot be shown in full or are blocked today:

- **Blocked until a model exists (15).** Lever pulldown machine (7: the pin- and plate-loaded lat pulldowns), chest-supported front pulldown (2), the `cables: 2` option for pulldown and row (4: both dual-handle pulldowns and both dual-handle rows), the loaded 45° back extension machine (2). `neutral-wide-grip-cable-row`, `neutral-wide-grip-cable-lat-pulldown` and `neutral-shoulder-width-grip-cable-lat-pulldown` also need `prop-parallel-bar`.
- **GHD CrossFit sit-up floor touch.** The catalog's "touch the ground" is unreachable: the fingertips stop 15–20 cm above the floor at the arched end range *(derived)*. Build to the end range and log the gap.
- **GHD back extension rail.** The pad-on-hip-bones setting needs `footTravel` −0.15, the rail's limit; −0.20 may be needed for this body. Extend the modelled travel if the pelvis doesn't reach the pad.
- **Hanging weights on the 45° bench and the GHD.** Straight-arm holds reach the floor past about 40° of hip flexion. Follow the catalog's own "bend your elbows" rule (Roman chair) or hold at the chest (GHD), noted per variant.
- **Behind-the-neck pulldown.** Needs neck flexion and the bar clearing the head; feasible, listed in family A.
- **Scapula-only reps** (`scapular-pulldown`, `seated-cable-kelso-shrug`) depend on clavicles moving independently of the arm: `makePose`'s automatic scapulohumeral elevation may fight the scapular pulldown. A possible engine gap; check before building.
- **Roman chair side bend tandem.** The plate is ~4 cm shorter than a tandem stance.
- **Roman chair hip adduction.** No catalog text and one web source; the top leg's position and the weighted version's load placement are guesses.

Recommended leave-outs: none outright. If the new models are not built in this group, ship the other 47 and leave the 15 blocked exercises out with their model as the reason. If the team wants only well-sourced exercises, the two hip adductions are the weakest.

## Coverage check

| # | Slug | Family |
|---|---|---|
| 1 | `neutral-close-grip-cable-lat-pulldown` | A. Cable lat pulldown |
| 2 | `neutral-shoulder-width-grip-cable-lat-pulldown` | A. Cable lat pulldown |
| 3 | `neutral-wide-grip-cable-lat-pulldown` | A. Cable lat pulldown |
| 4 | `underhand-close-grip-cable-lat-pulldown` | A. Cable lat pulldown |
| 5 | `underhand-wide-grip-cable-lat-pulldown` | A. Cable lat pulldown |
| 6 | `wide-grip-behind-the-neck-cable-lat-pulldown` | A. Cable lat pulldown |
| 7 | `single-arm-cable-lat-pulldown` | A. Cable lat pulldown |
| 8 | `dual-handle-cable-lat-pulldown` | B. Two-cable pulldown |
| 9 | `dual-handle-cable-lat-pulldown-elbows-out` | B. Two-cable pulldown |
| 10 | `neutral-grip-pin-loaded-machine-lat-pulldown` | C. Lever pulldown machine |
| 11 | `overhand-grip-pin-loaded-machine-lat-pulldown` | C. Lever pulldown machine |
| 12 | `wide-grip-pin-loaded-machine-lat-pulldown` | C. Lever pulldown machine |
| 13 | `neutral-grip-plate-loaded-machine-lat-pulldown` | C. Lever pulldown machine |
| 14 | `overhand-grip-plate-loaded-machine-lat-pulldown` | C. Lever pulldown machine |
| 15 | `wide-grip-plate-loaded-machine-lat-pulldown` | C. Lever pulldown machine |
| 16 | `underhand-grip-plate-loaded-machine-lat-pulldown` | C. Lever pulldown machine |
| 17 | `pin-loaded-machine-front-lat-pulldown` | D. Chest-supported front pulldown |
| 18 | `single-arm-front-lat-pulldown` | D. Chest-supported front pulldown |
| 19 | `overhand-grip-cable-row` | E. Seated cable row |
| 20 | `underhand-grip-cable-row` | E. Seated cable row |
| 21 | `wide-grip-cable-row` | E. Seated cable row |
| 22 | `neutral-wide-grip-cable-row` | E. Seated cable row |
| 23 | `seated-single-arm-cable-row` | E. Seated cable row |
| 24 | `seated-dual-handle-cable-row-elbows-in` | F. Two-cable seated row |
| 25 | `seated-dual-handle-cable-row-elbows-out` | F. Two-cable seated row |
| 26 | `cable-row-with-dynamic-back-extension` | G. Seated cable spinal flexion–extension |
| 27 | `seated-cable-back-extension` | G. Seated cable spinal flexion–extension |
| 28 | `seated-cable-deadlift` | H. Seated cable hip hinge |
| 29 | `seated-cable-romanian-deadlift` | H. Seated cable hip hinge |
| 30 | `seated-single-leg-cable-romanian-deadlift` | H. Seated cable hip hinge |
| 31 | `seated-cable-kelso-shrug` | I. Scapula-only cable reps |
| 32 | `scapular-pulldown` | I. Scapula-only cable reps |
| 33 | `glute-ham-developer-crossfit-style-sit-up` | J. GHD sit-up |
| 34 | `glute-ham-developer-sit-up` | J. GHD sit-up |
| 35 | `glute-ham-developer-sit-up-with-hands-behind-head` | J. GHD sit-up |
| 36 | `weighted-glute-ham-developer-sit-up` | J. GHD sit-up |
| 37 | `glute-ham-raise` | K. Glute-ham raise |
| 38 | `glute-ham-raise-with-arms-by-sides` | K. Glute-ham raise |
| 39 | `glute-ham-raise-with-hands-behind-head` | K. Glute-ham raise |
| 40 | `weighted-glute-ham-raise` | K. Glute-ham raise |
| 41 | `bodyweight-glute-ham-developer-hip-hinge` | L. GHD hip hinge |
| 42 | `bodyweight-glute-ham-developer-hip-hinge-with-hands-behind-head` | L. GHD hip hinge |
| 43 | `weighted-glute-ham-developer-hip-hinge` | L. GHD hip hinge |
| 44 | `bodyweight-glute-ham-developer-back-extension` | M. GHD back extension |
| 45 | `bodyweight-glute-ham-developer-back-extension-with-hands-behind-head` | M. GHD back extension |
| 46 | `weighted-glute-ham-developer-back-extension` | M. GHD back extension |
| 47 | `bodyweight-roman-chair-hip-hinge` | N. Roman chair 45° hip hinge |
| 48 | `bodyweight-roman-chair-hip-hinge-with-arms-overhead` | N. Roman chair 45° hip hinge |
| 49 | `bodyweight-roman-chair-hip-hinge-with-hands-behind-head` | N. Roman chair 45° hip hinge |
| 50 | `goblet-roman-chair-hip-hinge` | N. Roman chair 45° hip hinge |
| 51 | `weighted-roman-chair-hip-hinge` | N. Roman chair 45° hip hinge |
| 52 | `single-leg-bodyweight-roman-chair-hip-hinge` | N. Roman chair 45° hip hinge |
| 53 | `single-leg-weighted-roman-chair-hip-hinge` | N. Roman chair 45° hip hinge |
| 54 | `pin-loaded-machine-45-deg-back-extension-hip-hinge` | O. Loaded 45° back extension machine |
| 55 | `plate-loaded-machine-45-deg-back-extension-hip-hinge` | O. Loaded 45° back extension machine |
| 56 | `bodyweight-roman-chair-back-extension` | P. Roman chair back extension |
| 57 | `bodyweight-roman-chair-back-extension-with-hands-behind-head` | P. Roman chair back extension |
| 58 | `weighted-roman-chair-back-extension` | P. Roman chair back extension |
| 59 | `bodyweight-roman-chair-side-bend` | Q. Roman chair side bend |
| 60 | `weighted-roman-chair-side-bend` | Q. Roman chair side bend |
| 61 | `bodyweight-roman-chair-hip-adduction` | R. Roman chair hip adduction |
| 62 | `weighted-roman-chair-hip-adduction` | R. Roman chair hip adduction |
